import { useState } from 'react';
import { QUESTIONS, type Question } from '../practice/quiz';
import { load, save } from '../store/storage';

const TOPICS = [...new Set(QUESTIONS.map((q) => q.topic))];

function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

interface Round {
  topic: string;
  items: (Question & { shown: string[] })[];
  at: number;
  picked: string | null;
  score: number;
}

export function Quiz() {
  const [round, setRound] = useState<Round | null>(null);
  const best = load<Record<string, number>>('quiz', {});

  function start(topic: string) {
    const pool = topic === 'Mixed' ? shuffle(QUESTIONS).slice(0, 10) : shuffle(QUESTIONS.filter((q) => q.topic === topic));
    setRound({ topic, items: pool.map((q) => ({ ...q, shown: shuffle(q.options) })), at: 0, picked: null, score: 0 });
  }

  if (!round)
    return (
      <div className="cards">
        {['Mixed', ...TOPICS].map((t) => (
          <div className="card" key={t}>
            <h3>{t}</h3>
            <p className="help">{best[t] === undefined ? 'Not tried yet' : `Best: ${best[t]}%`}</p>
            <button className="primary" onClick={() => start(t)}>
              Start quiz
            </button>
          </div>
        ))}
      </div>
    );

  const q = round.items[round.at];
  if (!q) {
    const percent = Math.round((100 * round.score) / round.items.length);
    return (
      <div className="card">
        <h3>{round.topic}</h3>
        <p className="big">
          {round.score}
          <small> / {round.items.length}</small>
        </p>
        <div className="controls">
          <button className="primary" onClick={() => start(round.topic)}>
            Try again
          </button>
          <button onClick={() => setRound(null)}>All quizzes ({percent}%)</button>
        </div>
      </div>
    );
  }

  function pick(option: string) {
    setRound({ ...round!, picked: option, score: round!.score + (option === q.options[0] ? 1 : 0) });
  }
  function next() {
    const at = round!.at + 1;
    if (at === round!.items.length) {
      const percent = Math.round((100 * round!.score) / round!.items.length);
      save('quiz', { ...best, [round!.topic]: Math.max(percent, best[round!.topic] ?? 0) });
    }
    setRound({ ...round!, at, picked: null });
  }

  return (
    <div className="card quiz">
      <p className="help">
        {round.topic} · question {round.at + 1} of {round.items.length}
      </p>
      <h3>{q.q}</h3>
      {q.shown.map((o) => {
        const state = !round.picked ? '' : o === q.options[0] ? 'right' : o === round.picked ? 'wrong' : '';
        return (
          <button key={o} className={`option ${state}`} disabled={!!round.picked && !state} onClick={() => !round.picked && pick(o)}>
            {state === 'right' ? '✅ ' : state === 'wrong' ? '❌ ' : ''}
            {o}
          </button>
        );
      })}
      {round.picked && <p>{q.why}</p>}
      <div className="controls">
        {round.picked && (
          <button className="primary" onClick={next}>
            {round.at + 1 === round.items.length ? 'See score' : 'Next →'}
          </button>
        )}
        <button onClick={() => setRound(null)}>Quit</button>
      </div>
    </div>
  );
}
