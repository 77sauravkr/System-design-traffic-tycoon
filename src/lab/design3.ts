import { eq, ok, throws } from './assert';
import { stub } from './stub';
import type { Challenge } from './types';

/** Search, state machines, management systems and social platforms. */
export const DESIGN_CHALLENGES_3: Challenge[] = [
  {
    id: 'autocomplete',
    title: 'Search Autocomplete System',
    topic: 'Search Autocomplete (LLD)',
    brief: `Build new Autocomplete(k).
- record(query): one more search for that query.
- suggest(prefix): up to k recorded queries starting with prefix, most searched first; ties in alphabetical order.
Matching ignores case (store in lower case). Use a trie.`,
    exports: ['Autocomplete'],
    starter: stub('Autocomplete', 'constructor(k)', 'record(query)', 'suggest(prefix)'),
    solution: `class Autocomplete {
  constructor(k) { this.k = k; this.root = { next: new Map(), count: 0 }; }
  record(query) {
    let node = this.root;
    for (const c of query.toLowerCase()) {
      if (!node.next.has(c)) node.next.set(c, { next: new Map(), count: 0 });
      node = node.next.get(c);
    }
    node.count++;
  }
  suggest(prefix) {
    const text = prefix.toLowerCase();
    let node = this.root;
    for (const c of text) if (!(node = node.next.get(c))) return [];
    const found = [];
    const walk = (n, word) => {
      if (n.count) found.push([word, n.count]);
      for (const [c, child] of n.next) walk(child, word + c);
    };
    walk(node, text);
    return found.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, this.k).map((f) => f[0]);
  }
}`,
    tests: [['ranks by count, then alphabetically', ({ Autocomplete }) => {
      const a = new Autocomplete(3);
      for (const q of ['car', 'cart', 'cart', 'Cat', 'card', 'dog']) a.record(q);
      eq(a.suggest('ca'), ['cart', 'car', 'card']);
      eq(a.suggest('CAT'), ['cat']);
      eq(a.suggest('z'), []);
      a.record('cat'); a.record('cat');
      eq(a.suggest('c'), ['cat', 'cart', 'car']);
    }]],
  },
  {
    id: 'search-engine',
    title: 'Simple Search Engine',
    topic: 'Simple Search Engine',
    brief: `Build new SearchEngine().
- add(id, text): index a document. Adding the same id again replaces it.
- search(query): ids of documents containing ALL query words, ordered by total number of matches (most first), then by id.
Words are runs of letters and digits; case is ignored. Use an inverted index.`,
    exports: ['SearchEngine'],
    starter: stub('SearchEngine', 'add(id, text)', 'search(query)'),
    solution: `const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

class SearchEngine {
  index = new Map(); // word -> Map(id -> count)
  add(id, text) {
    for (const postings of this.index.values()) postings.delete(id);
    for (const w of words(text)) {
      if (!this.index.has(w)) this.index.set(w, new Map());
      this.index.get(w).set(id, (this.index.get(w).get(id) ?? 0) + 1);
    }
  }
  search(query) {
    const lists = words(query).map((w) => this.index.get(w) ?? new Map());
    if (!lists.length) return [];
    const score = (id) => lists.reduce((s, l) => s + l.get(id), 0);
    return [...lists[0].keys()]
      .filter((id) => lists.every((l) => l.has(id)))
      .sort((a, b) => score(b) - score(a) || String(a).localeCompare(String(b)));
  }
}`,
    tests: [['AND search, ranking and replace', ({ SearchEngine }) => {
      const s = new SearchEngine();
      s.add('a', 'Red apple, green apple');
      s.add('b', 'red car');
      s.add('c', 'apple pie with red apple and apple jam');
      eq(s.search('apple'), ['c', 'a']);
      eq(s.search('RED apple'), ['c', 'a']);
      eq(s.search('banana'), []);
      s.add('c', 'banana');
      eq([s.search('apple'), s.search('banana')], [['a'], ['c']]);
    }]],
  },
  {
    id: 'coffee',
    title: 'Coffee Vending Machine',
    topic: 'Coffee Vending Machine',
    brief: `Build new CoffeeMachine(stock, recipes).
stock like { water: 300, milk: 100, beans: 30 }; recipes like { latte: { price: 40, needs: { water: 50, milk: 100, beans: 10 } } }.
- make(name, paid): returns the change. Throws on unknown drink, too little money or too little of an ingredient; then nothing is used.
- refill(ingredient, amount)
- menu(): names that can be made right now.`,
    exports: ['CoffeeMachine'],
    starter: stub('CoffeeMachine', 'constructor(stock, recipes)', 'make(name, paid)', 'refill(ingredient, amount)', 'menu()'),
    solution: `class CoffeeMachine {
  constructor(stock, recipes) { this.stock = { ...stock }; this.recipes = recipes; }
  enough(needs) { return Object.entries(needs).every(([i, q]) => (this.stock[i] ?? 0) >= q); }
  make(name, paid) {
    const recipe = this.recipes[name];
    if (!recipe) throw new Error('unknown drink');
    if (paid < recipe.price) throw new Error('not enough money');
    if (!this.enough(recipe.needs)) throw new Error('out of ingredients');
    for (const [i, q] of Object.entries(recipe.needs)) this.stock[i] -= q;
    return paid - recipe.price;
  }
  refill(ingredient, amount) { this.stock[ingredient] = (this.stock[ingredient] ?? 0) + amount; }
  menu() { return Object.keys(this.recipes).filter((n) => this.enough(this.recipes[n].needs)); }
}`,
    tests: [['uses ingredients only when it can serve', ({ CoffeeMachine }) => {
      const m = new CoffeeMachine({ water: 100, milk: 100, beans: 20 }, {
        latte: { price: 40, needs: { water: 50, milk: 100, beans: 10 } },
        black: { price: 20, needs: { water: 100, beans: 10 } },
      });
      throws(() => m.make('latte', 30), 'too little money');
      eq(m.make('latte', 50), 10);
      eq(m.menu(), []);
      throws(() => m.make('black', 20), 'not enough water');
      m.refill('water', 50);
      eq([m.menu(), m.make('black', 20)], [['black'], 0]);
    }]],
  },
  {
    id: 'inventory',
    title: 'Inventory Management System',
    topic: 'Inventory Management System',
    brief: `Build new Inventory(onLowStock).
- addProduct(sku, reorderAt)
- receive(sku, warehouse, qty)
- ship(sku, warehouse, qty): throws if that warehouse does not have enough.
- transfer(sku, from, to, qty)
- total(sku): across warehouses.
onLowStock(sku, total) is called when a shipment takes the total from above reorderAt to reorderAt or below.`,
    exports: ['Inventory'],
    starter: stub('Inventory', 'constructor(onLowStock)', 'addProduct(sku, reorderAt)', 'receive(sku, warehouse, qty)', 'ship(sku, warehouse, qty)', 'transfer(sku, from, to, qty)', 'total(sku)'),
    solution: `class Inventory {
  constructor(onLowStock) { this.onLowStock = onLowStock; this.products = new Map(); }
  addProduct(sku, reorderAt) { this.products.set(sku, { reorderAt, stock: new Map() }); }
  get(sku) {
    const p = this.products.get(sku);
    if (!p) throw new Error('unknown product');
    return p;
  }
  change(sku, warehouse, by) {
    const { stock } = this.get(sku);
    const next = (stock.get(warehouse) ?? 0) + by;
    if (next < 0) throw new Error('not enough stock');
    stock.set(warehouse, next);
  }
  total(sku) { return [...this.get(sku).stock.values()].reduce((a, b) => a + b, 0); }
  receive(sku, warehouse, qty) { this.change(sku, warehouse, qty); }
  ship(sku, warehouse, qty) {
    const before = this.total(sku);
    this.change(sku, warehouse, -qty);
    const after = this.total(sku), { reorderAt } = this.get(sku);
    if (before > reorderAt && after <= reorderAt) this.onLowStock(sku, after);
  }
  transfer(sku, from, to, qty) { this.change(sku, from, -qty); this.change(sku, to, qty); }
}`,
    tests: [['warehouses, transfers and one low-stock alert', ({ Inventory }) => {
      const alerts: unknown[] = [];
      const inv = new Inventory((sku: string, n: number) => alerts.push([sku, n]));
      inv.addProduct('pen', 5);
      inv.receive('pen', 'delhi', 10);
      inv.transfer('pen', 'delhi', 'pune', 4);
      eq([inv.total('pen'), alerts], [10, []]);
      throws(() => inv.ship('pen', 'pune', 5), 'shipped more than that warehouse has');
      inv.ship('pen', 'delhi', 6);
      inv.ship('pen', 'pune', 1);
      eq([inv.total('pen'), alerts], [3, [['pen', 4]]]);
    }]],
  },
  {
    id: 'library',
    title: 'Library Management System',
    topic: 'Library Management System',
    brief: `Build new Library(). Days are numbers.
- addCopy(isbn, copyId)
- borrow(member, isbn, day): returns a free copy id, or null. A member may hold at most 3 books.
- giveBack(copyId, day): returns the fine: 5 per day after 14 days.
- reserve(member, isbn): when a copy comes back, only the first person who reserved may borrow it.`,
    exports: ['Library'],
    starter: stub('Library', 'addCopy(isbn, copyId)', 'borrow(member, isbn, day)', 'giveBack(copyId, day)', 'reserve(member, isbn)'),
    solution: `class Library {
  copies = new Map(); // copyId -> isbn
  loans = new Map();  // copyId -> { member, day }
  queue = new Map();  // isbn -> members waiting
  addCopy(isbn, copyId) { this.copies.set(copyId, isbn); }
  borrow(member, isbn, day) {
    if ([...this.loans.values()].filter((l) => l.member === member).length >= 3) return null;
    const free = [...this.copies].filter(([id, i]) => i === isbn && !this.loans.has(id)).map(([id]) => id);
    const waiting = this.queue.get(isbn) ?? [];
    const place = waiting.indexOf(member);
    // Each free copy is held for one person at the front of the queue.
    const allowed = place >= 0 ? place < free.length : free.length > waiting.length;
    if (!allowed) return null;
    if (place >= 0) waiting.splice(place, 1);
    this.loans.set(free[0], { member, day });
    return free[0];
  }
  giveBack(copyId, day) {
    const loan = this.loans.get(copyId);
    if (!loan) throw new Error('not on loan');
    this.loans.delete(copyId);
    return Math.max(0, day - loan.day - 14) * 5;
  }
  reserve(member, isbn) {
    if (!this.queue.has(isbn)) this.queue.set(isbn, []);
    this.queue.get(isbn).push(member);
  }
}`,
    tests: [['loans, fines, limit and reservations', ({ Library }) => {
      const lib = new Library();
      lib.addCopy('js', 'c1');
      for (const n of [1, 2, 3]) lib.addCopy('other', 'o' + n);
      eq(lib.borrow('a', 'js', 0), 'c1');
      eq(lib.borrow('b', 'js', 1), null);
      lib.reserve('b', 'js');
      eq(lib.giveBack('c1', 17), 15);
      eq(lib.borrow('c', 'js', 18), null);
      eq(lib.borrow('b', 'js', 18), 'c1');
      eq([1, 2, 3].map(() => lib.borrow('a', 'other', 0) !== null), [true, true, true]);
      lib.addCopy('new', 'n1');
      eq(lib.borrow('a', 'new', 0), null);
      eq(lib.giveBack('o1', 10), 0);
    }]],
  },
  {
    id: 'restaurant',
    title: 'Restaurant Management System',
    topic: 'Restaurant Management System',
    brief: `Build new Restaurant(tables, menu), with tables like [{ id: 1, seats: 2 }] and menu like { dal: 150 }.
- seat(people): the smallest free table that fits, or null.
- order(tableId, item, qty): the table must be occupied.
- kitchen(): next unserved order as { table, item, qty } in arrival order, or null. It is removed from the queue.
- bill(tableId): total of that table's orders; frees the table.`,
    exports: ['Restaurant'],
    starter: stub('Restaurant', 'constructor(tables, menu)', 'seat(people)', 'order(tableId, item, qty)', 'kitchen()', 'bill(tableId)'),
    solution: `class Restaurant {
  constructor(tables, menu) {
    this.tables = [...tables].sort((a, b) => a.seats - b.seats);
    this.menu = menu;
    this.open = new Map(); // tableId -> running total
    this.queue = [];
  }
  seat(people) {
    const table = this.tables.find((t) => t.seats >= people && !this.open.has(t.id));
    if (!table) return null;
    this.open.set(table.id, 0);
    return table.id;
  }
  order(tableId, item, qty) {
    if (!this.open.has(tableId) || !(item in this.menu)) throw new Error('invalid order');
    this.open.set(tableId, this.open.get(tableId) + this.menu[item] * qty);
    this.queue.push({ table: tableId, item, qty });
  }
  kitchen() { return this.queue.shift() ?? null; }
  bill(tableId) {
    if (!this.open.has(tableId)) throw new Error('table is free');
    const total = this.open.get(tableId);
    this.open.delete(tableId);
    return total;
  }
}`,
    tests: [['best-fit table, kitchen queue and bill', ({ Restaurant }) => {
      const r = new Restaurant([{ id: 1, seats: 6 }, { id: 2, seats: 2 }], { dal: 150, roti: 20 });
      eq([r.seat(2), r.seat(2), r.seat(1)], [2, 1, null]);
      r.order(2, 'dal', 1); r.order(1, 'roti', 4); r.order(2, 'roti', 2);
      throws(() => r.order(3, 'dal', 1), 'order for a table that is not there');
      eq(r.kitchen(), { table: 2, item: 'dal', qty: 1 });
      eq(r.bill(2), 190);
      throws(() => r.bill(2), 'billed twice');
      eq(r.seat(2), 2);
    }]],
  },
  {
    id: 'stackoverflow',
    title: 'Stack Overflow',
    topic: 'Stack Overflow',
    brief: `Build new QA().
- ask(user, title, tags) and answer(user, questionId): each returns a post id.
- vote(user, postId, value): value is 1 or -1; a second vote by the same user replaces the first. No voting on your own post.
- accept(user, answerId): only the asker may accept.
- reputation(user): +10 per upvote and -2 per downvote on their posts, +15 per accepted answer.
- byTag(tag): question titles.`,
    exports: ['QA'],
    starter: stub('QA', 'ask(user, title, tags)', 'answer(user, questionId)', 'vote(user, postId, value)', 'accept(user, answerId)', 'reputation(user)', 'byTag(tag)'),
    solution: `class QA {
  posts = new Map();
  add(post) { const id = this.posts.size + 1; this.posts.set(id, { votes: new Map(), ...post }); return id; }
  get(id) {
    const post = this.posts.get(id);
    if (!post) throw new Error('no such post');
    return post;
  }
  ask(user, title, tags) { return this.add({ user, title, tags, accepted: null }); }
  answer(user, questionId) { this.get(questionId); return this.add({ user, questionId }); }
  vote(user, postId, value) {
    const post = this.get(postId);
    if (post.user === user) throw new Error('cannot vote on your own post');
    post.votes.set(user, value);
  }
  accept(user, answerId) {
    const question = this.get(this.get(answerId).questionId);
    if (question.user !== user) throw new Error('only the asker can accept');
    question.accepted = answerId;
  }
  reputation(user) {
    let total = 0;
    for (const post of this.posts.values()) {
      if (post.user === user) for (const v of post.votes.values()) total += v > 0 ? 10 : -2;
      if (post.accepted && this.get(post.accepted).user === user) total += 15;
    }
    return total;
  }
  byTag(tag) { return [...this.posts.values()].filter((p) => p.tags?.includes(tag)).map((p) => p.title); }
}`,
    tests: [['votes, accept and reputation', ({ QA }) => {
      const s = new QA();
      const q = s.ask('asha', 'Why O(1)?', ['js', 'maps']);
      const a = s.answer('ben', q);
      throws(() => s.vote('ben', a, 1), 'self vote');
      s.vote('asha', a, 1); s.vote('asha', a, 1); s.vote('cara', a, 1);
      eq(s.reputation('ben'), 20);
      s.vote('cara', a, -1);
      eq(s.reputation('ben'), 8);
      throws(() => s.accept('ben', a), 'only the asker accepts');
      s.accept('asha', a); s.accept('asha', a);
      eq([s.reputation('ben'), s.byTag('js'), s.byTag('go')], [23, ['Why O(1)?'], []]);
    }]],
  },
  {
    id: 'social',
    title: 'Social Network',
    topic: 'Social Network',
    brief: `Build new Social().
- sendRequest(from, to) and accept(to, from): friendship works both ways. accept without a request throws.
- post(user, text)
- feed(user): posts by the user and their friends, newest first.
- mutual(a, b): their common friends, sorted.`,
    exports: ['Social'],
    starter: stub('Social', 'sendRequest(from, to)', 'accept(to, from)', 'post(user, text)', 'feed(user)', 'mutual(a, b)'),
    solution: `class Social {
  friends = new Map();
  requests = new Set();
  posts = [];
  of(user) {
    if (!this.friends.has(user)) this.friends.set(user, new Set());
    return this.friends.get(user);
  }
  sendRequest(from, to) { this.requests.add(JSON.stringify([from, to])); }
  accept(to, from) {
    if (!this.requests.delete(JSON.stringify([from, to]))) throw new Error('no such request');
    this.of(to).add(from);
    this.of(from).add(to);
  }
  post(user, text) { this.posts.push({ user, text }); }
  feed(user) {
    const mine = this.of(user);
    return this.posts.filter((p) => p.user === user || mine.has(p.user)).map((p) => p.text).reverse();
  }
  mutual(a, b) { return [...this.of(a)].filter((f) => this.of(b).has(f)).sort(); }
}`,
    tests: [['requests, feed and mutual friends', ({ Social }) => {
      const s = new Social();
      const befriend = (a: string, b: string) => { s.sendRequest(a, b); s.accept(b, a); };
      s.post('b', 'one');
      throws(() => s.accept('a', 'b'), 'accepted without a request');
      befriend('a', 'b'); befriend('c', 'a'); befriend('d', 'b'); befriend('d', 'c');
      s.post('a', 'two'); s.post('d', 'three');
      eq(s.feed('a'), ['two', 'one']);
      eq(s.mutual('a', 'd'), ['b', 'c']);
    }]],
  },
  {
    id: 'learning',
    title: 'Learning Platform',
    topic: 'Learning Platform',
    brief: `Build new Platform().
- addCourse(id, lessons): lessons is a list of lesson ids.
- enroll(user, courseId)
- complete(user, courseId, lessonId): must be enrolled and the lesson must exist. Repeating changes nothing.
- progress(user, courseId): percent, rounded down.
- certificate(user, courseId): "user:courseId" at 100%, else null.`,
    exports: ['Platform'],
    starter: stub('Platform', 'addCourse(id, lessons)', 'enroll(user, courseId)', 'complete(user, courseId, lessonId)', 'progress(user, courseId)', 'certificate(user, courseId)'),
    solution: `class Platform {
  courses = new Map();
  done = new Map(); // "user|course" -> completed lessons
  addCourse(id, lessons) { this.courses.set(id, lessons); }
  enroll(user, courseId) {
    if (!this.courses.has(courseId)) throw new Error('no such course');
    const key = user + '|' + courseId;
    if (!this.done.has(key)) this.done.set(key, new Set());
  }
  get(user, courseId) {
    const set = this.done.get(user + '|' + courseId);
    if (!set) throw new Error('not enrolled');
    return set;
  }
  complete(user, courseId, lessonId) {
    const set = this.get(user, courseId);
    if (!this.courses.get(courseId).includes(lessonId)) throw new Error('no such lesson');
    set.add(lessonId);
  }
  progress(user, courseId) { return Math.floor((100 * this.get(user, courseId).size) / this.courses.get(courseId).length); }
  certificate(user, courseId) { return this.progress(user, courseId) === 100 ? user + ':' + courseId : null; }
}`,
    tests: [['progress and certificate', ({ Platform }) => {
      const p = new Platform();
      p.addCourse('lld', ['a', 'b', 'c']);
      throws(() => p.complete('u', 'lld', 'a'), 'not enrolled');
      p.enroll('u', 'lld');
      p.complete('u', 'lld', 'a'); p.complete('u', 'lld', 'a');
      eq([p.progress('u', 'lld'), p.certificate('u', 'lld')], [33, null]);
      throws(() => p.complete('u', 'lld', 'z'), 'unknown lesson');
      p.complete('u', 'lld', 'b'); p.complete('u', 'lld', 'c');
      p.enroll('u', 'lld');
      eq(p.certificate('u', 'lld'), 'u:lld');
    }]],
  },
  {
    id: 'cricinfo',
    title: 'Cricinfo (live scoreboard)',
    topic: 'Cricinfo (live cricket)',
    brief: `Build new Scoreboard(striker, nonStriker) for one innings.
- subscribe(fn): fn(score) after every ball.
- ball(runs, extra): extra is undefined, 'wide', 'wicket'. A wide adds 1 run plus runs and is not a legal ball. On 'wicket' call nextBatter(name) before the next ball.
- score(): { runs, wickets, overs: 'o.b', striker }
Batters swap ends on odd runs and at the end of an over (6 legal balls).`,
    exports: ['Scoreboard'],
    starter: stub('Scoreboard', 'constructor(striker, nonStriker)', 'subscribe(fn)', 'ball(runs, extra)', 'nextBatter(name)', 'score()'),
    solution: `class Scoreboard {
  constructor(striker, nonStriker) {
    Object.assign(this, { striker, nonStriker, runs: 0, wickets: 0, balls: 0, out: false, watchers: [] });
  }
  subscribe(fn) { this.watchers.push(fn); }
  swap() { [this.striker, this.nonStriker] = [this.nonStriker, this.striker]; }
  ball(runs, extra) {
    if (this.out) throw new Error('new batter needed');
    this.runs += runs + (extra === 'wide' ? 1 : 0);
    if (extra === 'wicket') { this.wickets++; this.out = true; this.striker = null; }
    if (runs % 2) this.swap();
    if (extra !== 'wide' && ++this.balls % 6 === 0) this.swap();
    for (const fn of this.watchers) fn(this.score());
  }
  nextBatter(name) {
    if (this.striker === null) this.striker = name; else this.nonStriker = name;
    this.out = false;
  }
  score() {
    return { runs: this.runs, wickets: this.wickets, overs: Math.floor(this.balls / 6) + '.' + (this.balls % 6), striker: this.striker };
  }
}`,
    tests: [['strike rotation, extras, wickets and observers', ({ Scoreboard }) => {
      const s = new Scoreboard('A', 'B');
      let updates = 0;
      s.subscribe(() => updates++);
      s.ball(1); s.ball(4); s.ball(0, 'wide');
      eq(s.score(), { runs: 6, wickets: 0, overs: '0.2', striker: 'B' });
      s.ball(0, 'wicket');
      throws(() => s.ball(1), 'bowled without a batter');
      s.nextBatter('C');
      s.ball(0); s.ball(0); s.ball(2);
      eq(s.score(), { runs: 8, wickets: 1, overs: '1.0', striker: 'A' });
      eq(updates, 7);
    }]],
  },
  {
    id: 'linkedin',
    title: 'LinkedIn (connections and degrees)',
    topic: 'LinkedIn',
    brief: `Build new Network().
- connect(a, b): both ways.
- degree(a, b): 0 for the same person, 1 for direct, 2, 3 ... ; -1 if not connected.
- postJob(id, skills) and addSkills(user, skills)
- jobsFor(user): job ids ranked by number of matching skills (most first, then id); jobs with no match are left out.`,
    exports: ['Network'],
    starter: stub('Network', 'connect(a, b)', 'degree(a, b)', 'addSkills(user, skills)', 'postJob(id, skills)', 'jobsFor(user)'),
    solution: `class Network {
  links = new Map();
  skills = new Map();
  jobs = new Map();
  of(u) { if (!this.links.has(u)) this.links.set(u, new Set()); return this.links.get(u); }
  connect(a, b) { this.of(a).add(b); this.of(b).add(a); }
  degree(a, b) {
    const seen = new Set([a]);
    for (let level = [a], d = 0; level.length; d++) {
      if (level.includes(b)) return d;
      level = level.flatMap((u) => [...this.of(u)].filter((v) => !seen.has(v) && seen.add(v)));
    }
    return -1;
  }
  addSkills(user, skills) { this.skills.set(user, new Set([...(this.skills.get(user) ?? []), ...skills])); }
  postJob(id, skills) { this.jobs.set(id, skills); }
  jobsFor(user) {
    const mine = this.skills.get(user) ?? new Set();
    return [...this.jobs]
      .map(([id, need]) => [id, need.filter((s) => mine.has(s)).length])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
      .map(([id]) => id);
  }
}`,
    tests: [['shortest path and job ranking', ({ Network }) => {
      const n = new Network();
      n.connect('a', 'b'); n.connect('b', 'c'); n.connect('c', 'd'); n.connect('a', 'c');
      eq([n.degree('a', 'a'), n.degree('a', 'b'), n.degree('a', 'd'), n.degree('a', 'z')], [0, 1, 2, -1]);
      n.addSkills('a', ['js']); n.addSkills('a', ['sql']);
      n.postJob('j1', ['js']); n.postJob('j2', ['js', 'sql']); n.postJob('j3', ['go']);
      eq(n.jobsFor('a'), ['j2', 'j1']);
      ok(n.jobsFor('b').length === 0, 'matched a user with no skills');
    }]],
  },
];
