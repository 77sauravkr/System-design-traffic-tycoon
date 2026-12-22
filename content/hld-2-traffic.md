# HLD: Handling traffic

## Load Balancer
Spreads traffic across servers and removes dead ones using health checks. (Levels 3, 12, 14)
- **L4:** IP/port. **L7:** looks at path and headers.
- Algorithms: round robin, weighted, least connections, IP hash, consistent hash.
- The LB itself must not be a SPOF: two LBs + DNS or a floating IP.
**Question:** When do you use sticky sessions, and what is the downside?

## Reverse Proxy and API Gateway
- A **forward proxy** acts for the client; a **reverse proxy** acts for the server (Nginx).
- **API Gateway:** routing, auth, rate limiting and logging in one place. (Level 13)
**Question:** How is a load balancer different from an API gateway?

## CDN
Static content on edge servers around the world. (Level 5)
- **Pull:** fetches from the origin on the first request. **Push:** you upload it.
- `Cache-Control`, versioned file names, invalidation.
**Question:** A profile photo was changed but the old one still shows. Why?

## Caching strategies
(Level 4) A cache can sit anywhere: client, CDN, app, database.
- **Cache-aside:** on a miss the app reads the DB and fills the cache.
- **Read-through / Write-through:** the cache talks to the DB itself.
- **Write-back:** write to the cache first, DB later (fast, can lose data).
- Problems: stale data, **stampede** (everything misses at once), **penetration** (keys that do not exist), **hot key**.
**Question:** How do you keep the cache and DB consistent?

## Cache eviction
- **LRU:** least recently used. **LFU:** least frequently used. **FIFO**, **TTL**.
- In Redis: `maxmemory-policy`.
**Question:** Build LRU in Code Lab; what changes for LFU?

## Rate Limiting
(Level 10)
- **Token bucket:** allows bursts, fixes the average rate.
- **Leaky bucket:** lets requests out at a steady rate.
- **Fixed window:** simple, allows a double burst at the boundary.
- **Sliding window:** accurate and a bit more expensive.
- Distributed: an atomic counter in Redis. Reply 429 + `Retry-After`.
**Question:** Limit per user, per IP or per API key?

## Anycast and DNS load balancing
- **DNS load balancing:** one name returns different IPs (round robin, by location). Slow to change because of caching and TTL.
- **Anycast:** many data centres announce the same IP; the network routes each user to the nearest one. Used by CDNs and DNS servers.
- Both send users to a region; a load balancer then picks the server.
**Question:** Why is DNS alone a poor way to fail over quickly?
