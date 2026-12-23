# HLD: Data

## SQL vs NoSQL
- **SQL:** tables, joins, ACID. Money, orders.
- **Key-value** (Redis, DynamoDB), **document** (MongoDB), **wide-column** (Cassandra, write-heavy), **graph** (Neo4j).
- Choose by access pattern, scale and consistency; "NoSQL is faster" is not a reason.
**Decide by writing the queries first:** list the five most common ones. "Give me the last 50 messages of this chat" is one key and a sort order: wide-column fits. "Orders per city per month with refunds" joins several tables: SQL fits.
**Today's reality:** one PostgreSQL server handles many thousands of queries a second and stores JSON too. It is a good first choice; move the one table that outgrows it.
**What you give up:** most NoSQL stores want one table per query, so the same data is stored several times and your code keeps the copies in step.
**Question:** Which would you use for chat messages, and why?
**Answer:** A wide-column store such as Cassandra, with `chat_id` as partition and message id as order. Writes are huge and simple, reads are always "this chat, newest first", and no joins are needed.

## Database Indexing
An index is a sorted helper structure (often a B+ tree) that avoids scanning the whole table.
- A composite index `(a, b)` works for `a` and `a,b`, usually not for `b` alone.
- Every index slows down writes.
- An **LSM tree** (Cassandra) is fast for writes.
**What it saves:** a table of 10 million rows takes seconds to scan. A B+ tree over it is about 4 levels deep, so finding one row is 4 page reads.
**Order matters:** for `WHERE city = ? AND age > ? ORDER BY age`, use `(city, age)`: equal conditions first, then the range. If the index also holds every column you select, the table is not read at all (a covering index).
**Why an index is ignored:** a function on the column (`LOWER(email)`), a leading `%`, a column with only two values, or a tiny table.
**Question:** A query is slow. What do you do? (`EXPLAIN`.)
**Answer:** Look at `EXPLAIN` to see whether it scans the table, sorts a lot or loops over a join. Add or fix an index for that query, select fewer columns and fewer rows, and measure again. Caching comes after that.

## Transactions and ACID
Atomicity, Consistency, Isolation, Durability.
- Isolation levels: read uncommitted, read committed, repeatable read, serializable.
- Problems: dirty read, non-repeatable read, phantom.
- **MVCC:** readers do not block writers.
**The four letters with one transfer:** Atomicity: both rows change or none. Consistency: the rules (balance ≥ 0) still hold. Isolation: others do not see the half-done state. Durability: after "OK" a power cut changes nothing, because it is in the log on disk.
**A lost update:** two people read stock 5, both write 4. One sale has vanished. Fix it with `SET stock = stock - 1 WHERE stock > 0`, a row lock (`FOR UPDATE`) or a version check.
**Defaults:** PostgreSQL uses read committed, MySQL repeatable read.
**Question:** Which level or lock stops a seat being booked twice?
**Answer:** Either a row lock (`SELECT … FOR UPDATE`) or one conditional update: `UPDATE seats SET user = ? WHERE id = ? AND user IS NULL`. If it changed 0 rows, someone was faster. A unique key on (show, seat) is a good last guard.

## Replication
Copies of the data. (Levels 6, 7)
- **Leader-follower:** writes go to the leader, reads come from followers.
- **Sync** (safe, slow) vs **async** (fast, lags).
- **Multi-leader / leaderless:** conflicts must be handled; quorum `R + W > N`.
**What lag looks like:** a user changes their name, the page reloads from a follower that is 300 ms behind, and the old name is back. Read from the leader for a few seconds after a user's own write, or send them to a follower that has already reached that point.
**When the leader dies:** pick the follower with the newest data, make it leader, and send writes there. With async copying the last writes may be missing. The old leader must not accept writes when it returns, or you have two truths.
**Not a backup:** a wrong `DELETE` is copied to every replica in a second.
**Question:** What if users do not see their own data right after writing it? (Read-your-writes: read from the leader.)

## Sharding
Split the data across several databases. (Level 8)
- **Range** (risk of a hot shard), **hash** (even spread, range queries are hard), **directory** (lookup table).
- The shard key is the biggest decision. Cross-shard joins and transactions are expensive.
**Before you shard:** better indexes, a cache, read replicas, moving old rows away, a bigger machine. Sharding is hard to undo.
**A good key** spreads load evenly, appears in nearly every query, and keeps things that belong together on one shard. A date is a poor key: all of today's writes hit one shard.
**Growing later:** create many small logical shards (say 1,024) from day one and place them on few machines. To grow, move whole shards instead of splitting them.
**Question:** Which key would you use to shard Instagram posts?
**Answer:** `user_id`: a profile page then reads one shard, and writes spread well. The weak side is a star with millions of followers, so cache their posts. With `post_id` load is even, but a profile page must ask every shard.

## Consistent Hashing
With `hash % N`, almost every key moves when N changes.
Servers and keys sit on a ring; a key belongs to the next server clockwise. Adding or removing a server moves only ~1/N of the keys.
**Virtual nodes** even out the load. Used by Cassandra, DynamoDB and caches. Build it in Code Lab.
**In numbers:** 10 servers become 11. With `hash % N`, about 91% of keys change their server, so the cache is empty at the worst moment. On a ring only about 9% move.
**Virtual nodes:** each server appears at 100 to 200 points on the ring. If one dies, its load spreads over all the others instead of doubling on one neighbour. A stronger server simply gets more points.
**Question:** What if there is still a hot key?
**Answer:** The ring cannot help, since one key always lives in one place. Copy that key to several servers under different names (`key#1` … `key#5`) and read a random one, or keep it for a second inside each app server.

## CAP and PACELC
During a network partition (P) you must pick **Consistency** or **Availability**.
- **CP:** an error is better than wrong data (payments).
- **AP:** old data is acceptable (likes, feeds).
- **PACELC:** even without a partition you trade Latency against Consistency.
**A story:** two data centres copy a balance to each other and the cable between them breaks. A customer wants to withdraw at the second one. Refuse, and you are consistent but not available (CP). Allow it, and you are available, but both sides may give out the same money (AP).
**It is a choice per feature,** not per company: a shop can be CP for payments and AP for reviews.
**Without a failure,** PACELC still asks: wait for the other copy (slow and exact), or answer now (fast, maybe old)?
**Question:** Why is calling something a "CA system" meaningless?
**Answer:** Networks do fail, so you cannot choose "no partitions". A system that claims to be CA simply has not said what it does when the cable breaks.

## Consistency models
- **Strong:** everyone sees a write immediately.
- **Eventual:** everyone agrees after a while.
- **Read-your-writes, monotonic reads, causal.**
**From strict to loose, with one comment:** strong: once you post it, everyone sees it. Read-your-writes: you see it at once, others soon. Monotonic: once someone has seen it, it does not vanish on the next refresh. Causal: nobody sees a reply before the comment it answers. Eventual: some day all agree.
**The cost:** strong consistency needs the copies to talk before answering, which adds a round trip between them.
**Question:** Which do WhatsApp ticks and a bank balance need?
**Answer:** Ticks can be eventual: a tick two seconds late hurts nobody, but it must not go back (monotonic). A balance needs strong consistency, at least at the moment you spend from it.

## Object / Blob Storage
Files (photos, videos) do not go in the database but in storage like S3; the DB holds only the URL and metadata. (Level 5)
- A pre-signed URL lets the client upload directly.
- Big files go up in multipart chunks.
**Why not the database:** a 2 MB photo in a row makes backups, copies and memory use grow for data that is never searched. Object storage costs far less per GB, keeps several copies by itself and feeds a CDN directly.
**What it cannot do:** change part of a file, or list and search quickly by content. Keep names, owners and sizes in a table.
**Saving money:** move files nobody opened for 90 days to a colder class.
**Question:** Design the file upload flow.
**Answer:** The app asks your API for an upload address. The API checks the user, the type and the size, and returns a pre-signed URL valid for a few minutes. The app uploads straight to storage. An event then starts a virus scan and thumbnails, and the row changes from `UPLOADING` to `READY`.

## Search Index
`LIKE '%abc%'` does not scale. An **inverted index** maps word → documents (Elasticsearch). (Level 13)
Data flows from the DB to the index through CDC or a queue; it can lag a little.
**A tiny index:** document 1 "red shoes", document 2 "red bag". The index holds `red → [1, 2]`, `shoes → [1]`, `bag → [2]`. Searching "red shoes" joins two short lists instead of reading every text.
**Before storing words:** lower case them, cut endings (shoes → shoe) and drop words like "the". The query must go through the same steps.
**Ranking:** a word counts more when it is rare overall and frequent in this document (BM25), then add sales, rating and stock.
**Question:** How do you do product search with typo tolerance?
**Answer:** Use a search engine with fuzzy matching: it accepts words one or two letters away (edit distance), or compares groups of three letters. Rank exact matches first, and show "did you mean" when results are few.

## Bloom Filter
A small bit array that says "definitely not there" or "maybe there".
It can give false positives, never false negatives. Cache penetration, a crawler's seen URLs.
**How it works:** 10 bits, all 0, and three hash functions. Adding "asha" sets bits 2, 5 and 9. To look up "ravi", check its three bits. One of them is 0, so it was never added. All three are 1: maybe, because others could have set them.
**Size:** about 10 bits per item gives 1% false alarms, so 100 million names need 120 MB.
**Limit:** you cannot remove an item from the simple version, since its bits may be shared.
**Question:** A cheap check for whether a username is taken?
**Answer:** Keep all taken names in a Bloom filter in memory. "Definitely not there" means the name is free, with no database call. "Maybe" means check the database. The unique constraint on insert still decides in the end.

## Quorum
With `N` copies, a write waits for `W` of them and a read asks `R` of them.
- If `R + W > N`, every read touches at least one copy with the latest write.
- `N=3, W=2, R=2` survives one dead node. `W=1` writes fast but can lose data; `R=1` reads fast but can be stale.
- **Sloppy quorum + hinted handoff:** another node keeps the write until the real owner returns.
**Why it works:** three nodes, a write reached A and B, a read asks B and C. They overlap in B, which has the new value. The version number tells the reader which answer is newer.
**It is not perfect:** two writes at the same time can still conflict, and a failed write may have reached one node. Real systems add read repair and versions.
**Tuning:** W = 3, R = 1 for rare writes and fast reads; W = 1, R = 3 the other way round.
**Question:** With N=5, which R and W suit a read-heavy system?
**Answer:** R = 1 and W = 5 gives the fastest reads, but one dead node stops all writes. R = 2 and W = 4 is the better choice: reads stay cheap and one node may fail.

## Change Data Capture
Read the database's own change log (binlog, WAL) and publish every insert, update and delete as an event.
- Keeps caches, search indexes and warehouses in step without the app writing twice.
- Tools: Debezium + Kafka.
- Events can repeat, so consumers must be idempotent.
**The flow:** the app commits a row → the database writes it to its log → a connector reads the log → it sends `{table, before, after}` to Kafka → the search index, cache and reports each read it in their own time.
**Good to know:** every change is seen, also those made by hand in a console, and the database does no extra queries. But consumers now depend on your column names, so treat a schema change as an API change. The outbox pattern hides this by publishing chosen events.
**Question:** Why is "write to the DB, then write to Elasticsearch" in app code risky?
**Answer:** The app can crash between the two writes, or the second can fail, and then the index is wrong for ever with nobody noticing. Two requests can also arrive in a different order. With CDC the database log is the only truth, and it is replayed until the index has it.

## Geohashing and Quadtrees
How to find "things near me" without scanning every row.
- **Geohash:** turns latitude and longitude into a string; nearby places usually share a prefix. Also check the 8 neighbouring cells, because two close points can sit on different sides of a border.
- **Quadtree:** split a square into 4 whenever it holds too many points; dense cities get small squares.
- Also: S2, H3 (hexagons, used by Uber).
**Reading a geohash:** `tdr1y` is a square of about 5 km in Bengaluru. Add a letter and you get one of 32 smaller squares inside it. "Near me" becomes a text search: `WHERE geohash LIKE 'tdr1y%'`, which a normal index can do.
**Which one:** geohash for things that stay (shops) in an ordinary database; a quadtree or H3 cells in memory for things that move.
**Question:** How would you find the 10 nearest drivers?
**Answer:** Keep drivers in cells by their latest position. Look in the rider's cell and its 8 neighbours; if there are fewer than 10, widen the ring. Then compute real distances, or driving times, for those few and take the best 10.

## Data Warehouse vs Database
- **OLTP** (app database): many small reads and writes, row storage.
- **OLAP** (warehouse: BigQuery, Snowflake, Redshift): a few huge queries over history, **column storage**.
- Data arrives through ETL/ELT or CDC. A **data lake** keeps raw files cheaply.
**Why columns help:** "average price of 1 billion orders" needs one column out of 40. Row storage reads all 40; column storage reads one, and equal values next to each other compress ten times or more.
**A normal path:** app database → CDC or a nightly export → raw files in a data lake → cleaned tables in the warehouse → dashboards.
**Star schema:** one big table of facts (sales) with small tables around it (product, store, date).
**Question:** Why not run the monthly sales report on the production database?
**Answer:** The report reads millions of rows, pushes the useful pages out of memory, and may hold locks for minutes, so shoppers feel it. Run it on a warehouse, or at least on a read replica.

## HyperLogLog and Count-Min Sketch
Small structures that answer big counting questions approximately.
- **HyperLogLog:** how many *different* items (unique visitors) in about 12 KB, with ~1% error.
- **Count-Min Sketch:** how often each item appears; may over-count, never under-counts. Used for trending topics and heavy hitters.
**The idea behind HyperLogLog:** hash every visitor and note the longest run of leading zeroes. A run of 10 zeroes is rare (1 in 1,024), so having seen one suggests about a thousand different visitors. Averaging thousands of such small registers makes it accurate.
**They can be merged:** Monday's and Tuesday's sketch together give the visitors of both days, counting nobody twice. Normal counts cannot do that.
**Question:** How would you count unique viewers of a video with 1 billion views?
**Answer:** One HyperLogLog per video (`PFADD video:9 user42`, `PFCOUNT video:9`). It takes 12 KB with an error of about 1%, where a set of a billion ids would need gigabytes. If money depends on it, count exactly in a batch job.

## Connection Pooling
Opening a database connection is slow (network, login, and in PostgreSQL a new process of several MB). A **pool** opens a few and lends them out.
- A request borrows a connection, runs its query and gives it back. If none is free, it waits, with a time limit.
- **Size:** small. A common start is `cores × 2` of the *database*, often 10 to 30 in total. More only makes them fight for CPU and disk.
- All app servers share the limit: 20 servers × 20 connections = 400, which is more than the usual limit of 100.
- A **pooler** in between (PgBouncer, RDS Proxy) turns thousands of client connections into a few real ones. Serverless functions nearly always need it.
**A worked example:** a query takes 10 ms, so one connection serves 100 per second and 20 serve 2,000. If the pool is always empty, look for slow queries before you make it bigger.
**Common mistake:** keeping a connection while calling another service. The call takes 2 seconds, and the connection does nothing for all that time. Another one is forgetting to give it back after an error; use `finally`.
**Question:** The site answers with "timeout waiting for connection", but the database is nearly idle. Why?
**Answer:** Connections are borrowed and not used: a leak, a long transaction or a slow outside call in the middle of one. Find who holds them and for how long, move the outside call out of the transaction, and set a time limit for idle transactions.

## N+1 Queries
One query loads a list, then one more query runs for each row: 1 + N round trips.
```
SELECT * FROM orders LIMIT 50;            -- 1
SELECT * FROM users WHERE id = 7;         -- and 50 times this
```
- Each is fast, so no slow query log shows it. 50 × 2 ms is still 100 ms, and with 500 rows it is a second.
- It hides in ORMs: `order.user.name` in a loop looks like reading a field.
- **Fixes:** a `JOIN`, or one second query with `WHERE id IN (…)`, which ORMs call eager loading (`include`, `select_related`, `JOIN FETCH`).
- In GraphQL a **DataLoader** collects all ids of one moment and loads them in one go.
**Join or IN?** A join is best for one partner (order → user). For lists (order → items) a join repeats the order in every row, so a second query with `IN` is often better.
**How to notice it:** count queries per request in development and let a test fail when a page needs more than, say, ten.
**Common mistake:** hiding it behind a cache. It gets faster, but there are still 50 round trips, now to the cache. Use a batch read there as well (`MGET`).
**Question:** A page is quick on your laptop and slow in production, with the same data. What do you suspect?
**Answer:** Many small queries. On the laptop the database is 0.1 ms away, in production 1 to 2 ms, so 300 queries turn from 30 ms into half a second. Count them, then load the data in one or two queries.
