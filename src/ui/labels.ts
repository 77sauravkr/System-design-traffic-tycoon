import type { NodeType, Status } from '../engine/types';

/** `column` places a part on the canvas when it is added by click. */
export const LABELS: Record<NodeType, { name: string; icon: string; column: number; note: string }> = {
  client: { name: 'Users', icon: '👥', column: 0, note: 'traffic starts here' },
  cdn: { name: 'CDN', icon: '🌍', column: 1, note: 'files near users' },
  limiter: { name: 'Rate Limiter', icon: '🚧', column: 2, note: 'stop bots' },
  gateway: { name: 'API Gateway', icon: '🚪', column: 3, note: 'routes to services' },
  lb: { name: 'Load Balancer', icon: '🔀', column: 4, note: 'splits traffic' },
  server: { name: 'Server', icon: '🖥️', column: 5, note: 'runs the app' },
  bigServer: { name: 'Big Server', icon: '🏢', column: 5, note: 'vertical scaling' },
  autoscale: { name: 'Auto Scaling Group', icon: '📈', column: 5, note: '100 to 600 rps on its own' },
  search: { name: 'Search Service', icon: '🔎', column: 5, note: 'search only' },
  cache: { name: 'Cache', icon: '⚡', column: 6, note: 'serves 80% of reads' },
  queue: { name: 'Queue + Workers', icon: '📬', column: 6, note: 'writes later' },
  breaker: { name: 'Circuit Breaker', icon: '🔌', column: 6, note: 'fail-fast' },
  storage: { name: 'Object Storage', icon: '🪣', column: 6, note: 'files' },
  router: { name: 'Shard Router', icon: '🧭', column: 7, note: 'shard by key' },
  db: { name: 'Database', icon: '🗄️', column: 8, note: 'primary' },
  payment: { name: 'Payment API', icon: '💳', column: 8, note: 'external service' },
  replica: { name: 'Read Replica', icon: '📋', column: 9, note: 'copy of database' },
};

export const STATUS_LABELS: Record<Status, string> = {
  healthy: 'ok',
  hot: 'hot',
  overloaded: 'overload',
  down: 'DOWN',
};
