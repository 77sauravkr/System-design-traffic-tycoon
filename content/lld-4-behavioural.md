# LLD: Behavioural Patterns

## Iterator Pattern
Hand out items one at a time and hide the inner structure of the collection.
```js
class Playlist { *[Symbol.iterator]() { yield* this.songs; } }
for (const song of playlist) {}
```
**Lazy is the big win:** an iterator makes the next item only when asked. You can walk a file of 50 GB or an endless series, and stop after ten.
**In JavaScript** a generator is the short way: `*[Symbol.iterator]() { yield … }`, and then `for … of` and spread work.
**A trap:** changing the collection while walking over it. Java throws an error; in JavaScript you may skip items.
**Question:** Write an inorder iterator for a binary tree.
**Answer:** Keep a stack. At the start push the root and all its left children. `next()` pops a node, then pushes its right child and all left children of that. Each node is pushed once, so `next()` is O(1) on average, with O(height) memory.

## Observer Pattern
When one object changes, every subscriber is told.
```js
class Subject {
  #subs = new Set();
  subscribe(fn) { this.#subs.add(fn); return () => this.#subs.delete(fn); }
  emit(event) { this.#subs.forEach((fn) => fn(event)); }
}
```
UI events, notifications. Forgetting to unsubscribe is a memory leak.
**Details that interviewers ask about:** what if a listener throws? Catch it, so that the others still hear the news. What if one unsubscribes while you are telling them? Walk over a copy of the list. What if one is slow? Give it the event through a queue.
**Push or pull:** send the new value along, or just say "changed" and let the listener ask.
**Question:** Observer vs Pub/Sub? (Pub/Sub has a broker in the middle.)

## Strategy
Keep each algorithm in its own object and swap them.
```js
class Checkout { constructor(pricing) { this.pricing = pricing; } total(c) { return this.pricing(c); } }
```
Round robin vs weighted load balancing in the game. The most useful pattern in LLD interviews.
**In small:** in JavaScript a function is enough: `prices.sort(byPrice)`. Use a class when the strategy has settings or several methods.
**Who chooses?** Not the class that uses it. A factory or the settings pick it from the user's choice, so that no `if` creeps back in.
**Typical places:** fares, discounts, routing, matching, sorting, compression.
**Question:** Strategy vs State? (The caller picks a Strategy; a State changes itself.)

## Command Pattern
Turn an action into an object, so it can be queued, logged and undone.
```js
class AddText { execute() { doc.add(this.t); } undo() { doc.remove(this.t.length); } }
```
Undo/redo from a history stack.
**What a command carries:** everything needed to do it, and to undo it. `DeleteText` must remember the deleted text, or there is nothing to bring back.
**More uses:** a job on a queue is a command that was written down. A macro is a list of commands. A log of commands can be replayed after a crash.
**Question:** Design undo/redo for a text editor.
**Answer:** Two stacks. Doing something runs the command, pushes it on "undo" and empties "redo". Undo pops it, reverses it and pushes it on "redo". Join quick letters into one command, so that undo takes back a word and not a letter.

## Template Method
The parent holds the outline of an algorithm; children fill in some steps.
```js
class DataImporter {
  run() { const raw = this.read(); const rows = this.parse(raw); this.save(rows); }
}
```
**Hooks:** some steps must be filled in by the child, others are empty and may be. A report always loads, formats and saves; `addFooter()` is optional.
**Turned around:** the parent calls the child, not the other way ("don't call us, we call you"). Test frameworks work like that: `beforeEach`, your test, `afterEach`.
**Weak side:** the order is fixed, and changing the parent changes every child.
**Question:** How is it different from Strategy? (Template uses inheritance, Strategy uses composition.)

## State Pattern
Behaviour changes when the object's state changes, without long if-else chains.
```js
class Idle { insertCoin(m) { m.state = new HasCoin(); } }
class HasCoin { select(m) { m.dispense(); m.state = new Idle(); } }
```
Vending machine, order status, traffic signal.
**Before and after:** ten methods, each with a `switch` over five states, are fifty small pieces spread around. With the pattern each state is a class that shows all it can do at a glance.
**A lighter form:** if the behaviour is just "allowed or not", a map of allowed steps is enough. Use classes when each state really acts differently.
**Question:** Draw the states and transitions of a vending machine.
**Answer:** `Idle` –coin→ `HasMoney` –choose→ `Dispensing` –done→ `Idle`. In `HasMoney`, cancel gives the money back and leads to `Idle`. In `Idle`, choosing only shows the price. In `Dispensing`, a coin is returned. When the last item is gone: `SoldOut`, until it is refilled.

## Chain of Responsibility
A request moves along a line until someone handles it.
`Auth → RateLimit → Validation → Controller` (middleware). ATM: 500 → 200 → 100 notes.
```js
class Handler { setNext(h) { this.next = h; return h; } handle(r) { return this.next?.handle(r); } }
```
**Two styles:** the first who can handle it stops the chain (support levels), or everyone does a part and passes it on (middleware, notes in an ATM).
**Order is a decision:** check the rate limit before the login, or attackers make you hash passwords all day.
**Think of the end:** what happens if nobody takes it? Add a last link that answers clearly.
**Question:** Design logger levels or support escalation.
**Answer:** Support: `Bot → Agent → Manager`, each with `canHandle(ticket)` and a `next`. Logger: every handler has a lowest level, writes the message if it is high enough and passes it on, so an ERROR lands in the console, in the file and in the mail.

## Visitor Pattern
Add new operations on an object structure without changing it.
Every node calls `accept(visitor)`; the visitor has one method per type.
- Adding an operation is easy, adding a node type is hard.
**Why `accept` is needed:** `visitor.visit(shape)` alone would choose the method by the declared type `Shape`. `shape.accept(visitor)` first finds the real shape, and that calls `visitCircle(this)`. This is called double dispatch.
**Where it fits:** compilers. The kinds of nodes hardly change, but there are many operations: check types, optimise, print.
**Question:** How would you add area and export-to-XML to shapes?
**Answer:** `AreaVisitor` and `XmlVisitor`, each with `visitCircle` and `visitSquare`. Every shape has a single line: `accept(v) { return v.visitCircle(this) }`. A third operation needs no change to the shapes, but a triangle needs one in every visitor.

## Mediator Pattern
Objects do not talk to each other directly; they talk through a middle object.
Chat rooms, air traffic control. N×N connections shrink to N.
**An example:** a form where "country" changes the list of cities, which switches the pay button on. Without a middle, each field knows the others. With one, each only says "I changed", and the form decides.
**Compared with Observer:** an observer list just spreads news. A mediator knows the players and holds the rules between them. They are often used together.
**Question:** When does a Mediator become a God object?
**Answer:** When it knows the inner details of everyone and grows with each feature. Keep only the rules *between* objects there, leave each object's own rules inside it, and split it by topic (one per screen or room).

## Memento Pattern
Save an object's past state and restore it without exposing its internals.
```js
const snapshot = editor.save();   // Memento
editor.restore(snapshot);
```
**Three roles:** the editor makes and restores snapshots, the snapshot is closed to everyone else, and the history only stores it without looking inside. So private fields stay private.
**Watch the memory:** 1,000 snapshots of a 1 MB document are 1 GB. Keep the last 50, store only the difference, or save one every few seconds.
**You know it from** save points in games and rollback in databases.
**Question:** Would you do undo with Command or Memento? (Memento when the state is small.)

## Interpreter Pattern
Represent a small language as a tree of objects, each able to evaluate itself.
```js
class Num { constructor(n) { this.n = n; } value() { return this.n; } }
class Add { constructor(a, b) { this.a = a; this.b = b; } value() { return this.a.value() + this.b.value(); } }
new Add(new Num(2), new Num(3)).value(); // 5
```
Rule engines, search filters, calculators. For a big grammar use a parser library instead.
**The two steps:** a parser turns text into a tree, and the tree evaluates itself. `price < 500 AND stock > 0` becomes `And(Less(price, 500), Greater(stock, 0))`. The pattern is about the second part.
**Never use `eval`** on what a user typed. A tree can only do what your classes allow.
**Question:** Design a filter like `price < 500 AND brand = "x"`.
**Answer:** Classes `Compare(field, operator, value)`, `And`, `Or` and `Not`, each with `test(row)`. The parser splits the text into words and builds the tree, where AND binds more tightly than OR. The same tree can also produce SQL with parameters.

## Null Object Pattern
Instead of returning `null`, return an object that does nothing, so callers need no checks.
```js
const silentLogger = { log() {} };
class Service { constructor(logger = silentLogger) { this.logger = logger; } }
```
- Do not use it where the caller must know that something is missing.
**An example:** `new NoDiscount()` with `apply(total) { return total }`. The cart always calls `discount.apply`, with no `if`. In the same way a `SilentLogger` keeps tests quiet.
**Rule:** it must be a true, harmless answer to the question. "No discount" is one. "No customer" is usually an error.
**Question:** Where could it hide a bug?
**Answer:** When saving fails quietly: a `NullRepository` that was left in by mistake accepts every order and stores none, and nobody notices for days. Use it for optional helpers, never for things that must happen.
