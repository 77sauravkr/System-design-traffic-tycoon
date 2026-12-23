# LLD: Basics

## What is Low Level Design
HLD says which services and databases there will be. LLD says which classes, interfaces and relationships live inside one service.
- LLD interview: 45–90 min, often working code (machine coding).
- They check: the right classes, easy to extend, edge cases, clean names.
**How it is judged:** the interviewer changes a rule after 40 minutes ("now add a monthly pass"). If you add one class, the design is good. If you must touch five, it is not. So keep asking yourself what is likely to change.
**Levels of detail:** you need class names, their main fields, the public methods and who holds whom. You rarely need every getter.
**Question:** Explain the difference between HLD and LLD with one example.
**Answer:** Food delivery. HLD: an order service, a payment service, a queue and a location store, and how they talk. LLD: inside the order service, an `Order` with `OrderLine`s, a status that allows only certain steps, and a `PricingStrategy` for offers.

## The 4 pillars of OOP
- **Encapsulation:** data is private and changes only through methods. `account.withdraw(100)`, never `balance` directly.
- **Abstraction:** show what it does, hide how. `payment.pay()`.
- **Inheritance:** `SavingsAccount extends Account`. Only when it really is an "is-a".
- **Polymorphism:** same call, different behaviour. `Cache.route()` and `Database.route()` in the game.
**Seen in one example:** `Account` keeps `balance` private and checks in `withdraw` that there is enough (encapsulation). A caller knows `withdraw`, not how it is stored (abstraction). `SavingsAccount` adds interest (inheritance). A list of accounts gets `monthEnd()`, and each kind does its own thing (polymorphism).
**The one that matters most** in interviews is polymorphism: it replaces long `if type == …` chains.
**Question:** Why is composition preferred over inheritance?
**Answer:** Inheritance ties the child to every detail of the parent, and you can have only one parent. With composition you hold small parts and can swap them while the program runs. Inherit only when the child can always stand in for the parent.

## Class relationships
- **Association:** Teacher and Student know each other.
- **Aggregation:** a Team has Players; delete the Team and the Players survive.
- **Composition:** a House has Rooms; delete the House and the Rooms go too.
- **Dependency:** used briefly, such as a method parameter.
**Two questions to find it:** does one belong to the other? If yes, does it die with it? Yes and yes: composition. Yes and no: aggregation. Only knows it: association. Only uses it inside one method: dependency.
**In code** all of them look like a field or a parameter. The difference is who creates it and who deletes it: `Order` makes its own `OrderItem`s, while a `Team` is given `Player`s from outside.
**Question:** Which relationship is between Order and OrderItem? (Composition.)

## DRY, KISS, YAGNI
- **DRY:** write each rule in one place only.
- **KISS:** try the simplest solution first.
- **YAGNI:** do not build what you do not need yet.
Forcing 5 patterns into an interview answer is a mistake. Start with a simple design, then add a pattern where change is expected.
**An example of YAGNI:** the task says "pay by card". Do not build a plugin system for ten methods. Write `CardPayment` behind a small `PaymentMethod` interface; that costs three lines and leaves the door open.
**An example of KISS:** a list and a loop over 50 parking spots is fine. Say that you would use a queue per spot type if there were 50,000.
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
**Find the reasons:** who could ask for a change to this class? If accounting asks about tax, the database team about tables and the office about paper size, there are three reasons, so it should be three classes.
**Do not overdo it:** a class with one method for every small step is just as hard to read. Things that always change together belong together.
**Question:** How do you spot a "God class"?
**Answer:** It has many hundred lines, a name such as `Manager` or `Utils`, a constructor with ten dependencies, and shows up in nearly every change. Describe the class in one sentence: if you need "and" twice, split it.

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
**When to apply it:** the first time write it simply. When the second variant arrives, take out the interface. Guessing every future change makes code that is flexible in all the wrong places.
**Somewhere the choice must be made:** a factory or a map `{ upi: Upi, card: Card }` still changes when you add a type. That is fine; it is one line in one place.
**Question:** Which patterns give you OCP? (Strategy, Decorator, Factory.)
**Answer:** Strategy for a rule that varies, Decorator for adding on top, Factory for choosing the class, Observer for new reactions to an event, Template Method for steps that differ.

## LSP: Liskov Substitution
Using a child where the parent is expected must not break the program.
- `Square extends Rectangle` where `setWidth` also changes the height: broken.
- `Penguin extends Bird` where `fly()` throws: wrong hierarchy. Make a separate `FlyingBird`.
**The rule in daily words:** a child may accept more and promise more, never less. If the parent takes any amount, the child may not refuse amounts above 100. If the parent never returns null, neither may the child.
**The square again:** code sets width 5 and height 4 and expects an area of 20. A square gives 16. In geometry a square is a rectangle; in this program it is not.
**Question:** What does an override with `throw new Error('not supported')` tell you?
**Answer:** The hierarchy is wrong: the child is not a real version of the parent. Split the interface so that this class does not have the method at all, and callers cannot make the mistake.

## ISP: Interface Segregation
Do not force a class to implement methods it does not need.
- Split a big `Machine { print(); scan(); fax() }` into `Printer`, `Scanner`, `Fax`.
- A simple printer implements only `Printer`.
**What goes wrong with a fat interface:** a simple printer must write `fax() { throw … }`. Every caller can now call it and fail while running. And when `fax` changes, the printer has to be compiled and tested again.
**In practice:** name interfaces after what the caller needs: `Readable`, `Closeable`, `Refundable`. A class may implement several.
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
**Which way the arrow points:** without it `OrderService → MySqlRepo`. With it `OrderService → OrderRepo ◁┄ MySqlRepo`. The interface belongs to the service and says what it needs, and the database code follows it.
**Not for everything:** you do not need an interface for `String` or a date helper. Use it at the edges: database, network, clock, random numbers. Those are the things a test wants to replace.
**Question:** Are DIP and Dependency Injection the same? (No: DIP is the principle, DI is a technique.)

## UML
A language for explaining a design with diagrams. Two are enough for interviews: **class diagram** (structure) and **sequence diagram** (calls over time).
Also: use case (who does what), activity (flow), state (how state changes).
**Enough for a whiteboard:** a box with the class name, two or three fields and methods, and lines with an arrow. Write `1` and `*` at the ends. Nobody checks whether your diamond is filled correctly if you say "the lot owns its floors".
**Start with** four to six classes. Add others while you talk, or the board gets too full to think.
**Question:** When would you draw a sequence diagram? (To explain a flow across several objects.)
**Answer:** When the order of calls matters: a payment with a webhook, a login with a token, a retry after a timeout. The class diagram shows who exists; the sequence shows who talks first.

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
**Read a line as a sentence:** `Order 1 ◆── * OrderLine` is "one order owns many lines". `OrderLine * ──> 1 Product` is "each line points to one product, and a product is in many lines".
**A check:** follow every arrow and ask whether the class really needs to know the other. Arrows in both directions between two classes are a warning.
**Question:** Draw ParkingLot, Floor and Spot for a parking lot.
**Answer:** `ParkingLot 1 ◆── * Floor`, `Floor 1 ◆── * Spot`. A spot has a type and an optional vehicle. `Ticket ──> Spot` with the time of entry. The lot uses `<<FeeStrategy>>`.

## Sequence diagram
```
User      ATM        Bank
 |--card-->|          |
 |--PIN--->|--verify->|
 |         |<--ok-----|
 |<--menu--|          |
```
Objects across the top, time going down. Solid arrow is a call, dashed arrow a reply. `alt` is if-else, `loop` repeats.
**Draw it from the outside in:** first the person, then the class that takes the call, then its helpers. Each arrow is one method call, so writing the diagram gives you the list of methods for free.
**It shows problems early:** if one object sends arrows to eight others, it knows too much.
**Question:** Draw the "place order" sequence, including the payment failure branch.
**Answer:** User → OrderService: `place`. OrderService → Inventory: `reserve`. OrderService → Payment: `charge`. `alt` success: Order becomes `PAID`, reply "ok". `alt` failure: OrderService → Inventory: `release`, Order becomes `CANCELLED`, reply "payment failed".

## How to do an LLD interview
1. **Clarify (5 min):** which features, which are out, how many users, concurrency?
2. **Find entities:** nouns become classes, verbs become methods.
3. **Relationships and enums:** who holds what, which states exist.
4. **Interfaces:** use Strategy where change is expected (pricing, payment, matching).
5. **Code:** get the happy path working, then edge cases.
6. **Discuss concurrency and extension.**
**Mistake:** coding without asking questions; making everything a Singleton.
**The first two minutes, for a parking lot:** "One lot or many? Which vehicle types? Is the fee per hour? Can several gates work at once? Should I write running code?" Then: "I will leave out the payment provider and the display boards. Is that all right?"
**While coding,** talk about what you skip: "In real life I would lock the spot here." A sentence like that is worth more than ten perfect getters.
**Keep ten minutes** to run it, test one edge case and answer "what if".

## Classes and Objects
A **class** is a blueprint: fields (state) and methods (behaviour). An **object** is one instance with its own state.
- A constructor puts the object into a valid state.
- Static members belong to the class, not to each object.
**A valid object from the first moment:** if a `Car` always needs a number plate, ask for it in the constructor and refuse an empty one. Then no other method has to check it again.
**Equal or the same:** two objects with equal fields are still two objects. In Java, write `equals` and `hashCode` together, or the object gets lost in a `HashMap`.
**Question:** Design a `Car` class. Which fields should never be changed from outside?
**Answer:** The plate, the chassis number and the model are fixed at birth. Fuel and distance change, but only through `refuel()` and `drive(km)`, never directly, since a distance must not go down.

## Enums
A fixed set of named values: `OrderStatus`, `VehicleType`.
```js
const Status = Object.freeze({ PLACED: 'PLACED', SHIPPED: 'SHIPPED' });
```
Better than loose strings or numbers: typos are caught and the choices are visible. Java enums can also hold fields and methods.
**An enum with rules:** `PLACED.next = [PAID, CANCELLED]`. Now `order.moveTo(status)` checks one list, and a wrong step is impossible everywhere.
**Storing them:** save the name (`"SHIPPED"`), not the position. If someone adds a value in the middle, all saved numbers would mean something else.
**Question:** When would you replace an enum with classes? (When each value needs different behaviour.)

## Interfaces
A contract: what a class can do, not how.
- Code written against an interface accepts any implementation.
- Interface vs abstract class: a class can implement many interfaces; an abstract class can share state and code.
- JavaScript has no interfaces; the shape of the object is the contract (duck typing). TypeScript checks it.
**Small ones are best:** `interface Clock { now() }` looks silly until you want to test "the seat is free again after 8 minutes". Pass a fake clock, move it forward, done.
**In JavaScript** you can still write the contract down in a comment or a base class that throws "not implemented".
**Question:** Why "program to an interface, not an implementation"?
**Answer:** The caller then needs only the promise, not the class. You can swap MySQL for memory in a test, add a new payment type without touching checkout, and two people can work at once: one on each side of the contract.

## Realization
A class **implementing** an interface: `UpiPayment ┄┄▷ PaymentMethod`. A dashed line with a hollow arrow.
Inheritance (solid line) shares code; realization only promises behaviour.
**How it differs from inheritance:** `Dog extends Animal` gets code for free and is tied to it. `UpiPayment implements PaymentMethod` gets nothing but a list of duties, so changes on either side do not leak.
**You can combine them:** an interface for callers and an abstract class with shared code for those who want it.
**Question:** Draw three payment types behind one interface.
**Answer:** `<<PaymentMethod>> pay(amount)` on top. `UpiPayment`, `CardPayment` and `CashPayment` below, each with a dashed line and a hollow arrow pointing up. `Checkout ──> <<PaymentMethod>>`.

## Law of Demeter
Talk only to your direct friends: your own fields, your parameters and objects you create.
```js
order.customer.wallet.balance -= total; // knows too much
order.pay(total);                       // ask instead
```
**Why the second line is better:** `order.pay(total)` lets the order decide. Tomorrow the customer may have two wallets or a credit limit; only `Order` or `Customer` changes, not the twenty places that reached into the wallet.
**An exception:** chains on plain data or on a builder (`list.filter().map()`) are fine, since they do not dig into someone's private parts.
**Question:** Why are long chains like `a.b.c.d` risky?
**Answer:** Your code depends on the shape of four classes at once. Any of them can change, or be null, and it breaks. It also usually means that the logic sits in the wrong class.

## Separation of Concerns
Each part handles one kind of work: UI, business rules, data access.
You can then change the database without touching the rules, and test the rules without a screen.
**A test for it:** could you replace the website by a command line tool without touching the price rules? Could you test the discount without a database? If yes, the parts are separate.
**How it slips:** one SQL query in the button handler "just for now". Soon the same rule lives in three handlers with three small differences.
**Question:** What goes in the controller, the service and the repository?
**Answer:** Controller: read the request, check its form, call the service, choose the status code. Service: the business rules and the transaction. Repository: load and save, no decisions.

## Coupling and Cohesion
- **Cohesion:** how closely the things inside one class belong together. Aim high.
- **Coupling:** how much one class depends on another's details. Aim low.
- Lower coupling with interfaces, events and dependency injection.
**Measure it with a change:** "add a middle name". If you open two files, coupling is low. If you open fourteen, it is high.
**From tight to loose:** changing another class's fields, calling its methods, calling an interface, sending an event. Looser is not always better: events make the flow harder to follow.
**Question:** What does a class named `Utils` usually say about cohesion?
**Answer:** That it is low. Dates, strings and tax have nothing in common except that nobody found a better home for them. Move each function next to the data it works on, such as `Money`, `DateRange` or `Slug`.

## Composition over Inheritance
Build behaviour from parts instead of a deep class tree.
```js
class Duck { constructor(flying, sound) { this.flying = flying; this.sound = sound; } }
```
Parts can be swapped at run time and there is no class explosion. Inherit only for a true "is-a".
**The explosion:** coffee with milk, sugar or cream, in three sizes. With inheritance that is a class for each mix, 24 of them. With parts it is one `Coffee` with a list of extras.
**Rule of thumb:** say "has a" and "is a" out loud. A car *has an* engine. A manager *is an* employee today, and *has a* role that may change tomorrow, so the role is better as a part.
**Question:** How would you fix a `Bird` hierarchy where some birds cannot fly?
**Answer:** Take flying out of `Bird`. Give each bird a `MoveBehaviour`: `Fly`, `Swim`, `Walk`. The penguin gets `Swim`. No method throws, and a bird with a broken wing can change its behaviour.

## Use Case Diagram
Actors (stick figures) and what they can do (ovals) inside the system boundary.
Actor `Customer` → *Place order*, *Cancel order*; actor `Admin` → *Add product*.
- `«include»`: always part of it. `«extend»`: sometimes.
**When it helps:** at the very start, to agree on what the system does and for whom. It says nothing about how.
**Good use cases** are goals of a person: "Withdraw cash", not "Click button" or "Check PIN". Checking the PIN is a step that several goals include.
**Question:** List the actors and use cases of an ATM.
**Answer:** Actors: customer, bank employee, the bank's system. The customer can withdraw cash, deposit, see the balance and change the PIN; all of them «include» "Log in". The employee refills the cash. The bank's system confirms each booking.

## Activity Diagram
A flowchart of a process: actions, decisions (diamonds), parallel branches (bars).
```
(start) → Choose seat → <available?> ── no ──→ Choose seat
                            │ yes
                          Pay → <success?> → Ticket → (end)
```
**Compared with the others:** a state diagram follows one object; an activity diagram follows a process that may cross many. Use columns ("swimlanes") to show who does each step: customer, shop, bank.
**Parallel bars** mean both branches must finish: "send the bill" and "pack the parcel" can happen together, and only then does shipping start.
**Question:** Draw the checkout flow of a shop.
**Answer:** Start → review cart → `<in stock?>` no → back to cart; yes → address → pay → `<paid?>` no → choose another method; yes → bar: create the invoice and tell the warehouse → bar → show the confirmation → end.

## State Machine Diagram
The states of one object and the events that move it between them.
```
PLACED ──pay──> PAID ──ship──> SHIPPED ──deliver──> DELIVERED
PLACED ──cancel──> CANCELLED
```
Anything not drawn must be rejected by the code.
**From drawing to code:** a map `{ PLACED: { pay: 'PAID', cancel: 'CANCELLED' }, PAID: { ship: 'SHIPPED' } }`. The method looks up the event for the current state and throws if it is not there. That is the whole machine.
**Ask for every state:** what if the event comes twice? `pay` on a paid order must do nothing or say so, not charge again.
**Question:** Draw the states of an elevator.
**Answer:** `IDLE`, `MOVING_UP`, `MOVING_DOWN`, `DOOR_OPEN`, `MAINTENANCE`. A request moves it from idle to a moving state; reaching the floor opens the door; the timer closes it, and then it goes on or becomes idle. It can never move while the door is open.
