import { eq, ok, throws } from './assert';
import type { Challenge } from './types';

/** Full LLD interview problems (first half). Time and dice are passed in, so tests stay repeatable. */
export const DESIGN_CHALLENGES: Challenge[] = [
  {
    id: 'logger',
    title: 'Logging Framework',
    topic: 'Logging Framework',
    brief: `Build new Logger(minLevel, appenders).
Levels, low to high: DEBUG, INFO, WARN, ERROR.
- log(level, message): drop it if below minLevel; otherwise call append("[LEVEL] message") on every appender.
- setLevel(level) changes the minimum.
- An appender that throws must not stop the others.`,
    exports: ['Logger'],
    starter: `class Logger {
  constructor(minLevel, appenders) {}
  setLevel(level) {}
  log(level, message) {}
}`,
    solution: `const LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };

class Logger {
  constructor(minLevel, appenders) {
    this.appenders = appenders;
    this.setLevel(minLevel);
  }
  setLevel(level) { this.min = LEVELS[level]; }
  log(level, message) {
    if (LEVELS[level] < this.min) return;
    const line = '[' + level + '] ' + message;
    for (const appender of this.appenders) {
      try { appender.append(line); } catch { /* one bad destination must not lose the rest */ }
    }
  }
}`,
    tests: [
      ['filters by level and writes to every appender', ({ Logger }) => {
        const a: string[] = [], b: string[] = [];
        const log = new Logger('WARN', [{ append: (l: string) => a.push(l) }, { append: (l: string) => b.push(l) }]);
        log.log('INFO', 'hidden');
        log.log('ERROR', 'disk full');
        log.setLevel('DEBUG');
        log.log('DEBUG', 'x');
        eq(a, ['[ERROR] disk full', '[DEBUG] x']);
        eq(b, a);
      }],
      ['a broken appender does not stop the others', ({ Logger }) => {
        const seen: string[] = [];
        new Logger('INFO', [{ append: () => { throw new Error('down'); } }, { append: (l: string) => seen.push(l) }]).log('INFO', 'hi');
        eq(seen, ['[INFO] hi']);
      }],
    ],
  },
  {
    id: 'traffic-signal',
    title: 'Traffic Signal System',
    topic: 'Traffic Signal System',
    brief: `Build new Intersection(roads, greenTicks, yellowTicks), where roads is like ['N', 'E'].
Roads take turns: the current road is GREEN for greenTicks, then YELLOW for yellowTicks, then the next road goes GREEN.
- tick() advances time by 1.
- state() returns { road: colour } with 'GREEN', 'YELLOW' or 'RED'. Only one road is ever not RED.
- emergency(road) makes that road GREEN at once, with a fresh timer.`,
    exports: ['Intersection'],
    starter: `class Intersection {
  constructor(roads, greenTicks, yellowTicks) {}
  tick() {}
  state() { return {}; }
  emergency(road) {}
}`,
    solution: `class Intersection {
  constructor(roads, greenTicks, yellowTicks) {
    this.roads = roads;
    this.times = { GREEN: greenTicks, YELLOW: yellowTicks };
    this.turn(0);
  }
  turn(index) { this.index = index; this.colour = 'GREEN'; this.left = this.times.GREEN; }
  tick() {
    if (--this.left > 0) return;
    if (this.colour === 'GREEN') { this.colour = 'YELLOW'; this.left = this.times.YELLOW; }
    else this.turn((this.index + 1) % this.roads.length);
  }
  emergency(road) { this.turn(this.roads.indexOf(road)); }
  state() {
    return Object.fromEntries(this.roads.map((r, i) => [r, i === this.index ? this.colour : 'RED']));
  }
}`,
    tests: [
      ['cycles green, yellow, next road', ({ Intersection }) => {
        const x = new Intersection(['N', 'E'], 2, 1);
        const seen = [0, 1, 2, 3, 4, 5, 6].map(() => { const s = x.state(); x.tick(); return s.N[0] + s.E[0]; });
        eq(seen, ['GR', 'GR', 'YR', 'RG', 'RG', 'RY', 'GR']);
      }],
      ['emergency override', ({ Intersection }) => {
        const x = new Intersection(['N', 'E', 'S'], 3, 1);
        x.tick();
        x.emergency('S');
        eq(x.state(), { N: 'RED', E: 'RED', S: 'GREEN' });
        x.tick(); x.tick();
        eq(x.state().S, 'GREEN');
      }],
    ],
  },
  {
    id: 'vending',
    title: 'Vending Machine',
    topic: 'Vending Machine',
    brief: `Build new VendingMachine(items), where items is like { cola: { price: 30, stock: 1 } }. The cash box starts empty.
Coins accepted: 5, 10, 20, 50 (others throw).
- insert(coin)
- select(name): returns { item, change: [coins, big first] }. Throws if unknown, sold out, not enough money, or exact change is impossible. A failed select keeps the inserted money.
- cancel(): returns the inserted coins and forgets them.
Inserted coins can be used as change.`,
    exports: ['VendingMachine'],
    starter: `class VendingMachine {
  constructor(items) {}
  insert(coin) {}
  select(name) {}
  cancel() { return []; }
}`,
    solution: `const COINS = [50, 20, 10, 5];

class VendingMachine {
  constructor(items) {
    this.items = structuredClone(items);
    this.box = [];
    this.inserted = [];
  }
  insert(coin) {
    if (!COINS.includes(coin)) throw new Error('coin not accepted');
    this.inserted.push(coin);
  }
  select(name) {
    const item = this.items[name];
    if (!item || item.stock === 0) throw new Error('sold out');
    const paid = this.inserted.reduce((a, b) => a + b, 0);
    if (paid < item.price) throw new Error('not enough money');
    const cash = [...this.box, ...this.inserted].sort((a, b) => b - a);
    const change = makeChange(cash, paid - item.price);
    if (!change) throw new Error('no change available');
    for (const c of change) cash.splice(cash.indexOf(c), 1);
    this.box = cash;
    this.inserted = [];
    item.stock--;
    return { item: name, change };
  }
  cancel() { const out = this.inserted; this.inserted = []; return out; }
}

// Tries big coins first and backs up when that leads to a dead end.
function makeChange(coins, amount, from = 0) {
  if (amount === 0) return [];
  for (let i = from; i < coins.length; i++) {
    if (coins[i] > amount || (i > from && coins[i] === coins[i - 1])) continue;
    const rest = makeChange(coins, amount - coins[i], i + 1);
    if (rest) return [coins[i], ...rest];
  }
  return null;
}`,
    tests: [
      ['sells with change, then sold out', ({ VendingMachine }) => {
        const m = new VendingMachine({ cola: { price: 30, stock: 1 }, gum: { price: 5, stock: 5 } });
        m.insert(5); m.insert(5);
        eq(m.select('gum'), { item: 'gum', change: [5] });
        m.insert(20); m.insert(10); m.insert(5);
        eq(m.select('cola'), { item: 'cola', change: [5] });
        m.insert(50);
        throws(() => m.select('cola'), 'sold a sold-out item');
        eq(m.cancel(), [50]);
      }],
      ['refuses without money or change, and keeps the money', ({ VendingMachine }) => {
        const m = new VendingMachine({ cola: { price: 30, stock: 2 } });
        throws(() => m.insert(3), 'accepted a fake coin');
        m.insert(20);
        throws(() => m.select('cola'), 'sold without enough money');
        m.insert(20);
        throws(() => m.select('cola'), 'sold without being able to give change');
        eq(m.cancel(), [20, 20]);
        eq(m.cancel(), []);
      }],
    ],
  },
  {
    id: 'task-manager',
    title: 'Task Management System',
    topic: 'Task Management System',
    brief: `Build new TaskBoard(notify).
- create(title, priority) returns an id. New tasks are 'TODO'.
- assign(id, user) calls notify(user, id).
- move(id, status): allowed moves are TODO → DOING, DOING → DONE, DOING → TODO. Anything else throws.
- list(status): titles with that status, highest priority first.`,
    exports: ['TaskBoard'],
    starter: `class TaskBoard {
  constructor(notify) {}
  create(title, priority) {}
  assign(id, user) {}
  move(id, status) {}
  list(status) { return []; }
}`,
    solution: `const NEXT = { TODO: ['DOING'], DOING: ['DONE', 'TODO'], DONE: [] };

class TaskBoard {
  constructor(notify) { this.notify = notify; this.tasks = new Map(); }
  create(title, priority) {
    const id = this.tasks.size + 1;
    this.tasks.set(id, { title, priority, status: 'TODO', assignee: null });
    return id;
  }
  get(id) {
    const task = this.tasks.get(id);
    if (!task) throw new Error('no such task');
    return task;
  }
  assign(id, user) { this.get(id).assignee = user; this.notify(user, id); }
  move(id, status) {
    const task = this.get(id);
    if (!NEXT[task.status].includes(status)) throw new Error('cannot move ' + task.status + ' to ' + status);
    task.status = status;
  }
  list(status) {
    return [...this.tasks.values()]
      .filter((t) => t.status === status)
      .sort((a, b) => b.priority - a.priority)
      .map((t) => t.title);
  }
}`,
    tests: [['workflow, priority order and notification', ({ TaskBoard }) => {
      const sent: unknown[] = [];
      const b = new TaskBoard((user: string, id: number) => sent.push([user, id]));
      const low = b.create('docs', 1);
      const high = b.create('bug', 5);
      eq(b.list('TODO'), ['bug', 'docs']);
      b.assign(high, 'asha');
      eq(sent, [['asha', high]]);
      throws(() => b.move(low, 'DONE'), 'skipped DOING');
      b.move(low, 'DOING'); b.move(low, 'DONE');
      throws(() => b.move(low, 'TODO'), 'reopened a done task');
      eq([b.list('DONE'), b.list('TODO')], [['docs'], ['bug']]);
    }]],
  },
  {
    id: 'pubsub',
    title: 'Pub/Sub System',
    topic: 'Pub/Sub System',
    brief: `Build new Broker().
- subscribe(topic, name): the subscriber gets messages published from now on.
- publish(topic, message)
- poll(topic, name): the next unread message, or null. It stays unread until acknowledged.
- ack(topic, name): marks that message as read.
Each subscriber moves at its own pace.`,
    exports: ['Broker'],
    starter: `class Broker {
  subscribe(topic, name) {}
  publish(topic, message) {}
  poll(topic, name) { return null; }
  ack(topic, name) {}
}`,
    solution: `class Broker {
  topics = new Map(); // topic -> { log: [], offsets: Map(name -> index) }
  topic(name) {
    if (!this.topics.has(name)) this.topics.set(name, { log: [], offsets: new Map() });
    return this.topics.get(name);
  }
  subscribe(topic, name) {
    const t = this.topic(topic);
    if (!t.offsets.has(name)) t.offsets.set(name, t.log.length);
  }
  publish(topic, message) { this.topic(topic).log.push(message); }
  poll(topic, name) {
    const t = this.topic(topic);
    const at = t.offsets.get(name);
    return at === undefined || at >= t.log.length ? null : t.log[at];
  }
  ack(topic, name) {
    const t = this.topic(topic);
    const at = t.offsets.get(name);
    if (at !== undefined && at < t.log.length) t.offsets.set(name, at + 1);
  }
}`,
    tests: [['offsets per subscriber, redelivery until ack', ({ Broker }) => {
      const b = new Broker();
      b.publish('orders', 'old');
      b.subscribe('orders', 'email');
      b.subscribe('orders', 'stock');
      b.publish('orders', 'o1');
      b.publish('orders', 'o2');
      eq([b.poll('orders', 'email'), b.poll('orders', 'email')], ['o1', 'o1']);
      b.ack('orders', 'email');
      eq([b.poll('orders', 'email'), b.poll('orders', 'stock')], ['o2', 'o1']);
      b.ack('orders', 'email'); b.ack('orders', 'email');
      eq(b.poll('orders', 'email'), null);
      b.publish('orders', 'o3');
      eq(b.poll('orders', 'email'), 'o3');
    }]],
  },
  {
    id: 'atm',
    title: 'ATM Machine',
    topic: 'ATM Machine',
    brief: `Build new ATM(accounts, notes), with accounts like { c1: { pin: '1234', balance: 5000 } } and notes like { 500: 2, 100: 5 } (cash inside).
- insert(card)
- pin(value): true if right. After 3 wrong tries the card is blocked (later insert throws) and ejected.
- withdraw(amount): returns { note: count } using big notes first. Throws if not logged in, balance too low, or the notes cannot make the amount. A failure changes nothing.
- eject()`,
    exports: ['ATM'],
    starter: `class ATM {
  constructor(accounts, notes) {}
  insert(card) {}
  pin(value) { return false; }
  withdraw(amount) {}
  eject() {}
}`,
    solution: `class ATM {
  constructor(accounts, notes) {
    this.accounts = structuredClone(accounts);
    this.notes = { ...notes };
    this.tries = {};
    this.blocked = new Set();
    this.eject();
  }
  eject() { this.card = null; this.loggedIn = false; }
  insert(card) {
    if (this.blocked.has(card) || !this.accounts[card]) throw new Error('card refused');
    this.card = card;
  }
  pin(value) {
    if (!this.card) throw new Error('insert a card first');
    if (this.accounts[this.card].pin === value) {
      this.tries[this.card] = 0;
      return (this.loggedIn = true);
    }
    this.tries[this.card] = (this.tries[this.card] ?? 0) + 1;
    if (this.tries[this.card] >= 3) { this.blocked.add(this.card); this.eject(); }
    return false;
  }
  withdraw(amount) {
    if (!this.loggedIn) throw new Error('enter the PIN first');
    const account = this.accounts[this.card];
    if (amount > account.balance) throw new Error('insufficient balance');
    const out = {};
    let rest = amount;
    for (const note of Object.keys(this.notes).map(Number).sort((a, b) => b - a)) {
      const count = Math.min(Math.floor(rest / note), this.notes[note]);
      if (count) { out[note] = count; rest -= note * count; }
    }
    if (rest !== 0) throw new Error('cannot dispense this amount');
    for (const [note, count] of Object.entries(out)) this.notes[note] -= count;
    account.balance -= amount;
    return out;
  }
}`,
    tests: [
      ['withdraws with big notes and keeps the balance right', ({ ATM }) => {
        const atm = new ATM({ c1: { pin: '1234', balance: 1500 } }, { 500: 2, 100: 3 });
        atm.insert('c1');
        throws(() => atm.withdraw(100), 'gave cash without a PIN');
        ok(atm.pin('1234'), 'right PIN refused');
        eq(atm.withdraw(700), { 500: 1, 100: 2 });
        throws(() => atm.withdraw(900), 'more than the balance');
        throws(() => atm.withdraw(700), 'not enough notes');
        eq(atm.withdraw(600), { 500: 1, 100: 1 });
      }],
      ['blocks after 3 wrong PINs', ({ ATM }) => {
        const atm = new ATM({ c1: { pin: '1', balance: 1 } }, {});
        atm.insert('c1');
        eq([atm.pin('2'), atm.pin('3'), atm.pin('4')], [false, false, false]);
        throws(() => atm.insert('c1'), 'blocked card accepted');
      }],
    ],
  },
  {
    id: 'hotel',
    title: 'Hotel Management System',
    topic: 'Hotel Management System',
    brief: `Build new Hotel(rooms), with rooms like [{ id: 101, type: 'single', price: 1000 }]. Days are numbers.
- book(guest, type, from, to): books a free room of that type for nights from..to-1 and returns { id, room, total }, or null. A guest may check in the day another leaves.
- cancel(bookingId): frees the room. Unknown id throws.`,
    exports: ['Hotel'],
    starter: `class Hotel {
  constructor(rooms) {}
  book(guest, type, from, to) { return null; }
  cancel(bookingId) {}
}`,
    solution: `class Hotel {
  constructor(rooms) { this.rooms = rooms; this.bookings = new Map(); this.next = 1; }
  isFree(room, from, to) {
    return [...this.bookings.values()].every((b) => b.room !== room || to <= b.from || from >= b.to);
  }
  book(guest, type, from, to) {
    if (!(from < to)) throw new Error('invalid dates');
    const room = this.rooms.find((r) => r.type === type && this.isFree(r.id, from, to));
    if (!room) return null;
    const id = this.next++;
    this.bookings.set(id, { guest, room: room.id, from, to });
    return { id, room: room.id, total: (to - from) * room.price };
  }
  cancel(bookingId) {
    if (!this.bookings.delete(bookingId)) throw new Error('no such booking');
  }
}`,
    tests: [['no overlapping bookings', ({ Hotel }) => {
      const h = new Hotel([{ id: 101, type: 'single', price: 1000 }, { id: 102, type: 'single', price: 1200 }]);
      const a = h.book('a', 'single', 1, 4);
      eq([a.room, a.total], [101, 3000]);
      eq(h.book('b', 'single', 2, 3).room, 102);
      eq(h.book('c', 'single', 3, 5), { id: 3, room: 102, total: 2400 });
      eq(h.book('d', 'suite', 1, 2), null);
      eq(h.book('e', 'single', 3, 4), null);
      eq(h.book('f', 'single', 4, 6).room, 101);
      h.cancel(a.id);
      eq(h.book('g', 'single', 1, 2).room, 101);
      throws(() => h.cancel(a.id), 'cancelled twice');
    }]],
  },
  {
    id: 'elevator',
    title: 'Elevator System',
    topic: 'Elevator System',
    brief: `Build new Elevator(start) using the SCAN (lift) algorithm.
- request(floor)
- step(): moves one floor, or stays when there is nothing to do.
- floor: current floor. served: list of requested floors in the order they were reached.
Keep going in the current direction while requests are ahead, then turn around. The lift starts going up. A request for the current floor is served at once.`,
    exports: ['Elevator'],
    starter: `class Elevator {
  constructor(start) { this.floor = start; this.served = []; }
  request(floor) {}
  step() {}
}`,
    solution: `class Elevator {
  constructor(start) { this.floor = start; this.served = []; this.pending = new Set(); this.direction = 1; }
  request(floor) {
    if (floor === this.floor) this.served.push(floor);
    else this.pending.add(floor);
  }
  step() {
    if (this.pending.size === 0) return;
    const ahead = [...this.pending].some((f) => (f - this.floor) * this.direction > 0);
    if (!ahead) this.direction *= -1;
    this.floor += this.direction;
    if (this.pending.delete(this.floor)) this.served.push(this.floor);
  }
}`,
    tests: [['serves in SCAN order', ({ Elevator }) => {
      const e = new Elevator(3);
      e.request(5); e.request(1);
      e.step();
      e.request(2); e.request(7);
      for (let i = 0; i < 20; i++) e.step();
      eq([e.served, e.floor], [[5, 7, 2, 1], 1]);
      e.request(1);
      eq(e.served.length, 5);
    }]],
  },
  {
    id: 'wallet',
    title: 'Digital Wallet',
    topic: 'Digital Wallet',
    brief: `Build new Wallet(). Amounts are whole paise.
- add(user, amount, key)
- transfer(from, to, amount, key): throws if the balance is too low; nothing changes then.
- balance(user)
- history(user): list of signed amounts, oldest first.
key is an idempotency key: repeating a successful key does nothing. Amounts must be positive integers.`,
    exports: ['Wallet'],
    starter: `class Wallet {
  add(user, amount, key) {}
  transfer(from, to, amount, key) {}
  balance(user) { return 0; }
  history(user) { return []; }
}`,
    solution: `class Wallet {
  ledger = []; // append only: { user, amount }
  done = new Set();
  balance(user) { return this.history(user).reduce((a, b) => a + b, 0); }
  history(user) { return this.ledger.filter((e) => e.user === user).map((e) => e.amount); }
  once(key, amount, entries) {
    if (this.done.has(key)) return;
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('invalid amount');
    this.ledger.push(...entries());
    this.done.add(key);
  }
  add(user, amount, key) {
    this.once(key, amount, () => [{ user, amount }]);
  }
  transfer(from, to, amount, key) {
    this.once(key, amount, () => {
      if (this.balance(from) < amount) throw new Error('insufficient balance');
      return [{ user: from, amount: -amount }, { user: to, amount }];
    });
  }
}`,
    tests: [['ledger, idempotency and failures', ({ Wallet }) => {
      const w = new Wallet();
      w.add('a', 500, 'k1'); w.add('a', 500, 'k1');
      eq(w.balance('a'), 500);
      w.transfer('a', 'b', 200, 'k2'); w.transfer('a', 'b', 200, 'k2');
      eq([w.balance('a'), w.balance('b'), w.history('a')], [300, 200, [500, -200]]);
      throws(() => w.transfer('a', 'b', 1000, 'k3'), 'overdraft');
      throws(() => w.transfer('b', 'a', -5, 'k4'), 'negative amount');
      w.add('a', 700, 'k5');
      w.transfer('a', 'b', 1000, 'k3');
      eq([w.balance('a'), w.balance('b')], [0, 1200]);
    }]],
  },
];
