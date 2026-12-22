# HLD: Case Studies

## URL Shortener
**Requirements:** make short URLs, redirect, expiry, click counts. Reads ≫ writes.
**Design:** `LB → API → Cache → KV DB`. Code: Base62 of a counter/Snowflake id (7 chars ≈ 3.5 trillion).
**Deep dive:** 301 vs 302 (analytics), CDN/cache for hot links, unique custom aliases, analytics through a queue.
**Numbers:** 100M new links a month ≈ 40 writes/s; 100:1 reads ≈ 4,000/s. 5 years = 6 billion rows × 500 B ≈ 3 TB.
**API:**
```
POST /links {url, alias?, ttl?} → {code}
GET /{code} → 302 Location
```
**Data model:**
```
links(code PK, url, user_id, created_at, expires_at)
```
**Follow-up questions:**
- How do two servers avoid giving the same code? Give each a range of counter values.
- One link goes viral. Cache it at the CDN and in memory.
- Someone shortens a phishing page. Check URLs and allow takedown.

## Pastebin
**Design:** metadata in the DB, text in object storage, read through a CDN.
**Deep dive:** expiry (TTL job), size limit, private links, abuse.
**Numbers:** 1M pastes a day ≈ 12 writes/s, 10:1 reads. 10 KB each = 10 GB a day, about 18 TB in 5 years.
**API:**
```
POST /pastes {text, ttl?} → {id}
GET /pastes/{id}
```
**Data model:**
```
pastes(id PK, blob_key, size, visibility, expires_at)
```
**Follow-up questions:**
- Why not keep the text in the database? Large rows are costly to store and back up.
- How are expired pastes deleted? Check on read and sweep in the background.
- How do you stop guessing private links? Long random ids.

## Distributed Rate Limiter
**Design:** gateway middleware + Redis. Token bucket atomic Lua script.
**Deep dive:** fail-open or fail-closed when Redis is down, local + global limits, rules config.
**Numbers:** 100k requests/s checked. 10M active keys × 100 B ≈ 1 GB of Redis. Budget under 5 ms per check.
**API:**
```
allow(key, rule) → {allowed, remaining, retryAfter}
HTTP 429 with Retry-After
```
**Data model:**
```
rules(route, limit, window)
redis: bucket:{key} → {tokens, updated_at}
```
**Follow-up questions:**
- Why must read and update be atomic? Two gateways would both spend the last token.
- Many regions? Split the limit per region or sync loosely.
- What if one key is very hot? Take tokens in batches to the gateway.

## Notification System
**Design:** `API → queue (one per channel) → workers → APNs/FCM/SMS/email`.
**Deep dive:** user preferences, templates, retry + DLQ, dedupe, priority (OTP first).
**Numbers:** 10M users × 5 a day = 50M ≈ 600/s on average; a campaign may need 10,000/s.
**API:**
```
POST /notifications {userId, template, data, idempotencyKey}
PUT /users/{id}/preferences
```
**Data model:**
```
preferences(user_id, channel, enabled)
notifications(id, user_id, channel, status, sent_at)
```
**Follow-up questions:**
- The SMS provider is down. Retry with backoff, then use a second provider.
- How do OTPs avoid waiting behind a campaign? A separate priority queue.
- How do you avoid sending twice? Store the idempotency key.

## Chat (WhatsApp)
**Design:** WebSocket connection servers, user→server map (Redis), message service, wide-column DB (partition: chatId), push notifications for offline users.
**Deep dive:** ordering per chat, sent/delivered/read ticks, group fan-out, media object storage, end-to-end encryption.
**Numbers:** 500M daily users × 40 messages = 20B a day ≈ 230k/s. At 100 B each ≈ 2 TB a day. 100M open connections at 100k per server = 1,000 servers.
**API:**
```
WS send {chatId, clientMsgId, body}
WS ack {messageId, status}
GET /chats/{id}/messages?before=
```
**Data model:**
```
messages(chat_id PK, message_id, sender, body, sent_at)
chat_members(chat_id, user_id, last_read_id)
```
**Follow-up questions:**
- How are messages kept in order? Ids that increase within one chat.
- The receiver is offline? Store, send a push, deliver on reconnect.
- A group with 1,000 members? Store once, deliver through a queue.

## News Feed (Twitter/Facebook)
**Design:** post service, fan-out queue, feed cache.
**Deep dive:** **fan-out on write** (fast reads) vs **on read**; hybrid for celebrities; ranking; cursor pagination.
**Numbers:** 300M daily users, 100M posts a day ≈ 1,200/s. 10 feed reads each = 3B a day ≈ 35k/s. 200 followers on average = 20B feed inserts a day.
**API:**
```
POST /posts {text, mediaIds}
GET /feed?cursor=
```
**Data model:**
```
posts(id, author_id, text, created_at)
follows(follower_id, followee_id)
feed cache: user_id → [post_id]
```
**Follow-up questions:**
- A celebrity has 50M followers. Do not fan out; merge their posts at read time.
- Why cursor paging and not page numbers? New posts shift the pages.
- A post is deleted? Filter it out when the feed is read.

## Instagram
**Design:** upload pre-signed URL → object storage → thumbnail workers → CDN; metadata DB; feed service.
**Deep dive:** shard by userId, likes counter (async), stories TTL.
**Numbers:** 100M photos a day ≈ 1,200 uploads/s. 2 MB each = 200 TB a day before copies and thumbnails.
**API:**
```
POST /uploads → {presignedUrl}
POST /posts {mediaKey, caption}
GET /feed
```
**Data model:**
```
posts(id, user_id, media_key, caption)
likes(post_id, user_id)
counters(post_id, likes)
```
**Follow-up questions:**
- Why upload straight to object storage? App servers never carry the bytes.
- How do you count likes on a hot post? Shard the counter and sum it.
- Old photos are rarely viewed. Move them to cheaper storage.

## Video Streaming (YouTube/Netflix)
**Design:** upload → queue → transcoding workers (several resolutions, chunks) → storage → CDN; HLS/DASH.
**Deep dive:** resumable upload, CDN cost, approximate view counts, a separate recommendations pipeline.
**Numbers:** 500 hours uploaded a minute ≈ 8 hours of video every second. 1B hours watched a day at 3 Mbps ≈ 125 Tbps on average, so a CDN is required.
**API:**
```
POST /videos → {uploadUrl, videoId}
GET /videos/{id}/manifest.m3u8
```
**Data model:**
```
videos(id, owner, title, status)
renditions(video_id, resolution, segment_path)
```
**Follow-up questions:**
- A transcode job fails halfway. Split into chunks and retry only the failed one.
- How does quality follow the network? The player picks a bitrate for each segment.
- What goes to the CDN first? Popular videos, pushed ahead of time.

## Ride Hailing (Uber)
**Design:** driver location every few seconds → geo index (geohash/quadtree/H3, in-memory) → matching → trip service.
**Deep dive:** one trip per driver (lock), surge, ETA, sharding by city.
**Numbers:** 1M active drivers sending location every 4 s = 250k writes/s. 100 B each = 25 MB/s, kept in memory.
**API:**
```
PUT /drivers/me/location {lat, lng}
POST /rides {pickup, drop} → {rideId}
WS ride updates
```
**Data model:**
```
rides(id, rider_id, driver_id, status, fare)
geo index (memory): cell → drivers
```
**Follow-up questions:**
- Two riders get the same driver. Lock or atomically claim the driver.
- A geo cell is very busy (airport). Use smaller cells there.
- The driver loses signal mid-trip. Buffer points on the phone and send later.

## Food Delivery
**Design:** search, menu cache, order service (state machine), payment, partner assignment, live tracking.
**Deep dive:** saga (order–payment–restaurant), peak lunch load, idempotent order.
**Numbers:** 5M orders a day ≈ 60/s, about 10× at dinner. 300k couriers sending location every 5 s = 60k writes/s.
**API:**
```
GET /restaurants?lat&lng
POST /orders {restaurantId, items, idempotencyKey}
WS order status
```
**Data model:**
```
restaurants(id, location)
menu_items(id, restaurant_id, price, available)
orders(id, user_id, courier_id, status, total)
```
**Follow-up questions:**
- The restaurant rejects after payment. A saga refunds the money.
- How is a courier chosen? Distance, prep time and current load.
- The price changes while the cart is open. Recheck at checkout.

## E-commerce (Flipkart/Amazon)
**Design:** catalog + search index, cart (KV), inventory, order, payment services, queue.
**Deep dive:** stopping oversell (atomic decrement/reservation), flash sale queue, strong consistency only where needed. (Level 16)
**Numbers:** 10M orders a day ≈ 120/s, 20× in a sale. Browsing is about 100× buying, so cache the catalog.
**API:**
```
GET /search?q=
POST /cart/items
POST /orders {cartId, idempotencyKey}
```
**Data model:**
```
products(id, title, price)
inventory(sku, warehouse, available, reserved)
orders(id, user_id, status)
order_items(order_id, sku, qty, price)
```
**Follow-up questions:**
- 1,000 people want the last 10 phones. Reserve with a conditional update.
- Payment succeeds but the order service crashes. Reconcile from payment events.
- Why can search be slightly stale? Checkout verifies the real stock.

## Ticket Booking (BookMyShow)
**Design:** browse heavy (cache/CDN), booking strong consistency (SQL).
**Deep dive:** seat lock TTL, virtual waiting room, payment timeout.
**Numbers:** 10M tickets a day ≈ 120/s, but one big release can bring 100k users in a minute.
**API:**
```
GET /shows/{id}/seats
POST /shows/{id}/holds {seatIds} → {holdId, expiresAt}
POST /bookings {holdId, paymentId}
```
**Data model:**
```
seats(show_id, seat_id, status, hold_id, hold_expires)
bookings(id, user_id, show_id, amount)
```
**Follow-up questions:**
- How is double booking prevented? Update only where the seat is still free.
- The user never pays. The hold expires and the seat is free again.
- A huge release? Put users in a virtual waiting room.

## Google Drive / Dropbox
**Design:** split files into chunks, dedupe by hash, metadata DB, object storage, sync notification.
**Deep dive:** send only changed chunks, conflicts, versioning, sharing permissions.
**Numbers:** 50M users × 10 GB = 500 PB before deduplication. Files are split into 4 MB chunks.
**API:**
```
POST /files {name, chunkHashes} → {missingChunks}
PUT /chunks/{hash}
GET /changes?since=
```
**Data model:**
```
files(id, owner, parent_id, version)
file_chunks(file_id, version, index, hash)
chunks(hash PK, blob_key, ref_count)
```
**Follow-up questions:**
- Only one line changed. Upload only the changed chunks.
- Two devices edit offline. Keep both and mark a conflict copy.
- How do other devices learn of changes? Long polling or a push channel.

## Search Autocomplete
**Design:** trie or prefix → top-k table, cache; batch/stream updates from logs.
**Deep dive:** client debounce, p99 < 100 ms, personalisation, filtering offensive suggestions.
**Numbers:** 5B searches a day; about 5 requests per search ≈ 290k/s. Reply within 100 ms.
**API:**
```
GET /suggest?prefix=&limit=10
```
**Data model:**
```
query_counts(query, count, day)
trie snapshot: prefix → top 10
```
**Follow-up questions:**
- How do trends appear quickly? A small real-time layer merged with the daily trie.
- How is the trie split? By prefix, balancing hot letters.
- How do you cut requests? Debounce in the app and cache common prefixes.

## Web Crawler
**Design:** URL frontier (queue), fetchers, parser, dedupe (Bloom filter), storage.
**Deep dive:** politeness (robots.txt, per-domain rate), traps, re-crawl priority.
**Numbers:** 1B pages a month ≈ 400 pages/s. 100 KB each = 100 TB a month.
**API:**
```
frontier.push(url, priority)
frontier.pop(host) → url
```
**Data model:**
```
urls(url_hash PK, host, last_crawled, content_hash)
raw pages in object storage
```
**Follow-up questions:**
- How do you stay polite? One queue per host with a delay, and obey robots.txt.
- How do you skip seen URLs? A Bloom filter before the database.
- What about endless generated pages? Limit depth and pages per host.

## Payment System
**Design:** payment service → PSP; **ledger** (double-entry, append-only); webhooks; reconciliation.
**Deep dive:** idempotency, unknown state (timeout), retries, audit, card data PSP ke paas.
**Numbers:** 1M payments a day ≈ 12/s, peak 10×. Correctness matters far more than speed.
**API:**
```
POST /payments {orderId, amount, currency} + Idempotency-Key header
GET /payments/{id}
```
**Data model:**
```
payments(id, order_id, status, psp_ref, idempotency_key UNIQUE)
ledger(id, payment_id, account, debit, credit)
```
**Follow-up questions:**
- The provider times out. Do not retry blindly: query the status first.
- Why double entry? Every movement must balance to zero.
- How are mismatches found? Daily reconciliation against provider files.

## Distributed Cache
**Design:** nodes + consistent hashing, a replica per shard, client library routing.
**Deep dive:** eviction, hot keys (copies), stampede when a node dies.
**Numbers:** 1M requests/s and 1 TB of data. With 64 GB nodes: about 16 nodes, 32 with replicas.
**API:**
```
get(key)
set(key, value, ttl)
delete(key)
```
**Data model:**
```
per node: hash map + linked list for LRU
```
**Follow-up questions:**
- A node dies. Consistent hashing moves only its keys.
- One key is too hot. Copy it to several nodes or keep it in the app.
- How do cache and database stay close? Delete on write and set a TTL.

## Music Streaming (Spotify)
**Design:** catalog DB, audio chunks object storage + CDN, playlist service, search, recommendations pipeline.
**Deep dive:** prefetch the next song, encrypted offline downloads, play counts from a stream.
**Numbers:** 100M daily users × 60 minutes at 160 kbps ≈ 72 MB each, about 7 PB a day served by the CDN. 100M songs × 3 qualities × 5 MB ≈ 1.5 PB.
**API:**
```
GET /search?q=
GET /tracks/{id}/stream → signed CDN URL
POST /playlists/{id}/tracks
```
**Data model:**
```
tracks(id, album_id, artist_id, blob_key)
playlists(id, owner)
playlist_tracks(playlist_id, position, track_id)
```
**Follow-up questions:**
- How is there no gap between songs? Fetch the next one early.
- Offline mode? Encrypted files with a licence that expires.
- Where do recommendations come from? Batch jobs over listening events.

## Google Docs (collaborative editing)
**Requirements:** several people type in one document, everyone sees the same text, history.
**Design:** `Client ⇄ WebSocket servers → collaboration service (one owner per document) → operation log + snapshots`.
**Deep dive:** OT vs CRDT, ordering through one owner per document, snapshots so loading is fast, cursors and presence, offline edits merged on reconnect.
**Numbers:** 10M documents open a day, up to 100 editors in one. An active typist sends about 5 operations a second.
**API:**
```
WS join {docId, version}
WS op {docId, baseVersion, insert|delete, position}
GET /docs/{id}
```
**Data model:**
```
documents(id, owner, latest_version)
operations(doc_id, version, user_id, op)
snapshots(doc_id, version, blob_key)
```
**Follow-up questions:**
- Two people type at the same spot. Transform operations or use a CRDT.
- The server holding a document dies. Another loads the snapshot and replays the log.
- How does undo work? Undo only your own operations.

## Key-Value Store
**Requirements:** get, put, delete; huge data; stays up when machines fail.
**Design:** `Client → coordinator → consistent hash ring → 3 replicas`; each node: write-ahead log + memtable → SSTables (LSM tree).
**Deep dive:** quorum (W + R > N), hinted handoff, conflicts with vector clocks or last write wins, compaction, Bloom filters, gossip for membership.
**Numbers:** 10 TB of data, 3 copies = 30 TB; 2 TB per node ≈ 15 nodes. 100k operations/s.
**API:**
```
put(key, value, W)
get(key, R)
delete(key)
```
**Data model:**
```
per node: write-ahead log, memtable, SSTables with Bloom filters
```
**Follow-up questions:**
- Why is delete a marker (tombstone)? Old copies would otherwise come back.
- A replica was down. Hinted handoff, then Merkle tree repair.
- Why LSM rather than B-tree? Writes are sequential and fast.

## Job Scheduler
**Requirements:** run one-off and repeating jobs at a given time, retry failures, millions of jobs.
**Design:** `API → jobs DB (indexed by next run time) → scheduler → queue → workers → results`.
**Deep dive:** two schedulers must not pick the same job (row lock or lease), at-least-once so jobs are idempotent, backoff and dead letter queue, partition by time.
**Numbers:** 10M jobs a day ≈ 120/s, with spikes at the start of each hour.
**API:**
```
POST /jobs {runAt | cron, payload, idempotencyKey}
GET /jobs/{id}
DELETE /jobs/{id}
```
**Data model:**
```
jobs(id, next_run_at INDEX, cron, status)
runs(id, job_id, worker, lease_until, attempt)
```
**Follow-up questions:**
- A worker dies mid-job. The lease expires and another takes it.
- Everyone schedules at 00:00. Spread with a random delay.
- Can a job run exactly once? No: at least once plus idempotency.

## Leaderboard
**Requirements:** update scores, show the top 10 and any player rank, in real time.
**Design:** `Game server → score service → Redis sorted set`, with the database as the source of truth.
**Deep dive:** `ZADD`/`ZREVRANK` are O(log n), daily and weekly boards as separate keys, sharding by score range, ties, stopping fake scores.
**Numbers:** 10M players, 1,000 score updates/s. 10M entries × about 100 B ≈ 1 GB: one Redis node with a replica.
**API:**
```
POST /scores {playerId, delta}
GET /leaderboard?limit=10
GET /players/{id}/rank
```
**Data model:**
```
score_events(id, player_id, delta, at)
redis sorted set: board:{week} → player, score
```
**Follow-up questions:**
- Redis is lost. Rebuild from the score events.
- 500M players? Shard by score range and add the counts above.
- Equal scores? Put the time into the score so earlier wins.

## Nearby Places (Yelp, Maps)
**Requirements:** find places within a radius, sorted by distance or rating; places change rarely.
**Design:** `LB → search service → geo index (geohash / quadtree) → places DB + cache`.
**Deep dive:** search neighbouring cells at borders, read heavy so replicate, moving objects (drivers) need an in-memory index, map tiles from a CDN.
**Numbers:** 200M places × 1 KB = 200 GB. 100M searches a day ≈ 1,200/s. The geo index is only a few GB.
**API:**
```
GET /places/nearby?lat&lng&radius&type
POST /places
```
**Data model:**
```
places(id, name, lat, lng, geohash INDEX, rating)
```
**Follow-up questions:**
- A point near a cell border? Search the 8 neighbouring cells too.
- Dense city and empty desert? A quadtree splits only where needed.
- How fresh must it be? Minutes are fine, so update the index in batches.

## Ad Click Aggregator
**Requirements:** count clicks per ad per minute, billing must be correct.
**Design:** `Click service → Kafka → stream processor (windows) → time series store → dashboard API`; raw events to object storage.
**Deep dive:** late events and watermarks, dedupe by click id, hot ads need key salting, nightly batch recount to fix errors.
**Numbers:** 1B clicks a day ≈ 12k/s, peak 50k/s. 100 B each = 100 GB of raw events a day.
**API:**
```
POST /click {clickId, adId, at}
GET /ads/{id}/stats?from&to&granularity=minute
```
**Data model:**
```
raw events in object storage
ad_counts(ad_id, minute, clicks)
```
**Follow-up questions:**
- An event arrives 10 minutes late. Watermarks, then correct in the batch job.
- The processor restarts. Checkpoints plus dedupe by clickId.
- One ad gets most clicks. Split its key, then add the parts.

## Video Calling (Zoom)
**Requirements:** many people in one call with low delay, screen share, chat.
**Design:** `Signalling server (WebSocket) + media server (SFU) over UDP/WebRTC`; TURN relays behind strict firewalls.
**Deep dive:** mesh vs SFU vs MCU, simulcast for weak networks, nearest region, recording as a separate consumer.
**Numbers:** 100 people, each sending 1.5 Mbps. In a mesh each would upload 99 copies; an SFU needs one upload and forwards a few streams.
**API:**
```
POST /meetings
WS join {meetingId, sdp}
WS candidate {ice}
```
**Data model:**
```
meetings(id, host, starts_at)
participants(meeting_id, user_id, server_id)
```
**Follow-up questions:**
- A weak network? Send lower simulcast layers to that person.
- People on two continents? Cascade media servers between regions.
- Why UDP? A late video packet is useless, so do not resend it.

## Metrics and Logging System
**Requirements:** collect metrics and logs from thousands of servers, search, graph, alert.
**Design:** `Agent → collector → Kafka → metrics: time series DB; logs: search index → dashboards and alerts`.
**Deep dive:** push vs pull, downsampling and retention, hot/cold storage, label cardinality, sampling, the monitor must not fail with what it monitors.
**Numbers:** 10,000 servers × 500 metrics every 10 s = 500k points/s. Logs: 1 KB × 100k/s ≈ 9 TB a day.
**API:**
```
POST /ingest (batched)
GET /query?metric&from&to
POST /alerts {rule}
```
**Data model:**
```
time series: (metric, labels, timestamp, value)
log index by time, service and level
```
**Follow-up questions:**
- How is storage controlled? Downsample old data and expire logs.
- A label holds user ids. Series explode; block high cardinality.
- Ingestion is overloaded. Buffer in Kafka and sample debug logs.
