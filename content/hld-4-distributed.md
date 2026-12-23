# HLD: Distributed Systems

## Message Queue
Separates producers from consumers and absorbs spikes. (Level 9)
- Delivery: at-most-once, at-least-once (common), "exactly-once" (through idempotency).
- **Dead letter queue**, visibility timeout, backpressure.
**The life of a message:** the producer sends it, the queue stores it, a worker takes it and it turns invisible for 30 seconds. The worker finishes and deletes it. If the worker dies, it becomes visible again and another takes it. After five tries it moves to the dead letter queue for a person to look at.
**What to watch:** not the length but the **age of the oldest message**. If it grows, add workers.
**Common mistake:** marking a message as done before the work is finished.
**Question:** Why send email through a queue?
**Answer:** Sending takes seconds and the mail server may be down. With a queue the user gets an answer at once, failures are retried in the background, and a sale with a million mails is worked off steadily.

## Pub/Sub and Kafka
One event, many consumers.
- Kafka: topic → partitions; order holds only inside a partition; in a consumer group each partition goes to one consumer.
- Messages stay on disk, so you can replay from an offset.
**Topic, partition, group:** topic `orders` has 6 partitions. The email group runs 2 workers, so each reads 3 partitions. The analytics group reads the same messages with its own position. A seventh worker in a group of 6 partitions would have nothing to do, so partitions limit your parallel work.
**Queue or log:** a queue deletes a message when it is done. Kafka keeps it for days; each group only remembers how far it has read.
**Common mistake:** too few partitions at the start. Adding some later changes which key goes where.
**Question:** How do you keep one user's events in order? (Partition key = userId.)

## Idempotency
If the same request arrives twice, it takes effect only once.
The client sends an `Idempotency-Key`; the server saves the key and result (unique constraint).
**In code:** `INSERT INTO requests(key, status) VALUES (?, 'started')`. If the key exists and is finished, return the saved answer. If it exists and is still running, answer 409. When done, save the answer in the same transaction as the work.
**Naturally idempotent:** "set status to PAID" and "delete order 5". **Not:** "add 100", "send an email". Turn them into the first kind: "add entry with id X" fails the second time.
**Question:** A UPI payment timed out. Should you retry?
**Answer:** Not blindly. The money may already have moved. Ask for the status with the same transaction id. If the bank does not know it, send it again with the **same** id, so that the bank itself can spot the repeat.

## Distributed Transactions
- **2PC:** prepare, then commit. If the coordinator hangs, everyone hangs.
- **Saga:** every step has an undo step (compensation). Orchestration or choreography.
- **Outbox pattern:** makes the DB write and the event send happen together.
**Why 2PC is rare between services:** all of them hold locks from "prepare" until "commit". One slow service blocks the rest, and if the coordinator dies in between, they wait without knowing the result.
**The outbox:** in one local transaction, save the order **and** a row in an `outbox` table. A small process reads that table and sends the events, again if needed. So an order never exists without its event, and the other way round.
**Question:** Order, payment and inventory are separate services; what if payment fails?
**Answer:** Use a saga: create the order as `PENDING`, reserve stock, then charge. The charge fails: release the stock and mark the order `CANCELLED`. Each step can be repeated safely, and the user sees a clear state instead of a half order.

## Consensus and Leader Election
Several nodes agree on one decision even if some die. **Raft**, Paxos; etcd, ZooKeeper.
A majority (quorum) is needed: with 5 nodes, 2 can fail.
**Split brain:** two leaders; prevented with quorum and fencing tokens.
**Raft in short:** followers expect a heartbeat. If none comes for a random 150 to 300 ms, one asks for votes with a higher term number. A majority makes it leader. Every write goes to the leader, which copies it and calls it committed once a majority has it. An old leader that returns sees the higher term and steps down.
**Where to use it:** for small, precious data such as who the leader is, configuration and locks. Not for every row; each write costs a round trip to a majority.
**Question:** Why use an odd number of nodes?
**Answer:** A majority of 4 is 3, so four nodes survive one failure, exactly like three nodes. The fourth costs money and adds nothing. Five survive two.

## Distributed Lock
Only one of many servers should do a job. Redis `SET key id NX PX ttl`, release only your own lock.
An old worker may still write after its TTL ends: stop it with a **fencing token**.
**How it goes wrong:** worker A takes the lock for 10 seconds and then freezes for 15 (a long garbage collection). The lock runs out, B takes it and writes. A wakes up, thinks it still has the lock and writes over B's work.
**The fencing token:** each new lock gets a higher number (A has 33, B has 34). The storage remembers the highest it has seen and refuses A's 33.
**Better still:** avoid the lock. A unique constraint or a conditional update often does the same job inside the database.
**Question:** A cron job runs on 3 servers. How do you run it only once?
**Answer:** Each server tries to take the lock `cron:2026-05-01` before running; only one gets it. Or insert a row with the job name and date as unique key: the first insert wins. Make the job safe to run twice anyway.

## Unique ID Generation
- Auto increment: tied to one database.
- **UUID:** easy; random v4 is bad for indexes, v7 is time-ordered.
- **Snowflake:** time + machine id + sequence, 64-bit.
**Snowflake, bit by bit:** 41 bits of milliseconds (about 69 years), 10 bits for the machine (1,024 machines) and 12 bits of counter (4,096 ids per millisecond on each machine). Ids sort by time and nobody needs to ask anyone.
**Watch the clock:** if it jumps back, wait until it has caught up, or two ids can be the same.
**Why random ids hurt:** a B+ tree likes new keys at the end. Random ones land everywhere, so pages split and memory fills. UUID v7 starts with the time and fixes this.
**Question:** How do you make order ids with a sharded DB?
**Answer:** Use Snowflake ids or UUID v7, made inside the app. If people must read the number, show a short order number made from a range per shard. The id can also carry the shard number, so you know where to look.

## Microservices vs Monolith
- **Monolith:** one deploy, simple; the right start for a small team.
- **Microservices:** deploy and scale separately, each owns its data; you pay with network failures, tracing and consistency work.
**What a function call turns into:** a network call with a timeout, retries, a version, a log line and a chance to fail. Do that only where it buys something: teams that block each other, or one part that needs a very different scale.
**The middle way:** a modular monolith. One deploy, but clear modules that talk only through interfaces and own their tables. It can be split later along those lines.
**Warning sign:** a "distributed monolith", where three services must always be released together.
**Question:** When and how would you break up a monolith? (Strangler fig.)
**Answer:** When teams wait for each other's releases or one part needs its own scale. Put a gateway in front, take out one module with few ties (such as notifications), send its traffic to the new service, and delete the old code. Then take the next one.

## Service Discovery
Service IPs keep changing. A registry (Consul, etcd, Kubernetes DNS) + health checks.
Client-side or server-side discovery. A **service mesh** adds retries, mTLS and metrics.
**What happens at start:** the new copy tells the registry "payments, 10.0.3.7:8080" and repeats it every 10 seconds. A caller asks for `payments`, gets a list and picks one. When a copy dies its entry expires.
**The easy version today:** in Kubernetes you call `http://payments` and the platform does all this for you.
**Careful:** the registry must be very reliable. Clients should keep the last known list in case it is down.
**Question:** What is wrong with hardcoded IPs?
**Answer:** Machines are replaced, scaled and moved all the time, so a fixed address points to nothing or, worse, to another service. You also cannot spread the load or skip a sick copy. A name that is looked up solves all three.

## Circuit Breaker and Fail fast
(Level 11) **Closed** (normal) → failures rise → **Open** (fail immediately) → after a while **Half-open** (a few test calls). Build it in Code Lab.
**Why it matters:** the recommendation service hangs. Every product page waits 30 seconds for it, all threads are busy, and now the whole shop is down because of a small extra. With a breaker, after 50% failures in 10 seconds the calls stop at once and the page shows without that box.
**Settings to choose:** how many failures in which time, how long to stay open (for example 30 seconds), and how many test calls in half-open.
**Question:** What would you show as a fallback?
**Answer:** Something useful and honest: the last good data from cache, bestsellers instead of personal tips, or simply no box. For a payment there is no fallback: say clearly that it did not go through.

## Real-time: WebSocket, SSE, Polling
- **Short polling:** ask again and again. **Long polling:** hold the request until there is an answer.
- **SSE:** server to client, one way. **WebSocket:** both ways.
- Millions of connections: connection servers + a pub/sub backplane.
**What each costs:** a million users polling every 5 seconds are 200,000 requests a second, nearly all with the answer "nothing new". A million WebSockets are a million open connections, about 10 to 20 GB of memory, and traffic only when something happens.
**The backplane:** Asha is connected to server 1, Ravi to server 7. Server 1 publishes the message to Redis or Kafka, and server 7 hears it and passes it on.
**Do not forget:** reconnecting with a random delay, and asking for what was missed since the last id.
**Question:** What would you use for chat, live scores and notifications?
**Answer:** Chat: WebSocket, both sides talk. Live scores: SSE, the server talks and it reconnects by itself, or polling every 10 seconds through a CDN when millions watch. Notifications: push when the app is closed, SSE or WebSocket when it is open.

## Batch vs Stream Processing
- **Batch:** hours or days of data at once (Spark).
- **Stream:** processed as it arrives (Flink, Kafka Streams); windows and late events.
**Windows in a stream:** tumbling (12:00 to 12:05, then 12:05 to 12:10), sliding (the last 5 minutes, updated every 10 seconds), session (until the user is quiet for 30 minutes).
**Event time or arrival time:** a phone in a tunnel sends its 12:03 event at 12:20. Count it for 12:03. A watermark says how long you wait before closing a window.
**Which to choose:** if a person looks at the result tomorrow, batch is simpler and cheaper.
**Question:** How would you build "trending hashtags"?
**Answer:** Send every hashtag to a stream, split by tag. Count in a sliding hour with a Count-Min Sketch and keep a top 100. "Trending" means rising: compare with the usual count for that tag, or the same popular words would win every day.

## Heartbeats and Gossip
- **Heartbeat:** each node says "I am alive" every few seconds; miss several and it is marked dead. Too short a timeout gives false alarms, too long reacts slowly.
- **Gossip:** each node tells a few random nodes what it knows; news spreads to the whole cluster with no central monitor (Cassandra, Consul).
**Choosing the time:** heartbeat every second, dead after 5 missed. A network hiccup of 2 seconds is then forgiven, and a real failure is noticed in 5. Smarter detectors learn the normal rhythm and give a level of suspicion instead of yes or no.
**Why gossip scales:** each round, every node that knows tells a few others, so the number who know grows like 1, 3, 9, 27. In 1,000 nodes everybody has heard within about 10 rounds, and no node does more than a few messages.
**Question:** How do you tell a dead node from a slow network? (You cannot be certain; use quorum and fencing.)

## Vector Clocks
Machine clocks disagree, so timestamps cannot say which write came first.
- A **Lamport clock** gives an order that respects cause and effect.
- A **vector clock** keeps one counter per node and can also say two writes were **concurrent** (a conflict).
- Conflicts are resolved by the app, by CRDTs, or by last-write-wins (which silently loses data).
**An example:** nodes A and B. A writes: `{A:1}`. B sees it and writes: `{A:1, B:1}`. That is newer, because every number is at least as large. Meanwhile A writes again without having seen B: `{A:2}`. Now neither is larger in all places, so the two writes are a conflict and both are kept.
**The cost:** the clock grows with the number of writers, so old entries are cut off.
**Question:** Two phones edit the same note offline. What do you do?
**Answer:** The clocks show that neither edit knew about the other. Keep both and merge: with a CRDT letter by letter, or save a "conflict copy" and let the person choose. Last-write-wins would silently throw one of the notes away.

## Merkle Trees
A tree of hashes: each parent is the hash of its children.
Two copies compare root hashes; if they differ, walk down only the branches that differ. Used in replica repair (Cassandra, DynamoDB), Git and blockchains.
**How little is sent:** a million files give a tree 20 levels deep. If one file differs, you compare the root, then two hashes on each level: about 40 hashes instead of a million.
**In Git:** a commit points to the hash of the main folder, which holds the hashes of its files and folders. Change one file and every hash above it changes, so the same hash means the same content.
**Question:** How do you find which of 1 million files differ between two servers, cheaply?
**Answer:** Build a Merkle tree on both servers. Compare the roots: equal means finished. If not, go down only where the hashes differ. You reach the changed files after a few dozen comparisons, and copy just those.

## Backpressure
When a consumer is slower than the producer, something must give.
- Slow the producer (bounded queue that blocks, TCP flow control).
- Reject early (429) or drop the least important work (**load shedding**).
- An unbounded queue only hides the problem until memory runs out.
**A waiting line cannot save you:** 1,000 jobs come in per second and 800 are done. After an hour 720,000 are waiting and each new one waits 15 minutes. By then the user has gone, and the work is wasted. A short, bounded queue that says "no" early is kinder.
**Load shedding in order:** drop analytics first, then recommendations, never checkout. Add a priority to each request so the system can choose.
**Question:** Your queue keeps growing. What are your options?
**Answer:** Add workers, if the thing behind them can take it. Make each job cheaper with batches. Slow down or refuse the producer. Drop old or unimportant work. A bigger queue only gives you time to do one of these.

## Saga Pattern
A long transaction across services, done as a chain of local ones; if a step fails, run **compensations** in reverse.
Order created → payment charged → stock reserved fails → refund payment → cancel order.
- **Orchestration:** one coordinator tells each service what to do. **Choreography:** services react to each other's events.
- There is no isolation: others can see half-done state, so use statuses like `PENDING`.
**Order the steps wisely:** do what is easy to undo first (reserve stock) and what is hard to undo last (charge the card, send the email).
**Save the progress:** the orchestrator writes "step 2 done" to its database before step 3, so after a crash it goes on from there.
**Which style:** choreography for two or three steps. Beyond that nobody can see the whole flow any more, and an orchestrator is easier to follow and repair.
**Question:** What if the compensation itself fails? (Retry until it works; make it idempotent.)

## CQRS
**Command Query Responsibility Segregation:** writes and reads use separate models, often separate stores.
`Commands → write DB → events → read model (denormalised) ← Queries`
- Good when reads and writes differ a lot in load or shape.
- Cost: the read model lags (eventual consistency) and there is more to run.
**A small start:** you do not need two databases. One table for writing and a view or a cached list for reading is already CQRS. Go further only when reads need a very different shape, such as a search index.
**An example:** the order service writes normal tables. Events build a "my orders" document per user, with names and pictures already inside. Opening the page is one key lookup.
**Question:** A user saves and does not see the change. Why, and what would you do?
**Answer:** The read model has not received the event yet. Show the change from the answer of the save itself, read this user's data from the write side for a few seconds, or wait until the read model has reached that version.

## Event Sourcing
Store every change as an event; the current state is a replay of them. A bank ledger works this way.
`Deposited 100, Withdrew 30 → balance 70`
- Full history and audit; new read models can be built from old events.
- Snapshots keep replay fast. Events are never edited, so their format needs versioning.
**A bank account:** `Opened`, `Deposited 100`, `Withdrew 30`. To know the balance, add them up. To know it on 3 March, add up to that day. To fix a mistake, add a correcting event.
**What gets harder:** a simple question like "all accounts above 1,000" needs a read model. Deleting a person's data conflicts with "never change events"; a common trick is to encrypt their data with a key per person and throw the key away.
**Use it** for ledgers, orders and audits, not for every settings page.
**Question:** How is event sourcing different from CDC?
**Answer:** With event sourcing the events are the truth and you write them on purpose ("AddressChanged because the customer moved"). With CDC the table is the truth and events are a by-product ("row 5 changed").
