import type { Kind } from '../lldgame/levels';

export interface Cls {
  id: string;
  name: string;
  kind: 'class' | 'interface' | 'enum';
  /** One field or method per line. */
  members: string;
}
export type Wire = [from: string, kind: Kind, to: string];
export interface Design {
  classes: Cls[];
  wires: Wire[];
}

const lines = (c: Cls) => c.members.split('\n').map((m) => m.trim()).filter(Boolean);
const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(es|s)$/, '');
const same = (a: string, b: string) => {
  const [x, y] = [key(a), key(b)];
  return x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)));
};

/** Class names used in the model class diagram of a problem note. */
export function expectedClasses(body: string): string[] {
  const diagram = body.match(/```\n([\s\S]*?)```/)?.[1] ?? '';
  const names = diagram
    .split('\n')
    .filter((l) => /◆|◇|──|◁|<</.test(l))
    .flatMap((l) => l.replace(/\([^)]*\)/g, '').match(/\b[A-Z][A-Za-z]+\b/g) ?? [])
    .filter((n) => /[a-z]/.test(n) || n === 'ATM');
  return [...new Set(names)];
}

/** Things an interviewer would point at. */
export function smells({ classes, wires }: Design): string[] {
  const found: string[] = [];
  const byId = new Map(classes.map((c) => [c.id, c]));
  const name = (id: string) => byId.get(id)?.name ?? '?';
  if (classes.length < 3) found.push('Very few classes. List the nouns in the requirements.');
  if (!classes.some((c) => c.kind === 'interface')) found.push('No interface. Where will behaviour vary later (pricing, matching, notification)?');
  for (const c of classes) {
    const touching = wires.filter((w) => w[0] === c.id || w[2] === c.id);
    if (!touching.length && c.kind !== 'enum') found.push(`${c.name} is not connected to anything.`);
    if (lines(c).length > 8) found.push(`${c.name} has ${lines(c).length} members. Is it doing more than one job?`);
    if (wires.filter((w) => w[0] === c.id && w[1] === 'dep').length >= 5) found.push(`${c.name} depends on 5 or more types: it may be a god class.`);
    if (c.kind === 'interface' && !wires.some((w) => w[2] === c.id && w[1] !== 'dep')) found.push(`Nothing implements ${c.name}.`);
    if (c.kind === 'class' && !lines(c).length) found.push(`${c.name} has no fields or methods yet.`);
  }
  for (const [from, kind, to] of wires) {
    if (kind !== 'dep') continue;
    const iface = wires.find((w) => w[0] === to && w[1] === 'implements');
    if (iface) found.push(`${name(from)} uses ${name(to)} directly. Depend on ${name(iface[2])} instead.`);
  }
  const depth = (id: string, seen: Set<string>): number =>
    Math.max(0, ...wires.filter((w) => w[0] === id && w[1] === 'extends' && !seen.has(w[2])).map((w) => 1 + depth(w[2], new Set([...seen, w[2]]))));
  for (const c of classes) if (depth(c.id, new Set([c.id])) >= 3) found.push(`${c.name} sits under 3 levels of inheritance. Prefer composition.`);
  const reaches = (from: string, to: string, seen = new Set<string>()): boolean =>
    wires.some((w) => w[0] === from && (w[2] === to || (!seen.has(w[2]) && reaches(w[2], to, seen.add(w[2])))));
  const looped = classes.filter((c) => reaches(c.id, c.id)).map((c) => c.name);
  if (looped.length) found.push(`Circular dependency between ${looped.join(', ')}.`);
  return found;
}

export function review(design: Design, body: string) {
  const expected = expectedClasses(body);
  const has = (n: string) => design.classes.some((c) => same(c.name, n));
  const found = expected.filter(has);
  return {
    found,
    missing: expected.filter((n) => !has(n)),
    smells: smells(design),
    score: expected.length ? Math.round((100 * found.length) / expected.length) : 0,
  };
}

/** The design as Java-like code, to start typing from. */
export function skeleton({ classes, wires }: Design): string {
  const byId = new Map(classes.map((c) => [c.id, c]));
  return classes
    .map((c) => {
      const to = (kind: Kind) => wires.filter((w) => w[0] === c.id && w[1] === kind).map((w) => byId.get(w[2])?.name ?? '?');
      const head = [
        `${c.kind} ${c.name}`,
        to('extends').length ? `extends ${to('extends').join(', ')}` : '',
        to('implements').length ? `implements ${to('implements').join(', ')}` : '',
      ].filter(Boolean).join(' ');
      const fields = to('dep').map((n) => `  private ${n} ${n[0].toLowerCase()}${n.slice(1)};`);
      return `${head} {\n${[...fields, ...lines(c).map((m) => `  ${m}`)].join('\n')}\n}`;
    })
    .join('\n\n');
}
