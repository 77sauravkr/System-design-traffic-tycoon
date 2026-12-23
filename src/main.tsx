import { Capacitor } from '@capacitor/core';
import '@xyflow/react/dist/style.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { onSave } from './store/storage';
import { canSync, startSync, syncKey, syncNow } from './sync/sync';
import './styles.css';
import { SyncNews } from './ui/SyncNews';

/** A "#sync=KEY" link from your other device. */
async function join() {
  const key = location.hash.match(/^#sync=([A-Za-z0-9_-]{43})$/)?.[1];
  if (!key) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (!canSync() || key === syncKey()) return;
  if (!window.confirm('Join sync with this link?\n\nYour progress will be shared with every device that has it. Continue only if YOU made this link on your own device.')) return;
  try {
    await startSync(key, true);
  } catch (e) {
    window.alert((e as Error).message);
  }
}

const quietly = () => syncNow().catch(() => false);

async function start() {
  await join();
  // Fetch news before the first screen, but do not keep anyone waiting for a slow network.
  if (syncKey()) await Promise.race([quietly(), new Promise((done) => setTimeout(done, 2500))]);
  createRoot(document.getElementById('root')!).render(
    <>
      <App />
      <SyncNews />
    </>,
  );

  let timer = 0;
  const soon = (ms: number) => {
    clearTimeout(timer);
    if (syncKey()) timer = window.setTimeout(() => void quietly().then((news) => news && window.dispatchEvent(new Event('sync-news'))), ms);
  };
  onSave(() => soon(6000));
  addEventListener('online', () => soon(500));
  document.addEventListener('visibilitychange', () => soon(document.visibilityState === 'visible' ? 500 : 0));
}
void start();

// Only in the built app: a cached copy would get in the way while developing.
if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js');
