import { bare, isInterface, type Kind, type LldLevel, type Rule } from './levels';

export const VERB: Record<Kind, string> = { dep: 'uses', implements: 'implements', extends: 'extends' };

/** Why this relation makes no sense in code, or null if it does. */
export function illegal(from: string, kind: Kind, to: string): string | null {
  if (from === to) return 'Pick two different classes.';
  if (kind === 'implements' && !isInterface(to)) return `${bare(to)} is a class. A class is extended, not implemented.`;
  if (kind === 'implements' && isInterface(from)) return 'An interface cannot implement anything.';
  if (kind === 'extends' && isInterface(from) !== isInterface(to))
    return 'extends joins two classes (or two interfaces). Use implements for an interface.';
  return null;
}

const has = (wires: Rule[], [from, kind, to]: Rule) => wires.some((w) => w[0] === from && w[1] === kind && w[2] === to);

export const answer = (level: LldLevel): Rule[] => {
  const all = level.requests.flatMap((r) => r.needs);
  return all.filter((rule, i) => !has(all.slice(0, i), rule));
};

/** Ship the design, then throw each new requirement at it. */
export function ship(level: LldLevel, wires: Rule[]) {
  const traps = level.traps.filter(([from, to]) => wires.some((w) => w[0] === from && w[2] === to));
  const results = level.requests.map((r) => ({ text: r.text, ok: r.needs.every((n) => has(wires, n)), edit: r.edit }));
  const needed = answer(level);
  const extra = wires.filter((w) => !has(needed, w) && !traps.some(([from, to]) => from === w[0] && to === w[2]));
  const won = traps.length === 0 && results.every((r) => r.ok);
  return { results, traps: traps.map(([, , why]) => why), extra, won, stars: !won ? 0 : extra.length ? 2 : 3 };
}
