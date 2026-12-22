# HLD: Foundations

## How to do an HLD interview
1. **Requirements (5 min):** functional (what it does) and non-functional (scale, latency, availability, consistency).
2. **Estimation:** QPS, storage, bandwidth.
3. **API and data model.**
4. **High level diagram:** client → LB → services → cache/DB.
5. **Deep dive:** 2–3 hard parts.
6. **Bottlenecks, failures, tradeoffs.**
**Mistake:** jumping to "Kafka, Redis, microservices" without any requirement.

## Back of the envelope estimation
- 1 day ≈ 10⁵ seconds. 1M requests/day ≈ 12 QPS. Peak ≈ 2–5×.
- Storage = writes/day × size × days × replicas.
- Memory read ~100 ns, SSD ~100 µs, network in the same DC ~0.5 ms, across continents ~150 ms.
**Question:** 100M daily users, 2 photos each (200 KB). Storage per year? (~14.6 PB without replicas.)

## Client server, DNS and HTTP
Type a URL → DNS gives the IP → TCP handshake → TLS → HTTP request → server → response.
- DNS records: A, AAAA, CNAME; cached until the TTL ends.
- HTTP is stateless; login uses a cookie or token.
- HTTP/2 sends many requests on one connection; HTTP/3 runs on QUIC (UDP).
**Question:** "What happens when you type google.com?"

## TCP vs UDP
- **TCP:** a connection, with order and delivery guaranteed. Web, databases.
- **UDP:** no guarantee, low delay. Video calls, games, DNS.
**Question:** Which would you pick for live match streaming, and why?

## REST, gRPC, GraphQL
- **REST:** HTTP + JSON, simple, cache-friendly.
- **gRPC:** protobuf, HTTP/2, streaming; between services.
- **GraphQL:** the client asks for exactly the data it needs; caching and query cost are harder.
**Question:** What would you choose for a mobile app and for internal services?

## Latency, Throughput, Availability
- **Latency:** time for one request (look at p50, p95, p99, not just the average).
- **Throughput:** requests per second.
- **Availability:** 99.9% = ~8.8 hours down per year; 99.99% = ~53 minutes.
- Availability drops for services in series and rises with parallel copies (redundancy).
**Question:** Three services at 99.9% in a chain: total availability? (~99.7%.)

## Vertical vs Horizontal Scaling
- **Vertical:** a bigger machine. Easy, but it has a limit and is a SPOF. (Level 2)
- **Horizontal:** more machines. Needs a load balancer and stateless servers. (Level 3)
- Do not keep sessions on the server; put them in Redis or a signed token.
**Question:** What does a stateless service mean?
