import { describe, expect, it } from 'vitest';
import { loadUnlocked, saveUnlocked } from './progress';

function memory(): () => Storage {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  } as Storage;
  return () => storage;
}

const blocked = (): Storage => {
  throw new Error('blocked');
};

describe('progress', () => {
  it('remembers the unlocked level', () => {
    const storage = memory();
    expect(loadUnlocked(4, storage)).toBe(1);
    saveUnlocked(3, storage);
    expect(loadUnlocked(4, storage)).toBe(3);
  });

  it('ignores junk and clamps to the number of levels', () => {
    const storage = memory();
    storage().setItem('traffic-tycoon:unlocked', 'abc');
    expect(loadUnlocked(4, storage)).toBe(1);
    saveUnlocked(99, storage);
    expect(loadUnlocked(4, storage)).toBe(4);
  });

  it('works when storage is blocked', () => {
    expect(loadUnlocked(4, blocked)).toBe(1);
    expect(() => saveUnlocked(2, blocked)).not.toThrow();
  });
});
