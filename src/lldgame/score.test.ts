import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { LLD_LEVELS } from './levels';
import { answer, illegal, ship } from './score';

describe('LLD game', () => {
  it.each(LLD_LEVELS)('level $id can be won, and not by doing nothing or everything', (level) => {
    const parts = level.rows.flat();
    for (const [from, kind, to] of answer(level)) {
      expect(parts, from).toContain(from);
      expect(parts, to).toContain(to);
      expect(illegal(from, kind, to), `${from} ${kind} ${to}`).toBeNull();
    }
    for (const [from, to] of level.traps) {
      expect(parts).toContain(from);
      expect(parts).toContain(to);
      expect(answer(level).some((w) => w[0] === from && w[2] === to), `trap ${from} ${to} is also needed`).toBe(false);
    }
    expect(ship(level, answer(level))).toMatchObject({ won: true, stars: 3, traps: [], extra: [] });
    expect(ship(level, []).won).toBe(false);
    const [from, to] = level.traps[0];
    expect(ship(level, [...answer(level), [from, 'dep', to]]).won).toBe(false);
    expect(NOTES.map((n) => n.title)).toContain(level.note);
  });

  it('takes a star for wires nobody needed', () => {
    const level = LLD_LEVELS[1];
    expect(ship(level, [...answer(level), ['FestivalDiscount', 'dep', 'MemberDiscount']])).toMatchObject({ won: true, stars: 2 });
  });
});
