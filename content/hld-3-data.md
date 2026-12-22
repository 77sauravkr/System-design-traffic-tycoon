# HLD: Data

## SQL vs NoSQL
- **SQL:** tables, joins, ACID. Money, orders.
- **Key-value** (Redis, DynamoDB), **document** (MongoDB), **wide-column** (Cassandra, write-heavy), **graph** (Neo4j).
- Choose by access pattern, scale and consistency; "NoSQL is faster" is not a reason.
**Question:** Which would you use for chat messages, and why?

## Database Indexing
An index is a sorted helper structure (often a B+ tree) that avoids scanning the whole table.
- A composite index `(a, b)` works for `a` and `a,b`, usually not for `b` alone.
- Every index slows down writes.
- An **LSM tree** (Cassandra) is fast for writes.
**Question:** A query is slow. What do you do? (`EXPLAIN`.)

## Transactions and ACID
Atomicity, Consistency, Isolation, Durability.
- Isolation levels: read uncommitted, read committed, repeatable read, serializable.
- Problems: dirty read, non-repeatable read, phantom.
- **MVCC:** readers do not block writers.
**Question:** Which level or lock stops a seat being booked twice?

## Replication
Copies of the data. (Levels 6, 7)
- **Leader-follower:** writes go to the leader, reads come from followers.
- **Sync** (safe, slow) vs **async** (fast, lags).
- **Multi-leader / leaderless:** conflicts must be handled; quorum `R + W > N`.
**Question:** What if users do not see their own data right after writing it? (Read-your-writes: read from the leader.)

## Sharding
Split the data across several databases. (Level 8)
- **Range** (risk of a hot shard), **hash** (even spread, range queries are hard), **directory** (lookup table).
- The shard key is the biggest decision. Cross-shard joins and transactions are expensive.
**Question:** Which key would you use to shard Instagram posts?

## Consistent Hashing
With `hash % N`, almost every key moves when N changes.
Servers and keys sit on a ring; a key belongs to the next server clockwise. Adding or removing a server moves only ~1/N of the keys.
**Virtual nodes** even out the load. Used by Cassandra, DynamoDB and caches. Build it in Code Lab.
**Question:** What if there is still a hot key?

## CAP and PACELC
During a network partition (P) you must pick **Consistency** or **Availability**.
- **CP:** an error is better than wrong data (payments).
- **AP:** old data is acceptable (likes, feeds).
- **PACELC:** even without a partition you trade Latency against Consistency.
**Question:** Why is calling something a "CA system" meaningless?

## Consistency models
- **Strong:** everyone sees a write immediately.
- **Eventual:** everyone agrees after a while.
- **Read-your-writes, monotonic reads, causal.**
**Question:** Which do WhatsApp ticks and a bank balance need?

## Object / Blob Storage
Files (photos, videos) do not go in the database but in storage like S3; the DB holds only the URL and metadata. (Level 5)
- A pre-signed URL lets the client upload directly.
- Big files go up in multipart chunks.
**Question:** Design the file upload flow.

## Search Index
`LIKE '%abc%'` does not scale. An **inverted index** maps word → documents (Elasticsearch). (Level 13)
Data flows from the DB to the index through CDC or a queue; it can lag a little.
**Question:** How do you do product search with typo tolerance?

## Bloom Filter
A small bit array that says "definitely not there" or "maybe there".
It can give false positives, never false negatives. Cache penetration, a crawler's seen URLs.
**Question:** A cheap check for whether a username is taken?

## Quorum
With `N` copies, a write waits for `W` of them and a read asks `R` of them.
- If `R + W > N`, every read touches at least one copy with the latest write.
- `N=3, W=2, R=2` survives one dead node. `W=1` writes fast but can lose data; `R=1` reads fast but can be stale.
- **Sloppy quorum + hinted handoff:** another node keeps the write until the real owner returns.
**Question:** With N=5, which R and W suit a read-heavy system?

## Change Data Capture
Read the database's own change log (binlog, WAL) and publish every insert, update and delete as an event.
- Keeps caches, search indexes and warehouses in step without the app writing twice.
- Tools: Debezium + Kafka.
- Events can repeat, so consumers must be idempotent.
**Question:** Why is "write to the DB, then write to Elasticsearch" in app code risky?

## Geohashing and Quadtrees
How to find "things near me" without scanning every row.
- **Geohash:** turns latitude and longitude into a string; nearby places usually share a prefix. Also check the 8 neighbouring cells, because two close points can sit on different sides of a border.
- **Quadtree:** split a square into 4 whenever it holds too many points; dense cities get small squares.
- Also: S2, H3 (hexagons, used by Uber).
**Question:** How would you find the 10 nearest drivers?

## Data Warehouse vs Database
- **OLTP** (app database): many small reads and writes, row storage.
- **OLAP** (warehouse: BigQuery, Snowflake, Redshift): a few huge queries over history, **column storage**.
- Data arrives through ETL/ELT or CDC. A **data lake** keeps raw files cheaply.
**Question:** Why not run the monthly sales report on the production database?

## HyperLogLog and Count-Min Sketch
Small structures that answer big counting questions approximately.
- **HyperLogLog:** how many *different* items (unique visitors) in about 12 KB, with ~1% error.
- **Count-Min Sketch:** how often each item appears; may over-count, never under-counts. Used for trending topics and heavy hitters.
**Question:** How would you count unique viewers of a video with 1 billion views?
