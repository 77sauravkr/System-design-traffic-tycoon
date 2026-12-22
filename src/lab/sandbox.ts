import type { Job } from './worker';

const TIMEOUT_MS = 3000;

/** Runs the player's code off the main thread, so an endless loop cannot freeze the page. */
export function inWorker<T>(job: Job): Promise<T> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const finish = (settle: () => void) => {
      clearTimeout(timer);
      worker.terminate();
      settle();
    };
    const timer = setTimeout(
      () => finish(() => reject(new Error('Your code did not finish in 3 seconds. An endless loop, or a promise that never resolves?'))),
      TIMEOUT_MS,
    );
    worker.onmessage = (e: MessageEvent<{ value?: T; error?: string }>) =>
      finish(() => (e.data.error ? reject(new Error(e.data.error)) : resolve(e.data.value as T)));
    worker.onerror = (e) => finish(() => reject(new Error(e.message)));
    worker.postMessage(job);
  });
}
