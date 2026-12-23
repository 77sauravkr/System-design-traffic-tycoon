# HLD: Foundations

## How to do an HLD interview
1. **Requirements (5 min):** functional (what it does) and non-functional (scale, latency, availability, consistency).
2. **Estimation:** QPS, storage, bandwidth.
3. **API and data model.**
4. **High level diagram:** client → LB → services → cache/DB.
5. **Deep dive:** 2–3 hard parts.
6. **Bottlenecks, failures, tradeoffs.**
**Mistake:** jumping to "Kafka, Redis, microservices" without any requirement.
**How to say it, minute by minute:** "Before I draw, may I ask what matters most: speed, cost or correctness?" Write the answers down. Then give one number ("about 1,200 writes a second, so one database is enough for now"), draw five boxes at most, and walk one request through them. Only then ask: "Should I go deeper into the feed or the storage?"
**What they score:** did you ask, did numbers drive the choice, did you name a downside without being asked, and did you notice what breaks first.

## Back of the envelope estimation
- 1 day ≈ 10⁵ seconds. 1M requests/day ≈ 12 QPS. Peak ≈ 2–5×.
- Storage = writes/day × size × days × replicas.
- Memory read ~100 ns, SSD ~100 µs, network in the same DC ~0.5 ms, across continents ~150 ms.
**A worked example:** a chat app with 50M daily users who send 40 messages each. 2 billion messages a day ÷ 100,000 seconds = 20,000 per second, so plan for 60,000 at peak. At 100 bytes each: 200 GB a day, about 73 TB a year, and 220 TB with three copies.
**How to use it:** round hard (a day is 100,000 seconds) and say what the number decides. 20,000 writes a second is too much for one ordinary SQL server, so we shard.
**Handy sizes:** a letter 1 byte, an id 8 bytes, a short row 500 bytes, a photo 200 KB to 2 MB, a minute of HD video 30 MB.
**Question:** 100M daily users, 2 photos each (200 KB). Storage per year? (~14.6 PB without replicas.)

## Client server, DNS and HTTP
Type a URL → DNS gives the IP → TCP handshake → TLS → HTTP request → server → response.
- DNS records: A, AAAA, CNAME; cached until the TTL ends.
- HTTP is stateless; login uses a cookie or token.
- HTTP/2 sends many requests on one connection; HTTP/3 runs on QUIC (UDP).
**Where the time goes:** the DNS lookup is a few ms when cached and up to 100 ms when not. TCP needs one round trip and TLS 1.3 one more, before the first byte of your request. From India to the US a round trip is about 200 ms, so three of them are felt. That is why CDNs, kept-open connections and HTTP/3 matter.
**Status codes to know:** 2xx worked, 3xx look elsewhere, 4xx your mistake, 5xx our mistake.
**Question:** "What happens when you type google.com?"
**Answer:** The browser checks its cache, asks DNS for the address, opens TCP and TLS, and sends `GET /`. A load balancer passes it to a server, which builds the page with cache and database. The browser reads the HTML and fetches the CSS, scripts and images it names.

## TCP vs UDP
- **TCP:** a connection, with order and delivery guaranteed. Web, databases.
- **UDP:** no guarantee, low delay. Video calls, games, DNS.
**What TCP does for you:** it opens with a three-way handshake, numbers every byte, sends lost parts again and slows down when the network is full. The price is waiting: if one packet is lost, everything behind it waits too (head-of-line blocking).
**With UDP** you send and forget. QUIC, under HTTP/3, builds its own reliability on UDP so that one lost packet stops only one stream.
**Question:** Which would you pick for live match streaming, and why?
**Answer:** For a match watched by millions with a few seconds of delay, use HLS over TCP: it works everywhere and CDNs can cache it. For delay under a second, as in betting or calls, use WebRTC over UDP.

## REST, gRPC, GraphQL
- **REST:** HTTP + JSON, simple, cache-friendly.
- **gRPC:** protobuf, HTTP/2, streaming; between services.
- **GraphQL:** the client asks for exactly the data it needs; caching and query cost are harder.
**The same need three ways:** a screen shows a user and their last three orders.
- REST: `GET /users/7`, then `GET /users/7/orders?limit=3`. Two calls, each easy to cache.
- GraphQL: one query names exactly the fields. One call, but the server must limit deep queries.
- gRPC: `GetUserWithOrders(id)`, a typed function call with small binary messages.
**Common mistake:** choosing GraphQL to avoid one extra endpoint.
**Question:** What would you choose for a mobile app and for internal services?
**Answer:** REST (or GraphQL when many different screens need different data) for the mobile app; gRPC between your own services, where you control both ends and speed counts.

## Latency, Throughput, Availability
- **Latency:** time for one request (look at p50, p95, p99, not just the average).
- **Throughput:** requests per second.
- **Availability:** 99.9% = ~8.8 hours down per year; 99.99% = ~53 minutes.
- Availability drops for services in series and rises with parallel copies (redundancy).
**Why the average lies:** 99 requests take 10 ms and one takes 2 seconds. The average is 30 ms and looks fine, but one user in a hundred waits. If a page makes 50 calls, about 40% of pages hit that slow one. So watch p99.
**The two are linked:** as a server gets close to full, waiting lines grow quickly. At 50% load the delay about doubles; at 90% it is ten times as long. Plan for 60 to 70%.
**Parallel copies:** two independent servers at 99% give 1 - 0.01 × 0.01 = 99.99%.
**Question:** Three services at 99.9% in a chain: total availability? (~99.7%.)

## Vertical vs Horizontal Scaling
- **Vertical:** a bigger machine. Easy, but it has a limit and is a SPOF. (Level 2)
- **Horizontal:** more machines. Needs a load balancer and stateless servers. (Level 3)
- Do not keep sessions on the server; put them in Redis or a signed token.
**In practice you do both:** make the machine bigger while that is cheap (it needs no code), and add machines when one is no longer safe or big enough. App servers scale sideways easily because they keep nothing. Databases first get read replicas, then shards.
**Common mistake:** adding ten app servers when the database is the bottleneck. They only push it over faster. Find the slow part first.
**Question:** What does a stateless service mean?
**Answer:** No request depends on what a server remembers from the last one. Any server can answer any request, so you can add, remove or restart them freely. The state lives in a database, in Redis or in a signed token.
