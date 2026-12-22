# LLD: Engineering Practices

## Dependency Injection
An object should not create its own dependencies; they are passed in.
- **Constructor** injection (preferred), setter, field.
- An IoC container (Spring) does the wiring for you.
```js
new UserService(new PostgresRepo(), new SmtpMailer());
```
**Question:** Why is constructor injection better than field injection?

## Exception Handling
- **Checked vs unchecked** (Java): checked ones must be caught.
- Catch specific exceptions, never an empty `catch`.
- Create domain errors: `InsufficientBalanceError`.
- Close resources with `finally` or try-with-resources.
- A clear message for the user, full details in the log (without passwords or tokens).
**Question:** Where would you handle exceptions: repository, service or controller?

## Resilient Systems
- **Timeout:** no remote call without one.
- **Retry:** exponential backoff + jitter, only for idempotent work.
- **Circuit breaker:** closed → open → half-open.
- **Bulkhead:** a separate pool per dependency.
- **Fallback / graceful degradation.**
**Question:** What is a retry storm and how do you stop it?

## API Design
- Resources are nouns: `GET /orders/42`, `POST /orders`.
- GET is safe; PUT and DELETE are idempotent; POST is not (use an idempotency key).
- Status: 200, 201, 400, 401, 403, 404, 409, 429, 500.
- Pagination (cursor), versioning, rate limits, a clear error body.
**Question:** What if the payment API is called twice?

## Database Design
1. Entities and relationships (ER). A foreign key for 1-N, a join table for N-N.
2. **Normalize** (1NF, 2NF, 3NF) to avoid duplicates; sometimes denormalize for reads.
3. Add indexes based on the queries.
4. Constraints: primary key, unique, foreign key, check.
Avoid N+1 queries in ORMs.
**Question:** Design the schema for a library system.

## Streaming Protocols
- **HTTP progressive:** the whole file downloads gradually.
- **HLS / DASH:** small chunks of the file, quality chosen by network speed (adaptive bitrate). Cached on CDNs.
- **RTMP:** live upload. **WebRTC:** very low delay, calls.
**Question:** How does Netflix reduce buffering?

## Repository Pattern
Hide data access behind a collection-like interface: `userRepo.findById(id)`, `userRepo.save(user)`.
Business code does not know whether it is SQL, Mongo or memory; tests use an in-memory one.
**Question:** What should not go into a repository? (Business rules.)

## MVC Pattern
- **Model:** data and rules. **View:** what the user sees. **Controller:** takes input, calls the model, picks the view.
- Variants: MVP, MVVM (the view binds to a view model).
**Question:** Where does validation belong?

## Specification Pattern
Each business rule is an object that answers yes or no, and rules combine with and, or, not.
```js
const cheap = (p) => p.price < 500;
const inStock = (p) => p.stock > 0;
const and = (...rules) => (x) => rules.every((r) => r(x));
products.filter(and(cheap, inStock));
```
**Question:** Design product filters that can be combined freely.

## Game Loop Pattern
A game repeats: read input, update the state, draw.
```js
function frame(now) { update(now - last); draw(); last = now; requestAnimationFrame(frame); }
```
Use the elapsed time (or a fixed step) so speed does not depend on the machine. The traffic simulation in this app runs in ticks.
**Question:** Why separate `update` from `draw`?
