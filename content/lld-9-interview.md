# LLD: Interview Tips

## How to approach machine coding
90 to 120 minutes of working code.
1. Read twice; write down the required features and the optional ones.
2. 10 minutes of design: classes and their methods.
3. Get one full flow running early, then add features.
4. Keep data in memory; add a small demo or tests.
**Mistake:** a perfect design that does not run.

## Identifying entities and relationships
- Underline nouns (candidate classes) and verbs (candidate methods).
- Drop nouns that are just a field (name, price).
- Ask of each pair: owns, has, uses, or is a?
- Separate the thing from its use: Book and BookCopy, Show and ShowSeat.
**Question:** Which entities are in a parking lot?

## Writing clean code
- Names that say intent; small functions that do one thing.
- Return early instead of nesting.
- No magic numbers; no commented-out code.
- Comments explain why, not what.
- Handle errors where you can do something about them.
**Question:** Which of your own functions would you split first, and why?

## Choosing a design pattern
Start from the problem:
- Behaviour that varies → Strategy. Behaviour that depends on state → State.
- Notify many → Observer. Undo or queue actions → Command.
- Create without naming the class → Factory. Many optional fields → Builder.
- Wrap to add → Decorator; to adapt → Adapter; to simplify → Facade.
**Question:** When is using no pattern the right answer?

## Handling concurrency in interviews
1. Find the shared, changing data (seat, stock, balance).
2. Name the race: two users, same seat.
3. Pick a fix: lock per item, atomic database update, optimistic version check.
4. Mention deadlock (lock order) and what happens across many servers.
**Question:** Two people buy the last item. Walk through your design.
