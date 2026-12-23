import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain JavaScript file: it runs on the server as it is
import { createHandler } from '../../api/sync.js';
import { derive, isKey, newKey, open, seal } from './crypto';
import { merge, parse, print, text, type Snapshot } from './merge';

const snap = (data: Snapshot['data'], at: Snapshot['at'] = {}): Snapshot => ({ data, at });

describe('merge', () => {
  it('adds progress together, whichever device is newer', () => {
    const phone = snap({ passed: ['lru'], unlocked: 4, 'lld-stars': { 1: 3 }, streak: { last: '2026-12-23', count: 5 } }, { passed: 9 });
    const pc = snap({ passed: ['wallet'], unlocked: 7, 'lld-stars': { 1: 1, 2: 2 }, streak: { last: '2026-12-24', count: 6 } }, { passed: 1 });
    const out = merge(phone, pc).data;
    expect(out).toEqual({ passed: ['lru', 'wallet'], unlocked: 7, 'lld-stars': { 1: 3, 2: 2 }, streak: { last: '2026-12-24', count: 6 } });
  });

  it('takes the newer draft and keeps the answer history that saw more', () => {
    const h = (right: number, wrong: number) => ({ q: { topic: 'Data', right, wrong, run: 0 } });
    const mine = snap({ 'code:lru': 'old', 'code:wallet': 'mine', history: h(1, 1) }, { 'code:lru': 1, 'code:wallet': 5 });
    const theirs = snap({ 'code:lru': 'new', 'code:wallet': 'theirs', history: h(4, 1) }, { 'code:lru': 2, 'code:wallet': 3 });
    expect(merge(mine, theirs).data).toEqual({ 'code:lru': 'new', 'code:wallet': 'mine', history: h(4, 1) });
  });

  it('ends: both devices reach the same data, and merging again changes nothing', () => {
    const a = snap({ read: ['A', 'B'], plan: { minutes: 30 } }, { plan: 2 });
    const b = snap({ read: ['C', 'A'], plan: { minutes: 60 } }, { plan: 3 });
    const [ab, ba] = [merge(a, b), merge(b, a)];
    expect(print(ab)).toBe(print(ba));
    expect(print(merge(ab, ba))).toBe(print(ab));
  });

  it('keeps the sync key and your place in the app on the device', () => {
    const theirs = parse(JSON.stringify({ app: 'traffic-tycoon', data: { sync: { key: 'x' }, level: 9, won: [1] }, at: { won: 'bad' } }));
    expect(theirs).toEqual({ data: { won: [1] }, at: { won: 0 } });
    expect(() => parse('{}')).toThrow();
    expect(parse(text(snap({ won: [2] }, { won: 4 })))).toEqual(snap({ won: [2] }, { won: 4 }));
  });
});

describe('encryption', () => {
  it('opens only with the same key', async () => {
    const key = newKey();
    expect(isKey(key)).toBe(true);
    const [mine, other] = [await derive(key), await derive(newKey())];
    const blob = await seal(mine.aes, 'my progress ✓');
    expect(atob(blob)).not.toContain('progress');
    expect(await open(mine.aes, blob)).toBe('my progress ✓');
    await expect(open(other.aes, blob)).rejects.toThrow();
  });
});

describe('server', () => {
  const rows = new Map<string, { rev: number; blob: string }>();
  const store = {
    get: async (id: string) => rows.get(id),
    insert: async (id: string, blob: string) => !rows.has(id) && !!rows.set(id, { rev: 1, blob }),
    update: async (id: string, rev: number, blob: string) => rows.get(id)?.rev === rev && !!rows.set(id, { rev: rev + 1, blob }),
    remove: async (id: string) => void rows.delete(id),
  };
  const id = 'a'.repeat(64);
  const call = (method: string, body?: unknown, db: unknown = store, headers: object = { 'x-sync-id': id }) =>
    new Promise<{ status: number; body: Record<string, unknown> }>((resolve) => {
      const res = { statusCode: 0, setHeader() {}, end(t: string) { resolve({ status: this.statusCode, body: JSON.parse(t) }); } };
      createHandler(async () => db)({ method, headers, body }, res);
    });

  it('refuses a write that did not see the latest version', async () => {
    expect((await call('GET')).body).toEqual({ rev: 0, blob: null });
    expect((await call('PUT', { rev: 0, blob: 'AAAA' })).body).toEqual({ rev: 1 });
    expect((await call('PUT', { rev: 0, blob: 'BBBB' })).status).toBe(409);
    expect((await call('PUT', { rev: 1, blob: 'BBBB' })).body).toEqual({ rev: 2 });
    expect(rows.has(id)).toBe(false); // only a hash of the id is stored
    await call('DELETE');
    expect(rows.size).toBe(0);
  });

  it('refuses bad input and says so when there is no database', async () => {
    expect((await call('PUT', { rev: 0, blob: '<script>' })).status).toBe(400);
    expect((await call('PUT', { rev: 0, blob: 'A'.repeat(3e6 + 1) })).status).toBe(413);
    expect((await call('GET', undefined, store, {})).status).toBe(400);
    expect((await call('GET', undefined, null)).status).toBe(503);
  });
});
