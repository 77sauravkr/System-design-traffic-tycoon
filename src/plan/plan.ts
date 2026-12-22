import { day } from '../review/history';
import type { Note } from '../learn/notes';

export interface Task {
  id: string;
  kind: 'read' | 'daily' | 'mock' | 'report' | 'own';
  title: string;
  minutes: number;
  done: boolean;
}
export interface PlanDay {
  date: string;
  tasks: Task[];
}
export interface Plan {
  /** Minutes you said you can give each day. */
  minutes: number;
  days: PlanDay[];
}
export interface Options {
  start: string;
  days: number;
  minutes: number;
  /** Weekdays off; 0 is Sunday. */
  restDays: number[];
  /** Section keys to study. None means an empty plan that you fill yourself. */
  sections: string[];
}

export const sectionOf = (n: Note) => `${n.track}: ${n.section}`;

const COST: Record<string, number> = { 'Case Studies': 40, 'Interview Problems': 60, 'Interview Tips': 15 };

const parts = (date: string) => date.split('-').map(Number) as [number, number, number];
export const toDate = (date: string) => {
  const [y, m, d] = parts(date);
  return new Date(y, m - 1, d);
};
export const addDays = (date: string, n: number) => {
  const [y, m, d] = parts(date);
  return day(new Date(y, m - 1, d + n));
};
/** Days from start to end, counting both. */
export const span = (start: string, end: string) => Math.round((toDate(end).getTime() - toDate(start).getTime()) / 86_400_000) + 1;

/** HLD and LLD mixed, each in syllabus order, so both move forward together. */
function mixed(notes: Note[]): Note[] {
  return (['HLD', 'LLD'] as const)
    .flatMap((track) => notes.filter((n) => n.track === track).map((n, i, all) => ({ n, at: (i + 0.5) / all.length })))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.n);
}

export function build(options: Options, notes: Note[]): Plan {
  const days: PlanDay[] = [];
  for (let i = 0; i < options.days; i++) {
    const date = addDays(options.start, i);
    if (!options.restDays.includes(toDate(date).getDay())) days.push({ date, tasks: [] });
  }
  const topics = mixed(notes.filter((n) => options.sections.includes(sectionOf(n))));
  if (!topics.length || !days.length) return { minutes: options.minutes, days };

  let id = 0;
  const task = (kind: Task['kind'], title: string, minutes: number): Task => ({ id: `t${++id}`, kind, title, minutes, done: false });
  days.forEach((d) => d.tasks.push(task('daily', 'Today’s 10', 10)));

  // The last tenth is for revision and mocks, once the plan is long enough to spare it.
  const revision = days.length >= 5 ? Math.max(1, Math.floor(days.length / 10)) : 0;
  const learning = days.slice(0, days.length - revision);
  const cost = (n: Note) => COST[n.section] ?? 20;
  const total = topics.reduce((s, n) => s + cost(n), 0);
  let before = 0;
  for (const n of topics) {
    const at = Math.floor(((before + cost(n) / 2) / total) * learning.length);
    learning[at].tasks.push(task('read', n.title, cost(n)));
    before += cost(n);
  }

  const tracks = [...new Set(topics.map((n) => n.track))];
  days.slice(learning.length).forEach((d, i) => {
    const track = tracks[i % tracks.length];
    d.tasks.push(task('mock', `${track} mock interview`, track === 'HLD' ? 45 : 90));
    d.tasks.push(task('report', 'Revise your weak spots', 20));
  });
  return { minutes: options.minutes, days };
}

export const minutesOf = (d: PlanDay) => d.tasks.reduce((s, t) => s + t.minutes, 0);
export const average = (plan: Plan) => (plan.days.length ? Math.round(plan.days.reduce((s, d) => s + minutesOf(d), 0) / plan.days.length) : 0);

const edit = (plan: Plan, change: (tasks: Task[], date: string) => Task[]): Plan => ({
  ...plan,
  days: plan.days.map((d) => ({ ...d, tasks: change(d.tasks, d.date) })),
});

export const toggle = (plan: Plan, id: string) => edit(plan, (tasks) => tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
export const remove = (plan: Plan, id: string) => edit(plan, (tasks) => tasks.filter((t) => t.id !== id));

export function add(plan: Plan, date: string, title: string, minutes: number, id = `own${Date.now()}`): Plan {
  if (!title.trim()) return plan;
  const task: Task = { id, kind: 'own', title: title.trim(), minutes, done: false };
  return edit(plan, (tasks, d) => (d === date ? [...tasks, task] : tasks));
}

export function move(plan: Plan, id: string, date: string): Plan {
  const task = plan.days.flatMap((d) => d.tasks).find((t) => t.id === id);
  if (!task || !plan.days.some((d) => d.date === date)) return plan;
  return edit(remove(plan, id), (tasks, d) => (d === date ? [...tasks, task] : tasks));
}

/** Unfinished work from past days. A missed daily set is simply gone. */
export const overdue = (plan: Plan, today: string) =>
  plan.days.filter((d) => d.date < today).flatMap((d) => d.tasks.filter((t) => !t.done && t.kind !== 'daily'));

/** Spreads overdue tasks over what is left, each onto the lightest day. */
export function catchUp(plan: Plan, today: string): Plan {
  const late = overdue(plan, today);
  if (!late.length) return plan;
  let next = late.reduce((p, t) => remove(p, t.id), plan);
  if (!next.days.some((d) => d.date >= today)) next = { ...next, days: [...next.days, { date: today, tasks: [] }] };
  const left = (d: PlanDay) => d.tasks.reduce((s, t) => s + (t.done ? 0 : t.minutes), 0);
  for (const t of late) {
    const target = next.days.filter((d) => d.date >= today).reduce((a, b) => (left(b) < left(a) ? b : a));
    next = edit(next, (tasks, d) => (d === target.date ? [...tasks, t] : tasks));
  }
  return next;
}
