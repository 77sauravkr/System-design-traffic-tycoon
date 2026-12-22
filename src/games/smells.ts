import type { Question } from '../practice/quiz';

const make = (topic: string, rows: [string, string, string[], string][]): Question[] =>
  rows.map(([q, code, options, why]) => ({ topic, q, code, options, why }));

export const SMELLS: Question[] = [
  ...make('Spot the broken principle', [
    ['Which principle is broken?', 'class User {\n  save() { db.insert(this); }\n  sendWelcomeEmail() { smtp.send(this.email); }\n  renderProfile() { return `<h1>${this.name}</h1>`; }\n}', ['Single Responsibility', 'Liskov Substitution', 'Interface Segregation', 'Dependency Inversion'], 'Storage, email and HTML are three reasons to change.'],
    ['Which principle is broken?', 'area(shape) {\n  if (shape.type === "circle") return 3.14 * shape.r ** 2;\n  if (shape.type === "square") return shape.side ** 2;\n}', ['Open/Closed', 'Single Responsibility', 'Law of Demeter', 'YAGNI'], 'Every new shape means editing this function.'],
    ['Which principle is broken?', 'class ReadOnlyList extends List {\n  add() { throw new Error("read only"); }\n}', ['Liskov Substitution', 'Open/Closed', 'DRY', 'Single Responsibility'], 'Code that accepts a List now crashes.'],
    ['Which principle is broken?', 'class Robot implements Worker {\n  work() { /* ... */ }\n  eat() { throw new Error("no"); }\n  sleep() { throw new Error("no"); }\n}', ['Interface Segregation', 'Dependency Inversion', 'KISS', 'Open/Closed'], 'The Worker interface is too fat.'],
    ['Which principle is broken?', 'class ReportService {\n  db = new MySqlDatabase("localhost");\n}', ['Dependency Inversion', 'Liskov Substitution', 'Interface Segregation', 'DRY'], 'The service creates and depends on a concrete database.'],
    ['Which rule is broken?', 'const city = order.getCustomer().getAddress().getCity().name;', ['Law of Demeter', 'Liskov Substitution', 'Open/Closed', 'YAGNI'], 'The caller knows the whole chain of objects.'],
  ]),
  ...make('Which pattern fixes it?', [
    ['What fixes this?', 'pay(type) {\n  if (type === "card") { /* 30 lines */ }\n  else if (type === "upi") { /* 30 lines */ }\n  else if (type === "wallet") { /* 30 lines */ }\n}', ['Strategy', 'Singleton', 'Observer', 'Flyweight'], 'Put each way of paying behind one interface.'],
    ['What fixes this?', 'publish(video) {\n  emailService.send(video);\n  pushService.send(video);\n  analytics.track(video);\n  // one more line for every new team\n}', ['Observer', 'Adapter', 'Builder', 'Prototype'], 'Listeners subscribe; publish stays unchanged.'],
    ['What fixes this?', 'new Pizza("large", true, false, true, null, null, "thin", false);', ['Builder', 'Facade', 'State', 'Mediator'], 'Named steps replace a long list of arguments.'],
    ['What fixes this?', 'press() {\n  if (this.mode === "idle") ...\n  else if (this.mode === "playing") ...\n}\nstop() {\n  if (this.mode === "idle") ...\n  else if (this.mode === "playing") ...\n}', ['State', 'Iterator', 'Composite', 'Proxy'], 'Each mode becomes an object with its own press and stop.'],
    ['What fixes this?', '// Their SDK: makePayment(paise, ref)\n// Your code expects: pay(rupees)', ['Adapter', 'Decorator', 'Factory', 'Memento'], 'Translate one interface into the other.'],
    ['What fixes this?', 'class CachedLoggedRetryingClient extends LoggedRetryingClient {}\nclass CachedRetryingClient extends RetryingClient {}', ['Decorator', 'Bridge', 'Visitor', 'Singleton'], 'Wrap features around the client in any order.'],
  ]),
  ...make('Spot the bug', [
    ['Two requests run this together. What goes wrong?', 'if (seat.free) {\n  await charge(user);\n  seat.free = false;\n}', ['Both can book the same seat', 'The loop never ends', 'Memory leak', 'Nothing'], 'Check and update must be one atomic step.'],
    ['What can go wrong?', '// thread 1\nlock(a); lock(b);\n// thread 2\nlock(b); lock(a);', ['Deadlock', 'Stack overflow', 'Cache stampede', 'Nothing'], 'Take locks in the same order everywhere.'],
    ['What is wrong with this retry?', 'while (true) {\n  try { return await pay(order); }\n  catch {}\n}', ['It can charge twice and never stops', 'It is too slow to compile', 'It hides no errors', 'Nothing'], 'Limit retries, back off and use an idempotency key.'],
    ['What is the risk?', 'query("SELECT * FROM users WHERE name = \'" + name + "\'")', ['SQL injection', 'Deadlock', 'Race condition', 'Nothing'], 'Use parameters, never string joining.'],
  ]),
];
