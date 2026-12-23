import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { checkBoard, EXPECTED, MODEL, modelText, PARTS, type Part } from './board';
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
    expect(report.problems[0]).toMatch(/^📱 Client ↔ 📦 NoSQL.*service between/);
  });

  // "a-b c-d" → one box per part, with these wires
  const draw = (title: string, text: string) => {
    const pairs = text.split(' ').map((w) => w.split('-').map((p) => (p === 'db' ? 'sql' : p)));
    const parts = [...new Set(pairs.flat())];
    return checkBoard(title, parts.map((p) => ({ id: p, part: p as Part })), pairs.map(([source, target]) => ({ source, target })));
  };

  it('accepts its own model answer for every case study', () => {
    for (const [title, wires] of Object.entries(MODEL)) {
      const report = draw(title, wires.map((w) => w.join('-')).join(' '));
      expect({ ...report, found: 0 }, title).toEqual({ found: 0, missing: [], loose: [], problems: [], hints: [] });
      for (const line of modelText(title)) expect(line, title).not.toContain('undefined');
    }
  });

  it('accepts arrows drawn the other way and an extra load balancer', () => {
    const report = draw('Leaderboard', 'lb-client service-lb cache-service sql-service');
    expect([report.missing, report.problems, report.hints]).toEqual([[], [], []]);
  });

  it('finds wrong wiring', () => {
    expect(draw('URL Shortener', 'client-lb lb-sql lb-service service-cache').problems[0]).toMatch(/only passes requests on/);
    expect(draw('URL Shortener', 'client-lb lb-service service-cache cache-sql').problems[0]).toMatch(/does not move by itself/);
    expect(draw('Notification System', 'client-service service-sql service-queue').problems[0]).toMatch(/only one wire/);
    expect(draw('Notification System', 'client-service service-sql queue-worker').problems.join()).toMatch(/Not connected to the rest: 📨.*⚙️/);
    expect(draw('Instagram', 'client-cdn cdn-storage client-service service-sql storage-worker').hints.join()).toMatch(/result has to be saved/);
  });
});
