# HLD: Case Studies

## URL Shortener
**Requirements:** make short URLs, redirect, expiry, click counts. Reads ≫ writes.
**Design:** `LB → API → Cache → KV DB`. Code: Base62 of a counter/Snowflake id (7 chars ≈ 3.5 trillion).
**Deep dive:** 301 vs 302 (analytics), CDN/cache for hot links, unique custom aliases, analytics through a queue.

## Pastebin
**Design:** metadata in the DB, text in object storage, read through a CDN.
**Deep dive:** expiry (TTL job), size limit, private links, abuse.

## Distributed Rate Limiter
**Design:** gateway middleware + Redis. Token bucket atomic Lua script.
**Deep dive:** fail-open or fail-closed when Redis is down, local + global limits, rules config.

## Notification System
**Design:** `API → queue (one per channel) → workers → APNs/FCM/SMS/email`.
**Deep dive:** user preferences, templates, retry + DLQ, dedupe, priority (OTP first).

## Chat (WhatsApp)
**Design:** WebSocket connection servers, user→server map (Redis), message service, wide-column DB (partition: chatId), push notifications for offline users.
**Deep dive:** ordering per chat, sent/delivered/read ticks, group fan-out, media object storage, end-to-end encryption.

## News Feed (Twitter/Facebook)
**Design:** post service, fan-out queue, feed cache.
**Deep dive:** **fan-out on write** (fast reads) vs **on read**; hybrid for celebrities; ranking; cursor pagination.

## Instagram
**Design:** upload pre-signed URL → object storage → thumbnail workers → CDN; metadata DB; feed service.
**Deep dive:** shard by userId, likes counter (async), stories TTL.

## Video Streaming (YouTube/Netflix)
**Design:** upload → queue → transcoding workers (several resolutions, chunks) → storage → CDN; HLS/DASH.
**Deep dive:** resumable upload, CDN cost, approximate view counts, a separate recommendations pipeline.

## Ride Hailing (Uber)
**Design:** driver location every few seconds → geo index (geohash/quadtree/H3, in-memory) → matching → trip service.
**Deep dive:** one trip per driver (lock), surge, ETA, sharding by city.

## Food Delivery
**Design:** search, menu cache, order service (state machine), payment, partner assignment, live tracking.
**Deep dive:** saga (order–payment–restaurant), peak lunch load, idempotent order.

## E-commerce (Flipkart/Amazon)
**Design:** catalog + search index, cart (KV), inventory, order, payment services, queue.
**Deep dive:** stopping oversell (atomic decrement/reservation), flash sale queue, strong consistency only where needed. (Level 16)

## Ticket Booking (BookMyShow)
**Design:** browse heavy (cache/CDN), booking strong consistency (SQL).
**Deep dive:** seat lock TTL, virtual waiting room, payment timeout.

## Google Drive / Dropbox
**Design:** split files into chunks, dedupe by hash, metadata DB, object storage, sync notification.
**Deep dive:** send only changed chunks, conflicts, versioning, sharing permissions.

## Search Autocomplete
**Design:** trie or prefix → top-k table, cache; batch/stream updates from logs.
**Deep dive:** client debounce, p99 < 100 ms, personalisation, filtering offensive suggestions.

## Web Crawler
**Design:** URL frontier (queue), fetchers, parser, dedupe (Bloom filter), storage.
**Deep dive:** politeness (robots.txt, per-domain rate), traps, re-crawl priority.

## Payment System
**Design:** payment service → PSP; **ledger** (double-entry, append-only); webhooks; reconciliation.
**Deep dive:** idempotency, unknown state (timeout), retries, audit, card data PSP ke paas.

## Distributed Cache
**Design:** nodes + consistent hashing, a replica per shard, client library routing.
**Deep dive:** eviction, hot keys (copies), stampede when a node dies.

## Music Streaming (Spotify)
**Design:** catalog DB, audio chunks object storage + CDN, playlist service, search, recommendations pipeline.
**Deep dive:** prefetch the next song, encrypted offline downloads, play counts from a stream.

## Google Docs (collaborative editing)
**Requirements:** several people type in one document, everyone sees the same text, history.
**Design:** `Client ⇄ WebSocket servers → collaboration service (one owner per document) → operation log + snapshots`.
**Deep dive:** OT vs CRDT, ordering through one owner per document, snapshots so loading is fast, cursors and presence, offline edits merged on reconnect.

## Key-Value Store
**Requirements:** get, put, delete; huge data; stays up when machines fail.
**Design:** `Client → coordinator → consistent hash ring → 3 replicas`; each node: write-ahead log + memtable → SSTables (LSM tree).
**Deep dive:** quorum (W + R > N), hinted handoff, conflicts with vector clocks or last write wins, compaction, Bloom filters, gossip for membership.

## Job Scheduler
**Requirements:** run one-off and repeating jobs at a given time, retry failures, millions of jobs.
**Design:** `API → jobs DB (indexed by next run time) → scheduler → queue → workers → results`.
**Deep dive:** two schedulers must not pick the same job (row lock or lease), at-least-once so jobs are idempotent, backoff and dead letter queue, partition by time.

## Leaderboard
**Requirements:** update scores, show the top 10 and any player rank, in real time.
**Design:** `Game server → score service → Redis sorted set`, with the database as the source of truth.
**Deep dive:** `ZADD`/`ZREVRANK` are O(log n), daily and weekly boards as separate keys, sharding by score range, ties, stopping fake scores.

## Nearby Places (Yelp, Maps)
**Requirements:** find places within a radius, sorted by distance or rating; places change rarely.
**Design:** `LB → search service → geo index (geohash / quadtree) → places DB + cache`.
**Deep dive:** search neighbouring cells at borders, read heavy so replicate, moving objects (drivers) need an in-memory index, map tiles from a CDN.

## Ad Click Aggregator
**Requirements:** count clicks per ad per minute, billing must be correct.
**Design:** `Click service → Kafka → stream processor (windows) → time series store → dashboard API`; raw events to object storage.
**Deep dive:** late events and watermarks, dedupe by click id, hot ads need key salting, nightly batch recount to fix errors.

## Video Calling (Zoom)
**Requirements:** many people in one call with low delay, screen share, chat.
**Design:** `Signalling server (WebSocket) + media server (SFU) over UDP/WebRTC`; TURN relays behind strict firewalls.
**Deep dive:** mesh vs SFU vs MCU, simulcast for weak networks, nearest region, recording as a separate consumer.

## Metrics and Logging System
**Requirements:** collect metrics and logs from thousands of servers, search, graph, alert.
**Design:** `Agent → collector → Kafka → metrics: time series DB; logs: search index → dashboards and alerts`.
**Deep dive:** push vs pull, downsampling and retention, hot/cold storage, label cardinality, sampling, the monitor must not fail with what it monitors.
