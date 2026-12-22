import { FAILURES } from './failures';
import { FLOWS } from './flows';
import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { bytes, estimates, short } from './estimate';
import { choices, clue, WORLDS, topicsIn } from './quest';
import { SMELLS } from './smells';
import { expectedClasses, review, skeleton, type Design } from './studio';

describe('topic quest', () => {
  it('covers every note with a clue that hides its title and four choices', () => {
    expect(WORLDS.flatMap(topicsIn)).toHaveLength(NOTES.length);
    for (const note of NOTES) {
      expect(clue(note).length, note.title).toBeGreaterThan(30);
      expect(clue(note).toLowerCase(), note.title).not.toContain(note.title.toLowerCase());
      const options = choices(note);
      expect(new Set(options).size, note.title).toBe(4);
      expect(options).toContain(note.title);
    }
  });
});

describe('code smells and estimator', () => {
  it('always offers four different answers', () => {
    for (const q of SMELLS) expect(new Set(q.options).size, q.q).toBe(4);
    for (let i = 0; i < 200; i++) for (const q of estimates()) expect(new Set(q.options).size, `${q.code} ${q.q}`).toBe(4);
  });
  it('formats big numbers', () => {
    expect([short(1157), short(100_000_000), bytes(2_000_000), bytes(1.5e15)]).toEqual(['1.2 thousand', '100 million', '2 MB', '1.5 PB']);
  });
});

describe('LLD studio', () => {
  const problems = NOTES.filter((n) => n.section === 'Interview Problems');
  it('finds the model classes of every interview problem', () => {
    for (const p of problems) expect(expectedClasses(p.body).length, p.title).toBeGreaterThanOrEqual(2);
  });

  const design: Design = {
    classes: [
      { id: '1', name: 'ParkingLot', kind: 'class', members: 'park(vehicle)' },
      { id: '2', name: 'HourlyFee', kind: 'class', members: 'fee()' },
      { id: '3', name: 'FeeStrategy', kind: 'interface', members: 'fee()' },
      { id: '4', name: 'Floors', kind: 'class', members: '' },
    ],
    wires: [['1', 'dep', '2'], ['2', 'implements', '3']],
  };

  it('reviews a design against the model and points out smells', () => {
    const report = review(design, problems.find((p) => p.title === 'Parking Lot')!.body);
    expect(report.found).toEqual(expect.arrayContaining(['ParkingLot', 'Floor', 'FeeStrategy']));
    expect(report.missing).toContain('Ticket');
    expect(report.smells).toEqual(
      expect.arrayContaining([
        'ParkingLot uses HourlyFee directly. Depend on FeeStrategy instead.',
        'Floors is not connected to anything.',
      ]),
    );
  });

  it('writes a code skeleton', () => {
    expect(skeleton(design)).toContain('class HourlyFee implements FeeStrategy {');
    expect(skeleton(design)).toContain('private HourlyFee hourlyFee;');
  });
});

describe('sequence and failure games', () => {
  it('has flows with no repeated step', () => {
    for (const f of FLOWS) expect(new Set(f.steps).size, f.title).toBe(f.steps.length);
  });
  it('has failure questions with four different options', () => {
    for (const q of FAILURES) expect(new Set(q.options).size, q.q).toBe(4);
    expect(new Set(FAILURES.map((q) => q.q)).size).toBe(FAILURES.length);
  });
});
