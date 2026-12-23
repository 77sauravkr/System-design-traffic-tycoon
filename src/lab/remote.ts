import type { Call, Compiled } from './compiled';
import { COMPILED } from './compiled';
import type { TestResult } from './types';

declare global {
  interface Window {
    /** Set by copies of this app that bring their own code runner. */
    RUNNER_URL?: string;
  }
}
const RUNNER = 'https://dsa-visualizer-runner.onrender.com';
// The free runner sleeps when nobody uses it, and waking up takes about a minute.
const TIMEOUT_MS = 150_000;

type Tagged = null | string | number | boolean | { t: string; n?: number; v?: unknown };

/** The runner marks lists and special numbers; turn them back into plain values. */
export function plain(v: Tagged): unknown {
  if (v === null || typeof v !== 'object') return v;
  if (v.t === 'a' || v.t === 's') return (v.v as Tagged[]).map(plain);
  if (v.t === 'n') return Number(v.v);
  return null;
}

const show = (v: unknown) => JSON.stringify(v);

/** The first call whose result is wrong, in words. */
export function firstWrong(calls: Call[], got: unknown[]): string | undefined {
  const at = calls.findIndex(([, , expected], i) => show(got[i] ?? null) !== show(expected));
  if (at < 0) return undefined;
  const [name, args, expected] = calls[at];
  return `call ${at + 1}, ${name}(${args.map(show).join(', ')}): expected ${show(expected)}, got ${show(got[at] ?? null)}`;
}

async function call(body: unknown) {
  let res: Response;
  try {
    res = await fetch(`${window.RUNNER_URL ?? RUNNER}/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new Error('The code runner cannot be reached. Java and C++ need the internet; it may also just be waking up, so try again in a minute.');
  }
  const out = await res.json().catch(() => null);
  if (!res.ok || !out) throw new Error(out?.error ?? 'The code runner had a problem. Try again in a minute.');
  return out as { compileError?: { message: string }; error?: { message: string } | null; result?: Tagged };
}

/** Compiles and runs Java or C++ on the code runner, one test after the other. */
export async function runCompiled(id: string, lang: Compiled, code: string): Promise<TestResult[]> {
  const { entry, tests } = COMPILED[id];
  const results: TestResult[] = [];
  for (const [name, calls] of tests) {
    const out = await call({ lang, code, entry, args: [calls.map((c) => c[0]), calls.map((c) => c[1])], mode: 'count' });
    if (out.compileError) {
      const { message } = out.compileError;
      throw new Error(/was not found in your/.test(message) ? `The class ${entry} could not be read. Is its name right, and does every bracket have a partner?` : message);
    }
    const message = out.error ? out.error.message : firstWrong(calls, plain(out.result ?? null) as unknown[]);
    results.push({ name, ok: !message, message });
  }
  return results;
}
