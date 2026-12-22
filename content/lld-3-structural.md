# LLD: Structural Patterns

## Adapter Pattern
A plug that connects two interfaces that do not match.
```js
class RazorpayAdapter {
  constructor(sdk) { this.sdk = sdk; }
  pay(rupees) { return this.sdk.createCharge({ amountPaise: rupees * 100 }); }
}
```
If you change the third-party library, only the adapter changes.
**Question:** How would you connect an old XML service to a new JSON app?

## Decorator Pattern
Add behaviour by wrapping an object in layers, without changing its class.
```js
let coffee = new Coffee();           // 100
coffee = new Milk(coffee);           // +20
coffee = new Sugar(coffee);          // +5
```
Every decorator keeps the same interface. Middleware, Java I/O streams.
**Question:** What would happen if you did this with inheritance? (Class explosion.)

## Facade Pattern
A simple front door to a complicated subsystem.
```js
class OrderFacade {
  placeOrder(cart) { inventory.reserve(cart); payment.charge(cart); shipping.create(cart); }
}
```
**Question:** Facade vs Adapter? (Facade makes it simpler, Adapter makes it compatible.)

## Composite Pattern
Treat a single item and a group the same way. A tree structure.
```js
class File { size() { return this.bytes; } }
class Folder { size() { return this.children.reduce((s, c) => s + c.size(), 0); } }
```
Menus, org charts, UI component trees.
**Question:** Design a file system.

## Proxy Pattern
A stand-in in front of the real object that controls access to it.
- **Virtual:** load only when needed (lazy image).
- **Protection:** permission check.
- **Caching / Remote:** remember results, hide the network.
**Question:** Proxy and Decorator code looks the same; what differs? (Intent: controlling access vs adding features.)

## Bridge Pattern
Keep two independent dimensions in separate hierarchies and join them by composition.
`Remote` (basic, advanced) × `Device` (TV, radio): 2+2 classes instead of 2×2.
```js
class Remote { constructor(device) { this.device = device; } toggle() { this.device.power(); } }
```
**Question:** Design notifications (urgent, normal) × channels (SMS, email).

## Flyweight Pattern
Share the data that is the same across a huge number of objects.
- **Intrinsic** (shared): font, texture. **Extrinsic** (passed in): position.
10,000 trees in a game, one `TreeType` object.
**Question:** How would a text editor save memory for each character?
