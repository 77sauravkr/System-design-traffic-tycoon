import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { CHALLENGES } from './challenges';
import { META } from './meta';
import { runChallenge } from './run';

describe('code lab', () => {
  it.each(CHALLENGES.map((c) => [c.id, c] as const))('%s: solution passes and starter does not', async (_id, c) => {
    expect((await runChallenge(c, c.solution)).filter((r) => !r.ok)).toEqual([]);
    expect((await runChallenge(c, c.starter)).some((r) => !r.ok)).toBe(true);
  });

  it('every challenge points at a real note', () => {
    const titles = new Set(NOTES.map((n) => n.title));
    expect(CHALLENGES.filter((c) => !titles.has(c.topic)).map((c) => c.topic)).toEqual([]);
  });

  it('has a class diagram and working code for every LLD interview problem', () => {
    const problems = NOTES.filter((n) => n.section === 'Interview Problems');
    const topics = new Set(CHALLENGES.map((c) => c.topic));
    expect(problems.length).toBe(45);
    expect(problems.filter((n) => !topics.has(n.title) || !n.body.includes('**Class diagram:**')).map((n) => n.title)).toEqual([]);
  });

  it('gives every challenge a difficulty and a group', () => {
    expect(Object.keys(META).sort()).toEqual(CHALLENGES.map((c) => c.id).sort());
  });

  it('has unique ids', () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
  });
});
