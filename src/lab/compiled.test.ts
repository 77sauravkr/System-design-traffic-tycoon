import { describe, expect, it } from 'vitest';
import { noteHtml } from '../learn/html';
import { CHALLENGES } from './challenges';
import { COMPILED, type Call } from './compiled';
import { firstWrong, plain } from './remote';

describe('Java and C++ problems', () => {
  it('belong to a challenge and have a starter, a solution and tests in both languages', () => {
    for (const [id, c] of Object.entries(COMPILED)) {
      expect(CHALLENGES.some((x) => x.id === id), id).toBe(true);
      for (const lang of ['java', 'cpp'] as const) {
        expect(c[lang].solution, `${id} ${lang}`).toContain(`class ${c.entry}`);
        expect(c[lang].starter, `${id} ${lang}`).toContain(`class ${c.entry}`);
        expect(c[lang].starter).not.toBe(c[lang].solution);
      }
      for (const [name, calls] of c.tests) expect(calls[0][0], `${id}: ${name}`).toBe(c.entry);
    }
  });

  it('names the first call that went wrong', () => {
    const calls: Call[] = [['Lot', [2], null], ['park', ['A'], 1], ['free', [], [1, 2]]];
    expect(firstWrong(calls, [null, 1, [1, 2]])).toBeUndefined();
    expect(firstWrong(calls, [null, 7, [1, 2]])).toBe('call 2, park("A"): expected 1, got 7');
    expect(firstWrong(calls, [null, 1])).toContain('got null');
  });

  it('reads lists from the runner', () => {
    expect(plain({ t: 'a', n: 2, v: [null, { t: 'a', n: 1, v: ['x'] }] })).toEqual([null, ['x']]);
  });
});

it('folds the answer of a note until you ask for it', () => {
  const html = noteHtml('Text\n\n**Question:** Why?\n**Answer:** Because.');
  expect(html).toContain('<details class="answer"><summary>Show answer</summary><p>Because.</p>');
  expect(noteHtml('Just text')).not.toContain('details');
});
