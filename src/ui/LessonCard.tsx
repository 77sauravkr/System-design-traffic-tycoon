import { MIN_SUCCESS_RATE, type Verdict } from '../engine/rules';
import type { Level } from '../engine/types';

interface Props {
  level: Level;
  verdict: Verdict | null;
  onNext?: () => void;
  onNote: (title: string) => void;
}

function problems(level: Level, v: Verdict): string[] {
  const list: string[] = [];
  if (v.successRate < MIN_SUCCESS_RATE)
    list.push('Requests are failing. Check for a red part or a missing wire.');
  if (v.avgLatencyMs > level.latencyLimitMs)
    list.push('Latency is too high. Reduce the load on the hot part.');
  if (v.cost > level.budget) list.push('You went over budget. Think of a cheaper design.');
  return list;
}

export function LessonCard({ level, verdict, onNext, onNote }: Props) {
  return (
    <section className="lesson" aria-live="polite">
      <h2>
        Level {level.id}: {level.name}
      </h2>
      <p>{level.story}</p>
      <button onClick={() => onNote(level.topic)}>📖 {level.topic}</button>
      <ul className="goals">
        {[
          { label: 'Success 99% or more', ok: verdict && verdict.successRate >= MIN_SUCCESS_RATE - 1e-9 },
          { label: `Latency up to ${level.latencyLimitMs} ms`, ok: verdict && verdict.successRate > 0 && verdict.avgLatencyMs <= level.latencyLimitMs },
          { label: `Budget up to ${level.budget} coins`, ok: verdict && verdict.cost <= level.budget },
        ].map((goal) => (
          <li key={goal.label}>
            {verdict ? (goal.ok ? '✅' : '❌') : '🎯'} {goal.label}
          </li>
        ))}
      </ul>
      {verdict && !verdict.won && (
        <div className="result lost">
          <strong>System broke 💥</strong>
          {problems(level, verdict).map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      )}
      {verdict?.won && (
        <div className="result won">
          <strong>Level cleared! 🎉</strong>
          <p>{level.lesson}</p>
          <p>
            <em>In the real world:</em> {level.realWorld}
          </p>
          {onNext ? <button onClick={onNext}>Next level →</button> : <p>All levels complete! 🏆</p>}
        </div>
      )}
    </section>
  );
}
