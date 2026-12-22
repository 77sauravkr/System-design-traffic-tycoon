import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { followUps } from './followups';

describe('follow-up questions', () => {
  it('finds questions and answers in every case study', () => {
    for (const n of NOTES.filter((n) => n.section === 'Case Studies')) {
      const list = followUps(n.body);
      const lines = n.body.split('**Follow-up questions:**')[1].match(/^- /gm)!.length;
      expect(list.length, n.title).toBeGreaterThanOrEqual(2);
      expect(list.length, n.title).toBe(lines);
    }
  });
});
