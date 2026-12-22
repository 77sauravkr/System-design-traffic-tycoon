import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { checkBoard, EXPECTED, PARTS } from './board';
import { QUESTIONS } from './quiz';

describe('quiz', () => {
  it('has distinct questions with distinct options', () => {
    expect(new Set(QUESTIONS.map((q) => q.q)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) expect(new Set(q.options).size, q.q).toBe(4);
  });
});

describe('design board', () => {
  it('has expected parts for exactly the case study notes', () => {
    const titles = NOTES.filter((n) => n.section === 'Case Studies').map((n) => n.title);
    expect(Object.keys(EXPECTED).sort()).toEqual(titles.sort());
    for (const need of Object.values(EXPECTED).flat()) expect(need === 'db' || need in PARTS, need).toBe(true);
  });

  it('reports missing parts and parts without a wire', () => {
    const report = checkBoard(
      'URL Shortener',
      [{ id: 'a', part: 'client' }, { id: 'b', part: 'nosql' }, { id: 'c', part: 'cache' }],
      [{ source: 'a', target: 'b' }],
    );
    expect(report.found).toHaveLength(3);
    expect(report.missing).toEqual([PARTS.lb, PARTS.service]);
    expect(report.loose).toEqual([PARTS.cache]);
  });
});
