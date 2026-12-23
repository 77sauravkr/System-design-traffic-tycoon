import { CHALLENGES } from '../lab/challenges';
import { NOTES } from '../learn/notes';
import { LEVELS } from '../levels/levels';
import { LLD_LEVELS } from '../lldgame/levels';
import type { Plan } from '../plan/plan';
import { load } from '../store/storage';
import { Icon } from './Icon';

interface Props {
  level: number;
  unlocked: number;
  onPlay: () => void;
  onPlayLld: () => void;
  onNotes: () => void;
  onLab: () => void;
  onPlan: () => void;
}

export function Home({ level, unlocked, onPlay, onPlayLld, onNotes, onLab, onPlan }: Props) {
  const won = load<number[]>('won', []).length;
  const read = load<string[]>('read', []).length;
  const passed = load<string[]>('passed', []).length;
  const designed = Object.keys(load<Record<string, number>>('lld-stars', {})).length;
  const tasks = load<Plan | null>('plan', null)?.days.flatMap((d) => d.tasks) ?? [];
  const cards = [
    { title: 'My Plan', icon: 'plan' as const, done: tasks.filter((t) => t.done).length, total: tasks.length, unit: 'tasks done', action: tasks.length ? 'Open my plan' : 'Make my plan', go: onPlan },
    { title: 'HLD Game', icon: 'game' as const, done: won, total: LEVELS.length, unit: 'levels won', action: `Play level ${level}`, go: onPlay },
    { title: 'LLD Game', icon: 'lld' as const, done: designed, total: LLD_LEVELS.length, unit: 'designs shipped', action: 'Play Change Request', go: onPlayLld },
    { title: 'Notes', icon: 'notes' as const, done: read, total: NOTES.length, unit: 'topics read', action: 'Start reading', go: onNotes },
    { title: 'Code Lab', icon: 'lab' as const, done: passed, total: CHALLENGES.length, unit: 'problems solved', action: 'Practice LLD', go: onLab },
  ];

  return (
    <div className="scroll">
      <div className="wrap">
        <h2 className="hero">Learn system design by playing</h2>
        <p className="help">HLD through a game, LLD through code, and notes for both in one place.</p>
        <div className="cards">
          {cards.map((c) => (
            <div className="card" key={c.title}>
              <h3>
                <span className={`badge badge-${c.icon}`}>
                  <Icon name={c.icon} />
                </span>
                {c.title}
              </h3>
              <p className="big">
                {c.done}
                <small> / {c.total}</small>
              </p>
              <progress value={c.done} max={c.total || 1} aria-label={c.title} />
              <p className="help">{c.unit}</p>
              <button className="primary" onClick={c.go}>
                {c.action}
              </button>
            </div>
          ))}
        </div>
        <h3>Roadmap</h3>
        <ol className="roadmap">
          <li>Play a game level. Build a wrong design on purpose first and see what breaks.</li>
          <li>Use the topic button on a level to read the notes for that concept.</li>
          <li>Build patterns in Code Lab: Creational → Structural → Behavioural.</li>
          <li>Then concurrency, machine coding and the LLD interview problems in Notes.</li>
          <li>Check yourself with the quizzes in Practice.</li>
          <li>Finally, draw the HLD case studies on the design board and take timed mock interviews.</li>
        </ol>
        <p className="help">{unlocked} / {LEVELS.length} levels unlocked.</p>
      </div>
    </div>
  );
}
