import { describe, expect, it } from 'vitest';
import { arrangeHorizontal, arrangeVertical } from './layout';

const parts = [{ id: 'c', layer: 0 }, ...Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, layer: 3 })), { id: 'db', layer: 5 }];
const overlaps = (at: Map<string, { x: number; y: number }>) => {
  const all = [...at.values()];
  return all.some((a, i) => all.slice(i + 1).some((b) => Math.abs(a.x - b.x) < 130 && Math.abs(a.y - b.y) < 90));
};

describe('automatic layout', () => {
  it('stays narrow on a phone, without overlaps', () => {
    const at = arrangeVertical(parts);
    expect(at.size).toBe(parts.length);
    expect(overlaps(at)).toBe(false);
    expect(Math.max(...[...at.values()].map((p) => Math.abs(p.x)))).toBeLessThanOrEqual(140);
    expect(at.get('db')!.y).toBeGreaterThan(at.get('s7')!.y);
  });

  it('uses one column per layer on a wide screen', () => {
    const at = arrangeHorizontal(parts);
    expect(overlaps(at)).toBe(false);
    expect(at.get('db')!.x).toBe(400);
  });
});
