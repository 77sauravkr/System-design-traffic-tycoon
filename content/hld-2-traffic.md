# HLD: Handling traffic

## Load Balancer
Spreads traffic across servers and removes dead ones using health checks. (Levels 3, 12, 14)
- **L4:** IP/port. **L7:** looks at path and headers.
- Algorithms: round robin, weighted, least connections, IP hash, consistent hash.
- The LB itself must not be a SPOF: two LBs + DNS or a floating IP.
**A health check in detail:** every 5 seconds the balancer calls `/health` on each server. Three failures in a row take it out; two good answers bring it back. A good `/health` says whether this server can work, not whether the whole world is fine. If it checks the database too, one database hiccup takes out every server at once.
**Which algorithm:** round robin when requests cost the same, least connections when some are long, a hash when the same user should reach the same cache.
**Question:** When do you use sticky sessions, and what is the downside?
**Answer:** When a server holds something about the user, such as an open WebSocket or an upload in progress. The downside: load gets uneven, and when that server dies its users lose their session. Moving the state to Redis is usually better.

## Reverse Proxy and API Gateway
- A **forward proxy** acts for the client; a **reverse proxy** acts for the server (Nginx).
- **API Gateway:** routing, auth, rate limiting and logging in one place. (Level 13)
**What a gateway does with one request:** end TLS, check the token, check the rate limit, choose the service from the path, add a request id, call the service with a timeout, and log the result. Services behind it can then trust the user id in the header.
**Careful:** keep business rules out of it. A gateway that knows about orders becomes a monolith that every team waits for.
**Question:** How is a load balancer different from an API gateway?
**Answer:** A load balancer spreads requests over copies of the same service. A gateway understands your API: who is calling, what they may do and which service should answer. Often the gateway stands in front and uses balancers behind it.

## CDN
Static content on edge servers around the world. (Level 5)
- **Pull:** fetches from the origin on the first request. **Push:** you upload it.
- `Cache-Control`, versioned file names, invalidation.
**One request:** a user in Pune asks for `/logo.png`. The Mumbai edge has it: 10 ms. If not, it asks the origin once, keeps a copy and serves everyone else from it. With a hit rate of 95%, your servers see one request in twenty.
**Safe caching:** give files a name with a hash (`app.3f9a.js`) and cache them for a year. A new version has a new name, so nothing must be deleted. Cache the HTML itself for seconds only.
**Question:** A profile photo was changed but the old one still shows. Why?
**Answer:** The CDN and the browser still hold the old file under the same address. Save each photo under a new name and change the link in the profile, or purge that address after the change.

## Caching strategies
(Level 4) A cache can sit anywhere: client, CDN, app, database.
- **Cache-aside:** on a miss the app reads the DB and fills the cache.
- **Read-through / Write-through:** the cache talks to the DB itself.
- **Write-back:** write to the cache first, DB later (fast, can lose data).
- Problems: stale data, **stampede** (everything misses at once), **penetration** (keys that do not exist), **hot key**.
**Cache-aside, step by step:** read key → miss → read the database → write to the cache with a TTL → return. On an update: write the database, then **delete** the key. Deleting is safer than writing the new value, because two updates could arrive in the wrong order.
**Fixes for the known problems:** stampede: one request fills the key while others wait, and TTLs get a random extra. Penetration: also cache "does not exist" for a minute, or use a Bloom filter. Hot key: several copies, or a small cache inside the app.
**Question:** How do you keep the cache and DB consistent?
**Answer:** You cannot keep them exactly equal without paying for it. Write the database first, delete the key, and set a TTL as a safety net. For data that must be exact, such as a balance, read the database.

## Cache eviction
- **LRU:** least recently used. **LFU:** least frequently used. **FIFO**, **TTL**.
- In Redis: `maxmemory-policy`.
**When LRU fails:** a nightly report reads a million rows once. LRU throws out everything useful to keep them. LFU, or LRU with a small "trial" area, resists this. Redis offers approximate versions of both: it looks at a few random keys and removes the worst, which is nearly as good and much cheaper.
**Two different things:** TTL is about being correct (do not serve old data); eviction is about space. You usually need both.
**Question:** Build LRU in Code Lab; what changes for LFU?
**Answer:** LFU needs a counter per key. Keep one linked list per count and remember the smallest count. A read moves the key to the next list; eviction takes the oldest key from the smallest one. All of it is still O(1).

## Rate Limiting
(Level 10)
- **Token bucket:** allows bursts, fixes the average rate.
- **Leaky bucket:** lets requests out at a steady rate.
- **Fixed window:** simple, allows a double burst at the boundary.
- **Sliding window:** accurate and a bit more expensive.
- Distributed: an atomic counter in Redis. Reply 429 + `Retry-After`.
**The double burst:** with 100 per minute in fixed windows, someone sends 100 at 10:00:59 and 100 more at 10:01:00. That is 200 in two seconds, and each window looks fine. A sliding counter fixes it cheaply: count this window plus the matching share of the last one.
**Token bucket in numbers:** size 20, refill 5 per second. A quiet user can fire 20 at once and then 5 a second.
**Question:** Limit per user, per IP or per API key?
**Answer:** Per user or API key when people are logged in: it is fair and exact. Per IP only for anonymous traffic and login pages, with a higher limit, because an office or a mobile network shares one address. Often you use both.

## Anycast and DNS load balancing
- **DNS load balancing:** one name returns different IPs (round robin, by location). Slow to change because of caching and TTL.
- **Anycast:** many data centres announce the same IP; the network routes each user to the nearest one. Used by CDNs and DNS servers.
- Both send users to a region; a load balancer then picks the server.
**How the two work together:** DNS sends an Indian user to the Mumbai region. An anycast address leads to the nearest edge, chosen by internet routing itself. If a data centre stops announcing the address, traffic moves within seconds, with no DNS change.
**Global routing by health:** DNS services can test regions and stop giving out the address of a sick one. Use a short TTL such as 60 seconds for that.
**Question:** Why is DNS alone a poor way to fail over quickly?
**Answer:** Browsers, phones and internet providers keep the old address until the TTL ends, and some ignore the TTL. Users keep calling a dead address for minutes. Anycast or a floating IP switches without them noticing.
