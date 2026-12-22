import { eq, ok, throws } from './assert';
import { stub } from './stub';
import type { Challenge } from './types';

/** Communication, payments, e-commerce, booking and developer tools. */
export const DESIGN_CHALLENGES_4: Challenge[] = [
  {
    id: 'notification',
    title: 'Notification System',
    topic: 'Notification System (LLD)',
    brief: `Build new Notifier(channels), with channels like { sms: fn, email: fn }; fn(user, text) may throw.
- prefer(user, list): channel names in order of preference. Default is ['email'].
- send(user, text, id): tries each preferred channel up to 2 times and returns the name that worked, or null.
The same id is delivered only once: later calls return the first result without sending.`,
    exports: ['Notifier'],
    starter: stub('Notifier', 'constructor(channels)', 'prefer(user, list)', 'send(user, text, id)'),
    solution: `class Notifier {
  constructor(channels) { this.channels = channels; this.prefs = new Map(); this.sent = new Map(); }
  prefer(user, list) { this.prefs.set(user, list); }
  send(user, text, id) {
    if (this.sent.has(id)) return this.sent.get(id);
    for (const name of this.prefs.get(user) ?? ['email']) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          this.channels[name](user, text);
          this.sent.set(id, name);
          return name;
        } catch { /* try again, then the next channel */ }
      }
    }
    return null;
  }
}`,
    tests: [['retry, fallback and no duplicates', ({ Notifier }) => {
      let smsTries = 0;
      const mail: string[] = [];
      const n = new Notifier({ sms: () => { smsTries++; throw new Error('down'); }, email: (_u: string, t: string) => mail.push(t) });
      n.prefer('u', ['sms', 'email']);
      eq([n.send('u', 'hi', 1), smsTries, mail], ['email', 2, ['hi']]);
      eq([n.send('u', 'hi', 1), mail.length], ['email', 1]);
      n.prefer('v', ['sms']);
      eq(n.send('v', 'x', 2), null);
      eq(n.send('w', 'y', 3), 'email');
    }]],
  },
  {
    id: 'chat',
    title: 'Chat Application',
    topic: 'Chat Application',
    brief: `Build new Chat().
- createRoom(room, members)
- send(room, from, text): only members; returns the message id (1, 2, 3 ...).
- inbox(user): unread messages as { id, room, from, text }, not including their own. Reading does not mark them.
- read(user, id)
- status(id): 'sent' until every other member has read it, then 'read'.`,
    exports: ['Chat'],
    starter: stub('Chat', 'createRoom(room, members)', 'send(room, from, text)', 'inbox(user)', 'read(user, id)', 'status(id)'),
    solution: `class Chat {
  rooms = new Map();
  messages = new Map();
  createRoom(room, members) { this.rooms.set(room, new Set(members)); }
  send(room, from, text) {
    const members = this.rooms.get(room);
    if (!members?.has(from)) throw new Error('not a member');
    const id = this.messages.size + 1;
    this.messages.set(id, { id, room, from, text, waiting: new Set([...members].filter((m) => m !== from)) });
    return id;
  }
  inbox(user) {
    return [...this.messages.values()]
      .filter((m) => m.waiting.has(user))
      .map(({ id, room, from, text }) => ({ id, room, from, text }));
  }
  read(user, id) { this.messages.get(id)?.waiting.delete(user); }
  status(id) { return this.messages.get(id).waiting.size ? 'sent' : 'read'; }
}`,
    tests: [['delivery and read receipts', ({ Chat }) => {
      const c = new Chat();
      c.createRoom('r', ['a', 'b', 'c']);
      const id = c.send('r', 'a', 'hello');
      throws(() => c.send('r', 'z', 'spam'), 'outsider sent a message');
      eq([c.inbox('a'), c.inbox('b')], [[], [{ id: 1, room: 'r', from: 'a', text: 'hello' }]]);
      c.read('b', id);
      eq([c.status(id), c.inbox('b'), c.inbox('c').length], ['sent', [], 1]);
      c.read('c', id);
      eq(c.status(id), 'read');
    }]],
  },
  {
    id: 'payment-gateway',
    title: 'Payment Gateway',
    topic: 'Payment Gateway',
    brief: `Build new Gateway(banks), with banks like [{ name, charge: (amount) => 'success' | 'declined' }]; charge may throw when the bank is down.
- pay(key, amount): { status, bank }. If a bank throws, try the next. 'declined' is final. If all throw: { status: 'failed', bank: null }.
- The same key returns the saved result and never charges twice. A 'failed' result is not saved, so it can be retried.
- refund(key): only a successful payment, only once; returns the amount.`,
    exports: ['Gateway'],
    starter: stub('Gateway', 'constructor(banks)', 'pay(key, amount)', 'refund(key)'),
    solution: `class Gateway {
  constructor(banks) { this.banks = banks; this.done = new Map(); }
  pay(key, amount) {
    const saved = this.done.get(key);
    if (saved) return saved.result;
    for (const bank of this.banks) {
      let status;
      try { status = bank.charge(amount); } catch { continue; }
      const result = { status, bank: bank.name };
      this.done.set(key, { result, amount, refunded: false });
      return result;
    }
    return { status: 'failed', bank: null };
  }
  refund(key) {
    const payment = this.done.get(key);
    if (payment?.result.status !== 'success' || payment.refunded) throw new Error('cannot refund');
    payment.refunded = true;
    return payment.amount;
  }
}`,
    tests: [['failover, idempotency and refunds', ({ Gateway }) => {
      let down = true, charges = 0;
      const g = new Gateway([
        { name: 'A', charge: () => { if (down) throw new Error('down'); charges++; return 'success'; } },
        { name: 'B', charge: (n: number) => { if (n === 7) throw new Error('down'); charges++; return n > 100 ? 'declined' : 'success'; } },
      ]);
      eq(g.pay('k1', 50), { status: 'success', bank: 'B' });
      eq([g.pay('k1', 50), charges], [{ status: 'success', bank: 'B' }, 1]);
      eq(g.pay('k2', 500).status, 'declined');
      throws(() => g.refund('k2'), 'refunded a declined payment');
      eq(g.pay('k3', 7), { status: 'failed', bank: null });
      down = false;
      eq(g.pay('k3', 7), { status: 'success', bank: 'A' });
      eq(g.refund('k1'), 50);
      throws(() => g.refund('k1'), 'refunded twice');
    }]],
  },
  {
    id: 'stock-exchange',
    title: 'Online Stock Exchange',
    topic: 'Online Stock Exchange',
    brief: `Build new OrderBook() for one share.
- place(side, price, qty, user): side is 'buy' or 'sell'. Match at once; return trades as { price, qty, buyer, seller }.
A buy matches the cheapest sells at or below its price; a sell matches the highest buys at or above. At the same price the older order goes first. The trade price is the resting order's price. What is left rests in the book.
- best(): { buy, sell } prices (null if none).`,
    exports: ['OrderBook'],
    starter: stub('OrderBook', 'place(side, price, qty, user)', 'best()'),
    solution: `class OrderBook {
  buys = [];  // highest price first
  sells = []; // lowest price first
  place(side, price, qty, user) {
    const buying = side === 'buy';
    const other = buying ? this.sells : this.buys;
    const trades = [];
    while (qty > 0 && other.length && (buying ? other[0].price <= price : other[0].price >= price)) {
      const resting = other[0];
      const n = Math.min(qty, resting.qty);
      trades.push({ price: resting.price, qty: n, buyer: buying ? user : resting.user, seller: buying ? resting.user : user });
      qty -= n;
      resting.qty -= n;
      if (resting.qty === 0) other.shift();
    }
    if (qty > 0) {
      const mine = buying ? this.buys : this.sells;
      const worse = mine.findIndex((o) => (buying ? o.price < price : o.price > price));
      mine.splice(worse < 0 ? mine.length : worse, 0, { price, qty, user });
    }
    return trades;
  }
  best() { return { buy: this.buys[0]?.price ?? null, sell: this.sells[0]?.price ?? null }; }
}`,
    tests: [['price-time priority and partial fills', ({ OrderBook }) => {
      const b = new OrderBook();
      b.place('sell', 101, 5, 's1'); b.place('sell', 100, 5, 's2'); b.place('sell', 100, 5, 's3');
      eq(b.place('buy', 99, 1, 'x'), []);
      eq(b.best(), { buy: 99, sell: 100 });
      eq(b.place('buy', 101, 12, 'y'), [
        { price: 100, qty: 5, buyer: 'y', seller: 's2' },
        { price: 100, qty: 5, buyer: 'y', seller: 's3' },
        { price: 101, qty: 2, buyer: 'y', seller: 's1' },
      ]);
      eq(b.place('sell', 90, 4, 'z'), [{ price: 99, qty: 1, buyer: 'x', seller: 'z' }]);
      eq(b.best(), { buy: null, sell: 90 });
    }]],
  },
  {
    id: 'cart',
    title: 'Shopping Cart',
    topic: 'Shopping Cart',
    brief: `Build new Cart(prices).
- add(item, qty): unknown items throw. remove(item, qty): quantity never goes below 0.
- apply(coupon): coupon is { type: 'flat', value, min } or { type: 'percent', value, max }. Only one coupon; the newest wins.
- total(): flat applies only when the subtotal is at least min; percent discount is capped at max (rounded down).`,
    exports: ['Cart'],
    starter: stub('Cart', 'constructor(prices)', 'add(item, qty)', 'remove(item, qty)', 'apply(coupon)', 'total()'),
    solution: `// One strategy per coupon type; add a type without touching Cart.
const DISCOUNTS = {
  flat: (sum, c) => (sum >= c.min ? c.value : 0),
  percent: (sum, c) => Math.min(c.max, Math.floor((sum * c.value) / 100)),
};

class Cart {
  constructor(prices) { this.prices = prices; this.items = new Map(); this.coupon = null; }
  add(item, qty) {
    if (!(item in this.prices)) throw new Error('unknown item');
    this.items.set(item, (this.items.get(item) ?? 0) + qty);
  }
  remove(item, qty) { this.items.set(item, Math.max(0, (this.items.get(item) ?? 0) - qty)); }
  apply(coupon) { this.coupon = coupon; }
  total() {
    let sum = 0;
    for (const [item, qty] of this.items) sum += this.prices[item] * qty;
    const off = this.coupon ? DISCOUNTS[this.coupon.type](sum, this.coupon) : 0;
    return Math.max(0, sum - off);
  }
}`,
    tests: [['quantities and coupons', ({ Cart }) => {
      const c = new Cart({ book: 300, pen: 20 });
      c.add('book', 2); c.add('pen', 5); c.remove('pen', 1); c.remove('book', 1);
      throws(() => c.add('tv', 1), 'unknown item');
      eq(c.total(), 380);
      c.apply({ type: 'flat', value: 100, min: 500 });
      eq(c.total(), 380);
      c.add('book', 1);
      eq(c.total(), 580);
      c.apply({ type: 'percent', value: 50, max: 150 });
      eq(c.total(), 530);
      c.remove('book', 99);
      eq(c.total(), 40);
    }]],
  },
  {
    id: 'shopping',
    title: 'Online Shopping (Amazon)',
    topic: 'Online Shopping (Amazon)',
    brief: `Build new Store().
- addProduct(id, name, price, stock)
- search(text): ids whose name contains text (ignore case), cheapest first.
- checkout(user, items, pay): items like { p1: 2 }. Reserve stock, then call pay(total). If pay returns false or throws, release the stock and return null. Otherwise return the order id. Not enough stock throws before paying.
- orders(user): that user's order totals.`,
    exports: ['Store'],
    starter: stub('Store', 'addProduct(id, name, price, stock)', 'search(text)', 'checkout(user, items, pay)', 'orders(user)'),
    solution: `class Store {
  products = new Map();
  placed = [];
  addProduct(id, name, price, stock) { this.products.set(id, { name, price, stock }); }
  search(text) {
    return [...this.products]
      .filter(([, p]) => p.name.toLowerCase().includes(text.toLowerCase()))
      .sort((a, b) => a[1].price - b[1].price)
      .map(([id]) => id);
  }
  checkout(user, items, pay) {
    const list = Object.entries(items);
    if (list.some(([id, q]) => !(this.products.get(id)?.stock >= q))) throw new Error('out of stock');
    const move = (sign) => list.forEach(([id, q]) => (this.products.get(id).stock += sign * q));
    const total = list.reduce((s, [id, q]) => s + this.products.get(id).price * q, 0);
    move(-1); // reserve first, so two buyers cannot take the same unit
    let paid = false;
    try { paid = pay(total); } catch { paid = false; }
    if (!paid) { move(1); return null; }
    this.placed.push({ user, total });
    return this.placed.length;
  }
  orders(user) { return this.placed.filter((o) => o.user === user).map((o) => o.total); }
}`,
    tests: [['search, reserve and release', ({ Store }) => {
      const s = new Store();
      s.addProduct('p1', 'Phone Case', 200, 2);
      s.addProduct('p2', 'Smartphone', 9000, 1);
      eq(s.search('phone'), ['p1', 'p2']);
      eq(s.checkout('u', { p1: 2 }, () => false), null);
      eq(s.checkout('u', { p1: 1 }, () => { throw new Error('bank'); }), null);
      let during = '';
      const id = s.checkout('u', { p1: 2, p2: 1 }, () => {
        try { s.checkout('v', { p2: 1 }, () => true); } catch { during = 'blocked'; }
        return true;
      });
      ok(id, 'no order id');
      eq([during, s.orders('u'), s.orders('v')], ['blocked', [9400], []]);
    }]],
  },
  {
    id: 'car-rental',
    title: 'Car Rental System',
    topic: 'Car Rental System',
    brief: `Build new Rental(cars), with cars like [{ id, type, rate }]. Days are numbers.
- available(type, from, to): free car ids for days from..to-1, cheapest first.
- reserve(carId, from, to): returns a booking id; throws if not free.
- giveBack(bookingId, day): returns the bill: rate × booked days, plus double rate for each late day. The car is free again from that day.`,
    exports: ['Rental'],
    starter: stub('Rental', 'constructor(cars)', 'available(type, from, to)', 'reserve(carId, from, to)', 'giveBack(bookingId, day)'),
    solution: `class Rental {
  constructor(cars) { this.cars = cars; this.bookings = new Map(); this.next = 1; }
  isFree(carId, from, to) {
    return [...this.bookings.values()].every((b) => b.carId !== carId || to <= b.from || from >= b.to);
  }
  available(type, from, to) {
    return this.cars
      .filter((c) => c.type === type && this.isFree(c.id, from, to))
      .sort((a, b) => a.rate - b.rate)
      .map((c) => c.id);
  }
  reserve(carId, from, to) {
    if (!this.cars.some((c) => c.id === carId) || !this.isFree(carId, from, to)) throw new Error('not available');
    const id = this.next++;
    this.bookings.set(id, { carId, from, to });
    return id;
  }
  giveBack(bookingId, day) {
    const b = this.bookings.get(bookingId);
    if (!b) throw new Error('no such booking');
    this.bookings.delete(bookingId);
    const { rate } = this.cars.find((c) => c.id === b.carId);
    return rate * (b.to - b.from) + 2 * rate * Math.max(0, day - b.to);
  }
}`,
    tests: [['availability and late fee', ({ Rental }) => {
      const r = new Rental([{ id: 'x', type: 'suv', rate: 3000 }, { id: 'y', type: 'suv', rate: 2500 }]);
      eq(r.available('suv', 1, 3), ['y', 'x']);
      const b = r.reserve('y', 1, 3);
      throws(() => r.reserve('y', 2, 4), 'double booking');
      eq([r.available('suv', 2, 4), r.available('suv', 3, 4)], [['x'], ['y', 'x']]);
      eq(r.giveBack(b, 5), 15000);
      eq(r.available('suv', 1, 3), ['y', 'x']);
      throws(() => r.giveBack(b, 5), 'returned twice');
    }]],
  },
  {
    id: 'meeting',
    title: 'Meeting Scheduler',
    topic: 'Meeting Scheduler',
    brief: `Build new Scheduler(rooms), with rooms like [{ id, seats }].
- book(people, start, end): people is a list of names. Use the smallest free room with enough seats. Returns { id, room }, or null if no room, or if any person is already busy. Back-to-back meetings are fine.
- cancel(id)`,
    exports: ['Scheduler'],
    starter: stub('Scheduler', 'constructor(rooms)', 'book(people, start, end)', 'cancel(id)'),
    solution: `class Scheduler {
  constructor(rooms) { this.rooms = [...rooms].sort((a, b) => a.seats - b.seats); this.meetings = new Map(); this.next = 1; }
  book(people, start, end) {
    const clash = [...this.meetings.values()].filter((m) => start < m.end && end > m.start);
    if (clash.some((m) => m.people.some((p) => people.includes(p)))) return null;
    const room = this.rooms.find((r) => r.seats >= people.length && !clash.some((m) => m.room === r.id));
    if (!room) return null;
    const id = this.next++;
    this.meetings.set(id, { room: room.id, people, start, end });
    return { id, room: room.id };
  }
  cancel(id) { this.meetings.delete(id); }
}`,
    tests: [['rooms and people never double booked', ({ Scheduler }) => {
      const s = new Scheduler([{ id: 'big', seats: 10 }, { id: 'small', seats: 2 }]);
      const a = s.book(['a', 'b'], 9, 10);
      eq(a.room, 'small');
      eq(s.book(['a'], 9, 11), null);
      eq(s.book(['c'], 9, 10).room, 'big');
      eq(s.book(['d'], 9, 10), null);
      eq(s.book(['a', 'b'], 10, 11).room, 'small');
      s.cancel(a.id);
      eq(s.book(['d'], 9, 10).room, 'small');
    }]],
  },
  {
    id: 'auction',
    title: 'Online Auction System',
    topic: 'Online Auction System',
    brief: `Build new Auction(seller, startPrice, endsAt, now).
- bid(user, amount): true if accepted: before endsAt, not the seller, and at least startPrice for the first bid, then more than the highest.
A bid in the last 10 time units moves endsAt to now + 10.
- winner(): { user, amount } after the end, else null.
- onOutbid(fn): fn(previousUser) when someone is outbid.`,
    exports: ['Auction'],
    starter: stub('Auction', 'constructor(seller, startPrice, endsAt, now)', 'bid(user, amount)', 'winner()', 'onOutbid(fn)'),
    solution: `class Auction {
  constructor(seller, startPrice, endsAt, now) {
    Object.assign(this, { seller, startPrice, endsAt, now, top: null, outbid: () => {} });
  }
  onOutbid(fn) { this.outbid = fn; }
  bid(user, amount) {
    const t = this.now();
    if (t >= this.endsAt || user === this.seller) return false;
    if (this.top ? amount <= this.top.amount : amount < this.startPrice) return false;
    const previous = this.top;
    this.top = { user, amount };
    if (this.endsAt - t < 10) this.endsAt = t + 10; // stops last-second sniping
    if (previous && previous.user !== user) this.outbid(previous.user);
    return true;
  }
  winner() { return this.now() >= this.endsAt ? this.top : null; }
}`,
    tests: [['bids, anti-sniping and winner', ({ Auction }) => {
      let time = 0;
      const a = new Auction('s', 100, 50, () => time);
      const out: string[] = [];
      a.onOutbid((u: string) => out.push(u));
      eq([a.bid('s', 500), a.bid('x', 50), a.bid('x', 100), a.bid('y', 100)], [false, false, true, false]);
      time = 45;
      ok(a.bid('y', 120), 'higher bid refused');
      time = 52;
      eq(a.winner(), null);
      ok(a.bid('x', 130), 'auction should have been extended');
      time = 62;
      eq([a.bid('y', 999), a.winner(), out], [false, { user: 'x', amount: 130 }, ['x', 'y']]);
    }]],
  },
  {
    id: 'url-shortener',
    title: 'URL Shortener',
    topic: 'URL Shortener (LLD)',
    brief: `Build new Shortener(now).
- shorten(url, alias, ttl): returns a code. Without alias use the Base62 of a counter starting at 1 (digits 0-9, a-z, A-Z). A taken alias throws. ttl is optional.
The same url without alias or ttl returns the same code.
- resolve(code): the url or null (unknown or expired). Each successful resolve counts a click.
- clicks(code)`,
    exports: ['Shortener'],
    starter: stub('Shortener', 'constructor(now)', 'shorten(url, alias, ttl)', 'resolve(code)', 'clicks(code)'),
    solution: `const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const base62 = (n) => (n < 62 ? DIGITS[n] : base62(Math.floor(n / 62)) + DIGITS[n % 62]);

class Shortener {
  constructor(now) { this.now = now; this.links = new Map(); this.byUrl = new Map(); this.counter = 0; }
  shorten(url, alias, ttl) {
    if (!alias && !ttl && this.byUrl.has(url)) return this.byUrl.get(url);
    let code = alias;
    if (code && this.links.has(code)) throw new Error('alias taken');
    // Skip over codes someone already claimed as an alias.
    while (!code || (!alias && this.links.has(code))) code = base62(++this.counter);
    this.links.set(code, { url, until: ttl ? this.now() + ttl : Infinity, clicks: 0 });
    if (!alias && !ttl) this.byUrl.set(url, code);
    return code;
  }
  resolve(code) {
    const link = this.links.get(code);
    if (!link || this.now() >= link.until) return null;
    link.clicks++;
    return link.url;
  }
  clicks(code) { return this.links.get(code)?.clicks ?? 0; }
}`,
    tests: [['codes, aliases, expiry and clicks', ({ Shortener }) => {
      let time = 0;
      const s = new Shortener(() => time);
      s.shorten('https://a.com', '2');
      eq([s.shorten('https://b.com'), s.shorten('https://c.com'), s.shorten('https://b.com')], ['1', '3', '1']);
      throws(() => s.shorten('https://d.com', '1'), 'alias taken');
      const t = s.shorten('https://e.com', undefined, 10);
      eq([s.resolve(t), s.resolve(t), s.clicks(t)], ['https://e.com', 'https://e.com', 2]);
      time = 10;
      eq([s.resolve(t), s.resolve('zz')], [null, null]);
      let last = '';
      for (let i = 0; i < 60; i++) last = s.shorten('u' + i);
      eq(last.length, 2);
    }]],
  },
  {
    id: 'file-system',
    title: 'In-Memory File System',
    topic: 'In-Memory File System',
    brief: `Build new FileSystem(). Paths look like '/a/b'.
- mkdir(path): creates missing parents.
- write(path, text): creates or overwrites a file; the parent folder must exist.
- read(path), ls(path) (sorted names; for a file, just its name), rm(path) (folders too), size(path) (total characters inside).
Missing paths throw.`,
    exports: ['FileSystem'],
    starter: stub('FileSystem', 'mkdir(path)', 'write(path, text)', 'read(path)', 'ls(path)', 'rm(path)', 'size(path)'),
    solution: `// Composite: a folder is a Map of children, a file is a string.
const parts = (path) => path.split('/').filter(Boolean);
const size = (node) => (typeof node === 'string' ? node.length : [...node.values()].reduce((s, c) => s + size(c), 0));

class FileSystem {
  root = new Map();
  node(path) {
    let node = this.root;
    for (const name of parts(path)) {
      node = node instanceof Map ? node.get(name) : undefined;
      if (node === undefined) throw new Error('no such path: ' + path);
    }
    return node;
  }
  parent(path) {
    const all = parts(path), name = all.pop();
    const dir = this.node(all.join('/'));
    if (!(dir instanceof Map)) throw new Error('not a folder');
    return [dir, name];
  }
  mkdir(path) {
    let node = this.root;
    for (const name of parts(path)) {
      if (!node.has(name)) node.set(name, new Map());
      node = node.get(name);
      if (!(node instanceof Map)) throw new Error('a file is in the way');
    }
  }
  write(path, text) {
    const [dir, name] = this.parent(path);
    if (dir.get(name) instanceof Map) throw new Error('that is a folder');
    dir.set(name, text);
  }
  read(path) {
    const node = this.node(path);
    if (typeof node !== 'string') throw new Error('not a file');
    return node;
  }
  ls(path) {
    const node = this.node(path);
    return node instanceof Map ? [...node.keys()].sort() : [parts(path).pop()];
  }
  rm(path) {
    this.node(path);
    const [dir, name] = this.parent(path);
    dir.delete(name);
  }
  size(path) { return size(this.node(path)); }
}`,
    tests: [['folders, files and sizes', ({ FileSystem }) => {
      const f = new FileSystem();
      f.mkdir('/a/b');
      f.write('/a/b/x.txt', 'hello');
      f.write('/a/y.txt', 'hi');
      throws(() => f.write('/nope/z', '1'), 'missing parent');
      eq([f.read('/a/b/x.txt'), f.ls('/a'), f.ls('/a/y.txt'), f.size('/a')], ['hello', ['b', 'y.txt'], ['y.txt'], 7]);
      f.write('/a/y.txt', 'hey');
      f.rm('/a/b');
      eq([f.ls('/a'), f.size('/')], [['y.txt'], 3]);
      throws(() => f.read('/a/b/x.txt'), 'read a removed file');
    }]],
  },
  {
    id: 'task-scheduler',
    title: 'Task Scheduler',
    topic: 'Task Scheduler',
    brief: `Build new TaskScheduler(). Time is a number that only moves through runUntil.
- schedule(at, fn, every): returns an id. With every, the task repeats every that many time units.
- cancel(id)
- runUntil(time): runs all due tasks in time order (same time: order of scheduling).
A task that throws does not stop the others.`,
    exports: ['TaskScheduler'],
    starter: stub('TaskScheduler', 'schedule(at, fn, every)', 'cancel(id)', 'runUntil(time)'),
    solution: `class TaskScheduler {
  tasks = new Map(); // id -> { at, fn, every }
  nextId = 1;
  schedule(at, fn, every) {
    const id = this.nextId++;
    this.tasks.set(id, { at, fn, every });
    return id;
  }
  cancel(id) { this.tasks.delete(id); }
  runUntil(time) {
    for (;;) {
      // A heap would be faster; a scan keeps the idea readable.
      let pick = null;
      for (const [id, t] of this.tasks) if (t.at <= time && (!pick || t.at < pick[1].at)) pick = [id, t];
      if (!pick) return;
      const [id, task] = pick;
      const at = task.at;
      if (task.every) task.at += task.every; else this.tasks.delete(id);
      try { task.fn(at); } catch { /* keep the other tasks running */ }
    }
  }
}`,
    tests: [['time order, repeats and cancel', ({ TaskScheduler }) => {
      const s = new TaskScheduler();
      const log: string[] = [];
      const run = (name: string) => (at: number) => log.push(name + at);
      const tick = s.schedule(2, run('t'), 3);
      s.schedule(5, run('a'));
      s.schedule(1, () => { throw new Error('bad'); });
      s.schedule(3, run('b'));
      s.runUntil(6);
      eq(log, ['t2', 'b3', 't5', 'a5']);
      s.cancel(tick);
      s.runUntil(100);
      eq(log.length, 4);
    }]],
  },
  {
    id: 'version-control',
    title: 'Version Control System',
    topic: 'Version Control System',
    brief: `Build new Repo(). It starts on branch 'main'.
- write(file, text)
- commit(message): returns an id (1, 2, 3 ...). Saves all files.
- log(): messages of the current branch, newest first.
- branch(name): new branch at the current commit.
- checkout(nameOrId): a branch or a commit id; the files become that snapshot.
- read(file): text or null.`,
    exports: ['Repo'],
    starter: stub('Repo', 'write(file, text)', 'commit(message)', 'log()', 'branch(name)', 'checkout(nameOrId)', 'read(file)'),
    solution: `class Repo {
  commits = new Map(); // id -> { message, parent, files }
  branches = new Map([['main', null]]);
  head = 'main';       // a branch name, or a commit id when detached
  files = new Map();
  current() { return this.branches.has(this.head) ? this.branches.get(this.head) : this.head; }
  write(file, text) { this.files.set(file, text); }
  read(file) { return this.files.get(file) ?? null; }
  commit(message) {
    const id = this.commits.size + 1;
    this.commits.set(id, { message, parent: this.current(), files: new Map(this.files) });
    if (this.branches.has(this.head)) this.branches.set(this.head, id);
    else this.head = id;
    return id;
  }
  log() {
    const out = [];
    for (let id = this.current(); id; id = this.commits.get(id).parent) out.push(this.commits.get(id).message);
    return out;
  }
  branch(name) { this.branches.set(name, this.current()); }
  checkout(target) {
    if (!this.branches.has(target) && !this.commits.has(target)) throw new Error('unknown target');
    this.head = target;
    const id = this.current();
    this.files = new Map(id ? this.commits.get(id).files : []);
  }
}`,
    tests: [['snapshots and branches', ({ Repo }) => {
      const r = new Repo();
      r.write('a', '1');
      const first = r.commit('one');
      r.branch('dev');
      r.write('a', '2'); r.commit('two');
      r.checkout('dev');
      eq(r.read('a'), '1');
      r.write('b', 'x'); r.commit('dev work');
      eq(r.log(), ['dev work', 'one']);
      r.checkout('main');
      eq([r.read('a'), r.read('b'), r.log()], ['2', null, ['two', 'one']]);
      r.checkout(first);
      eq([r.read('a'), r.log()], ['1', ['one']]);
      throws(() => r.checkout('nope'), 'unknown branch');
    }]],
  },
];
