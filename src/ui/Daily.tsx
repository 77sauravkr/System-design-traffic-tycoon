import { useState } from 'react';
import { shuffle } from '../games/shuffle';
import type { Question } from '../practice/quiz';
import { dailySet, find } from '../review/bank';
import { current, day, finishDay, type Streak } from '../review/history';
import { loadHistory, record } from '../review/record';
import { load, save } from '../store/storage';

interface Saved {
  date: string;
  ids: string[];
  at: number;
  score: number;
}

/** Today's set, saved so leaving the screen does not give you a new one. */
function today(): Saved {
  const date = day();
  const saved = load<Saved | null>('daily', null);
  if (saved?.date === date) return saved;
  const next = { date, ids: dailySet(loadHistory()), at: 0, score: 0 };
  save('daily', next);
  return next;
}

const prepare = (id: string | undefined): (Question & { shown: string[] }) | undefined => {
  const q = id ? find(id) : undefined;
  return q && { ...q, shown: shuffle(q.options) };
};

export function Daily({ onNote }: { onNote: (title: string) => void }) {
  const [set, setSet] = useState(today);
  const [q, setQ] = useState(() => prepare(set.ids[set.at]));
  const [picked, setPicked] = useState('');
  const streak = current(load<Streak>('streak', { last: '', count: 0 }), set.date);

  function pick(option: string) {
    if (picked || !q) return;
    setPicked(option);
    const correct = option === q.options[0];
    record(set.ids[set.at], q.topic, correct);
    // Saved now, so reloading cannot retry an answered question.
    const next = { ...set, score: set.score + (correct ? 1 : 0), at: set.at + 1 };
    save('daily', next);
    if (next.at === next.ids.length) save('streak', finishDay(load<Streak>('streak', { last: '', count: 0 }), next.date));
  }
  function next() {
    const saved = today();
    setSet(saved);
    setQ(prepare(saved.ids[saved.at]));
    setPicked('');
  }

  if (!q)
    return (
      <div className="card">
        <h3>Done for today ✅</h3>
        <p className="big">
          {set.score}
          <small> / {set.ids.length}</small>
        </p>
        <p>🔥 {streak} day streak. Come back tomorrow; anything you missed returns.</p>
      </div>
    );

  return (
    <div className="card quiz">
      <p className="help">
        Question {set.at + 1} of {set.ids.length} · 🔥 {streak}
      </p>
      <h3>{q.q}</h3>
      {q.code && <pre className="wrapped">{q.code}</pre>}
      {q.shown.map((o) => {
        const state = !picked ? '' : o === q.options[0] ? 'right' : o === picked ? 'wrong' : '';
        return (
          <button key={o} className={`option ${state}`} disabled={!!picked && !state} onClick={() => pick(o)}>
            {state === 'right' ? '✅ ' : state === 'wrong' ? '❌ ' : ''}
            {o}
          </button>
        );
      })}
      {picked && (
        <>
          <p>{q.why}</p>
          <div className="controls">
            <button className="primary" onClick={next}>
              Next →
            </button>
            {q.id?.startsWith('quest:') && <button onClick={() => onNote(q.topic)}>📖 Read this topic</button>}
          </div>
        </>
      )}
    </div>
  );
}
