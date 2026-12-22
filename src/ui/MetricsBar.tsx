import type { Level, TickResult } from '../engine/types';

interface Props {
  level: Level;
  cost: number;
  tick: number;
  soFar: TickResult[];
  frame: TickResult | null;
}

export function MetricsBar({ level, cost, tick, soFar, frame }: Props) {
  const offered = soFar.reduce((s, r) => s + r.offered, 0);
  const succeeded = soFar.reduce((s, r) => s + r.succeeded, 0);
  const success = offered ? succeeded / offered : null;
  const latency = succeeded ? soFar.reduce((s, r) => s + r.succeeded * r.avgLatencyMs, 0) / succeeded : null;

  const items = [
    { label: 'Traffic (users)', value: `${Math.round(frame?.offered ?? level.rps)} rps`, bad: false },
    ...(frame && frame.queued > 0 ? [{ label: 'In queue', value: String(Math.round(frame.queued)), bad: false }] : []),
    { label: 'Cost', value: `${cost} / ${level.budget}`, bad: cost > level.budget },
    {
      label: 'Success (≥ 99%)',
      value: success === null ? '–' : `${(success * 100).toFixed(1)}%`,
      bad: success !== null && success < 0.99,
    },
    {
      label: `Latency (≤ ${level.latencyLimitMs} ms)`,
      value: latency === null ? '–' : `${Math.round(latency)} ms`,
      bad: latency !== null && latency > level.latencyLimitMs,
    },
    { label: 'Tick', value: `${soFar.length ? tick + 1 : 0} / ${level.ticks}`, bad: false },
  ];

  return (
    <dl className="metrics">
      {items.map((item) => (
        <div key={item.label} className={item.bad ? 'bad' : ''}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
