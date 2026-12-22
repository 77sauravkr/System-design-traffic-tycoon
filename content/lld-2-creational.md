# LLD: Creational Patterns

## What are Design Patterns
Well-known solutions to design problems that keep coming back.
- **Creational:** how objects get created.
- **Structural:** how objects combine into bigger structures.
- **Behavioural:** how objects share work.
Use a pattern only when you really have its problem.
**Question:** Which pattern did you use in your project, and why?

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
**Question:** What is wrong with writing `new` directly?

## Builder Pattern
Build an object with many optional fields step by step.
```js
const req = new RequestBuilder('/users').method('POST').header('auth', t).body(data).build();
```
- Validate in `build()`; the object is immutable after that.
**Question:** How would you improve a constructor with 10 parameters?

## Abstract Factory
A factory that creates a whole family of objects that belong together.
```js
const dark = { button: () => new DarkButton(), checkbox: () => new DarkCheckbox() };
const light = { button: () => new LightButton(), checkbox: () => new LightCheckbox() };
```
Factory Method makes one product; Abstract Factory makes a set of related products.
**Question:** Design a cross-platform UI, or a set of AWS/GCP clients.

## Prototype Pattern
Make a new object by copying an existing one, when creating is expensive.
```js
const copy = structuredClone(templateDocument);
```
- **Shallow copy:** inner objects are shared. **Deep copy:** everything is separate.
- `structuredClone` does not keep class methods (the prototype); write your own `clone()` for classes.
**Question:** How would you create 1000 identical enemies in a game?
