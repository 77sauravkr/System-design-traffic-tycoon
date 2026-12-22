import { CHALLENGES } from './challenges';
import { runChallenge } from './run';
import { weightsFromCode } from './weights';

export type Job =
  | { type: 'test'; id: string; code: string }
  | { type: 'weights'; code: string; servers: { id: string; capacity: number }[] };

self.onmessage = async (event: MessageEvent<Job>) => {
  const job = event.data;
  try {
    const value =
      job.type === 'test'
        ? await runChallenge(CHALLENGES.find((c) => c.id === job.id)!, job.code)
        : weightsFromCode(job.code, job.servers);
    self.postMessage({ value });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};
