# HLD: Distributed Systems

## Message Queue
Separates producers from consumers and absorbs spikes. (Level 9)
- Delivery: at-most-once, at-least-once (common), "exactly-once" (through idempotency).
- **Dead letter queue**, visibility timeout, backpressure.
**Question:** Why send email through a queue?

## Pub/Sub and Kafka
One event, many consumers.
- Kafka: topic → partitions; order holds only inside a partition; in a consumer group each partition goes to one consumer.
- Messages stay on disk, so you can replay from an offset.
**Question:** How do you keep one user's events in order? (Partition key = userId.)

## Idempotency
If the same request arrives twice, it takes effect only once.
The client sends an `Idempotency-Key`; the server saves the key and result (unique constraint).
**Question:** A UPI payment timed out. Should you retry?

## Distributed Transactions
- **2PC:** prepare, then commit. If the coordinator hangs, everyone hangs.
- **Saga:** every step has an undo step (compensation). Orchestration or choreography.
- **Outbox pattern:** makes the DB write and the event send happen together.
**Question:** Order, payment and inventory are separate services; what if payment fails?

## Consensus and Leader Election
Several nodes agree on one decision even if some die. **Raft**, Paxos; etcd, ZooKeeper.
A majority (quorum) is needed: with 5 nodes, 2 can fail.
**Split brain:** two leaders; prevented with quorum and fencing tokens.
**Question:** Why use an odd number of nodes?

## Distributed Lock
Only one of many servers should do a job. Redis `SET key id NX PX ttl`, release only your own lock.
An old worker may still write after its TTL ends: stop it with a **fencing token**.
**Question:** A cron job runs on 3 servers. How do you run it only once?

## Unique ID Generation
- Auto increment: tied to one database.
- **UUID:** easy; random v4 is bad for indexes, v7 is time-ordered.
- **Snowflake:** time + machine id + sequence, 64-bit.
**Question:** How do you make order ids with a sharded DB?

## Microservices vs Monolith
- **Monolith:** one deploy, simple; the right start for a small team.
- **Microservices:** deploy and scale separately, each owns its data; you pay with network failures, tracing and consistency work.
**Question:** When and how would you break up a monolith? (Strangler fig.)

## Service Discovery
Service IPs keep changing. A registry (Consul, etcd, Kubernetes DNS) + health checks.
Client-side or server-side discovery. A **service mesh** adds retries, mTLS and metrics.
**Question:** What is wrong with hardcoded IPs?

## Circuit Breaker and Fail fast
(Level 11) **Closed** (normal) → failures rise → **Open** (fail immediately) → after a while **Half-open** (a few test calls). Build it in Code Lab.
**Question:** What would you show as a fallback?

## Real-time: WebSocket, SSE, Polling
- **Short polling:** ask again and again. **Long polling:** hold the request until there is an answer.
- **SSE:** server to client, one way. **WebSocket:** both ways.
- Millions of connections: connection servers + a pub/sub backplane.
**Question:** What would you use for chat, live scores and notifications?

## Batch vs Stream Processing
- **Batch:** hours or days of data at once (Spark).
- **Stream:** processed as it arrives (Flink, Kafka Streams); windows and late events.
**Question:** How would you build "trending hashtags"?

## Heartbeats and Gossip
- **Heartbeat:** each node says "I am alive" every few seconds; miss several and it is marked dead. Too short a timeout gives false alarms, too long reacts slowly.
- **Gossip:** each node tells a few random nodes what it knows; news spreads to the whole cluster with no central monitor (Cassandra, Consul).
**Question:** How do you tell a dead node from a slow network? (You cannot be certain; use quorum and fencing.)

## Vector Clocks
Machine clocks disagree, so timestamps cannot say which write came first.
- A **Lamport clock** gives an order that respects cause and effect.
- A **vector clock** keeps one counter per node and can also say two writes were **concurrent** (a conflict).
- Conflicts are resolved by the app, by CRDTs, or by last-write-wins (which silently loses data).
**Question:** Two phones edit the same note offline. What do you do?

## Merkle Trees
A tree of hashes: each parent is the hash of its children.
Two copies compare root hashes; if they differ, walk down only the branches that differ. Used in replica repair (Cassandra, DynamoDB), Git and blockchains.
**Question:** How do you find which of 1 million files differ between two servers, cheaply?

## Backpressure
When a consumer is slower than the producer, something must give.
- Slow the producer (bounded queue that blocks, TCP flow control).
- Reject early (429) or drop the least important work (**load shedding**).
- An unbounded queue only hides the problem until memory runs out.
**Question:** Your queue keeps growing. What are your options?

## Saga Pattern
A long transaction across services, done as a chain of local ones; if a step fails, run **compensations** in reverse.
Order created → payment charged → stock reserved fails → refund payment → cancel order.
- **Orchestration:** one coordinator tells each service what to do. **Choreography:** services react to each other's events.
- There is no isolation: others can see half-done state, so use statuses like `PENDING`.
**Question:** What if the compensation itself fails? (Retry until it works; make it idempotent.)

## CQRS
**Command Query Responsibility Segregation:** writes and reads use separate models, often separate stores.
`Commands → write DB → events → read model (denormalised) ← Queries`
- Good when reads and writes differ a lot in load or shape.
- Cost: the read model lags (eventual consistency) and there is more to run.
**Question:** A user saves and does not see the change. Why, and what would you do?

## Event Sourcing
Store every change as an event; the current state is a replay of them. A bank ledger works this way.
`Deposited 100, Withdrew 30 → balance 70`
- Full history and audit; new read models can be built from old events.
- Snapshots keep replay fast. Events are never edited, so their format needs versioning.
**Question:** How is event sourcing different from CDC?
