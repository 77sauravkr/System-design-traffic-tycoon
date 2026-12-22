import { useState } from 'react';
import { shuffle } from '../games/shuffle';
import { QUESTIONS, type Question } from '../practice/quiz';
import { idOf } from '../review/bank';
import { record } from '../review/record';
import { load, save } from '../store/storage';


interface Round {
  topic: string;
  items: (Question & { shown: string[] })[];
  at: number;
  picked: string | null;
  score: number;
}

interface Props {
  /** Called at the start of each round, so questions can be generated. */
  questions?: () => Question[];
  storeKey?: string;
}

export function Quiz({ questions = () => QUESTIONS, storeKey = 'quiz' }: Props) {
  const [round, setRound] = useState<Round | null>(null);
  const best = load<Record<string, number>>(storeKey, {});

  function start(topic: string) {
    const all = questions();
    const pool = topic === 'Mixed' ? shuffle(all).slice(0, 10) : shuffle(all.filter((q) => q.topic === topic));
    setRound({ topic, items: pool.map((q) => ({ ...q, shown: shuffle(q.options) })), at: 0, picked: null, score: 0 });
  }

  if (!round)
    return (
      <div className="cards">
        {['Mixed', ...new Set(questions().map((q) => q.topic))].map((t) => (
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
    // Estimates are new numbers each time, so there is nothing to revisit.
    if (storeKey !== 'estimate') record(idOf(q), q.topic, option === q.options[0]);
    setRound({ ...round!, picked: option, score: round!.score + (option === q.options[0] ? 1 : 0) });
  }
  function next() {
    const at = round!.at + 1;
    if (at === round!.items.length) {
      const percent = Math.round((100 * round!.score) / round!.items.length);
      save(storeKey, { ...best, [round!.topic]: Math.max(percent, best[round!.topic] ?? 0) });
    }
    setRound({ ...round!, at, picked: null });
  }

  return (
    <div className="card quiz">
      <p className="help">
        {round.topic} · question {round.at + 1} of {round.items.length}
      </p>
      <h3>{q.q}</h3>
      {q.code && <pre>{q.code}</pre>}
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
