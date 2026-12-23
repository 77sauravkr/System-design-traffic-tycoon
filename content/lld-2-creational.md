# LLD: Creational Patterns

## What are Design Patterns
Well-known solutions to design problems that keep coming back.
- **Creational:** how objects get created.
- **Structural:** how objects combine into bigger structures.
- **Behavioural:** how objects share work.
Use a pattern only when you really have its problem.
**Where they come from:** four authors collected 23 of them in a book in 1994 ("Gang of Four"). Their main gift is a shared language: "put a decorator around it" saves five minutes of drawing.
**How to learn them:** for each, remember one problem and one place you have already used it. Express middleware is Chain of Responsibility, React's context is close to dependency injection, `addEventListener` is Observer.
**Question:** Which pattern did you use in your project, and why?
**Answer:** Pick a true one and start with the pain: "We had an `if` for each payment provider and broke UPI while adding cards. I put each behind one interface, so the next provider was one new file." Then name the pattern: Strategy.

## Singleton
Only one object of a class in the whole app. Config, logger, connection pool.
```js
class Config {
  static #instance;
  static get() { return (Config.#instance ??= new Config()); }
}
```
- Thread safety in Java: double-checked locking, static holder or enum.
- Downside: hidden global state, hard to test.
**Why people warn about it:** any code can reach it, so the constructor no longer tells you what a class needs. Tests share it, and one test changes the result of the next.
**A better habit:** create one object at the start of the program and pass it to whoever needs it. It is still only one, but not global.
**In JavaScript** a module is loaded once, so `export const config = …` is already a singleton.
**Question:** How can a Singleton be broken? (Reflection, serialization, clone.)

## Factory Method
The choice of which class to create lives in one place.
```js
function createNotification(type) {
  const map = { sms: Sms, email: Email };
  return new map[type]();
}
```
`createComponent(id, type)` in the game is exactly this. In the classic GoF version a subclass decides what to create.
**A useful effect:** checks and defaults sit in one place. `createVehicle('car', plate)` can refuse an unknown type with a clear message instead of failing later.
**With a map:** `const makers = { car: Car, bike: Bike }` and `new makers[type](plate)`. A new type is one more entry.
**Question:** What is wrong with writing `new` directly?
**Answer:** Nothing, for simple things such as `new Date()`. The trouble starts when many places decide which class to create. Then a new type means finding all of them, and a test cannot swap the class.

## Builder Pattern
Build an object with many optional fields step by step.
```js
const req = new RequestBuilder('/users').method('POST').header('auth', t).body(data).build();
```
- Validate in `build()`; the object is immutable after that.
**When it is worth it:** more than about four parameters, many of them optional, or rules across them ("a discount needs a customer"). `build()` is the one place that checks these rules.
**In JavaScript** an object with names does most of this: `createPizza({ size: 'L', cheese: true })`. In Java, which has no named parameters, the builder is much more common.
**Question:** How would you improve a constructor with 10 parameters?
**Answer:** `new User("Asha", null, null, 30, true, false, …)` cannot be read, and swapping two values goes unnoticed. Use a builder with named steps, group fields that belong together into small objects such as `Address`, and ask whether the class does too much.

## Abstract Factory
A factory that creates a whole family of objects that belong together.
```js
const dark = { button: () => new DarkButton(), checkbox: () => new DarkCheckbox() };
const light = { button: () => new LightButton(), checkbox: () => new LightCheckbox() };
```
Factory Method makes one product; Abstract Factory makes a set of related products.
**The point is that things match:** a dark theme gives dark buttons and dark menus. With one factory per theme nobody can mix them by mistake.
**Its weak side:** a new product (say, a slider) means changing every factory. So use it when the kinds of products are stable and the families change.
**Question:** Design a cross-platform UI, or a set of AWS/GCP clients.
**Answer:** `UIFactory` has `button()` and `dialog()`; `MacFactory` and `WindowsFactory` return their own versions. The app gets one factory at the start and never asks which system it runs on. For clouds: `storage()` and `queue()` with an AWS and a GCP version.

## Prototype Pattern
Make a new object by copying an existing one, when creating is expensive.
```js
const copy = structuredClone(templateDocument);
```
- **Shallow copy:** inner objects are shared. **Deep copy:** everything is separate.
- `structuredClone` does not keep class methods (the prototype); write your own `clone()` for classes.
**The classic bug:** `const b = { ...a }` copies only the first level. `b.tags.push('x')` also changes `a`, because both hold the same list.
**Where you meet it:** duplicating a slide or a shape, resetting to a template, making test data from one good example.
**Question:** How would you create 1000 identical enemies in a game?
**Answer:** Load one enemy fully (picture, sound, stats). For each new one, clone it and change position and health. The heavy parts that never change, such as the picture, stay shared; that is Flyweight, and the two work well together.
