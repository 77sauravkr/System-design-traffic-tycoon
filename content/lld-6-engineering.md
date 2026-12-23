# LLD: Engineering Practices

## Dependency Injection
An object should not create its own dependencies; they are passed in.
- **Constructor** injection (preferred), setter, field.
- An IoC container (Spring) does the wiring for you.
```js
new UserService(new PostgresRepo(), new SmtpMailer());
```
**What it changes in a test:** `new UserService(new FakeRepo(), new FakeMailer())`. No database, no real mail, and the test runs in a millisecond.
**Where the real objects are made:** in one place at the start of the program, often called the composition root. A framework only automates this list.
**A smell it reveals:** a constructor with nine parameters says that the class does too much.
**Question:** Why is constructor injection better than field injection?
**Answer:** The object is complete from the start, the fields can be final, and a missing dependency shows up at once instead of as a null later. You can also build it in a test without a framework.

## Exception Handling
- **Checked vs unchecked** (Java): checked ones must be caught.
- Catch specific exceptions, never an empty `catch`.
- Create domain errors: `InsufficientBalanceError`.
- Close resources with `finally` or try-with-resources.
- A clear message for the user, full details in the log (without passwords or tokens).
**Expected or not:** "not enough money" is an expected result; return it or throw a domain error that the caller handles. "Database not reachable" is not; let it go up, log it once and answer 500.
**Wrap it, keep the cause:** `throw new OrderSaveError(orderId, cause)`. Without the cause you lose the only hint.
**Log once:** if every layer logs and throws again, one problem fills five pages.
**Question:** Where would you handle exceptions: repository, service or controller?
**Answer:** The repository turns database errors into its own. The service handles the ones it can do something about, such as trying again or undoing a step. The controller, or one global handler, turns the rest into a status code and a clear message.

## Resilient Systems
- **Timeout:** no remote call without one.
- **Retry:** exponential backoff + jitter, only for idempotent work.
- **Circuit breaker:** closed → open → half-open.
- **Bulkhead:** a separate pool per dependency.
- **Fallback / graceful degradation.**
**Put them in this order:** bulkhead around everything, then the circuit breaker, then the retry, and a timeout on each single try. And limit the whole: three tries of 2 seconds are 6 seconds for the user.
**Backoff in numbers:** wait about 100 ms, 200 ms, 400 ms, each with a random part. Without the random part all clients come back at the same moment.
**Question:** What is a retry storm and how do you stop it?
**Answer:** A service is slow, every caller tries three times, so it gets three times the load exactly when it is weak. With several layers that each retry, 3 × 3 × 3 = 27. Retry in one layer only, with backoff and jitter, allow retries for only about 10% of the calls, and open the circuit.

## API Design
- Resources are nouns: `GET /orders/42`, `POST /orders`.
- GET is safe; PUT and DELETE are idempotent; POST is not (use an idempotency key).
- Status: 200, 201, 400, 401, 403, 404, 409, 429, 500.
- Pagination (cursor), versioning, rate limits, a clear error body.
**A good error body:** `{ "code": "SEAT_TAKEN", "message": "Seat A5 has just been booked", "requestId": "…" }`. The code is for programs, the message for people, the id for your support team.
**Changing it later:** adding a field is safe. Renaming or removing one breaks someone. Then make `/v2` and give people months to move.
**Pages:** `?cursor=abc&limit=20`. With `?page=500` the database must read and throw away 10,000 rows.
**Question:** What if the payment API is called twice?
**Answer:** The client sends the same `Idempotency-Key` both times. The server finds the first result under this key and returns it, so the card is charged once. Without a key it cannot know whether you meant to pay twice.

## Database Design
1. Entities and relationships (ER). A foreign key for 1-N, a join table for N-N.
2. **Normalize** (1NF, 2NF, 3NF) to avoid duplicates; sometimes denormalize for reads.
3. Add indexes based on the queries.
4. Constraints: primary key, unique, foreign key, check.
Avoid N+1 queries in ORMs.
**From the text to tables:** "a member borrows copies of books" gives `members`, `books`, `copies` and `loans`. The loan has its own data (dates), so it is a table and not just a link.
**Normal forms in one line:** every column depends on the key, the whole key, and nothing but the key.
**Money** is an integer in the smallest unit or `DECIMAL`, never a float. **Times** are stored in UTC.
**Question:** Design the schema for a library system.
**Answer:** `books(id, isbn UNIQUE, title)`, `copies(id, book_id, status)`, `members(id, name)`, `loans(id, copy_id, member_id, due, returned_at)`, `authors` with a join table `book_authors`. A unique index on `loans(copy_id) WHERE returned_at IS NULL` makes sure a copy is lent once.

## Streaming Protocols
- **HTTP progressive:** the whole file downloads gradually.
- **HLS / DASH:** small chunks of the file, quality chosen by network speed (adaptive bitrate). Cached on CDNs.
- **RTMP:** live upload. **WebRTC:** very low delay, calls.
**How much delay:** HLS 6 to 30 seconds, low-latency HLS 2 to 5, WebRTC under half a second. The less delay you want, the less you can cache, and the more it costs.
**A manifest** is a small text file that lists the qualities and, for each, the addresses of the pieces. Since the pieces are ordinary files, any CDN can hold them.
**Question:** How does Netflix reduce buffering?
**Answer:** Boxes with popular films stand inside the networks of internet providers, close to you. The player keeps many seconds in advance and changes quality piece by piece. The film is encoded scene by scene, so quiet scenes need little data.

## Repository Pattern
Hide data access behind a collection-like interface: `userRepo.findById(id)`, `userRepo.save(user)`.
Business code does not know whether it is SQL, Mongo or memory; tests use an in-memory one.
**Name methods in the words of the business:** `findOverdueLoans(today)` instead of `query(sql)`. The SQL stays inside, and the service reads like the task.
**Careful with** one general repository with `findAll` and filters for everything. It hides nothing. And if you load orders and then each customer one by one, you have the N+1 problem; offer `findWithCustomer`.
**Question:** What should not go into a repository? (Business rules.)

## MVC Pattern
- **Model:** data and rules. **View:** what the user sees. **Controller:** takes input, calls the model, picks the view.
- Variants: MVP, MVVM (the view binds to a view model).
**One click through it:** the user presses "like". The controller gets the event and calls `post.like(user)`. The model changes and tells its listeners. The view draws the new number.
**A fat controller** is the usual mistake: rules end up there and cannot be used by the app or a job. Keep it to a few lines.
**Question:** Where does validation belong?
**Answer:** Twice. The controller (or the form) checks the form: is it a number, is it filled in? The model checks the rules: is there enough stock? The model's check can never be skipped, because other callers do not pass the form.

## Specification Pattern
Each business rule is an object that answers yes or no, and rules combine with and, or, not.
```js
const cheap = (p) => p.price < 500;
const inStock = (p) => p.stock > 0;
const and = (...rules) => (x) => rules.every((r) => r(x));
products.filter(and(cheap, inStock));
```
**When it pays off:** the same rule is needed to filter a list, to check one object and to build a query. With one object per rule you name it once: `isAdult`, `hasValidLicence`.
**When not:** two fixed conditions. A plain `if` is easier to read.
**Question:** Design product filters that can be combined freely.
**Answer:** A class per filter: `PriceBelow(500)`, `Brand("x")`, `InStock()`, plus `And`, `Or` and `Not`. The user's choices become a list and are joined with `And`. A new filter is a new class. For a big table give each a `toSql()` as well.

## Game Loop Pattern
A game repeats: read input, update the state, draw.
```js
function frame(now) { update(now - last); draw(); last = now; requestAnimationFrame(frame); }
```
Use the elapsed time (or a fixed step) so speed does not depend on the machine. The traffic simulation in this app runs in ticks.
**A fixed step:** collect the time that has passed, and while there are at least 16 ms, call `update(16)` once. Then draw. The physics is then the same on every machine, and a slow computer draws fewer pictures instead of moving slower.
**A trap:** after the tab was in the background, 30 seconds have passed. Cap the elapsed time, or the player flies through the wall.
**Question:** Why separate `update` from `draw`?
**Answer:** They have different speeds: rules may run 60 times a second and drawing 144 times, or 30 on a weak phone. And you can test the rules without a screen, or run them on a server.
