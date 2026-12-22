import { eq, ok, throws } from './assert';
import type { Challenge } from './types';

/** Full LLD interview problems (second half). */
export const DESIGN_CHALLENGES_2: Challenge[] = [
  {
    id: 'ride',
    title: 'Ride Booking App',
    topic: 'Ride Booking App',
    brief: `Build new RideService(fare), where fare(distance) returns the price. Locations are numbers on a line.
- addDriver(id, location)
- request(rider, from, to): gives the nearest free driver and returns { id, driver }, or null if none. A rider with an open trip throws.
- complete(tripId): returns fare(distance); the driver is free again, now at the destination.`,
    exports: ['RideService'],
    starter: `class RideService {
  constructor(fare) {}
  addDriver(id, location) {}
  request(rider, from, to) { return null; }
  complete(tripId) {}
}`,
    solution: `class RideService {
  constructor(fare) { this.fare = fare; this.drivers = new Map(); this.trips = new Map(); this.next = 1; }
  addDriver(id, location) { this.drivers.set(id, { id, location, busy: false }); }
  request(rider, from, to) {
    if ([...this.trips.values()].some((t) => t.rider === rider)) throw new Error('rider already on a trip');
    const free = [...this.drivers.values()].filter((d) => !d.busy);
    if (free.length === 0) return null;
    const driver = free.reduce((best, d) => (Math.abs(d.location - from) < Math.abs(best.location - from) ? d : best));
    driver.busy = true;
    const id = this.next++;
    this.trips.set(id, { rider, from, to, driver });
    return { id, driver: driver.id };
  }
  complete(tripId) {
    const trip = this.trips.get(tripId);
    if (!trip) throw new Error('no such trip');
    this.trips.delete(tripId);
    trip.driver.busy = false;
    trip.driver.location = trip.to;
    return this.fare(Math.abs(trip.to - trip.from));
  }
}`,
    tests: [['nearest free driver, one trip each', ({ RideService }) => {
      const s = new RideService((d: number) => 20 + d * 10);
      s.addDriver('far', 100); s.addDriver('near', 4);
      const a = s.request('r1', 5, 90);
      eq(a.driver, 'near');
      throws(() => s.request('r1', 5, 9), 'second trip for one rider');
      const b = s.request('r2', 5, 6);
      eq(b.driver, 'far');
      eq(s.request('r3', 1, 2), null);
      eq(s.complete(a.id), 870);
      eq(s.request('r3', 88, 80).driver, 'near');
      throws(() => s.complete(a.id), 'completed twice');
    }]],
  },
  {
    id: 'music',
    title: 'Music Streaming Player',
    topic: 'Music Streaming Platform',
    brief: `Build new Player(songs), a list of song names (the playlist).
- play(), pause(); state is 'stopped', 'playing' or 'paused'. pause() only works while playing.
- next(), previous(): move and wrap around.
- current(): song name, or null for an empty playlist.
- setRepeatOne(true): next() stays on the same song.
play() on an empty playlist throws.`,
    exports: ['Player'],
    starter: `class Player {
  constructor(songs) { this.state = 'stopped'; }
  play() {}
  pause() {}
  next() {}
  previous() {}
  current() { return null; }
  setRepeatOne(on) {}
}`,
    solution: `class Player {
  constructor(songs) { this.songs = [...songs]; this.index = 0; this.state = 'stopped'; this.repeatOne = false; }
  current() { return this.songs[this.index] ?? null; }
  play() {
    if (this.songs.length === 0) throw new Error('empty playlist');
    this.state = 'playing';
  }
  pause() { if (this.state === 'playing') this.state = 'paused'; }
  move(by) {
    const n = this.songs.length;
    if (n) this.index = (this.index + by + n) % n;
  }
  next() { if (!this.repeatOne) this.move(1); }
  previous() { this.move(-1); }
  setRepeatOne(on) { this.repeatOne = on; }
}`,
    tests: [['states, wrap-around and repeat', ({ Player }) => {
      const p = new Player(['a', 'b', 'c']);
      p.pause();
      eq([p.state, p.current()], ['stopped', 'a']);
      p.play(); p.pause();
      eq(p.state, 'paused');
      p.previous();
      eq(p.current(), 'c');
      p.next();
      eq(p.current(), 'a');
      p.setRepeatOne(true); p.next();
      eq(p.current(), 'a');
      const empty = new Player([]);
      eq(empty.current(), null);
      throws(() => empty.play(), 'played nothing');
    }]],
  },
  {
    id: 'bookmyshow',
    title: 'Movie Ticket Booking (BookMyShow)',
    topic: 'Movie Ticket Booking (BookMyShow)',
    brief: `Build new Show(seats, holdMs, now). now() returns milliseconds.
- hold(user, seatList): all or nothing; true if every seat was free. A hold ends after holdMs.
- confirm(user, seatList): books them; false unless the user still holds every seat.
- available(): free seats in the original order.`,
    exports: ['Show'],
    starter: `class Show {
  constructor(seats, holdMs, now) {}
  hold(user, seatList) { return false; }
  confirm(user, seatList) { return false; }
  available() { return []; }
}`,
    solution: `class Show {
  constructor(seats, holdMs, now) {
    Object.assign(this, { seats, holdMs, now });
    this.holds = new Map(); // seat -> { user, until }
    this.booked = new Set();
  }
  holder(seat) {
    const h = this.holds.get(seat);
    return h && h.until > this.now() ? h.user : null;
  }
  isFree(seat) { return this.seats.includes(seat) && !this.booked.has(seat) && this.holder(seat) === null; }
  hold(user, seatList) {
    if (!seatList.every((s) => this.isFree(s))) return false;
    for (const s of seatList) this.holds.set(s, { user, until: this.now() + this.holdMs });
    return true;
  }
  confirm(user, seatList) {
    if (!seatList.every((s) => this.holder(s) === user)) return false;
    for (const s of seatList) { this.booked.add(s); this.holds.delete(s); }
    return true;
  }
  available() { return this.seats.filter((s) => this.isFree(s)); }
}`,
    tests: [['hold, expire and confirm', ({ Show }) => {
      let time = 0;
      const s = new Show(['A1', 'A2', 'A3'], 100, () => time);
      ok(s.hold('x', ['A1', 'A2']), 'free seats not held');
      eq(s.hold('y', ['A2', 'A3']), false);
      eq(s.available(), ['A3']);
      eq(s.confirm('y', ['A1']), false);
      time = 150;
      eq(s.confirm('x', ['A1']), false);
      ok(s.hold('y', ['A2']), 'expired hold still blocks');
      ok(s.confirm('y', ['A2']), 'own hold refused');
      time = 999;
      eq(s.available(), ['A1', 'A3']);
    }]],
  },
  {
    id: 'chess',
    title: 'Chess (moves, turns, check)',
    topic: 'Chess',
    brief: `Build new Chess(pieces) on an 8x8 board. pieces is like { a1: 'wR', e8: 'bK' } (colour w/b, then K, R, B, N or Q). White starts.
- move(from, to): true and apply it if legal, else false.
Legal means: your turn, the piece moves that way, nothing in the path (knights jump), no own piece on the target, and your king is not left in check.
- inCheck(colour): boolean.
(No pawns, castling or checkmate here.)`,
    exports: ['Chess'],
    starter: `class Chess {
  constructor(pieces) {}
  move(from, to) { return false; }
  inCheck(colour) { return false; }
}`,
    solution: `const at = (square) => [square.charCodeAt(0) - 97, Number(square[1]) - 1];
const straight = (dx, dy) => dx === 0 || dy === 0;
const diagonal = (dx, dy) => Math.abs(dx) === Math.abs(dy);

// One movement rule per piece type.
const RULES = {
  K: (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy)) === 1,
  N: (dx, dy) => Math.abs(dx * dy) === 2,
  R: straight,
  B: diagonal,
  Q: (dx, dy) => straight(dx, dy) || diagonal(dx, dy),
};

class Chess {
  constructor(pieces) { this.board = new Map(Object.entries(pieces)); this.turn = 'w'; }
  reaches(from, to) {
    const piece = this.board.get(from);
    const [x1, y1] = at(from), [x2, y2] = at(to);
    const dx = x2 - x1, dy = y2 - y1;
    if ((!dx && !dy) || !RULES[piece[1]](dx, dy)) return false;
    if (piece[1] === 'N') return true;
    const sx = Math.sign(dx), sy = Math.sign(dy);
    for (let x = x1 + sx, y = y1 + sy; x !== x2 || y !== y2; x += sx, y += sy) {
      if (this.board.has(String.fromCharCode(97 + x) + (y + 1))) return false;
    }
    return true;
  }
  inCheck(colour) {
    const king = [...this.board].find(([, p]) => p === colour + 'K')?.[0];
    return !!king && [...this.board].some(([square, p]) => p[0] !== colour && this.reaches(square, king));
  }
  move(from, to) {
    const piece = this.board.get(from);
    if (!piece || piece[0] !== this.turn || this.board.get(to)?.[0] === this.turn) return false;
    if (!this.reaches(from, to)) return false;
    const before = new Map(this.board);
    this.board.set(to, piece);
    this.board.delete(from);
    if (this.inCheck(this.turn)) { this.board = before; return false; }
    this.turn = this.turn === 'w' ? 'b' : 'w';
    return true;
  }
}`,
    tests: [
      ['piece rules, blocking and turns', ({ Chess }) => {
        const g = new Chess({ e1: 'wK', a1: 'wR', a3: 'wN', e8: 'bK' });
        eq([g.move('e8', 'e7'), g.move('a1', 'a5'), g.move('a3', 'b5')], [false, false, true]);
        eq([g.move('e8', 'e6'), g.move('e8', 'd8')], [false, true]);
        eq(g.move('a1', 'a5'), true);
      }],
      ['check, and no moving into check', ({ Chess }) => {
        const g = new Chess({ e1: 'wK', e2: 'wR', e8: 'bQ', a8: 'bK' });
        eq(g.move('e2', 'a2'), false);
        eq(g.move('e2', 'e5'), true);
        ok(!g.inCheck('w'), 'the rook still blocks');
        eq(g.move('e8', 'e5'), true);
        ok(g.inCheck('w'), 'the queen gives check');
      }],
    ],
  },
  {
    id: 'snake-ladder',
    title: 'Snake and Ladder',
    topic: 'Snake and Ladder',
    brief: `Build new Game(players, jumps, dice). jumps is like { 4: 14, 30: 8 }, dice() returns 1..6. The board is 1..100 and everyone starts at 0.
- play(): the current player rolls and moves; returns { player, position }. A roll past 100 does not move. Landing on a jump follows it. Then it is the next player's turn.
- winner: the player who reached 100, else null. play() after that throws.`,
    exports: ['Game'],
    starter: `class Game {
  constructor(players, jumps, dice) { this.winner = null; }
  play() {}
}`,
    solution: `class Game {
  constructor(players, jumps, dice) {
    Object.assign(this, { players, jumps, dice, turn: 0, winner: null });
    this.positions = new Map(players.map((p) => [p, 0]));
  }
  play() {
    if (this.winner) throw new Error('game over');
    const player = this.players[this.turn];
    let position = this.positions.get(player);
    const next = position + this.dice();
    if (next <= 100) position = this.jumps[next] ?? next;
    this.positions.set(player, position);
    if (position === 100) this.winner = player;
    this.turn = (this.turn + 1) % this.players.length;
    return { player, position };
  }
}`,
    tests: [['turns, jumps and an exact finish', ({ Game }) => {
      const rolls = [4, 2, 6, 6, 5, 3];
      const g = new Game(['a', 'b'], { 4: 98, 2: 30 }, () => rolls.shift());
      eq(g.play(), { player: 'a', position: 98 });
      eq(g.play(), { player: 'b', position: 30 });
      eq(g.play(), { player: 'a', position: 98 });
      eq(g.play(), { player: 'b', position: 36 });
      eq(g.play(), { player: 'a', position: 98 });
      g.play();
      rolls.push(2);
      eq([g.play(), g.winner], [{ player: 'a', position: 100 }, 'a']);
      throws(() => g.play(), 'played after the end');
    }]],
  },
  {
    id: 'tic-tac-toe',
    title: 'Tic Tac Toe (O(1) win check)',
    topic: 'Tic Tac Toe',
    brief: `Build new TicTacToe(n) for an n×n board. X starts and players alternate.
- play(row, col): returns 'X' or 'O' if that move wins, 'draw' if the board is full, else null.
Playing a taken or outside cell, or after the game ends, throws. Check a win in O(1) with counters.`,
    exports: ['TicTacToe'],
    starter: `class TicTacToe {
  constructor(n) {}
  play(row, col) { return null; }
}`,
    solution: `class TicTacToe {
  constructor(n) {
    this.n = n;
    this.cells = new Set();
    this.counts = new Map(); // line name -> +1 for X, -1 for O
    this.player = 'X';
    this.over = false;
  }
  play(row, col) {
    const n = this.n, key = row + ',' + col;
    if (this.over || row < 0 || col < 0 || row >= n || col >= n || this.cells.has(key)) throw new Error('invalid move');
    this.cells.add(key);
    const by = this.player === 'X' ? 1 : -1;
    const lines = ['r' + row, 'c' + col];
    if (row === col) lines.push('d');
    if (row + col === n - 1) lines.push('a');
    let won = false;
    for (const line of lines) {
      const total = (this.counts.get(line) ?? 0) + by;
      this.counts.set(line, total);
      if (Math.abs(total) === n) won = true;
    }
    const result = won ? this.player : this.cells.size === n * n ? 'draw' : null;
    this.over = result !== null;
    this.player = this.player === 'X' ? 'O' : 'X';
    return result;
  }
}`,
    tests: [
      ['wins on a row or diagonal', ({ TicTacToe }) => {
        const g = new TicTacToe(3);
        eq([g.play(0, 0), g.play(1, 0), g.play(0, 1), g.play(1, 1), g.play(0, 2)], [null, null, null, null, 'X']);
        throws(() => g.play(2, 2), 'played after a win');
        const d = new TicTacToe(2);
        d.play(0, 1);
        d.play(0, 0);
        eq(d.play(1, 0), 'X');
      }],
      ['draw and invalid moves', ({ TicTacToe }) => {
        const g = new TicTacToe(3);
        throws(() => g.play(3, 0), 'outside the board');
        const moves = [[0, 0], [0, 1], [0, 2], [1, 1], [1, 0], [1, 2], [2, 1], [2, 0]];
        for (const [r, c] of moves) eq(g.play(r, c), null);
        throws(() => g.play(0, 0), 'cell reused');
        eq(g.play(2, 2), 'draw');
      }],
    ],
  },
  {
    id: 'locker',
    title: 'Amazon Locker',
    topic: 'Amazon Locker',
    brief: `Build new LockerStation(lockers, makeOtp, expiryMs, now), with lockers like [{ id: 1, size: 'S' }]. Sizes: S < M < L.
- deposit(size): use the smallest free locker that fits; returns { locker, otp } or null.
- pickup(otp): returns the locker id and frees it. Throws if the OTP is wrong or older than expiryMs.
An expired package keeps its locker until removeExpired(), which returns the freed locker ids.`,
    exports: ['LockerStation'],
    starter: `class LockerStation {
  constructor(lockers, makeOtp, expiryMs, now) {}
  deposit(size) { return null; }
  pickup(otp) {}
  removeExpired() { return []; }
}`,
    solution: `const SIZES = { S: 1, M: 2, L: 3 };

class LockerStation {
  constructor(lockers, makeOtp, expiryMs, now) {
    Object.assign(this, { makeOtp, expiryMs, now });
    this.lockers = [...lockers].sort((a, b) => SIZES[a.size] - SIZES[b.size]);
    this.used = new Map(); // otp -> { locker, at }
  }
  deposit(size) {
    const taken = new Set([...this.used.values()].map((u) => u.locker));
    const locker = this.lockers.find((l) => SIZES[l.size] >= SIZES[size] && !taken.has(l.id));
    if (!locker) return null;
    const otp = this.makeOtp();
    this.used.set(otp, { locker: locker.id, at: this.now() });
    return { locker: locker.id, otp };
  }
  expired(entry) { return this.now() - entry.at > this.expiryMs; }
  pickup(otp) {
    const entry = this.used.get(otp);
    if (!entry || this.expired(entry)) throw new Error('invalid or expired OTP');
    this.used.delete(otp);
    return entry.locker;
  }
  removeExpired() {
    const freed = [];
    for (const [otp, entry] of this.used) {
      if (this.expired(entry)) { this.used.delete(otp); freed.push(entry.locker); }
    }
    return freed;
  }
}`,
    tests: [['best fit, OTP and expiry', ({ LockerStation }) => {
      let time = 0, n = 0;
      const s = new LockerStation([{ id: 1, size: 'L' }, { id: 2, size: 'S' }, { id: 3, size: 'M' }], () => 'otp' + ++n, 100, () => time);
      const a = s.deposit('S');
      eq(a.locker, 2);
      eq(s.deposit('S').locker, 3);
      eq(s.deposit('M').locker, 1);
      eq(s.deposit('S'), null);
      eq(s.pickup(a.otp), 2);
      throws(() => s.pickup(a.otp), 'OTP used twice');
      time = 200;
      throws(() => s.pickup('otp2'), 'expired OTP worked');
      eq(s.removeExpired().sort(), [1, 3]);
      ok(s.deposit('L'), 'freed locker not reused');
    }]],
  },
  {
    id: 'food-delivery',
    title: 'Food Delivery (order lifecycle)',
    topic: 'Food Delivery (Swiggy/Zomato)',
    brief: `Build new FoodApp(menu, partners), with menu like { dosa: { price: 80, stock: 2 } } and partners like ['p1'].
- order(items): items like { dosa: 2 }. Returns { id, total }. Throws if any item is short, and then takes no stock.
- Status goes PLACED → PREPARING → OUT → DELIVERED with advance(id), which returns the new status.
- Moving to OUT needs a free partner, else throw and stay PREPARING. Delivery frees the partner.
- cancel(id): only while PLACED; puts stock back.
- status(id)`,
    exports: ['FoodApp'],
    starter: `class FoodApp {
  constructor(menu, partners) {}
  order(items) {}
  advance(id) {}
  cancel(id) {}
  status(id) {}
}`,
    solution: `const FLOW = ['PLACED', 'PREPARING', 'OUT', 'DELIVERED'];

class FoodApp {
  constructor(menu, partners) {
    this.menu = structuredClone(menu);
    this.free = [...partners];
    this.orders = new Map();
  }
  get(id) {
    const order = this.orders.get(id);
    if (!order) throw new Error('no such order');
    return order;
  }
  order(items) {
    const list = Object.entries(items);
    if (list.some(([name, qty]) => !this.menu[name] || this.menu[name].stock < qty)) throw new Error('out of stock');
    let total = 0;
    for (const [name, qty] of list) {
      this.menu[name].stock -= qty;
      total += this.menu[name].price * qty;
    }
    const id = this.orders.size + 1;
    this.orders.set(id, { items: list, status: 'PLACED', partner: null });
    return { id, total };
  }
  status(id) { return this.get(id).status; }
  advance(id) {
    const order = this.get(id);
    const next = FLOW[FLOW.indexOf(order.status) + 1];
    if (order.status === 'CANCELLED' || !next) throw new Error('cannot advance');
    if (next === 'OUT') {
      if (this.free.length === 0) throw new Error('no delivery partner free');
      order.partner = this.free.shift();
    }
    if (next === 'DELIVERED') this.free.push(order.partner);
    return (order.status = next);
  }
  cancel(id) {
    const order = this.get(id);
    if (order.status !== 'PLACED') throw new Error('too late to cancel');
    for (const [name, qty] of order.items) this.menu[name].stock += qty;
    order.status = 'CANCELLED';
  }
}`,
    tests: [['stock, states and partners', ({ FoodApp }) => {
      const app = new FoodApp({ dosa: { price: 80, stock: 3 }, tea: { price: 10, stock: 1 } }, ['p1']);
      throws(() => app.order({ dosa: 1, tea: 2 }), 'sold more than the stock');
      const a = app.order({ dosa: 2, tea: 1 });
      eq(a.total, 170);
      const b = app.order({ dosa: 1 });
      eq([app.advance(a.id), app.advance(a.id)], ['PREPARING', 'OUT']);
      app.advance(b.id);
      throws(() => app.advance(b.id), 'two orders for one partner');
      eq(app.status(b.id), 'PREPARING');
      throws(() => app.cancel(a.id), 'cancelled after cooking');
      app.advance(a.id);
      eq(app.advance(b.id), 'OUT');
      throws(() => app.advance(a.id), 'advanced a delivered order');
      const app2 = new FoodApp({ tea: { price: 10, stock: 1 } }, []);
      app2.cancel(app2.order({ tea: 1 }).id);
      eq(app2.order({ tea: 1 }).total, 10);
    }]],
  },
  {
    id: 'sliding-window',
    title: 'Rate Limiter: Sliding Window Log',
    topic: 'Rate Limiter (LLD)',
    brief: `Build new SlidingWindow(limit, windowMs, now).
- allow(key): true if this key has fewer than limit allowed calls in the last windowMs, else false.
Rejected calls do not count. Each key is separate. now() returns milliseconds.`,
    exports: ['SlidingWindow'],
    starter: `class SlidingWindow {
  constructor(limit, windowMs, now) {}
  allow(key) { return true; }
}`,
    solution: `class SlidingWindow {
  constructor(limit, windowMs, now) {
    Object.assign(this, { limit, windowMs, now });
    this.log = new Map(); // key -> times of allowed calls
  }
  allow(key) {
    const t = this.now();
    const recent = (this.log.get(key) ?? []).filter((at) => t - at < this.windowMs);
    const ok = recent.length < this.limit;
    if (ok) recent.push(t);
    this.log.set(key, recent);
    return ok;
  }
}`,
    tests: [['no double burst at a window edge', ({ SlidingWindow }) => {
      let time = 900;
      const w = new SlidingWindow(2, 1000, () => time);
      eq([w.allow('a'), w.allow('a'), w.allow('a'), w.allow('b')], [true, true, false, true]);
      time = 1100; eq(w.allow('a'), false);
      time = 1900; eq([w.allow('a'), w.allow('a'), w.allow('a')], [true, true, false]);
    }]],
  },
];
