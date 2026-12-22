import {
  AUTOSCALE_MAX, AUTOSCALE_STEP, BOT_LEAK, CACHE_HIT_RATIO, CDN_HIT_RATIO, QUEUE_DRAIN, QUEUE_SIZE, SERVER_TYPES, SPECS,
} from './specs';
import { KINDS, type Flow, type Kind, type NodeSpec, type NodeType, type Status } from './types';

const MAX_UTIL_FOR_LATENCY = 0.95;
const OVERLOAD_TICKS_TO_CRASH = 3;
const CRASH_TICKS = 5;

export interface Child {
  id: string;
  type: NodeType;
  down: boolean;
  /** Load balancer weight; only servers use it. */
  weight: number;
}

/** What happens to one kind of request: part is answered here, part goes on, the rest fails. */
export interface Route {
  answered: number;
  to: [id: string, share: number][];
  /** Forwarded requests skip this node's own latency (they go straight to the child). */
  skipsHere?: boolean;
}

const HERE: Route = { answered: 1, to: [] };
const FAIL: Route = { answered: 0, to: [] };

function pass(children: Child[], share = 1): [string, number][] {
  return children.map((c) => [c.id, share / children.length]);
}

/** Split over the children that are up, the way a health check would. */
function toLive(children: Child[], share = 1): Route['to'] {
  return pass(children.filter((c) => !c.down), share);
}

export abstract class SimComponent {
  private overloadTicks = 0;
  private downFor = 0;

  constructor(
    readonly id: string,
    readonly type: NodeType,
    readonly spec: NodeSpec,
  ) {}

  get crashed(): boolean {
    return this.downFor > 0;
  }

  capacity(_children: Child[]): number {
    return this.spec.capacity;
  }

  /** Requests this node has to work on itself; `flow` is already weighted by kind. */
  load(flow: Flow, later: number, _children: Child[], _down: boolean): number {
    return KINDS.reduce((s, k) => s + flow[k], later);
  }

  latency(util: number): number {
    return this.spec.baseLatencyMs / (1 - Math.min(util, MAX_UTIL_FOR_LATENCY));
  }

  status(util: number, down: boolean): Status {
    if (down) return 'down';
    if (util > 1) return 'overloaded';
    return util > 0.7 ? 'hot' : 'healthy';
  }

  /** Call once at the end of every tick: overload for long enough crashes the component. */
  endTick(util: number): void {
    if (this.downFor > 0) {
      this.downFor -= 1;
      return;
    }
    this.overloadTicks = util > 1 ? this.overloadTicks + 1 : 0;
    if (this.overloadTicks >= OVERLOAD_TICKS_TO_CRASH) {
      this.overloadTicks = 0;
      this.downFor = CRASH_TICKS;
    }
  }

  /** By default everything goes on to the live children. */
  route(_kind: Kind, children: Child[], _down: boolean): Route {
    return { answered: 0, to: toLive(children) };
  }
}

export class Client extends SimComponent {}

export class Cdn extends SimComponent {
  override route(kind: Kind, children: Child[]): Route {
    const hit = kind === 'file' ? CDN_HIT_RATIO : 0;
    return { answered: hit, to: toLive(children, 1 - hit) };
  }
}

export class RateLimiter extends SimComponent {
  override route(kind: Kind, children: Child[]): Route {
    return { answered: 0, to: toLive(children, kind === 'bot' ? BOT_LEAK : 1) };
  }
}

export class ApiGateway extends SimComponent {
  override route(kind: Kind, children: Child[]): Route {
    const search = children.filter((c) => c.type === 'search');
    const rest = children.filter((c) => c.type !== 'search');
    return { answered: 0, to: toLive(kind === 'search' && search.length > 0 ? search : rest) };
  }
}

export class LoadBalancer extends SimComponent {
  override route(_kind: Kind, children: Child[]): Route {
    const live = children.filter((c) => !c.down);
    const total = live.reduce((s, c) => s + c.weight, 0);
    return { answered: 0, to: total > 0 ? live.map((c) => [c.id, c.weight / total]) : [] };
  }
}

export class Server extends SimComponent {
  private deadPayment(children: Child[]): boolean {
    return children.some((c) => c.type === 'payment' && c.down);
  }

  override capacity(children: Child[]): number {
    // Without a circuit breaker, threads pile up waiting for a dead dependency.
    return this.deadPayment(children) ? this.spec.capacity * 0.25 : this.spec.capacity;
  }

  override route(kind: Kind, children: Child[]): Route {
    const pick = (...types: NodeType[]) => {
      for (const type of types) {
        const found = children.filter((c) => c.type === type);
        if (found.length > 0) return { answered: 0, to: pass(found) };
      }
      return FAIL;
    };
    if (kind === 'file') return pick('storage');
    if (kind === 'pay') return pick('breaker', 'payment');
    if (kind === 'write') return pick('queue', 'cache', 'db', 'router');
    return pick('cache', 'db', 'router');
  }
}

export class AutoScalingGroup extends Server {
  private current = this.spec.capacity;

  override capacity(children: Child[]): number {
    return super.capacity(children) * (this.current / this.spec.capacity);
  }

  /** It replaces sick machines and changes size instead of crashing. */
  override endTick(util: number): void {
    if (util > 0.7) this.current = Math.min(AUTOSCALE_MAX, this.current + AUTOSCALE_STEP);
    else if (util < 0.3) this.current = Math.max(this.spec.capacity, this.current - AUTOSCALE_STEP);
  }

  get size(): number {
    return this.current;
  }
}

export class SearchService extends SimComponent {
  override route(): Route {
    return HERE;
  }
}

export class Cache extends SimComponent {
  override route(kind: Kind, children: Child[]): Route {
    const hit = kind === 'write' ? 0 : CACHE_HIT_RATIO;
    return { answered: hit, to: pass(children, 1 - hit) };
  }
}

export class Queue extends SimComponent {
  backlog = 0;

  /** Takes what fits and returns the share that was accepted. */
  accept(amount: number): number {
    const taken = Math.min(amount, QUEUE_SIZE - this.backlog);
    this.backlog += taken;
    return amount > 0 ? taken / amount : 1;
  }

  /** Workers pull at their own steady pace. */
  drain(): number {
    const amount = Math.min(this.backlog, QUEUE_DRAIN);
    this.backlog -= amount;
    return amount;
  }

  override route(): Route {
    return HERE;
  }
}

export class CircuitBreaker extends SimComponent {
  override route(_kind: Kind, children: Child[]): Route {
    const live = toLive(children);
    // Open circuit: answer at once with "payment pending" instead of waiting.
    return live.length > 0 ? { answered: 0, to: live } : children.length > 0 ? HERE : FAIL;
  }
}

export class ShardRouter extends SimComponent {
  override route(_kind: Kind, children: Child[]): Route {
    // Each key lives on one shard only, so a dead shard cannot be skipped.
    return { answered: 0, to: pass(children) };
  }
}

export class Database extends SimComponent {
  override load(flow: Flow, later: number, replicas: Child[], down: boolean): number {
    const live = replicas.filter((r) => !r.down).length;
    if (down && live > 0) return 0; // the promoted replica does the work
    const writes = flow.write + later;
    const reads = super.load(flow, later, replicas, down) - writes;
    return writes + reads / (live + 1);
  }

  override route(kind: Kind, replicas: Child[], down: boolean): Route {
    const live = replicas.filter((r) => !r.down);
    if (down) return { answered: 0, to: pass(live) }; // failover: a replica is promoted
    if (kind === 'write') return HERE;
    const share = 1 / (live.length + 1);
    return { answered: share, to: live.map((r) => [r.id, share]), skipsHere: true };
  }
}

export class Endpoint extends SimComponent {
  override route(): Route {
    return HERE;
  }
}

const CLASSES: Record<NodeType, new (id: string, type: NodeType, spec: NodeSpec) => SimComponent> = {
  client: Client, cdn: Cdn, limiter: RateLimiter, gateway: ApiGateway, lb: LoadBalancer,
  server: Server, bigServer: Server, autoscale: AutoScalingGroup, search: SearchService,
  cache: Cache, queue: Queue, breaker: CircuitBreaker, router: ShardRouter,
  db: Database, replica: Endpoint, storage: Endpoint, payment: Endpoint,
};

export function createComponent(id: string, type: NodeType): SimComponent {
  return new CLASSES[type](id, type, SPECS[type]);
}

export const isServer = (type: NodeType) => SERVER_TYPES.includes(type);
