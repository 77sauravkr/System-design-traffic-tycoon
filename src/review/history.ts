/** How you have done on one question. */
export interface Entry {
  topic: string;
  right: number;
  wrong: number;
  /** Correct answers in a row; a missed question is learnt after two. */
  run: number;
}
export type History = Record<string, Entry>;

export function answer(history: History, id: string, topic: string, correct: boolean): History {
  const e = history[id] ?? { topic, right: 0, wrong: 0, run: 0 };
  return {
    ...history,
    [id]: { topic, right: e.right + (correct ? 1 : 0), wrong: e.wrong + (correct ? 0 : 1), run: correct ? e.run + 1 : 0 },
  };
}

export const due = (history: History) =>
  Object.keys(history)
    .filter((id) => history[id].wrong > 0 && history[id].run < 2)
    .sort((a, b) => history[a].run - history[b].run || history[b].wrong - history[a].wrong);

/** Topics you have missed, weakest first. */
export function weak(history: History) {
  const topics = new Map<string, { topic: string; right: number; wrong: number; open: number }>();
  for (const e of Object.values(history)) {
    const t = topics.get(e.topic) ?? { topic: e.topic, right: 0, wrong: 0, open: 0 };
    t.right += e.right;
    t.wrong += e.wrong;
    t.open += e.wrong > 0 && e.run < 2 ? 1 : 0;
    topics.set(e.topic, t);
  }
  const score = (t: { right: number; wrong: number }) => t.right / (t.right + t.wrong);
  return [...topics.values()].filter((t) => t.open > 0).sort((a, b) => score(a) - score(b) || b.open - a.open);
}

/** A calendar day in local time, such as 2026-12-22. */
export const day = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export interface Streak {
  last: string;
  count: number;
}

const yesterday = (today: string) => {
  const [y, m, d] = today.split('-').map(Number);
  return day(new Date(y, m - 1, d - 1));
};

export function finishDay(streak: Streak, today: string): Streak {
  if (streak.last === today) return streak;
  return { last: today, count: streak.last === yesterday(today) ? streak.count + 1 : 1 };
}

/** The streak as it stands today: a missed day ends it. */
export const current = (streak: Streak, today: string) => (streak.last === today || streak.last === yesterday(today) ? streak.count : 0);
