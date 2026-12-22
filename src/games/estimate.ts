import type { Question } from '../practice/quiz';
import { shuffle } from './shuffle';

/** Two significant figures: estimates should be read at a glance. */
export function short(n: number): string {
  const units = ['', ' thousand', ' million', ' billion', ' trillion'];
  let i = 0;
  while (n >= 1000 && i < units.length - 1) {
    n /= 1000;
    i++;
  }
  return `${Number(n.toPrecision(2))}${units[i]}`;
}

export function bytes(n: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
  let i = 0;
  while (n >= 1000 && i < units.length - 1) {
    n /= 1000;
    i++;
  }
  return `${Number(n.toPrecision(2))} ${units[i]}`;
}

const wrong = (value: number, show: (n: number) => string) => [value, value * 10, value / 10, value * 100].map(show);

export function estimates(random = Math.random): Question[] {
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const users = pick([1, 5, 10, 50, 100]) * 1_000_000;
  const actions = pick([2, 5, 10, 20]);
  const size = pick([200, 1000, 5000, 200_000, 2_000_000]);
  const perServer = pick([500, 1000, 2000]);
  const daily = users * actions;
  const qps = daily / 86_400;
  const peak = qps * 3;
  const setup = `${short(users)} daily users, ${actions} writes each, ${bytes(size)} per write.`;
  const q = (text: string, value: number, show: (n: number) => string, why: string): Question => ({
    topic: 'Estimate',
    q: text,
    code: setup,
    options: wrong(value, show),
    why,
  });
  return [
    q('Average writes per second?', qps, short, `${short(daily)} a day / 86,400 seconds.`),
    q('Peak writes per second, at 3× the average?', peak, short, `${short(qps)} × 3.`),
    q('New data per day?', daily * size, bytes, `${short(daily)} writes × ${bytes(size)}.`),
    q('Storage for 5 years with 3 copies?', daily * size * 365 * 5 * 3, bytes, 'Per day × 365 × 5 years × 3 copies.'),
    q('Incoming bandwidth on average (per second)?', qps * size, bytes, `${short(qps)} writes/s × ${bytes(size)}.`),
    q(`App servers at peak, if one handles ${perServer} writes per second?`, Math.ceil(peak / perServer) + 1, short, `${short(peak)} / ${perServer}, rounded up, plus one spare.`),
    q('Cache for 20% of one day of data?', daily * size * 0.2, bytes, '80/20 rule: a fifth of the data serves most reads.'),
  ];
}

export const estimateRound = (random = Math.random) => shuffle(estimates(random), random);
