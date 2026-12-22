/** Parts you can place on the design board. */
export const PARTS = {
  client: '📱 Client',
  cdn: '🌍 CDN',
  lb: '⚖️ Load balancer',
  gateway: '🚪 API gateway',
  service: '🧩 Service',
  websocket: '🔌 WebSocket / media server',
  cache: '⚡ Cache',
  sql: '🗄️ SQL DB',
  nosql: '📦 NoSQL / KV DB',
  storage: '🪣 Object storage',
  search: '🔎 Search / geo index',
  queue: '📨 Queue / stream',
  worker: '⚙️ Worker / scheduler',
};
export type Part = keyof typeof PARTS;

/** `db` is satisfied by either database. */
type Need = Part | 'db';

/** The parts a reasonable answer has, per case study note. */
export const EXPECTED: Record<string, Need[]> = {
  'URL Shortener': ['client', 'lb', 'service', 'cache', 'db'],
  Pastebin: ['client', 'service', 'db', 'storage', 'cdn'],
  'Distributed Rate Limiter': ['client', 'gateway', 'cache', 'service'],
  'Notification System': ['client', 'service', 'queue', 'worker', 'db'],
  'Chat (WhatsApp)': ['client', 'websocket', 'service', 'cache', 'db', 'queue'],
  'News Feed (Twitter/Facebook)': ['client', 'lb', 'service', 'queue', 'worker', 'cache', 'db'],
  Instagram: ['client', 'service', 'storage', 'cdn', 'worker', 'db'],
  'Video Streaming (YouTube/Netflix)': ['client', 'service', 'storage', 'queue', 'worker', 'cdn', 'db'],
  'Ride Hailing (Uber)': ['client', 'gateway', 'websocket', 'service', 'search', 'db', 'queue'],
  'Food Delivery': ['client', 'gateway', 'service', 'db', 'queue', 'cache'],
  'E-commerce (Flipkart/Amazon)': ['client', 'cdn', 'gateway', 'service', 'search', 'cache', 'db', 'queue'],
  'Ticket Booking (BookMyShow)': ['client', 'lb', 'service', 'cache', 'db', 'queue'],
  'Google Drive / Dropbox': ['client', 'service', 'storage', 'db', 'queue'],
  'Search Autocomplete': ['client', 'service', 'cache', 'worker', 'storage'],
  'Web Crawler': ['queue', 'worker', 'storage', 'db'],
  'Payment System': ['client', 'gateway', 'service', 'db', 'queue'],
  'Distributed Cache': ['client', 'service', 'cache'],
  'Music Streaming (Spotify)': ['client', 'cdn', 'storage', 'service', 'db', 'search'],
  'Google Docs (collaborative editing)': ['client', 'websocket', 'service', 'db', 'storage'],
  'Key-Value Store': ['client', 'service', 'nosql'],
  'Job Scheduler': ['client', 'service', 'db', 'worker', 'queue'],
  Leaderboard: ['client', 'service', 'cache', 'db'],
  'Nearby Places (Yelp, Maps)': ['client', 'lb', 'service', 'search', 'db', 'cache'],
  'Ad Click Aggregator': ['client', 'service', 'queue', 'worker', 'db', 'storage'],
  'Video Calling (Zoom)': ['client', 'websocket', 'service'],
  'Metrics and Logging System': ['service', 'queue', 'worker', 'db', 'search'],
};

const name = (need: Need) => (need === 'db' ? '🗄️ A database' : PARTS[need]);

/** Which expected parts are on the board, and which parts have no wire. */
export function checkBoard(title: string, nodes: { id: string; part: Part }[], edges: { source: string; target: string }[]) {
  const have = new Set(nodes.map((n) => n.part));
  const needs = EXPECTED[title] ?? [];
  const present = (need: Need) => (need === 'db' ? have.has('sql') || have.has('nosql') : have.has(need));
  const wired = new Set(edges.flatMap((e) => [e.source, e.target]));
  return {
    found: needs.filter(present).map(name),
    missing: needs.filter((n) => !present(n)).map(name),
    loose: nodes.filter((n) => !wired.has(n.id)).map((n) => PARTS[n.part]),
  };
}
