import { useState } from 'react';
import { NOTES } from '../learn/notes';
import { load, save } from '../store/storage';
import { Board } from './Board';
import { Daily } from './Daily';
import { Plan } from './Plan';
import type { Task } from '../plan/plan';
import { Report } from './Report';
import { Mock } from './Mock';
import { Quiz } from './Quiz';
import { Studio } from './Studio';

const MODES = { plan: '🗓️ My plan', daily: '📅 Today’s 10', report: '📈 Report & backup', studio: '🏗️ LLD Studio', quiz: '❓ Quiz', board: '✏️ Design board', mock: '⏱ Mock interview' };
type Mode = keyof typeof MODES;

const caseStudies = NOTES.filter((n) => n.section === 'Case Studies');

export function Practice({ onPractice, onNote }: { onPractice: (challengeId: string) => void; onNote: (title: string) => void }) {
  const [mode, setMode] = useState<Mode>(() => load('practice', 'daily'));
  const [title, setTitle] = useState(caseStudies[0].title);
  const show = (m: Mode) => {
    setMode(m);
    save('practice', m);
  };
  function openTask(task: Task) {
    if (task.kind === 'read') onNote(task.title);
    else if (task.kind !== 'own') show(task.kind);
  }

  return (
    <div className="scroll">
      <div className="wrap">
        <div className="controls">
          {(Object.keys(MODES) as Mode[]).map((m) => (
            <button key={m} aria-current={m === mode} onClick={() => show(m)}>
              {MODES[m]}
            </button>
          ))}
        </div>
        {mode === 'plan' && <Plan onOpen={openTask} />}
        {mode === 'daily' && <Daily onNote={onNote} />}
        {mode === 'report' && <Report onNote={onNote} />}
        {mode === 'studio' && <Studio />}
        {mode === 'quiz' && <Quiz />}
        {mode === 'board' && (
          <>
            <div className="controls">
              <select aria-label="Case study" value={title} onChange={(e) => setTitle(e.target.value)}>
                {caseStudies.map((n) => (
                  <option key={n.title}>{n.title}</option>
                ))}
              </select>
              <button onClick={() => onNote(title)}>📖 Model answer</button>
            </div>
            <Board title={title} />
          </>
        )}
        {mode === 'mock' && <Mock onPractice={onPractice} />}
      </div>
    </div>
  );
}
