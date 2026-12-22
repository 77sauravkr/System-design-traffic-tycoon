import { useState } from 'react';
import type { FollowUp } from '../practice/followups';
import { record } from '../review/record';

export const RATINGS = ['❌ Missed', '🤏 Partly', '✅ Got it'];

interface Props {
  title: string;
  list: FollowUp[];
  /** One rating for each question answered so far. */
  ratings: number[];
  onRate: (ratings: number[]) => void;
}

/** The interviewer's questions, one at a time: answer aloud, compare, rate yourself. */
export function FollowUps({ title, list, ratings, onRate }: Props) {
  const [shown, setShown] = useState(false);
  const at = ratings.length;
  const f = list[at];

  if (!f)
    return (
      <p role="status">
        Follow-up round: {ratings.reduce((s, r) => s + r, 0)} / {list.length * 2}
      </p>
    );

  function rate(rating: number) {
    record(`follow:${title}:${at}`, title, rating === 2);
    setShown(false);
    onRate([...ratings, rating]);
  }

  return (
    <div className="card quiz">
      <p className="help">
        Follow-up {at + 1} of {list.length}. Answer out loud first.
      </p>
      <h3>{f.q}</h3>
      {shown ? (
        <>
          <p>{f.a}</p>
          <p className="help">How did you do?</p>
          <div className="controls">
            {RATINGS.map((r, i) => (
              <button key={r} onClick={() => rate(i)}>
                {r}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button className="primary" onClick={() => setShown(true)}>
          Show a good answer
        </button>
      )}
    </div>
  );
}
