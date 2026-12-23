import { useState } from 'react';
import { newKey } from '../sync/crypto';
import { canSync, lastSync, startSync, stopSync, syncKey, syncNow, wipeSync } from '../sync/sync';

/** The link to open on another device. What follows # is never sent to a server. */
const link = () => `${location.origin}${location.pathname}#sync=${syncKey()}`;

export function Sync() {
  const [on, setOn] = useState(() => syncKey() !== '');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function run(work: () => Promise<string>) {
    setBusy(true);
    setMessage('Connecting…');
    try {
      setMessage(await work());
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
    setOn(syncKey() !== '');
  }
  const copy = (what: string, value: string) =>
    run(async () => {
      try {
        await navigator.clipboard.writeText(value);
        return `${what} copied. Send it only to yourself: whoever has it can read your progress.`;
      } catch {
        window.prompt(`Copy this ${what.toLowerCase()}:`, value);
        return '';
      }
    });

  return (
    <>
      <h3>Sync between devices</h3>
      {!canSync() ? (
        <p className="help">Sync needs a page opened with https. Use Export and Import here.</p>
      ) : on ? (
        <>
          <p className="help">
            Sync is on. {lastSync() ? `Last time: ${new Date(lastSync()).toLocaleString()}.` : ''} It runs when you open the app and after you change something.
          </p>
          <div className="controls">
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (await syncNow()) location.reload();
                  return 'Everything is up to date.';
                })
              }
            >
              Sync now
            </button>
            <button disabled={busy} onClick={() => copy('Link', link())}>
              Copy link for another device
            </button>
            <button disabled={busy} onClick={() => copy('Key', syncKey())}>
              Copy key
            </button>
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  stopSync();
                  return 'Sync is off on this device. Your progress is still here.';
                })
              }
            >
              Turn off here
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (window.confirm('Delete the stored copy? The progress on your devices stays. This cannot be undone.'))
                  void run(async () => {
                    await wipeSync();
                    return 'The stored copy is deleted. Turn sync off on your other devices too.';
                  });
              }}
            >
              Delete stored copy
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="help">
            No account needed. Your progress is encrypted on this device with a key that only your devices have; the server cannot read it.
          </p>
          <div className="controls">
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await startSync(newKey(), false);
                  return 'Sync is on. Now copy the link and open it on your other device.';
                })
              }
            >
              Turn on sync
            </button>
            <input aria-label="Sync key" placeholder="or paste a key" value={typed} onChange={(e) => setTyped(e.target.value)} />
            <button
              disabled={busy || !typed.trim()}
              onClick={() =>
                run(async () => {
                  await startSync(typed.trim(), true);
                  location.reload();
                  return 'Your progress is here. Loading it…';
                })
              }
            >
              Join
            </button>
          </div>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </>
  );
}
