# LLD: Basics

## What is Low Level Design
HLD says which services and databases there will be. LLD says which classes, interfaces and relationships live inside one service.
- LLD interview: 45–90 min, often working code (machine coding).
- They check: the right classes, easy to extend, edge cases, clean names.
**Question:** Explain the difference between HLD and LLD with one example.

## The 4 pillars of OOP
- **Encapsulation:** data is private and changes only through methods. `account.withdraw(100)`, never `balance` directly.
- **Abstraction:** show what it does, hide how. `payment.pay()`.
- **Inheritance:** `SavingsAccount extends Account`. Only when it really is an "is-a".
- **Polymorphism:** same call, different behaviour. `Cache.route()` and `Database.route()` in the game.
**Question:** Why is composition preferred over inheritance?

## Class relationships
- **Association:** Teacher and Student know each other.
- **Aggregation:** a Team has Players; delete the Team and the Players survive.
- **Composition:** a House has Rooms; delete the House and the Rooms go too.
- **Dependency:** used briefly, such as a method parameter.
**Question:** Which relationship is between Order and OrderItem? (Composition.)

## DRY, KISS, YAGNI
- **DRY:** write each rule in one place only.
- **KISS:** try the simplest solution first.
- **YAGNI:** do not build what you do not need yet.
Forcing 5 patterns into an interview answer is a mistake. Start with a simple design, then add a pattern where change is expected.
**Question:** When does DRY hurt? (When two things only look the same.)

## SRP: Single Responsibility
A class should have only one reason to change.
```js
// Wrong: Invoice does the maths, the database and the printing
class Invoice { total() {} saveToDb() {} print() {} }
// Right
class Invoice { total() {} }
class InvoiceRepository { save(invoice) {} }
class InvoicePrinter { print(invoice) {} }
```
**Question:** How do you spot a "God class"?

## OCP: Open Closed
You should add new behaviour without editing old code.
```js
// Wrong: the if grows with every new payment type
if (type === 'upi') {} else if (type === 'card') {}
// Right
class Upi { pay(amt) {} }
class Card { pay(amt) {} }
checkout(method) { method.pay(total); }
```
**Question:** Which patterns give you OCP? (Strategy, Decorator, Factory.)

## LSP: Liskov Substitution
Using a child where the parent is expected must not break the program.
- `Square extends Rectangle` where `setWidth` also changes the height: broken.
- `Penguin extends Bird` where `fly()` throws: wrong hierarchy. Make a separate `FlyingBird`.
**Question:** What does an override with `throw new Error('not supported')` tell you?

## ISP: Interface Segregation
Do not force a class to implement methods it does not need.
- Split a big `Machine { print(); scan(); fax() }` into `Printer`, `Scanner`, `Fax`.
- A simple printer implements only `Printer`.
**Question:** ISP vs SRP? (ISP looks from the client side, SRP from the class side.)

## DIP: Dependency Inversion
High level code should not depend on low level concrete code; both depend on an abstraction.
```js
class OrderService {
  constructor(repo) { this.repo = repo; } // MySqlRepo or MemoryRepo, either works
  place(order) { this.repo.save(order); }
}
```
Benefit: in tests you can pass a fake repo.
**Question:** Are DIP and Dependency Injection the same? (No: DIP is the principle, DI is a technique.)

## UML
A language for explaining a design with diagrams. Two are enough for interviews: **class diagram** (structure) and **sequence diagram** (calls over time).
Also: use case (who does what), activity (flow), state (how state changes).
**Question:** When would you draw a sequence diagram? (To explain a flow across several objects.)

## Reading a class diagram
```
+------------------+
|     Account      |
| - balance: int   |   - private, + public, # protected
| + withdraw(amt)  |
+------------------+
A ──▷ B    A extends B (hollow arrow)
A ┄┄▷ B    A implements B
A ◆── B    composition      A ◇── B  aggregation
A ──> B    association      A ┄┄> B  dependency
```
Multiplicity: `1`, `0..1`, `*`.
**Question:** Draw ParkingLot, Floor and Spot for a parking lot.

## Sequence diagram
```
User      ATM        Bank
 |--card-->|          |
 |--PIN--->|--verify->|
 |         |<--ok-----|
 |<--menu--|          |
```
Objects across the top, time going down. Solid arrow is a call, dashed arrow a reply. `alt` is if-else, `loop` repeats.
**Question:** Draw the "place order" sequence, including the payment failure branch.

## How to do an LLD interview
1. **Clarify (5 min):** which features, which are out, how many users, concurrency?
2. **Find entities:** nouns become classes, verbs become methods.
3. **Relationships and enums:** who holds what, which states exist.
4. **Interfaces:** use Strategy where change is expected (pricing, payment, matching).
5. **Code:** get the happy path working, then edge cases.
6. **Discuss concurrency and extension.**
**Mistake:** coding without asking questions; making everything a Singleton.

## Classes and Objects
A **class** is a blueprint: fields (state) and methods (behaviour). An **object** is one instance with its own state.
- A constructor puts the object into a valid state.
- Static members belong to the class, not to each object.
**Question:** Design a `Car` class. Which fields should never be changed from outside?

## Enums
A fixed set of named values: `OrderStatus`, `VehicleType`.
```js
const Status = Object.freeze({ PLACED: 'PLACED', SHIPPED: 'SHIPPED' });
```
Better than loose strings or numbers: typos are caught and the choices are visible. Java enums can also hold fields and methods.
**Question:** When would you replace an enum with classes? (When each value needs different behaviour.)

## Interfaces
A contract: what a class can do, not how.
- Code written against an interface accepts any implementation.
- Interface vs abstract class: a class can implement many interfaces; an abstract class can share state and code.
- JavaScript has no interfaces; the shape of the object is the contract (duck typing). TypeScript checks it.
**Question:** Why "program to an interface, not an implementation"?

## Realization
A class **implementing** an interface: `UpiPayment ┄┄▷ PaymentMethod`. A dashed line with a hollow arrow.
Inheritance (solid line) shares code; realization only promises behaviour.
**Question:** Draw three payment types behind one interface.

## Law of Demeter
Talk only to your direct friends: your own fields, your parameters and objects you create.
```js
order.customer.wallet.balance -= total; // knows too much
order.pay(total);                       // ask instead
```
**Question:** Why are long chains like `a.b.c.d` risky?

## Separation of Concerns
Each part handles one kind of work: UI, business rules, data access.
You can then change the database without touching the rules, and test the rules without a screen.
**Question:** What goes in the controller, the service and the repository?

## Coupling and Cohesion
- **Cohesion:** how closely the things inside one class belong together. Aim high.
- **Coupling:** how much one class depends on another's details. Aim low.
- Lower coupling with interfaces, events and dependency injection.
**Question:** What does a class named `Utils` usually say about cohesion?

## Composition over Inheritance
Build behaviour from parts instead of a deep class tree.
```js
class Duck { constructor(flying, sound) { this.flying = flying; this.sound = sound; } }
```
Parts can be swapped at run time and there is no class explosion. Inherit only for a true "is-a".
**Question:** How would you fix a `Bird` hierarchy where some birds cannot fly?

## Use Case Diagram
Actors (stick figures) and what they can do (ovals) inside the system boundary.
Actor `Customer` → *Place order*, *Cancel order*; actor `Admin` → *Add product*.
- `«include»`: always part of it. `«extend»`: sometimes.
**Question:** List the actors and use cases of an ATM.

## Activity Diagram
A flowchart of a process: actions, decisions (diamonds), parallel branches (bars).
```
(start) → Choose seat → <available?> ── no ──→ Choose seat
                            │ yes
                          Pay → <success?> → Ticket → (end)
```
**Question:** Draw the checkout flow of a shop.

## State Machine Diagram
The states of one object and the events that move it between them.
```
PLACED ──pay──> PAID ──ship──> SHIPPED ──deliver──> DELIVERED
PLACED ──cancel──> CANCELLED
```
Anything not drawn must be rejected by the code.
**Question:** Draw the states of an elevator.
