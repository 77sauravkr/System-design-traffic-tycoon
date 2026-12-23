# LLD: Interview Tips

## How to approach machine coding
90 to 120 minutes of working code.
1. Read twice; write down the required features and the optional ones.
2. 10 minutes of design: classes and their methods.
3. Get one full flow running early, then add features.
4. Keep data in memory; add a small demo or tests.
**Mistake:** a perfect design that does not run.
**A time plan for 90 minutes:** 10 to read and ask, 10 to sketch, 40 for the main flow, 15 for extra features, 10 to test, 5 to clean up.
**What reviewers look at first:** does it run, can I follow the main method, where would a new type go, and what happens with wrong input. A `main` or a few tests that show the features save them time.
**If time runs out:** a small program that works beats a big one that does not compile. Leave a note on what you would do next.

## Identifying entities and relationships
- Underline nouns (candidate classes) and verbs (candidate methods).
- Drop nouns that are just a field (name, price).
- Ask of each pair: owns, has, uses, or is a?
- Separate the thing from its use: Book and BookCopy, Show and ShowSeat.
**A worked sentence:** "A customer books one or more seats for a show and pays." Nouns: customer, seat, show, (booking), payment. Verbs: book, pay. "Booking" is not in the text as a noun, but it is the thing with an id, a time and a status, so it is the most important class.
**Look for the hidden ones:** when a link between two things has its own data, it is a class: loan, enrolment, ticket.
**Question:** Which entities are in a parking lot?
**Answer:** `ParkingLot`, `Floor`, `Spot`, `Vehicle`, `Ticket`, `Gate` and `Payment`, plus the rules `FeeStrategy` and `SpotStrategy`. Colour and plate are only fields of a vehicle.

## Writing clean code
- Names that say intent; small functions that do one thing.
- Return early instead of nesting.
- No magic numbers; no commented-out code.
- Comments explain why, not what.
- Handle errors where you can do something about them.
**One function, before and after:** `process(d, f, true)` tells you nothing. `sendInvoice(order, { asPdf: true })` needs no comment.
**Levels:** a function should read on one level. `checkout()` calls `reserveStock()`, `charge()` and `confirm()`; it does not also open a database connection.
**Question:** Which of your own functions would you split first, and why?
**Answer:** The one with the most "and" in its description, or the one you scroll in. Cut it where a comment says what the next block does: that comment is the name of the new function.

## Choosing a design pattern
Start from the problem:
- Behaviour that varies → Strategy. Behaviour that depends on state → State.
- Notify many → Observer. Undo or queue actions → Command.
- Create without naming the class → Factory. Many optional fields → Builder.
- Wrap to add → Decorator; to adapt → Adapter; to simplify → Facade.
**Say the problem first, then the name:** "The fee rule will change and there are three of them, so I put each behind one interface. That is Strategy." An interviewer trusts this more than "I use Strategy here".
**Pairs that get mixed up:** Strategy and State: who changes it? Decorator and Proxy: adding or controlling? Factory and Builder: which class, or which parts?
**Question:** When is using no pattern the right answer?
**Answer:** When there is only one variant and no sign of a second, when an `if` with two branches is clearer, or when a function passed as a parameter does the job. A pattern has a price: more classes to read.

## Handling concurrency in interviews
1. Find the shared, changing data (seat, stock, balance).
2. Name the race: two users, same seat.
3. Pick a fix: lock per item, atomic database update, optimistic version check.
4. Mention deadlock (lock order) and what happens across many servers.
**Words you can use:** "Two gates could pick the same spot. I make `take(spot)` one atomic step: compare and set from FREE to TAKEN. The loser gets false and looks for the next spot." Then: "With several servers I would do this in the database with a conditional update."
**Do not lock everything:** one lock around the whole parking lot is correct and slow. Say so, and offer one lock per spot.
**Question:** Two people buy the last item. Walk through your design.
**Answer:** Shared data: the stock number. The race: both read 1. The fix: `UPDATE … SET stock = stock - 1 WHERE id = ? AND stock > 0`. One changes a row, the other none and gets "sold out". Hold the item for a few minutes during payment and give it back if the payment fails.
