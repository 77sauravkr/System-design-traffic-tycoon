import type { Challenge, TestResult } from './types';

/** Runs the player's code against a challenge's tests. Each test gets a fresh copy of the code. */
export async function runChallenge(challenge: Challenge, code: string): Promise<TestResult[]> {
  const results: TestResult[] = [];
  for (const [name, test] of challenge.tests) {
    try {
      const load = new Function(`"use strict";\n${code}\nreturn { ${challenge.exports.join(', ')} };`);
      await test(load());
      results.push({ name, ok: true });
    } catch (error) {
      results.push({ name, ok: false, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return results;
}
