import { SERVER_TYPES, SPECS } from './specs';
import type { Graph, Level, NodeType } from './types';

/** Children in the same slot do the same job, so a node may only have one of them. */
const SLOTS: NodeType[][] = [['cache', 'db', 'router'], ['queue'], ['storage'], ['breaker', 'payment']];

export function canConnect(graph: Graph, from: string, to: string): boolean {
  const source = graph.nodes.find((n) => n.id === from);
  const target = graph.nodes.find((n) => n.id === to);
  if (!source || !target || !SPECS[source.type].targets.includes(target.type)) return false;
  if (graph.edges.some((e) => e.from === from && e.to === to)) return false;
  const current = graph.edges
    .filter((e) => e.from === from)
    .map((e) => graph.nodes.find((n) => n.id === e.to)!.type);
  if (current.length === 0) return true;

  if (SERVER_TYPES.includes(source.type)) {
    const slot = SLOTS.find((s) => s.includes(target.type))!;
    return !current.some((t) => slot.includes(t));
  }
  // Two load balancers behind DNS remove the single point of failure.
  if (source.type === 'client') return target.type === 'lb' && current.length < 2 && current[0] === 'lb';
  return ['gateway', 'lb', 'router', 'db'].includes(source.type);
}

export function canAdd(graph: Graph, level: Level, type: NodeType): boolean {
  if (!level.unlocked.includes(type)) return false;
  const limit = level.maxCount?.[type] ?? (type === 'db' ? 1 : Infinity);
  return graph.nodes.filter((n) => n.type === type).length < limit;
}

export function buildCost(graph: Graph): number {
  return graph.nodes.reduce((sum, n) => sum + SPECS[n.type].cost, 0);
}

export interface Verdict {
  won: boolean;
  successRate: number;
  avgLatencyMs: number;
  cost: number;
}

export const MIN_SUCCESS_RATE = 0.99;

export function judge(level: Level, graph: Graph, results: { offered: number; succeeded: number; avgLatencyMs: number }[]): Verdict {
  let offered = 0;
  let succeeded = 0;
  let latencySum = 0;
  for (const r of results) {
    offered += r.offered;
    succeeded += r.succeeded;
    latencySum += r.succeeded * r.avgLatencyMs;
  }
  const successRate = offered > 0 ? succeeded / offered : 0;
  const avgLatencyMs = succeeded > 0 ? latencySum / succeeded : 0;
  const cost = buildCost(graph);
  // Tolerance keeps float rounding from failing a run that sits exactly on a limit.
  const won =
    succeeded > 0 &&
    successRate >= MIN_SUCCESS_RATE - 1e-9 &&
    avgLatencyMs <= level.latencyLimitMs + 1e-9 &&
    cost <= level.budget;
  return { won, successRate, avgLatencyMs, cost };
}
