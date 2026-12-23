import type { History, Streak } from '../review/history';

/** What travels between devices: every saved key, and when it last changed. */
export interface Snapshot {
  data: Record<string, unknown>;
  at: Record<string, number>;
}

/** Things that belong to one device: where you are in the app, and the sync key itself. */
const LOCAL = new Set(['at', 'sync', 'game', 'note', 'level', 'practice', 'studio-problem', 'lld-level', 'lab-lang', 'mock', 'daily']);
export const travels = (key: string) => !LOCAL.has(key);

const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

const union = (a: unknown, b: unknown) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
const best = (a: unknown, b: unknown) => {
  const out: Record<string, number> = {};
  for (const [k, v] of [...Object.entries(obj(a)), ...Object.entries(obj(b))]) out[k] = Math.max(out[k] ?? 0, num(v));
  return out;
};
const answers = (a: unknown, b: unknown) => {
  const out = { ...(obj(a) as History) };
  const total = (e: History[string]) => num(e?.right) + num(e?.wrong);
  for (const [id, e] of Object.entries(obj(b) as History)) if (!out[id] || total(e) > total(out[id])) out[id] = e;
  return out;
};
const streak = (a: unknown, b: unknown) => {
  const [x, y] = [obj(a), obj(b)] as unknown as [Streak, Streak];
  return (y.last ?? '') > (x.last ?? '') || (y.last === x.last && num(y.count) > num(x.count)) ? b : a;
};

/** Progress only ever adds up. */
const RULES: Record<string, (a: unknown, b: unknown) => unknown> = {
  passed: union,
  read: union,
  won: union,
  quest: union,
  unlocked: (a, b) => Math.max(num(a), num(b)),
  'lld-stars': best,
  sequence: best,
  quiz: best,
  smells: best,
  estimate: best,
  failure: best,
  history: answers,
  streak,
};

/** Progress is added together. For drafts, drawings and the plan the newer version wins. */
export function merge(mine: Snapshot, theirs: Snapshot): Snapshot {
  const out: Snapshot = { data: { ...mine.data }, at: { ...mine.at } };
  for (const [key, value] of Object.entries(theirs.data)) {
    if (!travels(key)) continue;
    const newer = num(theirs.at[key]) > num(mine.at[key]);
    if (!(key in mine.data)) out.data[key] = value;
    else if (RULES[key]) out.data[key] = RULES[key](mine.data[key], value);
    else if (newer) out.data[key] = value;
    if (newer) out.at[key] = num(theirs.at[key]);
  }
  return out;
}

/** The same data gives the same text, whatever order it arrived in. */
export function print(s: Snapshot): string {
  const stable = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])])) : v;
  // Sets are saved as lists, and their order says nothing.
  const data = Object.fromEntries(Object.entries(s.data).map(([k, v]) => [k, RULES[k] === union && Array.isArray(v) ? [...v].sort() : v]));
  return JSON.stringify(stable(data));
}

/** Reads what another device stored. Everything in it is untrusted. */
export function parse(text: string): Snapshot {
  const file = obj(JSON.parse(text));
  if (file.app !== 'traffic-tycoon') throw new Error('This is not Traffic Tycoon data.');
  const keep = (o: unknown) => Object.entries(obj(o)).filter(([k]) => travels(k) && k !== '__proto__');
  return {
    data: Object.fromEntries(keep(file.data)),
    at: Object.fromEntries(keep(file.at).map(([k, v]) => [k, num(v)])),
  };
}
export const text = (s: Snapshot) => JSON.stringify({ app: 'traffic-tycoon', ...s });
