import { useState } from 'react';
import { FLOWS, type Flow } from '../games/flows';
import { shuffle } from '../games/shuffle';
import { load, save } from '../store/storage';

const stars = (mistakes: number) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

export function Sequence() {
  const [play, setPlay] = useState<{ flow: Flow; shown: string[] } | null>(null);
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState('');
  const [mistakes, setMistakes] = useState(0);
  const best = load<Record<string, number>>('sequence', {});

  function start(flow: Flow) {
    setPlay({ flow, shown: shuffle(flow.steps) });
    setAt(0);
    setWrong('');
    setMistakes(0);
  }

  if (!play)
    return (
      <div className="cards">
        {FLOWS.map((f) => (
          <div className="card" key={f.title}>
            <h3>{f.title}</h3>
            <p className="help">{f.story}</p>
            <p>{best[f.title] ? '⭐'.repeat(best[f.title]) : 'Not solved yet'}</p>
            <button className="primary" onClick={() => start(f)}>
              Play
            </button>
          </div>
        ))}
      </div>
    );

  const { flow, shown } = play;
  const placed = flow.steps.slice(0, at);
  const solved = at === flow.steps.length;

  function tap(step: string) {
    if (step !== flow.steps[at]) {
      setWrong(step);
      setMistakes(mistakes + 1);
      return;
    }
    setWrong('');
    setAt(at + 1);
    if (at + 1 === flow.steps.length) save('sequence', { ...best, [flow.title]: Math.max(stars(mistakes), best[flow.title] ?? 0) });
  }

  return (
    <div className="card quiz">
      <h3>{flow.title}</h3>
      <p className="help">
        {flow.story} Tap the steps in the order they happen. Mistakes: {mistakes}
      </p>
      <ol className="flow">
        {placed.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      {solved ? (
        <p className="big">{'⭐'.repeat(stars(mistakes))}</p>
      ) : (
        shown
          .filter((s) => !placed.includes(s))
          .map((s) => (
            <button key={s} className={`option ${s === wrong ? 'wrong' : ''}`} onClick={() => tap(s)}>
              {s}
            </button>
          ))
      )}
      {wrong && <p role="status">Not yet. Something else has to happen first.</p>}
      <div className="controls">
        {solved && (
          <button className="primary" onClick={() => start(flow)}>
            Play again
          </button>
        )}
        <button onClick={() => setPlay(null)}>All flows</button>
      </div>
    </div>
  );
}
