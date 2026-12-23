import { MORE } from './quiz-more';

export interface Question {
  /** Only for generated questions; others are known by their text. */
  id?: string;
  topic: string;
  q: string;
  /** Shown under the question, in a code block. */
  code?: string;
  /** The first option is the right one; the screen shuffles them. */
  options: string[];
  why: string;
}

const make = (topic: string, rows: [string, string[], string][]): Question[] =>
  rows.map(([q, options, why]) => ({ topic, q, options, why }));

export const QUESTIONS: Question[] = [
  ...MORE.flatMap(([topic, rows]) => make(topic, rows)),
  ...make('HLD basics', [
    ['Which number best describes what most users feel on a slow day?', ['p99 latency', 'Average latency', 'Total requests per day', 'CPU count'], 'Averages hide the slow tail; percentiles show it.'],
    ['Adding more machines of the same size is called?', ['Horizontal scaling', 'Vertical scaling', 'Sharding only', 'Caching'], 'Vertical means a bigger machine; horizontal means more machines.'],
    ['1 million requests a day is roughly how many per second on average?', ['12', '120', '1,200', '12,000'], 'A day has 86,400 seconds; 1,000,000 / 86,400 is about 11.6.'],
    ['Which protocol trades guaranteed delivery for low delay?', ['UDP', 'TCP', 'HTTPS', 'SMTP'], 'UDP does not retransmit, so calls and games use it.'],
    ['A service is 99.9% available. Allowed downtime in a month is about?', ['43 minutes', '4 minutes', '7 hours', '1 day'], '0.1% of 30 days is 43.2 minutes.'],
  ]),
  ...make('Traffic', [
    ['What should a stateless web server do with user sessions?', ['Keep them in a shared store', 'Keep them in its own memory', 'Write them to local disk', 'Ask the client to retry'], 'Any server can then handle any request.'],
    ['Which caching pattern reads the database only on a cache miss and then fills the cache?', ['Cache-aside', 'Write-behind', 'Write-through', 'Refresh-ahead'], 'The application manages both the cache and the database.'],
    ['What is a CDN best for?', ['Serving static files close to users', 'Running transactions', 'Ordering messages', 'Electing a leader'], 'Edge servers cut distance and load on the origin.'],
    ['Which rate limiter allows short bursts but limits the average?', ['Token bucket', 'Fixed counter per day', 'Round robin', 'Circuit breaker'], 'Saved tokens can be spent at once.'],
    ['Many requests miss an expired hot key together. This is a?', ['Cache stampede', 'Split brain', 'Deadlock', 'Hot shard rebalance'], 'Use a lock per key or refresh before expiry.'],
  ]),
  ...make('Data', [
    ['With N = 3 replicas, which settings guarantee a read sees the latest write?', ['W = 2, R = 2', 'W = 1, R = 1', 'W = 1, R = 2', 'W = 2, R = 1'], 'W + R must be greater than N.'],
    ['What does an index cost?', ['Slower writes and more space', 'Slower reads', 'Lost transactions', 'Nothing'], 'Every write must update the index too.'],
    ['Why use consistent hashing?', ['Adding a node moves only a few keys', 'It encrypts keys', 'It removes hot keys', 'It gives strong consistency'], 'Plain modulo moves almost every key when N changes.'],
    ['A Bloom filter can wrongly say?', ['That an item is present', 'That an item is absent', 'The exact count', 'Nothing is ever wrong'], 'It has false positives but no false negatives.'],
    ['During a network partition a CP system will?', ['Reject some requests to stay consistent', 'Serve stale data', 'Ignore the partition', 'Delete replicas'], 'CAP: under partition choose consistency or availability.'],
  ]),
  ...make('Distributed systems', [
    ['A queue delivers at least once. Consumers must be?', ['Idempotent', 'Single threaded', 'Synchronous', 'Stateless only'], 'The same message can arrive twice.'],
    ['How does a saga undo a half-finished transaction?', ['Compensating actions', 'A global lock', 'Deleting the database', 'Two-phase commit'], 'Each step has an action that reverses its effect.'],
    ['Why should a distributed lock have an expiry?', ['A crashed holder must not keep it forever', 'To make it faster', 'To save memory only', 'To allow two owners'], 'Add a fencing token to stop a late holder.'],
    ['What does a circuit breaker do when a dependency keeps failing?', ['Fails fast without calling it', 'Retries forever', 'Restarts it', 'Adds replicas'], 'It gives the dependency time to recover.'],
    ['In CQRS, the read model is usually?', ['A little behind the write model', 'Always identical at once', 'The only copy', 'Never updated'], 'It is updated from events.'],
    ['Event sourcing stores?', ['Every change as an event', 'Only the latest state', 'Only errors', 'Only snapshots'], 'State is rebuilt by replaying events.'],
  ]),
  ...make('Production', [
    ['Which deployment sends a small share of users to the new version first?', ['Canary', 'Recreate', 'Big bang', 'Cold standby'], 'Problems show up while few users are affected.'],
    ['RPO describes?', ['How much data you can afford to lose', 'How fast you must recover', 'Requests per second', 'Retry count'], 'RTO is the time to recover.'],
    ['How should passwords be stored?', ['Salted slow hash', 'Plain text', 'Base64', 'Reversible encryption'], 'bcrypt, scrypt or Argon2 make guessing slow.'],
    ['Which is not one of the usual three signals of observability?', ['Migrations', 'Logs', 'Metrics', 'Traces'], 'Logs, metrics and traces.'],
  ]),
  ...make('OOP and SOLID', [
    ['A class changes for two unrelated reasons. Which principle is broken?', ['Single Responsibility', 'Liskov Substitution', 'Interface Segregation', 'Dependency Inversion'], 'One class, one reason to change.'],
    ['Square extends Rectangle and breaks code that sets width and height separately. Which principle?', ['Liskov Substitution', 'Open/Closed', 'DRY', 'YAGNI'], 'A subtype must work wherever the base type does.'],
    ['Depending on an interface instead of a concrete class is?', ['Dependency Inversion', 'Encapsulation only', 'Composition', 'Overloading'], 'High-level code should not depend on details.'],
    ['An Engine that cannot exist outside its Car is an example of?', ['Composition', 'Aggregation', 'Association', 'Realization'], 'In composition the part shares the life of the whole.'],
    ['Low coupling and high what make a good design?', ['Cohesion', 'Inheritance depth', 'Line count', 'Static state'], 'Keep related things together.'],
  ]),
  ...make('Design patterns', [
    ['Swap a payment algorithm at run time. Which pattern?', ['Strategy', 'Singleton', 'Flyweight', 'Memento'], 'Each algorithm sits behind the same interface.'],
    ['Notify many objects when one changes. Which pattern?', ['Observer', 'Adapter', 'Builder', 'Proxy'], 'Subscribers register with the subject.'],
    ['Add milk and sugar to a coffee object without new subclasses. Which pattern?', ['Decorator', 'Facade', 'Bridge', 'Iterator'], 'Wrappers add behaviour and keep the interface.'],
    ['Make an old library fit your interface. Which pattern?', ['Adapter', 'Mediator', 'Composite', 'Visitor'], 'It translates one interface into another.'],
    ['Undo and redo of actions is usually built with?', ['Command', 'Factory', 'Singleton', 'Flyweight'], 'Each action is an object that can be reversed.'],
    ['A vending machine behaves differently after money is inserted. Which pattern?', ['State', 'Prototype', 'Template Method', 'Proxy'], 'Each state is its own object.'],
  ]),
  ...make('Concurrency', [
    ['Two threads each hold a lock the other wants. This is?', ['Deadlock', 'Starvation', 'A race condition', 'Livelock'], 'Taking locks in one fixed order prevents it.'],
    ['Optimistic locking works by?', ['Checking a version when saving', 'Locking before reading', 'Running one thread only', 'Ignoring conflicts'], 'Good when conflicts are rare.'],
    ['Why use a thread pool?', ['Reuse threads and limit how many run', 'Make every task synchronous', 'Remove the need for locks', 'Guarantee ordering'], 'Creating threads is costly and unbounded threads crash servers.'],
    ['In producer consumer, a full bounded queue should?', ['Make producers wait', 'Drop the consumer', 'Grow forever', 'Restart the app'], 'That is backpressure.'],
  ]),
];
