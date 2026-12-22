export type NodeType =
  | 'client' | 'cdn' | 'limiter' | 'gateway' | 'lb'
  | 'server' | 'bigServer' | 'autoscale' | 'search'
  | 'cache' | 'queue' | 'breaker' | 'router'
  | 'db' | 'replica' | 'storage' | 'payment';

/** What a request wants. `bot` is junk traffic: it costs capacity but never counts as a user. */
export type Kind = 'read' | 'write' | 'file' | 'search' | 'pay' | 'bot';
export const KINDS: Kind[] = ['read', 'write', 'file', 'search', 'pay', 'bot'];
export type Flow = Record<Kind, number>;

export interface NodeSpec {
  capacity: number; // requests/sec
  baseLatencyMs: number;
  cost: number;
  targets: NodeType[]; // types this node may connect to
}

export interface GraphNode {
  id: string;
  type: NodeType;
}

export interface Edge {
  from: string;
  to: string;
}

export interface Graph {
  nodes: GraphNode[];
  edges: Edge[];
}

export type Status = 'healthy' | 'hot' | 'overloaded' | 'down';

export interface Level {
  id: number;
  name: string;
  /** Real user requests per second, split according to `mix`. */
  rps: number;
  mix: Partial<Record<Kind, number>>;
  ticks: number;
  budget: number;
  latencyLimitMs: number;
  unlocked: NodeType[];
  maxCount?: Partial<Record<NodeType, number>>;
  /** Traffic grows to `factor` times between `from` and `to`, taking `ramp` ticks to get there. */
  spike?: { from: number; to: number; factor: number; ramp?: number; kinds?: Kind[] };
  bots?: { from: number; rps: number };
  /** From this tick to the end of the run, the first connected node of this kind stays down. */
  kill?: { at: number; type: 'server' | 'db' | 'lb' | 'payment' }[];
  /** The player may choose how the load balancer splits traffic. */
  chooseStrategy?: boolean;
  story: string;
  lesson: string;
  /** Title of the note that teaches this level. */
  topic: string;
  /** Where the game's model differs from real systems. */
  realWorld: string;
}

export interface TickResult {
  offered: number;
  succeeded: number;
  avgLatencyMs: number;
  queued: number;
  nodes: { id: string; util: number; status: Status }[];
}
