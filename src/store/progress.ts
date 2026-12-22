const KEY = 'traffic-tycoon:unlocked';

/** Highest level the player may open. Bad or blocked storage falls back to level 1. */
export function loadUnlocked(levelCount: number, storage: () => Storage = () => localStorage): number {
  try {
    const value = Number(storage().getItem(KEY));
    return Number.isInteger(value) && value >= 1 ? Math.min(value, levelCount) : 1;
  } catch {
    return 1;
  }
}

export function saveUnlocked(level: number, storage: () => Storage = () => localStorage): void {
  try {
    storage().setItem(KEY, String(level));
  } catch {
    // Private windows can block storage; progress then lasts only for this visit.
  }
}
