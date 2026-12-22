import { eq, ok, throws } from './assert';
import type { Challenge } from './types';

export const PATTERN_CHALLENGES: Challenge[] = [
  {
    id: 'round-robin',
    title: 'Load balancer: Round Robin',
    topic: 'Load Balancer',
    brief: 'next() returns the next server on each call, going back to the first after the last.',
    exports: ['Balancer'],
    starter: `class Balancer {
  constructor(servers) { this.servers = servers; } // [{ id, capacity }]
  next() { return this.servers[0]; }
}`,
    solution: `class Balancer {
  constructor(servers) { this.servers = servers; this.i = 0; }
  next() { return this.servers[this.i++ % this.servers.length]; }
}`,
    tests: [
      ['returns servers in turn', ({ Balancer }) => {
        const b = new Balancer([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
        eq([1, 2, 3, 4].map(() => b.next().id), ['a', 'b', 'c', 'a']);
      }],
    ],
  },
  {
    id: 'weighted',
    title: 'Load balancer: Weighted Round Robin (runs in the game)',
    topic: 'Strategy',
    brief: 'Give each server requests in proportion to its capacity. After it passes, choose "My code" in level 12.',
    exports: ['Balancer'],
    starter: `class Balancer {
  constructor(servers) { this.servers = servers; this.i = 0; } // [{ id, capacity }]
  next() { return this.servers[this.i++ % this.servers.length]; }
}`,
    solution: `class Balancer {
  constructor(servers) { this.servers = servers; this.score = servers.map(() => 0); }
  next() {
    const total = this.servers.reduce((s, x) => s + x.capacity, 0);
    let best = 0;
    this.servers.forEach((x, i) => {
      this.score[i] += x.capacity;
      if (this.score[i] > this.score[best]) best = i;
    });
    this.score[best] -= total;
    return this.servers[best];
  }
}`,
    tests: [
      ['splits by capacity', ({ Balancer }) => {
        const b = new Balancer([{ id: 'big', capacity: 250 }, { id: 's1', capacity: 100 }, { id: 's2', capacity: 100 }]);
        const count: Record<string, number> = {};
        for (let i = 0; i < 900; i++) { const id = b.next().id; count[id] = (count[id] ?? 0) + 1; }
        eq(count, { big: 500, s1: 200, s2: 200 });
      }],
    ],
  },
  {
    id: 'singleton',
    title: 'Singleton',
    topic: 'Singleton',
    brief: 'Config.getInstance() always returns the same object.',
    exports: ['Config'],
    starter: `class Config {
  static getInstance() { return new Config(); }
}`,
    solution: `class Config {
  static instance;
  static getInstance() { return (Config.instance ??= new Config()); }
}`,
    tests: [['only one object', ({ Config }) => ok(Config.getInstance() === Config.getInstance(), 'got two different objects')]],
  },
  {
    id: 'factory',
    title: 'Factory Method',
    topic: 'Factory Method',
    brief: "create('sms' | 'email') returns the right object, whose send(msg) returns 'SMS: msg' or 'EMAIL: msg'. A wrong type throws.",
    exports: ['create'],
    starter: `function create(type) {}`,
    solution: `class Sms { send(m) { return 'SMS: ' + m; } }
class Email { send(m) { return 'EMAIL: ' + m; } }
const types = new Map([['sms', Sms], ['email', Email]]);
function create(type) {
  const Type = types.get(type);
  if (!Type) throw new Error('unknown type ' + type);
  return new Type();
}`,
    tests: [
      ['creates the right object', ({ create }) => eq([create('sms').send('hi'), create('email').send('yo')], ['SMS: hi', 'EMAIL: yo'])],
      ['wrong type throws', ({ create }) => throws(() => create('fax'), 'no error was thrown')],
    ],
  },
  {
    id: 'builder',
    title: 'Builder',
    topic: 'Builder Pattern',
    brief: "new Pizza().size('L').topping('corn').build() → { size: 'L', toppings: ['corn'] }. build() without a size throws.",
    exports: ['Pizza'],
    starter: `class Pizza {}`,
    solution: `class Pizza {
  toppings = [];
  size(s) { this.s = s; return this; }
  topping(t) { this.toppings.push(t); return this; }
  build() {
    if (!this.s) throw new Error('size is required');
    return Object.freeze({ size: this.s, toppings: [...this.toppings] });
  }
}`,
    tests: [
      ['builds by chaining', ({ Pizza }) =>
        eq(new Pizza().size('L').topping('corn').topping('paneer').build(), { size: 'L', toppings: ['corn', 'paneer'] })],
      ['size is required', ({ Pizza }) => throws(() => new Pizza().build(), 'no error was thrown')],
    ],
  },
  {
    id: 'abstract-factory',
    title: 'Abstract Factory',
    topic: 'Abstract Factory',
    brief: "themeFactory('dark' | 'light') returns a factory: button() → 'dark-button', input() → 'dark-input'.",
    exports: ['themeFactory'],
    starter: `function themeFactory(theme) {}`,
    solution: `function themeFactory(theme) {
  return { button: () => theme + '-button', input: () => theme + '-input' };
}`,
    tests: [
      ['the whole family matches', ({ themeFactory }) => {
        const d = themeFactory('dark');
        const l = themeFactory('light');
        eq([d.button(), d.input(), l.button(), l.input()], ['dark-button', 'dark-input', 'light-button', 'light-input']);
      }],
    ],
  },
  {
    id: 'prototype',
    title: 'Prototype',
    topic: 'Prototype Pattern',
    brief: 'Enemy.clone() returns a deep copy: changing the the inventory of the copy must not change the original, and copy.attack() must work.',
    exports: ['Enemy'],
    starter: `class Enemy {
  constructor(hp, inventory) { this.hp = hp; this.inventory = inventory; }
  attack() { return 'hit'; }
  clone() { return this; }
}`,
    solution: `class Enemy {
  constructor(hp, inventory) { this.hp = hp; this.inventory = inventory; }
  attack() { return 'hit'; }
  clone() { return new Enemy(this.hp, structuredClone(this.inventory)); }
}`,
    tests: [
      ['the copy is separate', ({ Enemy }) => {
        const a = new Enemy(10, { items: ['bow'] });
        const b = a.clone();
        b.inventory.items.push('axe');
        eq([a.inventory.items, b.hp, b.attack()], [['bow'], 10, 'hit']);
      }],
    ],
  },
  {
    id: 'adapter',
    title: 'Adapter',
    topic: 'Adapter Pattern',
    brief: 'You are given OldGateway.charge(paise). Adapter.pay(rupees) must pass it the right amount.',
    exports: ['Adapter'],
    starter: `class Adapter {
  constructor(old) { this.old = old; }
  pay(rupees) { return this.old.charge(rupees); }
}`,
    solution: `class Adapter {
  constructor(old) { this.old = old; }
  pay(rupees) { return this.old.charge(rupees * 100); }
}`,
    tests: [['converts rupees to paise', ({ Adapter }) => eq(new Adapter({ charge: (p: number) => p }).pay(5), 500)]],
  },
  {
    id: 'decorator',
    title: 'Decorator',
    topic: 'Decorator Pattern',
    brief: 'Coffee cost 100. new Milk(c) +20, new Sugar(c) +5. All of them have cost().',
    exports: ['Coffee', 'Milk', 'Sugar'],
    starter: `class Coffee { cost() { return 100; } }
class Milk { constructor(inner) {} cost() { return 20; } }
class Sugar { constructor(inner) {} cost() { return 5; } }`,
    solution: `class Coffee { cost() { return 100; } }
class Milk { constructor(inner) { this.inner = inner; } cost() { return this.inner.cost() + 20; } }
class Sugar { constructor(inner) { this.inner = inner; } cost() { return this.inner.cost() + 5; } }`,
    tests: [['layers add up', ({ Coffee, Milk, Sugar }) => eq(new Sugar(new Milk(new Milk(new Coffee()))).cost(), 145)]],
  },
  {
    id: 'facade',
    title: 'Facade',
    topic: 'Facade Pattern',
    brief: 'OrderFacade({inventory, payment, shipping}).place(item) calls all three in this order: reserve, charge, ship.',
    exports: ['OrderFacade'],
    starter: `class OrderFacade {
  constructor(services) { this.services = services; }
  place(item) {}
}`,
    solution: `class OrderFacade {
  constructor(services) { this.services = services; }
  place(item) {
    const { inventory, payment, shipping } = this.services;
    inventory.reserve(item); payment.charge(item); shipping.ship(item);
  }
}`,
    tests: [
      ['in the right order', ({ OrderFacade }) => {
        const log: string[] = [];
        const step = (name: string) => (item: string) => log.push(`${name}:${item}`);
        new OrderFacade({
          inventory: { reserve: step('reserve') }, payment: { charge: step('charge') }, shipping: { ship: step('ship') },
        }).place('pen');
        eq(log, ['reserve:pen', 'charge:pen', 'ship:pen']);
      }],
    ],
  },
  {
    id: 'composite',
    title: 'Composite',
    topic: 'Composite Pattern',
    brief: 'new File(size) and new Folder().add(x). Both have size().',
    exports: ['File', 'Folder'],
    starter: `class File { constructor(bytes) {} size() { return 0; } }
class Folder { add(child) { return this; } size() { return 0; } }`,
    solution: `class File { constructor(bytes) { this.bytes = bytes; } size() { return this.bytes; } }
class Folder {
  children = [];
  add(child) { this.children.push(child); return this; }
  size() { return this.children.reduce((s, c) => s + c.size(), 0); }
}`,
    tests: [['size of a nested folder', ({ File, Folder }) =>
      eq(new Folder().add(new File(5)).add(new Folder().add(new File(7))).size(), 12)]],
  },
  {
    id: 'proxy',
    title: 'Caching Proxy',
    topic: 'Proxy Pattern',
    brief: 'new CachedApi(api).get(key) calls api.get(key) the first time, then answers from the cache.',
    exports: ['CachedApi'],
    starter: `class CachedApi {
  constructor(api) { this.api = api; }
  get(key) { return this.api.get(key); }
}`,
    solution: `class CachedApi {
  constructor(api) { this.api = api; this.cache = new Map(); }
  get(key) {
    if (!this.cache.has(key)) this.cache.set(key, this.api.get(key));
    return this.cache.get(key);
  }
}`,
    tests: [
      ['one real call per key', ({ CachedApi }) => {
        let calls = 0;
        const p = new CachedApi({ get: (k: string) => { calls++; return k + '!'; } });
        eq([p.get('a'), p.get('a'), p.get('b'), calls], ['a!', 'a!', 'b!', 2]);
      }],
    ],
  },
  {
    id: 'bridge',
    title: 'Bridge',
    topic: 'Bridge Pattern',
    brief: "new Urgent(channel).send(msg) calls channel.deliver('URGENT: ' + msg) ; new Normal(channel) sends just msg.",
    exports: ['Urgent', 'Normal'],
    starter: `class Normal { constructor(channel) {} send(msg) {} }
class Urgent extends Normal {}`,
    solution: `class Normal {
  constructor(channel) { this.channel = channel; }
  send(msg) { return this.channel.deliver(msg); }
}
class Urgent extends Normal { send(msg) { return super.send('URGENT: ' + msg); } }`,
    tests: [
      ['works with any channel', ({ Urgent, Normal }) => {
        const sms = { deliver: (m: string) => 'sms ' + m };
        const mail = { deliver: (m: string) => 'mail ' + m };
        eq([new Urgent(sms).send('fire'), new Normal(mail).send('hi')], ['sms URGENT: fire', 'mail hi']);
      }],
    ],
  },
  {
    id: 'flyweight',
    title: 'Flyweight',
    topic: 'Flyweight Pattern',
    brief: 'treeType(name, color) returns the same object for the same name+color.',
    exports: ['treeType'],
    starter: `function treeType(name, color) { return { name, color }; }`,
    solution: `const cache = new Map();
function treeType(name, color) {
  const key = JSON.stringify([name, color]);
  if (!cache.has(key)) cache.set(key, Object.freeze({ name, color }));
  return cache.get(key);
}`,
    tests: [['objects are shared', ({ treeType }) => {
      ok(treeType('oak', 'green') === treeType('oak', 'green'), 'two objects were made for the same type');
      ok(treeType('oak', 'red') !== treeType('oak', 'green'), 'a different colour needs a different object');
    }]],
  },
  {
    id: 'iterator',
    title: 'Iterator',
    topic: 'Iterator Pattern',
    brief: 'for...of over new Tree(node) gives values in order. node = { value, left, right }.',
    exports: ['Tree'],
    starter: `class Tree {
  constructor(root) { this.root = root; }
  *[Symbol.iterator]() {}
}`,
    solution: `class Tree {
  constructor(root) { this.root = root; }
  *[Symbol.iterator]() {
    function* walk(n) { if (!n) return; yield* walk(n.left); yield n.value; yield* walk(n.right); }
    yield* walk(this.root);
  }
}`,
    tests: [['inorder', ({ Tree }) =>
      eq([...new Tree({ value: 2, left: { value: 1 }, right: { value: 4, left: { value: 3 } } })], [1, 2, 3, 4])]],
  },
  {
    id: 'observer',
    title: 'Observer',
    topic: 'Observer Pattern',
    brief: 'subscribe(fn) returns an unsubscribe function. emit(x) sends x to every subscriber.',
    exports: ['Subject'],
    starter: `class Subject {
  subscribe(fn) { return () => {}; }
  emit(value) {}
}`,
    solution: `class Subject {
  subs = new Set();
  subscribe(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }
  emit(value) { this.subs.forEach((fn) => fn(value)); }
}`,
    tests: [['subscribe and unsubscribe', ({ Subject }) => {
      const s = new Subject();
      const seen: string[] = [];
      const stop = s.subscribe((v: number) => seen.push('a' + v));
      s.subscribe((v: number) => seen.push('b' + v));
      s.emit(1); stop(); s.emit(2);
      eq(seen, ['a1', 'b1', 'b2']);
    }]],
  },
  {
    id: 'command',
    title: 'Command (undo/redo)',
    topic: 'Command Pattern',
    brief: 'Editor: type(text), undo(), redo() and a text property. A new type() clears the redo history.',
    exports: ['Editor'],
    starter: `class Editor {
  text = '';
  type(t) { this.text += t; }
  undo() {}
  redo() {}
}`,
    solution: `class Editor {
  text = ''; done = []; undone = [];
  type(t) { this.text += t; this.done.push(t); this.undone = []; }
  undo() { const t = this.done.pop(); if (t === undefined) return; this.text = this.text.slice(0, this.text.length - t.length); this.undone.push(t); }
  redo() { const t = this.undone.pop(); if (t === undefined) return; this.text += t; this.done.push(t); }
}`,
    tests: [['undo, redo, new type', ({ Editor }) => {
      const e = new Editor();
      e.type('ab'); e.type('cd'); e.undo();
      eq(e.text, 'ab');
      e.redo();
      eq(e.text, 'abcd');
      e.undo(); e.type('x'); e.redo();
      eq(e.text, 'abx');
      e.undo(); e.undo(); e.undo();
      eq(e.text, '');
    }]],
  },
  {
    id: 'template',
    title: 'Template Method',
    topic: 'Template Method',
    brief: 'Importer.run(raw) = save(parse(raw)). CsvImporter parse() splits on commas. save returns the array.',
    exports: ['Importer', 'CsvImporter'],
    starter: `class Importer {
  run(raw) {}
  parse(raw) { throw new Error('child must implement this'); }
  save(rows) { return rows; }
}
class CsvImporter extends Importer {}`,
    solution: `class Importer {
  run(raw) { return this.save(this.parse(raw)); }
  parse(raw) { throw new Error('child must implement this'); }
  save(rows) { return rows; }
}
class CsvImporter extends Importer { parse(raw) { return raw.split(','); } }`,
    tests: [
      ['the outline lives in the parent', ({ Importer, CsvImporter }) => {
        eq(new CsvImporter().run('a,b'), ['a', 'b']);
        ok(!Object.hasOwn(CsvImporter.prototype, 'run'), 'do not override run() in the child');
        throws(() => new Importer().run('x'), 'base parse() must throw');
      }],
    ],
  },
  {
    id: 'state',
    title: 'State: Vending Machine',
    topic: 'State Pattern',
    brief: "insert() → select() → 'item'. select() without money throws, insert() twice throws.",
    exports: ['Machine'],
    starter: `class Machine {
  insert() {}
  select() { return 'item'; }
}`,
    solution: `const idle = {
  insert: (m) => { m.state = paid; },
  select: () => { throw new Error('insert money first'); },
};
const paid = {
  insert: () => { throw new Error('money already inserted'); },
  select: (m) => { m.state = idle; return 'item'; },
};
class Machine {
  state = idle;
  insert() { return this.state.insert(this); }
  select() { return this.state.select(this); }
}`,
    tests: [
      ['correct flow', ({ Machine }) => { const m = new Machine(); m.insert(); eq(m.select(), 'item'); }],
      ['wrong flow throws', ({ Machine }) => {
        const m = new Machine();
        throws(() => m.select(), 'got an item without paying');
        m.insert();
        throws(() => m.insert(), 'took money twice');
        m.select();
        throws(() => m.select(), 'two items for one payment');
      }],
    ],
  },
  {
    id: 'chain',
    title: 'Chain of Responsibility: ATM',
    topic: 'Chain of Responsibility',
    brief: 'dispense(amount) returns an object with the count of 500, 200 and 100 notes. Throw if it is not a multiple of 100.',
    exports: ['dispense'],
    starter: `function dispense(amount) { return { 500: 0, 200: 0, 100: 0 }; }`,
    solution: `const note = (value, next) => (amount, out) => {
  out[value] = Math.floor(amount / value);
  return next(amount % value, out);
};
const end = (rest, out) => { if (rest !== 0) throw new Error('needs a multiple of 100'); return out; };
const chain = note(500, note(200, note(100, end)));
function dispense(amount) { return chain(amount, {}); }`,
    tests: [
      ['big notes first', ({ dispense }) => { const r = dispense(1800); eq([r[500], r[200], r[100]], [3, 1, 1]); }],
      ['invalid amount', ({ dispense }) => throws(() => dispense(150), 'no error was thrown')],
    ],
  },
  {
    id: 'visitor',
    title: 'Visitor',
    topic: 'Visitor Pattern',
    brief: 'Circle(r) and Square(a): accept(visitor) calls visitor.circle(this) / visitor.square(this).',
    exports: ['Circle', 'Square'],
    starter: `class Circle { constructor(r) { this.r = r; } accept(visitor) {} }
class Square { constructor(a) { this.a = a; } accept(visitor) {} }`,
    solution: `class Circle { constructor(r) { this.r = r; } accept(v) { return v.circle(this); } }
class Square { constructor(a) { this.a = a; } accept(v) { return v.square(this); } }`,
    tests: [['new operation without changing the classes', ({ Circle, Square }) => {
      const area = { circle: (c: { r: number }) => 3 * c.r * c.r, square: (s: { a: number }) => s.a * s.a };
      const name = { circle: () => 'circle', square: () => 'square' };
      const shapes = [new Circle(1), new Square(2)];
      eq(shapes.map((s) => s.accept(area)), [3, 4]);
      eq(shapes.map((s) => s.accept(name)), ['circle', 'square']);
    }]],
  },
  {
    id: 'mediator',
    title: 'Mediator: Chat Room',
    topic: 'Mediator Pattern',
    brief: "room.join(name) returns a user. user.send(msg) puts 'name: msg' in everyone else's inbox.",
    exports: ['Room'],
    starter: `class Room {
  join(name) { return { inbox: [], send(msg) {} }; }
}`,
    solution: `class Room {
  users = [];
  join(name) {
    const room = this;
    const user = {
      inbox: [],
      send(msg) { for (const u of room.users) if (u !== user) u.inbox.push(name + ': ' + msg); },
    };
    this.users.push(user);
    return user;
  }
}`,
    tests: [['everyone except the sender', ({ Room }) => {
      const r = new Room();
      const [a, b, c] = ['a', 'b', 'c'].map((n) => r.join(n));
      a.send('hi');
      eq([a.inbox, b.inbox, c.inbox], [[], ['a: hi'], ['a: hi']]);
    }]],
  },
  {
    id: 'memento',
    title: 'Memento',
    topic: 'Memento Pattern',
    brief: 'game.save() returns a snapshot and game.restore(snapshot) brings it back. game.items is an array.',
    exports: ['Game'],
    starter: `class Game {
  items = [];
  save() { return this; }
  restore(snapshot) {}
}`,
    solution: `class Game {
  items = [];
  save() { return structuredClone(this.items); }
  restore(snapshot) { this.items = structuredClone(snapshot); }
}`,
    tests: [['a snapshot ignores later changes', ({ Game }) => {
      const g = new Game();
      g.items.push('key');
      const s = g.save();
      g.items.push('map');
      g.restore(s);
      eq(g.items, ['key']);
      g.items.push('x');
      g.restore(s);
      eq(g.items, ['key']);
    }]],
  },
];
