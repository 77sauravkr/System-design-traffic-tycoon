export interface Flow {
  title: string;
  story: string;
  /** In order. Each step depends on the one before, so only one order makes sense. */
  steps: string[];
}

export const FLOWS: Flow[] = [
  {
    title: 'Book a movie seat',
    story: 'Two people must never get the same seat.',
    steps: [
      'User → API: choose seat A7',
      'API → Database: lock seat A7 for 5 minutes',
      'API → User: seat held, please pay',
      'User → Payment service: pay',
      'Payment service → API: payment succeeded',
      'API → Database: mark seat A7 booked',
      'API → Queue: send the ticket',
      'Email worker → User: ticket email',
    ],
  },
  {
    title: 'Pay without charging twice',
    story: 'The app may retry, so every payment carries an idempotency key.',
    steps: [
      'App: create an idempotency key',
      'App → API: pay, with the key',
      'API → Database: save the key as pending',
      'API → Bank: charge the card',
      'Bank → API: charge succeeded',
      'API → Database: save the result under the key',
      'API → App: reply is lost on the network',
      'App → API: retry with the same key',
      'API → App: return the saved result, no new charge',
    ],
  },
  {
    title: 'Open a short link',
    story: 'The cache is empty for this code.',
    steps: [
      'Browser → Server: GET /abc123',
      'Server → Cache: look up abc123',
      'Cache → Server: miss',
      'Server → Database: read the long URL',
      'Database → Server: long URL',
      'Server → Cache: store it',
      'Server → Browser: 302 redirect',
      'Browser → Website: load the long URL',
    ],
  },
  {
    title: 'Log in, then call an API',
    story: 'Login with a signed access token.',
    steps: [
      'Browser → Auth server: email and password',
      'Auth server → Database: read the password hash',
      'Auth server: compare the password with the hash',
      'Auth server → Browser: signed access token',
      'Browser → API: request with the token',
      'API: check the signature and expiry',
      'API → Browser: the data',
    ],
  },
  {
    title: 'Upload a video',
    story: 'Large files should not pass through your API servers.',
    steps: [
      'App → API: I want to upload',
      'API → App: a pre-signed upload URL',
      'App → Object storage: upload the file in chunks',
      'Object storage → Queue: new file event',
      'Worker → Queue: take the job',
      'Worker: convert to several resolutions',
      'Worker → CDN storage: save the converted files',
      'Worker → Database: mark the video ready',
    ],
  },
  {
    title: 'Send a chat message',
    story: 'The other person is connected to a different chat server.',
    steps: [
      'Alice → Chat server 1: message over WebSocket',
      'Chat server 1 → Database: save the message',
      'Chat server 1 → Alice: sent ✓',
      'Chat server 1 → Session store: where is Bob?',
      'Session store → Chat server 1: server 2',
      'Chat server 1 → Chat server 2: forward the message',
      'Chat server 2 → Bob: deliver',
      'Bob → Chat server 2: delivered ✓✓',
    ],
  },
  {
    title: 'Place an order with a saga',
    story: 'Payment fails, so earlier steps must be undone.',
    steps: [
      'User → Order service: place order',
      'Order service: create order as pending',
      'Order service → Inventory: reserve the item',
      'Inventory → Order service: reserved',
      'Order service → Payment: charge',
      'Payment → Order service: card declined',
      'Order service → Inventory: release the item',
      'Order service: mark order cancelled',
      'Order service → User: payment failed',
    ],
  },
  {
    title: 'Circuit breaker trips and recovers',
    story: 'A dependency is failing.',
    steps: [
      'Calls to the dependency start to fail',
      'Failure count passes the limit',
      'Breaker opens',
      'New calls fail at once without reaching the dependency',
      'The wait time passes',
      'Breaker lets one test call through (half-open)',
      'The test call succeeds',
      'Breaker closes and traffic flows again',
    ],
  },
];
