# HLD: Production

## Monitoring and Observability
**Metrics** (what), **logs** (why), **traces** (where).
Golden signals: latency, traffic, errors, saturation. SLI, SLO, SLA; alert on user pain.
**Question:** The site is slow. Where do you start?

## Security and Auth
- Authentication (who you are) vs Authorization (what you may do).
- Session cookie vs **JWT**; OAuth 2.0 / OIDC.
- Hash passwords with bcrypt/argon2, use TLS, keep secrets in a vault.
- SQL injection, XSS, CSRF, rate limits.
**Question:** How do you log out a JWT user? (Short expiry + revoke the refresh token.)

## Deployment strategies
Rolling, blue-green, canary, feature flags. Keep DB migrations backward compatible (expand, migrate, contract).
**Question:** How do you rename a column with zero downtime?

## Redundancy and Disaster Recovery
Find every SPOF: LB, DB, region, DNS. (Levels 7, 14)
- **Active-passive** vs **active-active**.
- **RPO:** how much data you can lose. **RTO:** how fast you must be back.
- Test backups by restoring them.
**Question:** What if a whole region goes down?

## Auto Scaling
(Level 15) Add or remove machines based on CPU, QPS or queue length.
Warm-up time, cooldown, min/max. Databases do not auto scale easily.
**Question:** When is scheduled scaling better?

## Serverless and Containers
- **Containers** (Docker) package the app with its dependencies; **Kubernetes** runs, restarts and scales them.
- **Serverless** (Lambda, Vercel Functions): you give code, the platform runs it per request and bills per use.
- Serverless limits: cold starts, time limits, no local state, many short database connections (use a pooler).
**Question:** When would you not use serverless?
