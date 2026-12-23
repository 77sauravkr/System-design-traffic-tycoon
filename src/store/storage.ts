const listeners = new Set<() => void>();
/** Called after something was saved, so sync knows there is news. */
export const onSave = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** localStorage that never throws: private windows can block it. */
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`traffic-tycoon:${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    const name = `traffic-tycoon:${key}`;
    const text = JSON.stringify(value);
    if (localStorage.getItem(name) === text) return;
    localStorage.setItem(name, text);
    // When each key last changed: with two devices the newer version wins.
    localStorage.setItem('traffic-tycoon:at', JSON.stringify({ ...load<Record<string, number>>('at', {}), [key]: Date.now() }));
  } catch {
    // Progress then lasts only for this visit.
  }
  listeners.forEach((fn) => fn());
}
