import { FAILURES } from '../games/failures';
import { choices, clue, worldOf } from '../games/quest';
import { shuffle } from '../games/shuffle';
import { SMELLS } from '../games/smells';
import { NOTES } from '../learn/notes';
import { QUESTIONS, type Question } from '../practice/quiz';
import { due, type History } from './history';

export const idOf = (q: Question) => q.id ?? `${q.q}|${q.code ?? ''}`;

export const questQuestion = (title: string): Question => {
  const note = NOTES.find((n) => n.title === title)!;
  return {
    id: `quest:${title}`,
    topic: title,
    q: 'Which concept is this?',
    code: clue(note),
    options: [title, ...choices(note).filter((o) => o !== title)],
    why: `${worldOf(note)} · ${title}`,
  };
};

const fixed = [...QUESTIONS, ...SMELLS, ...FAILURES];

export function find(id: string): Question | undefined {
  if (id.startsWith('quest:')) {
    const title = id.slice(6);
    return NOTES.some((n) => n.title === title) ? questQuestion(title) : undefined;
  }
  return fixed.find((q) => idOf(q) === id);
}

/** Up to ten ids: what you still get wrong first, then new material. */
export function dailySet(history: History, random = Math.random): string[] {
  const missed = due(history).filter(find).slice(0, 10);
  const fresh = [...fixed.map(idOf), ...NOTES.map((n) => `quest:${n.title}`)].filter((id) => !history[id]);
  return [...missed, ...shuffle(fresh, random).slice(0, 10 - missed.length)];
}
