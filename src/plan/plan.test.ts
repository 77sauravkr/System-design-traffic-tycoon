import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { add, average, build, catchUp, move, overdue, sectionOf, span, toggle } from './plan';

const all = [...new Set(NOTES.map(sectionOf))];
const options = { start: '2026-12-22', days: 30, minutes: 120, restDays: [], sections: all };
const tasks = (p: ReturnType<typeof build>) => p.days.flatMap((d) => d.tasks);

describe('study plan', () => {
  it('puts every chosen topic on a day exactly once', () => {
    const read = tasks(build(options, NOTES)).filter((t) => t.kind === 'read').map((t) => t.title);
    expect(read.length).toBe(NOTES.length);
    expect(new Set(read).size).toBe(NOTES.length);
  });
  it('ends with mocks and keeps the days balanced', () => {
    const plan = build(options, NOTES);
    expect(plan.days).toHaveLength(30);
    expect(plan.days.at(-1)!.tasks.map((t) => t.kind)).toEqual(['daily', 'mock', 'report']);
    expect(new Set(tasks(plan).map((t) => t.id)).size).toBe(tasks(plan).length);
    expect(average(plan)).toBeGreaterThan(120);
  });
  it('skips rest days', () => {
    // 2026-12-27 is a Sunday.
    const plan = build({ ...options, days: 7, restDays: [0] }, NOTES);
    expect(plan.days.map((d) => d.date)).not.toContain('2026-12-27');
    expect(plan.days).toHaveLength(6);
  });
  it('is empty when no section is chosen', () => {
    expect(tasks(build({ ...options, sections: [] }, NOTES))).toEqual([]);
  });
  it('lets you add and move your own tasks', () => {
    let plan = build({ ...options, sections: [] }, NOTES);
    plan = add(plan, '2026-12-22', '  Solve two sum ', 30, 'x');
    plan = move(plan, 'x', '2026-12-25');
    expect(plan.days[3].tasks.map((t) => t.title)).toEqual(['Solve two sum']);
    expect(move(plan, 'x', '2030-01-01')).toBe(plan);
    expect(add(plan, '2026-12-22', '  ', 30)).toBe(plan);
  });
  it('moves unfinished work forward but keeps finished work', () => {
    let plan = build(options, NOTES);
    const first = plan.days[0].tasks.find((t) => t.kind === 'read')!;
    plan = toggle(plan, first.id);
    const count = overdue(plan, '2026-12-25').length;
    expect(count).toBeGreaterThan(0);
    const next = catchUp(plan, '2026-12-25');
    expect(overdue(next, '2026-12-25')).toEqual([]);
    expect(tasks(next)).toHaveLength(tasks(plan).length);
    expect(next.days[0].tasks.map((t) => t.id)).toContain(first.id);
  });
  it('adds today when the plan has already ended', () => {
    const plan = catchUp(build({ ...options, days: 2 }, NOTES), '2027-02-01');
    expect(plan.days.at(-1)!.date).toBe('2027-02-01');
    expect(overdue(plan, '2027-02-01')).toEqual([]);
  });
  it('counts days including both ends', () => {
    expect(span('2026-12-22', '2027-01-20')).toBe(30);
  });
});
