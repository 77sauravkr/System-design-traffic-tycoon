const PREFIX = 'traffic-tycoon:';
/** Stays on the device: a backup file may be shared, and whoever has the key can read your progress. */
const SYNC = `${PREFIX}sync`;

export function exportData(storage: Storage): string {
  const data: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)!;
    if (key.startsWith(PREFIX) && key !== SYNC) data[key] = storage.getItem(key)!;
  }
  return JSON.stringify({ app: 'traffic-tycoon', data }, null, 2);
}

/** Replaces this app's saved progress. Throws, changing nothing, if the file is not a backup. */
export function importData(storage: Storage, text: string): number {
  const file = JSON.parse(text) as { app?: unknown; data?: unknown };
  if (file?.app !== 'traffic-tycoon' || typeof file.data !== 'object' || !file.data) throw new Error('not a backup file');
  const entries = Object.entries(file.data as Record<string, unknown>);
  for (const [key, value] of entries) {
    if (!key.startsWith(PREFIX) || key === SYNC || typeof value !== 'string') throw new Error('not a backup file');
    JSON.parse(value);
  }
  const old: string[] = [];
  for (let i = 0; i < storage.length; i++) if (storage.key(i)!.startsWith(PREFIX) && storage.key(i) !== SYNC) old.push(storage.key(i)!);
  old.forEach((key) => storage.removeItem(key));
  for (const [key, value] of entries) storage.setItem(key, value as string);
  return entries.length;
}
