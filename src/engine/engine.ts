import { createComponent, isServer, Queue, type Child, type Route, type SimComponent } from './components';
import { SPECS, weightOf } from './specs';
import { canConnect, judge, type Verdict } from './rules';
import { KINDS, type Flow, type Graph, type GraphNode, type Kind, type Level, type TickResult } from './types';

/** How the load balancer weighs servers: equally, by capacity, or with weights from the player's own code. */
export type Strategy = 'round-robin' | 'weighted' | Record<string, number>;

const emptyFlow = (): Flow => ({ read: 0, write: 0, file: 0, search: 0, pay: 0, bot: 0 });

interface Visit {
  util: number;
  own: number; // share of incoming requests this node had capacity for
  routes: Record<Kind, Route>;
  /** For queues: the share of writes that fitted into the buffer. */
  accepted: number;
}

interface Outcome {
  success: Flow;
  latency: Flow;
}

/** Traffic for one tick, before any component has touched it. */
export function trafficAt(level: Level, tick: number): Flow {
  const flow = emptyFlow();
  const spike = level.spike;
  for (const kind of KINDS) flow[kind] = level.rps * (level.mix[kind] ?? 0);
  if (spike && tick >= spike.from && tick <= spike.to) {
    const progress = Math.min(1, (tick - spike.from + 1) / (spike.ramp ?? 1));
    const factor = 1 + (spike.factor - 1) * progress;
    for (const kind of spike.kinds ?? KINDS) flow[kind] *= factor;
  }
  if (level.bots && tick >= level.bots.from) flow.bot = level.bots.rps;
  return flow;
}

/** Parents before children. The connection rules make a cycle impossible. */
function topological(graph: Graph): GraphNode[] {
  const seen = new Set<string>();
  const order: GraphNode[] = [];
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const edge of graph.edges) if (edge.from === id) visit(edge.to);
    order.unshift(graph.nodes.find((n) => n.id === id)!);
  };
  for (const node of graph.nodes) visit(node.id);
  return order;
}

export class SimulationEngine {
  private components = new Map<string, SimComponent>();
  private tickCount = 0;
  private readonly ordered: GraphNode[];

  constructor(
    private readonly graph: Graph,
    private readonly level: Level,
    private readonly strategy: Strategy = 'round-robin',
  ) {
    const soFar: Graph = { nodes: graph.nodes, edges: [] };
    for (const edge of graph.edges) {
      if (!canConnect(soFar, edge.from, edge.to)) throw new Error(`Invalid connection: ${edge.from} -> ${edge.to}`);
      soFar.edges.push(edge);
    }
    if (graph.nodes.filter((n) => n.type === 'client').length !== 1) throw new Error('Graph needs exactly one client');
    this.ordered = topological(graph);
    this.reset();
  }

  reset(): void {
    this.tickCount = 0;
    this.components = new Map(this.graph.nodes.map((n) => [n.id, createComponent(n.id, n.type)]));
  }

  tick(): TickResult {
    this.tickCount += 1;
    const killed = this.killedNodes();
    const down = new Set([...this.components.values()].filter((c) => c.crashed || killed.has(c.id)).map((c) => c.id));
    const client = this.graph.nodes.find((n) => n.type === 'client')!;
    const traffic = trafficAt(this.level, this.tickCount);

    const inputs = new Map(this.ordered.map((n) => [n.id, emptyFlow()]));
    /** Writes a queue replays later: they load the database but no user is waiting on them. */
    const background = new Map(this.ordered.map((n) => [n.id, 0]));
    inputs.set(client.id, traffic);

    // Forward pass: push traffic from the client towards the data.
    const visits = new Map<string, Visit>();
    for (const node of this.ordered) {
      const component = this.components.get(node.id)!;
      const children = this.children(node.id, down);
      const input = inputs.get(node.id)!;
      const later = background.get(node.id)!;
      const isDown = down.has(node.id);
      // A database with a live replica hands its work over when it dies.
      const failover = node.type === 'db' && isDown && children.some((c) => !c.down);

      const weighted = emptyFlow();
      for (const kind of KINDS) weighted[kind] = input[kind] * weightOf(kind, node.type);
      const load = component.load(weighted, later, children, isDown);
      const capacity = component.capacity(children);
      const util = load / capacity;
      const own = failover ? 1 : isDown ? 0 : load > 0 ? Math.min(load, capacity) / load : 1;

      const routes = {} as Record<Kind, Route>;
      for (const kind of KINDS) routes[kind] = component.route(kind, children, isDown);
      let accepted = 1;
      if (component instanceof Queue) {
        if (!isDown) {
          accepted = component.accept(input.write * own);
          const released = component.drain();
          for (const child of children) background.set(child.id, background.get(child.id)! + released / children.length);
        }
      } else {
        for (const kind of KINDS) {
          for (const [id, share] of routes[kind].to) inputs.get(id)![kind] += input[kind] * own * share;
        }
        const write = routes.write.to;
        for (const [id, share] of write) background.set(id, background.get(id)! + later * own * share);
      }
      visits.set(node.id, { util, own, routes, accepted });
    }

    // Backward pass: success and latency depend on what happens downstream.
    const outcomes = new Map<string, Outcome>();
    for (const node of [...this.ordered].reverse()) {
      const { util, own, routes, accepted } = visits.get(node.id)!;
      const latency = down.has(node.id) ? 0 : this.components.get(node.id)!.latency(util);
      const outcome: Outcome = { success: emptyFlow(), latency: emptyFlow() };
      for (const kind of KINDS) {
        const route = routes[kind];
        let success = route.answered * accepted;
        let time = route.skipsHere ? latency * route.answered : latency;
        for (const [id, share] of route.to) {
          const child = outcomes.get(id)!;
          success += share * child.success[kind];
          time += share * child.latency[kind];
        }
        outcome.success[kind] = own * success;
        outcome.latency[kind] = time;
      }
      outcomes.set(node.id, outcome);
    }

    const nodes = this.graph.nodes.map((n) => {
      const { util } = visits.get(n.id)!;
      return { id: n.id, util, status: this.components.get(n.id)!.status(util, down.has(n.id)) };
    });
    for (const n of nodes) this.components.get(n.id)!.endTick(n.util);

    const result = outcomes.get(client.id)!;
    const users = KINDS.filter((k) => k !== 'bot');
    const offered = users.reduce((s, k) => s + traffic[k], 0);
    const succeeded = users.reduce((s, k) => s + traffic[k] * result.success[k], 0);
    const weighted = users.reduce((s, k) => s + traffic[k] * result.success[k] * result.latency[k], 0);
    const queued = [...this.components.values()].reduce((s, c) => s + (c instanceof Queue ? c.backlog : 0), 0);
    return { offered, succeeded, avgLatencyMs: succeeded > 0 ? weighted / succeeded : 0, queued, nodes };
  }

  /** Runs the whole level from the start and scores it. */
  run(): { results: TickResult[]; verdict: Verdict } {
    this.reset();
    const results = Array.from({ length: this.level.ticks }, () => this.tick());
    return { results, verdict: judge(this.level, this.graph, results) };
  }

  private children(id: string, down: Set<string>): Child[] {
    return this.graph.edges
      .filter((e) => e.from === id)
      .map((e) => {
        const type = this.graph.nodes.find((n) => n.id === e.to)!.type;
        const weight =
          this.strategy === 'weighted' ? SPECS[type].capacity
          : typeof this.strategy === 'object' && isServer(type) ? (this.strategy[e.to] ?? 0)
          : 1;
        return { id: e.to, type, down: down.has(e.to), weight };
      });
  }

  private killedNodes(): Set<string> {
    const killed = new Set<string>();
    for (const { at, type } of this.level.kill ?? []) {
      if (this.tickCount < at) continue;
      const victim = this.graph.nodes.find(
        (n) => (type === 'server' ? isServer(n.type) : n.type === type) && this.graph.edges.some((e) => e.to === n.id),
      );
      if (victim) killed.add(victim.id);
    }
    return killed;
  }
}
