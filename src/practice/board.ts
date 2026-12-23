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
  llm: '🤖 AI model',
};
export type Part = keyof typeof PARTS;

/** `db` is satisfied by either database. */
type Need = Part | 'db';
type Wire = [Need, Need];

const wires = (text: string) => text.split(' ').map((w) => w.split('-') as Wire);

/** One reasonable way to wire each case study note. The parts in it are the parts we expect. */
export const MODEL: Record<string, Wire[]> = {
  'URL Shortener': wires('client-lb lb-service service-cache service-db'),
  Pastebin: wires('client-service client-cdn cdn-storage service-db service-storage'),
  'Distributed Rate Limiter': wires('client-gateway gateway-cache gateway-service'),
  'Notification System': wires('client-service service-db service-queue queue-worker worker-db'),
  'Chat (WhatsApp)': wires('client-websocket websocket-service websocket-cache service-db service-queue queue-websocket'),
  'News Feed (Twitter/Facebook)': wires('client-lb lb-service service-db service-queue queue-worker worker-cache service-cache'),
  Instagram: wires('client-service client-storage client-cdn cdn-storage storage-worker service-db worker-db'),
  'Video Streaming (YouTube/Netflix)': wires('client-service client-storage service-db service-queue queue-worker worker-storage client-cdn cdn-storage'),
  'Ride Hailing (Uber)': wires('client-gateway gateway-service client-websocket websocket-service service-search service-db service-queue queue-worker worker-db'),
  'Food Delivery': wires('client-gateway gateway-service service-cache service-db service-queue queue-worker worker-db'),
  'E-commerce (Flipkart/Amazon)': wires('client-cdn client-gateway gateway-service service-search service-cache service-db service-queue queue-worker worker-db'),
  'Ticket Booking (BookMyShow)': wires('client-lb lb-service service-cache service-db service-queue queue-worker worker-db'),
  'Google Drive / Dropbox': wires('client-service client-storage service-db service-queue queue-worker worker-storage'),
  'Search Autocomplete': wires('client-service service-cache worker-storage storage-service'),
  'Web Crawler': wires('queue-worker worker-storage worker-db'),
  'Payment System': wires('client-gateway gateway-service service-db service-queue queue-worker worker-db'),
  'Distributed Cache': wires('client-service service-cache'),
  'Music Streaming (Spotify)': wires('client-cdn cdn-storage client-service service-db service-search'),
  'Google Docs (collaborative editing)': wires('client-websocket websocket-service service-db service-storage'),
  'Key-Value Store': wires('client-service service-nosql'),
  'Job Scheduler': wires('client-service service-db service-queue queue-worker worker-db'),
  Leaderboard: wires('client-service service-cache service-db'),
  'Nearby Places (Yelp, Maps)': wires('client-lb lb-service service-search service-cache service-db'),
  'Ad Click Aggregator': wires('client-service service-queue queue-worker worker-db worker-storage'),
  'Video Calling (Zoom)': wires('client-websocket client-service service-websocket'),
  'Metrics and Logging System': wires('service-queue queue-worker worker-db worker-search'),
  'AI Chat Assistant (RAG)': wires('client-gateway gateway-service service-db service-search service-llm storage-queue queue-worker worker-search worker-llm'),
};

/** The parts a reasonable answer has, per case study note. */
export const EXPECTED: Record<string, Need[]> = Object.fromEntries(
  Object.entries(MODEL).map(([title, list]) => [title, [...new Set(list.flat())]]),
);

const DATA: Part[] = ['cache', 'sql', 'nosql', 'search', 'queue', 'worker', 'llm'];
/** Two parts that should not be wired to each other, and why. The first match counts. */
const FORBIDDEN: { from: Part[]; to: Part[]; why: string }[] = [
  { from: ['client'], to: DATA, why: 'Anyone can take a client apart. Put a service between them that checks who is asking.' },
  { from: ['cdn'], to: DATA, why: 'A CDN fetches files over HTTP, so it stands in front of object storage or a service.' },
  { from: ['lb'], to: DATA, why: 'A load balancer only passes requests on to servers. A service behind it uses the data.' },
  { from: ['gateway'], to: ['sql', 'nosql', 'search', 'queue', 'worker', 'llm'], why: 'A gateway checks and routes. Business data belongs behind a service.' },
  { from: ['cache', 'sql', 'nosql', 'search', 'storage'], to: ['cache', 'sql', 'nosql', 'search', 'llm'], why: 'Data does not move by itself. A service, a worker or a change stream copies it.' },
  { from: ['cache'], to: ['storage', 'queue'], why: 'A cache does not send anything on. The service or worker does that.' },
];

/** Why the model answer has this wire. */
const WHY: Record<string, string> = {
  'client-lb': 'users reach the servers through one address',
  'client-gateway': 'login, limits and routing happen before your services',
  'client-service': 'the client needs an API to talk to',
  'client-cdn': 'files come from a server close to the user',
  'client-storage': 'big uploads go straight to storage with a signed URL',
  'client-websocket': 'news must reach the user without asking for it',
  'lb-service': 'the load balancer needs servers behind it',
  'gateway-service': 'the gateway needs a service to pass requests to',
  'gateway-cache': 'all gateways must share the same counters',
  'cdn-storage': 'the CDN fetches a file from here when it does not have it',
  'service-cache': 'hot data is read from memory first',
  'service-db': 'something has to be the lasting truth',
  'service-nosql': 'the nodes store the data on disk',
  'service-storage': 'large content is kept outside the database',
  'service-search': 'this question is too slow for a normal table',
  'service-queue': 'slow work happens after the answer has been sent',
  'service-llm': 'the found text and the question go to the model',
  'service-websocket': 'the service tells the connection server what to send',
  'websocket-service': 'messages are checked and stored by a normal service',
  'websocket-cache': 'you must find out which server a user is connected to',
  'queue-worker': 'somebody has to do the queued work',
  'queue-websocket': 'a message reaches the server that holds the other user',
  'worker-db': 'the result has to be saved',
  'worker-cache': 'prepared results are put where reads are fast',
  'worker-storage': 'results or raw data are kept as files',
  'worker-search': 'the index is filled in the background',
  'worker-llm': 'documents are turned into vectors here',
  'storage-service': 'the finished file is loaded when the service starts',
  'storage-worker': 'an upload starts the work',
  'storage-queue': 'an upload starts the work',
};

const name = (need: Need) => (need === 'db' ? '🗄️ A database' : PARTS[need]);
const fits = (need: Need, part: Part) => (need === 'db' ? part === 'sql' || part === 'nosql' : need === part);
/** Parts a request only passes through, so A → load balancer → B counts as A → B. */
const PASS: Part[] = ['lb', 'gateway', 'cdn'];

export interface Report {
  found: string[];
  missing: string[];
  loose: string[];
  /** Wires that are wrong, or parts that cannot work as they are wired. */
  problems: string[];
  /** Wires of the model answer that are not on the board. */
  hints: string[];
}

export const modelText = (title: string) => (MODEL[title] ?? []).map(([a, b]) => `${name(a)} → ${name(b)}: ${WHY[`${a}-${b}`]}`);

/** Compares a drawing with the case study: the parts, and how they are wired. Arrow direction does not matter. */
export function checkBoard(title: string, nodes: { id: string; part: Part }[], edges: { source: string; target: string }[]): Report {
  const needs = EXPECTED[title] ?? [];
  const partOf = new Map(nodes.map((n) => [n.id, n.part]));
  const next = new Map<string, Set<string>>(nodes.map((n) => [n.id, new Set()]));
  for (const { source, target } of edges) {
    if (source === target || !partOf.has(source) || !partOf.has(target)) continue;
    next.get(source)!.add(target);
    next.get(target)!.add(source);
  }
  const present = (need: Need) => nodes.some((n) => fits(need, n.part));

  const problems = new Set<string>();
  const pairs = new Set<string>();
  for (const [id, others] of next)
    for (const other of others) {
      const a = partOf.get(id)!;
      const b = partOf.get(other)!;
      if (pairs.has(`${b}-${a}`)) continue;
      pairs.add(`${a}-${b}`);
      const rule = FORBIDDEN.find((r) => (r.from.includes(a) && r.to.includes(b)) || (r.from.includes(b) && r.to.includes(a)));
      if (rule) problems.add(`${PARTS[a]} ↔ ${PARTS[b]}: ${rule.why}`);
    }

  // In a crawler the same workers fill and empty the queue, so there one wire is right.
  const queueNeedsTwo = (MODEL[title] ?? []).filter((w) => w.includes('queue')).length !== 1;
  for (const n of nodes) {
    const around = [...next.get(n.id)!].map((id) => partOf.get(id)!);
    if (n.part === 'queue' && around.length === 1 && queueNeedsTwo)
      problems.add(`${PARTS.queue} has only one wire. It needs someone who puts messages in and someone who takes them out.`);
    if ((n.part === 'lb' || n.part === 'gateway') && around.length > 0 && !around.some((p) => ['service', 'websocket', 'gateway', 'lb'].includes(p)))
      problems.add(`${PARTS[n.part]} has no service behind it.`);
  }

  // Everything must hang together: walk from the client, or from the first part when the design has none.
  const start = nodes.find((n) => n.part === 'client') ?? nodes.find((n) => next.get(n.id)!.size > 0);
  const seen = new Set<string>(start ? [start.id] : []);
  for (const id of seen) for (const other of next.get(id)!) seen.add(other);
  const apart = nodes.filter((n) => next.get(n.id)!.size > 0 && !seen.has(n.id)).map((n) => PARTS[n.part]);
  // A client that has no wire yet is reported as loose; do not also call everything else unreachable.
  if (apart.length && start && next.get(start.id)!.size > 0) problems.add(`Not connected to the rest: ${[...new Set(apart)].join(', ')}.`);

  const linked = (from: Need, to: Need) =>
    nodes
      .filter((n) => fits(from, n.part))
      .some((n) => {
        const visited = new Set([n.id]);
        for (const id of visited)
          for (const other of next.get(id)!) {
            const part = partOf.get(other)!;
            if (fits(to, part)) return true;
            if (PASS.includes(part)) visited.add(other);
          }
        return false;
      });
  const hints = (MODEL[title] ?? [])
    .filter(([a, b]) => present(a) && present(b) && !linked(a, b))
    .map(([a, b]) => `${name(a)} → ${name(b)}: ${WHY[`${a}-${b}`]}`);

  return {
    found: needs.filter(present).map(name),
    missing: needs.filter((n) => !present(n)).map(name),
    loose: nodes.filter((n) => next.get(n.id)!.size === 0).map((n) => PARTS[n.part]),
    problems: [...problems],
    hints,
  };
}
