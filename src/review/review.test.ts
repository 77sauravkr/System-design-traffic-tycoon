import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { exportData, importData } from './backup';
import { dailySet, find } from './bank';
import { answer, current, due, finishDay, weak, type History } from './history';

function memory(seed: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(seed));
  return {
    get length() { return data.size; },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  } as Storage;
}

describe('history', () => {
  it('brings a missed question back until it is right twice', () => {
    let h: History = answer({}, 'a', 'Data', false);
    h = answer(h, 'b', 'OOP', true);
    expect(due(h)).toEqual(['a']);
    h = answer(h, 'a', 'Data', true);
    expect(due(h)).toEqual(['a']);
    expect(weak(h).map((t) => t.topic)).toEqual(['Data']);
    h = answer(h, 'a', 'Data', true);
    expect([due(h), weak(h)]).toEqual([[], []]);
  });

  it('counts days in a row, across a month end', () => {
    let s = finishDay({ last: '', count: 0 }, '2026-11-30');
    s = finishDay(finishDay(s, '2026-12-01'), '2026-12-01');
    expect([s.count, current(s, '2026-12-02'), current(s, '2026-12-03')]).toEqual([2, 2, 0]);
    expect(finishDay(s, '2026-12-05').count).toBe(1);
  });
});

describe("today's 10", () => {
  it('puts missed questions first and every id can be found', () => {
    const id = `quest:${NOTES[3].title}`;
    const set = dailySet(answer({}, id, NOTES[3].title, false));
    expect(set).toHaveLength(10);
    expect(new Set(set).size).toBe(10);
    expect(set[0]).toBe(id);
    for (const s of set) expect(find(s)?.options, s).toHaveLength(4);
    expect(find('quest:gone')).toBeUndefined();
  });
});

describe('case studies', () => {
  it('all have numbers, an API, a data model and follow-ups', () => {
    for (const n of NOTES.filter((n) => n.section === 'Case Studies'))
      for (const part of ['**Numbers:**', '**API:**', '**Data model:**', '**Follow-up questions:**']) expect(n.body, n.title).toContain(part);
  });
});

describe('backup', () => {
  it('moves progress between devices and leaves other keys alone', () => {
    const from = memory({ 'traffic-tycoon:won': '[1,2]', 'traffic-tycoon:unlocked': '3', other: 'x' });
    const to = memory({ 'traffic-tycoon:won': '[9]', 'traffic-tycoon:note': '"a"', keep: 'y' });
    expect(importData(to, exportData(from))).toBe(2);
    expect([to.getItem('traffic-tycoon:won'), to.getItem('traffic-tycoon:note'), to.getItem('keep')]).toEqual(['[1,2]', null, 'y']);
  });

  it('refuses a bad file without touching anything', () => {
    const store = memory({ 'traffic-tycoon:won': '[1]' });
    for (const bad of ['nonsense', '{}', '{"app":"traffic-tycoon","data":{"evil":"1"}}', '{"app":"traffic-tycoon","data":{"traffic-tycoon:won":"{"}}'])
      expect(() => importData(store, bad), bad).toThrow();
    expect(store.getItem('traffic-tycoon:won')).toBe('[1]');
  });
});
