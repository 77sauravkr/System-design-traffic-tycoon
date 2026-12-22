import type { Kind, NodeSpec, NodeType } from './types';

export const SERVER_TYPES: NodeType[] = ['server', 'bigServer', 'autoscale'];

const ENTRY: NodeType[] = ['cdn', 'limiter', 'gateway', 'lb', ...SERVER_TYPES];
const BACKENDS: NodeType[] = ['cache', 'db', 'router', 'queue', 'storage', 'breaker', 'payment'];

export const SPECS: Record<NodeType, NodeSpec> = {
  client: { capacity: Infinity, baseLatencyMs: 0, cost: 0, targets: ENTRY },
  cdn: { capacity: 3000, baseLatencyMs: 5, cost: 40, targets: ['limiter', 'gateway', 'lb', ...SERVER_TYPES] },
  limiter: { capacity: 3000, baseLatencyMs: 1, cost: 25, targets: ['gateway', 'lb', ...SERVER_TYPES] },
  gateway: { capacity: 3000, baseLatencyMs: 2, cost: 20, targets: ['lb', 'search', ...SERVER_TYPES] },
  lb: { capacity: 1000, baseLatencyMs: 2, cost: 15, targets: SERVER_TYPES },
  server: { capacity: 100, baseLatencyMs: 20, cost: 20, targets: BACKENDS },
  bigServer: { capacity: 250, baseLatencyMs: 20, cost: 70, targets: BACKENDS },
  autoscale: { capacity: 100, baseLatencyMs: 20, cost: 90, targets: BACKENDS },
  search: { capacity: 300, baseLatencyMs: 25, cost: 45, targets: [] },
  cache: { capacity: 1000, baseLatencyMs: 2, cost: 30, targets: ['db', 'router'] },
  queue: { capacity: 2000, baseLatencyMs: 5, cost: 35, targets: ['db', 'router'] },
  breaker: { capacity: 3000, baseLatencyMs: 1, cost: 15, targets: ['payment'] },
  router: { capacity: 2000, baseLatencyMs: 2, cost: 20, targets: ['db'] },
  db: { capacity: 300, baseLatencyMs: 40, cost: 50, targets: ['replica'] },
  replica: { capacity: 300, baseLatencyMs: 40, cost: 40, targets: [] },
  storage: { capacity: 2000, baseLatencyMs: 30, cost: 20, targets: [] },
  payment: { capacity: 500, baseLatencyMs: 100, cost: 0, targets: [] },
};

/** Share of reads the cache answers by itself. */
export const CACHE_HIT_RATIO = 0.8;
/** Share of file requests the CDN answers by itself. */
export const CDN_HIT_RATIO = 0.9;
/** Share of bot traffic that slips past the rate limiter. */
export const BOT_LEAK = 0.05;
/** A search run by an ordinary server or database costs this many ordinary requests. */
export const SEARCH_WEIGHT = 3;
/** A server waiting on a dead payment API keeps only this share of its capacity. */
export const STUCK_SERVER_FACTOR = 0.25;
export const QUEUE_DRAIN = 150;
export const QUEUE_SIZE = 3000;
export const AUTOSCALE_STEP = 100;
export const AUTOSCALE_MAX = 600;

export function weightOf(kind: Kind, type: NodeType): number {
  return kind === 'search' && type !== 'search' && type !== 'gateway' && type !== 'client' ? SEARCH_WEIGHT : 1;
}
