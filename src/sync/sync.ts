import { Capacitor } from '@capacitor/core';
import { load } from '../store/storage';
import { derive, isKey, open, seal } from './crypto';
import { merge, parse, print, text, travels, type Snapshot } from './merge';

const PREFIX = 'traffic-tycoon:';
const SITE = 'https://traffic-tycoon-omega.vercel.app/';
interface Config {
  key: string;
  /** When the last sync ended. */
  last: number;
}

export const syncKey = () => load<Config | null>('sync', null)?.key ?? '';
export const lastSync = () => load<Config | null>('sync', null)?.last ?? 0;
/** Browsers offer encryption only on https pages. */
export const canSync = () => !!globalThis.crypto?.subtle && typeof CompressionStream === 'function';

export function snapshot(storage: Storage = localStorage): Snapshot {
  const data: Snapshot['data'] = {};
  for (let i = 0; i < storage.length; i++) {
    const name = storage.key(i)!;
    const key = name.slice(PREFIX.length);
    if (!name.startsWith(PREFIX) || !travels(key)) continue;
    try {
      data[key] = JSON.parse(storage.getItem(name)!);
    } catch {
      // A damaged entry stays on this device.
    }
  }
  return { data, at: load('at', {}) };
}

function store(s: Snapshot) {
  for (const [key, value] of Object.entries(s.data)) localStorage.setItem(PREFIX + key, JSON.stringify(value));
  localStorage.setItem(`${PREFIX}at`, JSON.stringify(s.at));
}

class SyncError extends Error {
  constructor(message: string, readonly status = 0) {
    super(message);
  }
}

async function api(method: string, id: string, body?: unknown): Promise<{ rev: number; blob?: string | null }> {
  let res: Response;
  try {
    res = await fetch((Capacitor.isNativePlatform() ? SITE : '') + 'api/sync', {
      method,
      headers: { 'x-sync-id': id, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new SyncError('The sync server cannot be reached. Are you online?');
  }
  const data = await res.json().catch(() => null);
  if (!data || !res.ok) throw new SyncError(data?.error ?? 'Sync is not available here.', res.status);
  return data;
}

/** Pull, merge, push. When another device writes in between, the push is refused and we start again. */
async function exchange(key: string): Promise<boolean> {
  const { id, aes } = await derive(key);
  let changed = false;
  for (let tries = 0; tries < 4; tries++) {
    const remote = await api('GET', id);
    let theirs = '';
    if (remote.blob) {
      let other: Snapshot;
      try {
        other = parse(await open(aes, remote.blob));
      } catch {
        throw new SyncError('This key cannot open the stored copy.');
      }
      theirs = print(other);
      // Read now, not earlier: you may have typed while we were waiting for the server.
      const mine = snapshot();
      const merged = merge(mine, other);
      if (print(merged) !== print(mine)) {
        store(merged);
        changed = true;
      }
    }
    const mine = snapshot();
    if (print(mine) !== theirs) {
      try {
        await api('PUT', id, { rev: remote.rev, blob: await seal(aes, text(mine)) });
      } catch (e) {
        if ((e as SyncError).status === 409) continue;
        throw e;
      }
    }
    // Not save(): that would count as a change and start the next sync.
    localStorage.setItem(`${PREFIX}sync`, JSON.stringify({ key, last: Date.now() }));
    return changed;
  }
  throw new SyncError('The stored copy keeps changing. Try again in a moment.');
}

let running: Promise<boolean> | null = null;
/** True when something new arrived from another device. */
export function syncNow(): Promise<boolean> {
  const key = syncKey();
  if (!key || !canSync()) return Promise.resolve(false);
  running ??= exchange(key).finally(() => (running = null));
  return running;
}

/** Nothing is saved until the server has answered, so a mistyped key leaves sync off. */
export async function startSync(key: string, joining: boolean): Promise<void> {
  if (!isKey(key)) throw new SyncError('That is not a sync key.');
  const remote = await api('GET', (await derive(key)).id);
  if (joining && !remote.blob) throw new SyncError('Nothing is stored under this key. Did you copy all of it?');
  await exchange(key);
}

export const stopSync = () => localStorage.removeItem(`${PREFIX}sync`);

export async function wipeSync(): Promise<void> {
  await api('DELETE', (await derive(syncKey())).id);
  stopSync();
}
