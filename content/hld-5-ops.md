# HLD: Production

## Monitoring and Observability
**Metrics** (what), **logs** (why), **traces** (where).
Golden signals: latency, traffic, errors, saturation. SLI, SLO, SLA; alert on user pain.
**From goal to alert:** SLI: the share of requests answered well in 300 ms. SLO: 99.9% over 30 days. So 0.1% may fail, about 43 minutes a month: the error budget. Alert when it is being used up quickly, not whenever a CPU is busy.
**The three together:** a metric says checkout is slow since 14:05. A trace shows that 2 of its 2.3 seconds are in the tax service. The logs of that service, found by the trace id, show the timeouts.
**Question:** The site is slow. Where do you start?
**Answer:** Ask what changed: a deploy, traffic, a provider? Check whether it is slow for all or for some. Look at the golden signals of each service from the outside in, follow one slow trace to the part that takes the time, and roll back first if a deploy is the likely cause.

## Security and Auth
- Authentication (who you are) vs Authorization (what you may do).
- Session cookie vs **JWT**; OAuth 2.0 / OIDC.
- Hash passwords with bcrypt/argon2, use TLS, keep secrets in a vault.
- SQL injection, XSS, CSRF, rate limits.
**A login with tokens:** the password is checked against its hash. The server gives a short access token (15 minutes) and a long refresh token (30 days, stored and revocable). The app sends the access token each time and quietly gets a new one with the refresh token.
**Three attacks, three habits:** SQL injection: never build queries by joining strings, use parameters. XSS: escape what users wrote, and keep tokens in `HttpOnly` cookies. CSRF: `SameSite` cookies or a token in the form.
**Always check on the server** that this user may see this order. Hiding the button is not protection.
**Question:** How do you log out a JWT user? (Short expiry + revoke the refresh token.)

## Deployment strategies
Rolling, blue-green, canary, feature flags. Keep DB migrations backward compatible (expand, migrate, contract).
**Side by side:** rolling: replace servers a few at a time; cheap, and both versions run together. Blue-green: a full second set, then switch; instant way back, double cost for a while. Canary: 1% of users first, watch errors, then 10%, 50%, 100%. Feature flags: the code is live but switched off, and you turn it on per user.
**The hard part is the database,** because old and new code run at the same time.
**Question:** How do you rename a column with zero downtime?
**Answer:** Expand: add the new column. Write to both and copy the old rows in small batches. Read from the new one. When no old code is left, stop writing the old column. Contract: drop it. Each step is its own release and can be undone.

## Redundancy and Disaster Recovery
Find every SPOF: LB, DB, region, DNS. (Levels 7, 14)
- **Active-passive** vs **active-active**.
- **RPO:** how much data you can lose. **RTO:** how fast you must be back.
- Test backups by restoring them.
**What it costs, from cheap to dear:** backups only (hours to return), a small copy that can be grown (tens of minutes), a full warm copy (minutes), both regions active (seconds, but you must handle conflicts).
**Do the sum:** an hour down costs 10 lakh, the second region 3 lakh a month. Then decide.
**Practise:** a failover that was never tried does not work. Switch over on purpose twice a year.
**Question:** What if a whole region goes down?
**Answer:** Traffic goes to another region through DNS or anycast. Its database copy becomes the leader; with async copying the last seconds may be lost (your RPO). Caches start cold and capacity must be there, so let users in gradually.

## Auto Scaling
(Level 15) Add or remove machines based on CPU, QPS or queue length.
Warm-up time, cooldown, min/max. Databases do not auto scale easily.
**A rule in numbers:** keep CPU at 60%, never fewer than 3 machines and never more than 40, add quickly (after 1 minute), remove slowly (after 10). The slow removal stops it from going up and down all the time.
**Choose the right signal:** for workers it is the age of the queue, not CPU. A worker that waits for an API has a low CPU and a long queue.
**A trap:** more app servers open more database connections and can bring the database down. Use a pooler.
**Question:** When is scheduled scaling better?
**Answer:** When you know the peak ahead: lunch time for food delivery, a sale at midnight, a match at 7 pm. New machines need minutes, so automatic scaling comes too late for a sudden jump. Schedule the base and let automatic scaling handle the rest.

## Serverless and Containers
- **Containers** (Docker) package the app with its dependencies; **Kubernetes** runs, restarts and scales them.
- **Serverless** (Lambda, Vercel Functions): you give code, the platform runs it per request and bills per use.
- Serverless limits: cold starts, time limits, no local state, many short database connections (use a pooler).
**Compare the cost:** a function that runs 100 ms, one million times a month, costs a few dollars, and nothing when nobody calls. The same work at a steady 500 requests a second all day is cheaper on containers that are always busy.
**A cold start** is the time to start a new copy: 100 ms for a small JavaScript function, seconds for a big Java one. Keep the package small, or pay for a few warm ones.
**Question:** When would you not use serverless?
**Answer:** For steady heavy traffic, long jobs, open connections such as WebSockets, very strict latency, or when you need special hardware. For odd jobs, webhooks and traffic that comes and goes it is a great fit.

## Data Privacy and Retention
**Personal data** is anything that can lead to a person: name, phone, address, location, even an IP address. Laws such as India's DPDP Act and Europe's GDPR say what you may do with it.
- **Collect less:** what you do not have cannot leak. Do you need the birthday, or just "over 18"?
- **Purpose and consent:** say what it is for, ask clearly, and let people take their yes back.
- **Rights:** see my data, correct it, delete it.
- **Retention:** every table has an end date for its rows. A job deletes them.
- **Protect:** encrypt on disk and on the way, limit who can read, and log who did.
- **Pseudonyms:** replace names by an id and keep the link apart. That is still personal data; it is *anonymous* only when nobody can go back.
**Deleting is harder than it sounds:** the data is also in replicas, caches, the search index, logs, the warehouse, backups and at your partners. Keep a map of where each kind lives. Send one "user deleted" event that every service handles and confirms. Backups run out by themselves after, say, 30 days.
**A useful trick:** encrypt each person's data with their own key. Throw the key away, and all copies become unreadable, also those in backups.
**Common mistake:** real customer data in a test system or in log lines. Mask it before copying, and never log whole requests.
**Question:** A user asks you to delete everything, but tax law says invoices must be kept. What do you do?
**Answer:** Delete or make anonymous all that is not needed, keep only the invoice with the fields the law asks for, lock it away from daily use, set its own end date, and tell the user clearly what is kept and why.
