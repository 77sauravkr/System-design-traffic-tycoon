# LLD: Behavioural Patterns

## Iterator Pattern
Hand out items one at a time and hide the inner structure of the collection.
```js
class Playlist { *[Symbol.iterator]() { yield* this.songs; } }
for (const song of playlist) {}
```
**Question:** Write an inorder iterator for a binary tree.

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
**Question:** Observer vs Pub/Sub? (Pub/Sub has a broker in the middle.)

## Strategy
Keep each algorithm in its own object and swap them.
```js
class Checkout { constructor(pricing) { this.pricing = pricing; } total(c) { return this.pricing(c); } }
```
Round robin vs weighted load balancing in the game. The most useful pattern in LLD interviews.
**Question:** Strategy vs State? (The caller picks a Strategy; a State changes itself.)

## Command Pattern
Turn an action into an object, so it can be queued, logged and undone.
```js
class AddText { execute() { doc.add(this.t); } undo() { doc.remove(this.t.length); } }
```
Undo/redo from a history stack.
**Question:** Design undo/redo for a text editor.

## Template Method
The parent holds the outline of an algorithm; children fill in some steps.
```js
class DataImporter {
  run() { const raw = this.read(); const rows = this.parse(raw); this.save(rows); }
}
```
**Question:** How is it different from Strategy? (Template uses inheritance, Strategy uses composition.)

## State Pattern
Behaviour changes when the object's state changes, without long if-else chains.
```js
class Idle { insertCoin(m) { m.state = new HasCoin(); } }
class HasCoin { select(m) { m.dispense(); m.state = new Idle(); } }
```
Vending machine, order status, traffic signal.
**Question:** Draw the states and transitions of a vending machine.

## Chain of Responsibility
A request moves along a line until someone handles it.
`Auth → RateLimit → Validation → Controller` (middleware). ATM: 500 → 200 → 100 notes.
```js
class Handler { setNext(h) { this.next = h; return h; } handle(r) { return this.next?.handle(r); } }
```
**Question:** Design logger levels or support escalation.

## Visitor Pattern
Add new operations on an object structure without changing it.
Every node calls `accept(visitor)`; the visitor has one method per type.
- Adding an operation is easy, adding a node type is hard.
**Question:** How would you add area and export-to-XML to shapes?

## Mediator Pattern
Objects do not talk to each other directly; they talk through a middle object.
Chat rooms, air traffic control. N×N connections shrink to N.
**Question:** When does a Mediator become a God object?

## Memento Pattern
Save an object's past state and restore it without exposing its internals.
```js
const snapshot = editor.save();   // Memento
editor.restore(snapshot);
```
**Question:** Would you do undo with Command or Memento? (Memento when the state is small.)

## Interpreter Pattern
Represent a small language as a tree of objects, each able to evaluate itself.
```js
class Num { constructor(n) { this.n = n; } value() { return this.n; } }
class Add { constructor(a, b) { this.a = a; this.b = b; } value() { return this.a.value() + this.b.value(); } }
new Add(new Num(2), new Num(3)).value(); // 5
```
Rule engines, search filters, calculators. For a big grammar use a parser library instead.
**Question:** Design a filter like `price < 500 AND brand = "x"`.

## Null Object Pattern
Instead of returning `null`, return an object that does nothing, so callers need no checks.
```js
const silentLogger = { log() {} };
class Service { constructor(logger = silentLogger) { this.logger = logger; } }
```
- Do not use it where the caller must know that something is missing.
**Question:** Where could it hide a bug?
