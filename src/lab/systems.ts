import { eq, ok, sleep, throws } from './assert';
import type { Challenge } from './types';

export const SYSTEM_CHALLENGES: Challenge[] = [
  {
    id: 'semaphore',
    title: 'Semaphore',
    topic: 'Locks and Synchronization',
    brief: 'run(task) lets only `permits` async tasks run at once and returns what the task returns.',
    exports: ['Semaphore'],
    starter: `class Semaphore {
  constructor(permits) { this.permits = permits; }
  async run(task) { return task(); }
}`,
    solution: `class Semaphore {
  constructor(permits) { this.free = permits; this.waiting = []; }
  async run(task) {
    if (this.free > 0) this.free--;
    else await new Promise((r) => this.waiting.push(r));
    try { return await task(); }
    finally {
      const next = this.waiting.shift();
      if (next) next(); else this.free++;
    }
  }
}`,
    tests: [
      ['never more than the limit at once', async ({ Semaphore }) => {
        const s = new Semaphore(2);
        let now = 0, max = 0;
        const out = await Promise.all([1, 2, 3, 4, 5].map((n) => s.run(async () => {
          max = Math.max(max, ++now); await sleep(5); now--; return n;
        })));
        eq([max, out], [2, [1, 2, 3, 4, 5]]);
      }],
      ['a failed task returns its permit', async ({ Semaphore }) => {
        const s = new Semaphore(1);
        await s.run(async () => { throw new Error('boom'); }).catch(() => {});
        eq(await Promise.race([s.run(async () => 'ok'), sleep(50).then(() => 'got stuck')]), 'ok');
      }],
    ],
  },
  {
    id: 'producer-consumer',
    title: 'Producer Consumer (bounded queue)',
    topic: 'Producer Consumer',
    brief: 'await put(x) waits while the queue is full, await take() waits while it is empty. FIFO.',
    exports: ['BoundedQueue'],
    starter: `class BoundedQueue {
  constructor(size) { this.size = size; this.items = []; }
  async put(x) { this.items.push(x); }
  async take() { return this.items.shift(); }
}`,
    solution: `class BoundedQueue {
  constructor(size) { this.size = size; this.items = []; this.takers = []; this.putters = []; }
  async put(x) {
    while (this.items.length >= this.size && this.takers.length === 0) await new Promise((r) => this.putters.push(r));
    const taker = this.takers.shift();
    if (taker) taker(x); else this.items.push(x);
  }
  async take() {
    if (this.items.length === 0) return new Promise((r) => { this.takers.push(r); this.putters.shift()?.(); });
    const x = this.items.shift();
    this.putters.shift()?.();
    return x;
  }
}`,
    tests: [
      ['producer waits when full', async ({ BoundedQueue }) => {
        const q = new BoundedQueue(1);
        await q.put(1);
        let done = false;
        const second = q.put(2).then(() => { done = true; });
        await sleep(10);
        ok(!done, 'put into a full queue finished at once');
        eq(await q.take(), 1);
        await second;
        eq(await q.take(), 2);
      }],
      ['consumer waits when empty', async ({ BoundedQueue }) => {
        const q = new BoundedQueue(1);
        const value = q.take();
        await sleep(5);
        await q.put('x');
        eq(await value, 'x');
      }],
    ],
  },
  {
    id: 'di',
    title: 'Dependency Injection',
    topic: 'Dependency Injection',
    brief: 'UserService takes repo and mailer in its constructor. register(email) saves, then sends the welcome.',
    exports: ['UserService'],
    starter: `class UserService {
  constructor() {}
  register(email) {}
}`,
    solution: `class UserService {
  constructor(repo, mailer) { this.repo = repo; this.mailer = mailer; }
  register(email) { this.repo.save(email); this.mailer.send(email, 'welcome'); }
}`,
    tests: [['uses the objects it was given', ({ UserService }) => {
      const log: string[] = [];
      new UserService(
        { save: (e: string) => log.push('save ' + e) },
        { send: (e: string, m: string) => log.push(`send ${e} ${m}`) },
      ).register('a@b.c');
      eq(log, ['save a@b.c', 'send a@b.c welcome']);
    }]],
  },
  {
    id: 'retry',
    title: 'Retry with backoff',
    topic: 'Resilient Systems',
    brief: 'retry(fn, attempts, wait) tries again on failure, awaiting wait(100, 200, 400...) between tries.',
    exports: ['retry'],
    starter: `async function retry(fn, attempts, wait) { return fn(); }`,
    solution: `async function retry(fn, attempts, wait) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) { if (i >= attempts - 1) throw e; await wait(100 * 2 ** i); }
  }
}`,
    tests: [
      ['succeeds on the third try', async ({ retry }) => {
        let n = 0;
        const waits: number[] = [];
        const out = await retry(async () => { if (++n < 3) throw new Error('x'); return 'ok'; }, 5, async (ms: number) => { waits.push(ms); });
        eq([out, waits], ['ok', [100, 200]]);
      }],
      ['gives up', async ({ retry }) => {
        let n = 0;
        let failed = false;
        await retry(async () => { n++; throw new Error('x'); }, 3, async () => {}).catch(() => { failed = true; });
        eq([failed, n], [true, 3]);
      }],
    ],
  },
  {
    id: 'breaker',
    title: 'Circuit Breaker',
    topic: 'Circuit Breaker and Fail fast',
    brief: 'new Breaker(fn, limit, coolMs, now). call(): after limit failures in a row, do not call fn for coolMs (throw). After that, allow one test call.',
    exports: ['Breaker'],
    starter: `class Breaker {
  constructor(fn, limit, coolMs, now) { this.fn = fn; }
  call() { return this.fn(); }
}`,
    solution: `class Breaker {
  constructor(fn, limit, coolMs, now) { Object.assign(this, { fn, limit, coolMs, now, fails: 0, openedAt: null }); }
  call() {
    if (this.openedAt !== null && this.now() - this.openedAt < this.coolMs) throw new Error('open');
    try {
      const out = this.fn();
      this.fails = 0; this.openedAt = null;
      return out;
    } catch (e) {
      if (++this.fails >= this.limit) this.openedAt = this.now();
      throw e;
    }
  }
}`,
    tests: [['open, half-open, close', ({ Breaker }) => {
      let time = 0, calls = 0, broken = true;
      const b = new Breaker(() => { calls++; if (broken) throw new Error('down'); return 'ok'; }, 2, 100, () => time);
      throws(() => b.call(), 'first failure'); throws(() => b.call(), 'second failure');
      throws(() => b.call(), 'should be open');
      eq(calls, 2);
      time = 150;
      throws(() => b.call(), 'half-open test failure');
      eq(calls, 3);
      throws(() => b.call(), 'open again');
      eq(calls, 3);
      time = 300; broken = false;
      eq([b.call(), b.call()], ['ok', 'ok']);
    }]],
  },
  {
    id: 'lru',
    title: 'LRU Cache',
    topic: 'LRU Cache',
    brief: 'new LRU(capacity). get(key) (-1 if missing) and put(key, value), both O(1).',
    exports: ['LRU'],
    starter: `class LRU {
  constructor(capacity) { this.capacity = capacity; }
  get(key) { return -1; }
  put(key, value) {}
}`,
    solution: `class LRU {
  constructor(capacity) { this.capacity = capacity; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return -1;
    const v = this.map.get(key);
    this.map.delete(key); this.map.set(key, v);
    return v;
  }
  put(key, value) {
    this.map.delete(key); this.map.set(key, value);
    if (this.map.size > this.capacity) this.map.delete(this.map.keys().next().value);
  }
}`,
    tests: [['evicts the least recently used', ({ LRU }) => {
      const c = new LRU(2);
      c.put(1, 1); c.put(2, 2);
      eq(c.get(1), 1);
      c.put(3, 3);
      eq([c.get(2), c.get(3), c.get(1)], [-1, 3, 1]);
      c.put(1, 10); c.put(4, 4);
      eq([c.get(1), c.get(3)], [10, -1]);
    }]],
  },
  {
    id: 'token-bucket',
    title: 'Rate Limiter: Token Bucket',
    topic: 'Rate Limiting',
    brief: 'new Bucket(capacity, perSecond, now). allow() returns true/false. now() gives milliseconds.',
    exports: ['Bucket'],
    starter: `class Bucket {
  constructor(capacity, perSecond, now) {}
  allow() { return true; }
}`,
    solution: `class Bucket {
  constructor(capacity, perSecond, now) { Object.assign(this, { capacity, perSecond, now, tokens: capacity, last: now() }); }
  allow() {
    const t = this.now();
    this.tokens = Math.min(this.capacity, this.tokens + ((t - this.last) / 1000) * this.perSecond);
    this.last = t;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}`,
    tests: [['burst and refill', ({ Bucket }) => {
      let time = 0;
      const b = new Bucket(2, 1, () => time);
      eq([b.allow(), b.allow(), b.allow()], [true, true, false]);
      time = 500; eq(b.allow(), false);
      time = 1000; eq([b.allow(), b.allow()], [true, false]);
      time = 60000; eq([b.allow(), b.allow(), b.allow()], [true, true, false]);
    }]],
  },
  {
    id: 'hashing',
    title: 'Consistent Hashing',
    topic: 'Consistent Hashing',
    brief: 'new Ring(hash, points). add(server), remove(server), get(key). hash(string) returns a number; each server gets `points` virtual nodes: hash(server + "#" + i).',
    exports: ['Ring'],
    starter: `class Ring {
  constructor(hash, points) { this.servers = []; this.hash = hash; }
  add(server) { this.servers.push(server); }
  remove(server) { this.servers = this.servers.filter((s) => s !== server); }
  get(key) { return this.servers[this.hash(key) % this.servers.length]; }
}`,
    solution: `class Ring {
  constructor(hash, points) { this.hash = hash; this.points = points; this.ring = []; }
  add(server) {
    for (let i = 0; i < this.points; i++) this.ring.push([this.hash(server + '#' + i), server]);
    this.ring.sort((a, b) => a[0] - b[0]);
  }
  remove(server) { this.ring = this.ring.filter((p) => p[1] !== server); }
  get(key) {
    if (this.ring.length === 0) return undefined;
    const h = this.hash(key);
    let lo = 0, hi = this.ring.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (this.ring[mid][0] < h) lo = mid + 1; else hi = mid; }
    return this.ring[lo % this.ring.length][1];
  }
}`,
    tests: [['removing a server moves only its keys', ({ Ring }) => {
      // FNV-1a with a final mix, so similar strings land far apart on the ring.
      const hash = (s: string) => {
        let h = 2166136261;
        for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
        h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
        h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
        return (h ^ (h >>> 16)) >>> 0;
      };
      const r = new Ring(hash, 100);
      ['a', 'b', 'c'].forEach((s) => r.add(s));
      const keys = Array.from({ length: 300 }, (_, i) => 'key' + i);
      const before = keys.map((k) => r.get(k));
      for (const s of ['a', 'b', 'c']) ok(before.filter((x) => x === s).length > 50, `${s} got too few keys`);
      r.remove('b');
      keys.forEach((k, i) => { if (before[i] !== 'b') eq(r.get(k), before[i]); else ok(r.get(k) !== 'b', 'b is still being returned'); });
    }]],
  },
  {
    id: 'parking',
    title: 'Machine coding: Parking Lot',
    topic: 'Parking Lot',
    brief: "new ParkingLot({ bike: 1, car: 1 }). park(type, plate, hour) returns a ticket id, or null when full. leave(ticket, hour) returns the fee: bike 10, car 20 per hour, at least 1 hour.",
    exports: ['ParkingLot'],
    starter: `class ParkingLot {
  constructor(spots) { this.spots = spots; }
  park(type, plate, hour) {}
  leave(ticket, hour) {}
}`,
    solution: `class ParkingLot {
  constructor(spots, rates = { bike: 10, car: 20 }) { this.free = { ...spots }; this.rates = rates; this.tickets = new Map(); this.next = 1; }
  park(type, plate, hour) {
    if (!this.free[type]) return null;
    this.free[type]--;
    const id = this.next++;
    this.tickets.set(id, { type, plate, hour });
    return id;
  }
  leave(ticket, hour) {
    const t = this.tickets.get(ticket);
    if (!t) throw new Error('invalid ticket');
    this.tickets.delete(ticket);
    this.free[t.type]++;
    return Math.max(1, Math.ceil(hour - t.hour)) * this.rates[t.type];
  }
}`,
    tests: [
      ['fills up and frees up', ({ ParkingLot }) => {
        const lot = new ParkingLot({ bike: 1, car: 1 });
        const t = lot.park('car', 'A', 1);
        ok(t, 'no ticket received');
        eq(lot.park('car', 'B', 1), null);
        ok(lot.park('bike', 'C', 1), 'bikes have their own spot');
        eq(lot.leave(t, 3.5), 60);
        ok(lot.park('car', 'B', 4), 'the freed spot was not reused');
      }],
      ['a ticket works only once', ({ ParkingLot }) => {
        const lot = new ParkingLot({ bike: 1, car: 1 });
        const t = lot.park('bike', 'A', 1);
        eq(lot.leave(t, 1), 10);
        throws(() => lot.leave(t, 2), 'one ticket was used twice');
      }],
    ],
  },
  {
    id: 'splitwise',
    title: 'Machine coding: Splitwise',
    topic: 'Splitwise',
    brief: "addExpense(payer, amountPaise, people) splits equally (leftover paise go to the first people). balance(name): + means they are owed, - means they owe.",
    exports: ['Splitwise'],
    starter: `class Splitwise {
  addExpense(payer, amount, people) {}
  balance(name) { return 0; }
}`,
    solution: `class Splitwise {
  net = new Map();
  change(name, by) { this.net.set(name, this.balance(name) + by); }
  addExpense(payer, amount, people) {
    const share = Math.floor(amount / people.length);
    const extra = amount % people.length;
    this.change(payer, amount);
    people.forEach((p, i) => this.change(p, -(share + (i < extra ? 1 : 0))));
  }
  balance(name) { return this.net.get(name) ?? 0; }
}`,
    tests: [['the total is always zero', ({ Splitwise }) => {
      const s = new Splitwise();
      s.addExpense('a', 100, ['a', 'b', 'c']);
      eq([s.balance('a'), s.balance('b'), s.balance('c')], [66, -33, -33]);
      s.addExpense('b', 50, ['a', 'b']);
      eq(s.balance('a') + s.balance('b') + s.balance('c'), 0);
    }]],
  },
];
