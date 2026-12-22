import { NOTES, type Note } from '../learn/notes';
import { shuffle } from './shuffle';

export const worldOf = (n: Note) => `${n.track}: ${n.section}`;
export const WORLDS = [...new Set(NOTES.map(worldOf))];
export const topicsIn = (world: string) => NOTES.filter((n) => worldOf(n) === world);

const SKIP = new Set(['and', 'the', 'for', 'with', 'what', 'are', 'how', 'why', 'design', 'pattern', 'patterns', 'system', 'level']);

/** The note's opening, with the words of its own title blanked out. */
export function clue(note: Note): string {
  const prose = note.body.replace(/```[\s\S]*?```/g, ' ');
  let text = (prose.trim().length > 60 ? prose : note.body)
    .replace(/^\*\*(Class diagram|Code):\*\*.*$/gm, '')
    .replace(/```\w*|\*\*|`|\|/g, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
  if (text.length > 320) text = text.slice(0, text.lastIndexOf(' ', 320)) + ' …';
  const words = note.title.split(/[^A-Za-z0-9]+/).filter((w) => w.length > 2 && !SKIP.has(w.toLowerCase()));
  for (const w of words) text = text.replace(new RegExp(`\\b${w}(s|es|ing)?\\b`, 'gi'), '____');
  const whole = note.title.replace(/\s*\(.*\)/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(whole, 'gi'), '____');
}

/** The right title plus three others, from the same world where possible. */
export function choices(note: Note, random = Math.random): string[] {
  const near = shuffle(NOTES.filter((n) => n !== note && worldOf(n) === worldOf(note)), random);
  const far = shuffle(NOTES.filter((n) => worldOf(n) !== worldOf(note) && n.track === note.track), random);
  return shuffle([note, ...[...near, ...far].slice(0, 3)].map((n) => n.title), random);
}
