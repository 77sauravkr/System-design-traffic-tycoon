import { useState } from 'react';
import { choices, clue, topicsIn, WORLDS } from '../games/quest';
import { shuffle } from '../games/shuffle';
import { NOTES, type Note } from '../learn/notes';
import { record } from '../review/record';
import { load, save } from '../store/storage';

interface Run {
  world: string;
  queue: Note[];
  total: number;
  options: string[];
  picked: string;
  lives: number;
}

export function Quest({ onNote }: { onNote: (title: string) => void }) {
  const [mastered, setMastered] = useState<string[]>(() => load('quest', []));
  const [run, setRun] = useState<Run | null>(null);

  function start(world: string) {
    // Topics you have not mastered come first.
    const all = shuffle(topicsIn(world));
    const queue = [...all.filter((n) => !mastered.includes(n.title)), ...all.filter((n) => mastered.includes(n.title))];
    setRun({ world, queue, total: queue.length, options: choices(queue[0]), picked: '', lives: 3 });
  }

  if (!run)
    return (
      <>
        <p className="help">
          Read the clue, name the concept. Three lives per world. Mastered {mastered.length} / {NOTES.length} topics.
        </p>
        <div className="cards">
          {WORLDS.map((w) => {
            const topics = topicsIn(w);
            const done = topics.filter((n) => mastered.includes(n.title)).length;
            return (
              <div className="card" key={w}>
                <h3>{w}</h3>
                <progress value={done} max={topics.length} aria-label={w} />
                <p className="help">
                  {done} / {topics.length} {done === topics.length ? '🏆' : ''}
                </p>
                <button className="primary" onClick={() => start(w)}>
                  Enter
                </button>
              </div>
            );
          })}
        </div>
      </>
    );

  const note = run.queue[0];
  if (!note || run.lives === 0)
    return (
      <div className="card">
        <h3>{run.world}</h3>
        <p className="big">{run.lives ? '🏆 World cleared' : '💔 Out of lives'}</p>
        <div className="controls">
          <button className="primary" onClick={() => start(run.world)}>
            Play again
          </button>
          <button onClick={() => setRun(null)}>All worlds</button>
        </div>
      </div>
    );

  function pick(option: string) {
    const right = option === note.title;
    record(`quest:${note.title}`, note.title, right);
    if (right && !mastered.includes(option)) {
      const next = [...mastered, option];
      setMastered(next);
      save('quest', next);
    }
    setRun({ ...run!, picked: option, lives: run!.lives - (right ? 0 : 1) });
  }
  function next() {
    const queue = run!.queue.slice(1);
    setRun({ ...run!, queue, picked: '', options: queue[0] ? choices(queue[0]) : [] });
  }

  return (
    <div className="card quiz">
      <p className="help">
        {run.world} · {run.total - run.queue.length + 1} of {run.total} · {'❤️'.repeat(run.lives)}
      </p>
      <h3>Which concept is this?</h3>
      <p className="brief clue">{clue(note)}</p>
      {run.options.map((o) => {
        const state = !run.picked ? '' : o === note.title ? 'right' : o === run.picked ? 'wrong' : '';
        return (
          <button key={o} className={`option ${state}`} disabled={!!run.picked && !state} onClick={() => !run.picked && pick(o)}>
            {state === 'right' ? '✅ ' : state === 'wrong' ? '❌ ' : ''}
            {o}
          </button>
        );
      })}
      <div className="controls">
        {run.picked && (
          <>
            <button className="primary" onClick={next}>
              Next →
            </button>
            <button onClick={() => onNote(note.title)}>📖 Read this topic</button>
          </>
        )}
        <button onClick={() => setRun(null)}>Quit</button>
      </div>
    </div>
  );
}
