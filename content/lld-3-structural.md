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
**Where to put it:** at the border of your code. Inside, everything speaks your words (`charge(paise)`); only the adapter knows that Stripe wants cents and Razorpay wants a different name.
**It also translates errors:** the library's `ECONNRESET` becomes your `PaymentUnavailable`.
**Common mistake:** letting the library's own objects slip through, so that its names spread everywhere after all.
**Question:** How would you connect an old XML service to a new JSON app?
**Answer:** Write the interface the app wants, for example `getCustomer(id)` returning a plain object. The adapter builds the XML, calls the old service, reads the answer and fills the object. When the old service is replaced, you write a second adapter.

## Decorator Pattern
Add behaviour by wrapping an object in layers, without changing its class.
```js
let coffee = new Coffee();           // 100
coffee = new Milk(coffee);           // +20
coffee = new Sugar(coffee);          // +5
```
Every decorator keeps the same interface. Middleware, Java I/O streams.
**Order matters:** `cache(retry(api))` keeps only good results. `retry(cache(api))` asks the cache again on each try. Think of layers: the outer one is asked first.
**A real stack:** a plain client, then one that logs, one that retries, one that caches. Each has 15 lines, can be tested alone and can be left out.
**Question:** What would happen if you did this with inheritance? (Class explosion.)
**Answer:** A class for every mix: `CachedApi`, `RetryApi`, `CachedRetryApi`, `LoggedCachedRetryApi`. With 4 extras there are 16 mixes. With wrapping there are 4 classes, and you choose the mix while the program runs.

## Facade Pattern
A simple front door to a complicated subsystem.
```js
class OrderFacade {
  placeOrder(cart) { inventory.reserve(cart); payment.charge(cart); shipping.create(cart); }
}
```
**An example:** `videoConverter.convert(file, 'mp4')` hides the reader, codec, sound mixer and writer. Most callers want just that. Experts can still use the parts.
**In a web app** the service layer is a facade: the controller calls `orders.place()`, and stock, payment and mail happen behind it.
**Careful:** it should pass work on, not do it all. When it holds rules itself, it is a God class.
**Question:** Facade vs Adapter? (Facade makes it simpler, Adapter makes it compatible.)

## Composite Pattern
Treat a single item and a group the same way. A tree structure.
```js
class File { size() { return this.bytes; } }
class Folder { size() { return this.children.reduce((s, c) => s + c.size(), 0); } }
```
Menus, org charts, UI component trees.
**The heart of it:** `size()` of a file returns its bytes. `size()` of a folder returns the sum of `size()` of its children. The caller does not ask which one it has; recursion does the rest.
**One decision:** is `add(child)` on the shared interface? Then a file has a method it cannot do (against LSP). Usually keep it only on the folder.
**Question:** Design a file system.
**Answer:** `Node` with `name` and `size()`. `File` holds text. `Folder` holds a map of name → node, which gives fast lookup and no double names. A path is split at `/` and walked from the root. Moving a folder into itself must be refused.

## Proxy Pattern
A stand-in in front of the real object that controls access to it.
- **Virtual:** load only when needed (lazy image).
- **Protection:** permission check.
- **Caching / Remote:** remember results, hide the network.
**You use them already:** an ORM object that loads its orders only when you touch them; a gRPC stub that looks like a local object; a Spring method with `@Transactional`.
**The danger:** it looks like a cheap call and is not. A loop over 100 users with `user.orders` can send 100 queries.
**In JavaScript** `new Proxy(target, { get … })` is built in; Vue uses it to notice changes.
**Question:** Proxy and Decorator code looks the same; what differs? (Intent: controlling access vs adding features.)

## Bridge Pattern
Keep two independent dimensions in separate hierarchies and join them by composition.
`Remote` (basic, advanced) × `Device` (TV, radio): 2+2 classes instead of 2×2.
```js
class Remote { constructor(device) { this.device = device; } toggle() { this.device.power(); } }
```
**How to notice the need:** class names made of two words that mix freely: `UrgentSms`, `UrgentEmail`, `NormalSms`. Two reasons to grow in one tree means it should be two trees.
**Bridge or Strategy?** The code is alike. Strategy swaps one algorithm; Bridge splits a whole class family into "what" and "how", planned from the start.
**Question:** Design notifications (urgent, normal) × channels (SMS, email).
**Answer:** `Notification` (`Urgent`, `Normal`) decides what to say and how often to repeat. It holds a `Channel` (`Sms`, `Email`), which only knows how to send. A new channel is one class and works with every kind.

## Flyweight Pattern
Share the data that is the same across a huge number of objects.
- **Intrinsic** (shared): font, texture. **Extrinsic** (passed in): position.
10,000 trees in a game, one `TreeType` object.
**Do the sum:** 10,000 trees with a 1 MB picture each would need 10 GB. One shared `TreeType` plus 10,000 small objects with a position needs about 1 MB, plus a little.
**Two rules:** the shared part must never change, and a factory hands it out: `getType('oak')` makes it once and returns the same one afterwards.
**You know it from** Java's string pool and `Integer.valueOf`.
**Question:** How would a text editor save memory for each character?
**Answer:** Each different letter with its font and size is one shared object. The document stores only which object stands at which place. Better still, store runs: "200 letters in this style" is a single entry.
