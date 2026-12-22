import { useState } from 'react';
import { NOTES } from '../learn/notes';
import { load, save } from '../store/storage';
import { Board } from './Board';
import { Mock } from './Mock';
import { Quiz } from './Quiz';

const MODES = { quiz: '❓ Quiz', board: '✏️ Design board', mock: '⏱ Mock interview' };
type Mode = keyof typeof MODES;

const caseStudies = NOTES.filter((n) => n.section === 'Case Studies');

export function Practice({ onPractice, onNote }: { onPractice: (challengeId: string) => void; onNote: (title: string) => void }) {
  const [mode, setMode] = useState<Mode>(() => load('practice', 'quiz'));
  const [title, setTitle] = useState(caseStudies[0].title);

  return (
    <div className="scroll">
      <div className="wrap">
        <div className="controls">
          {(Object.keys(MODES) as Mode[]).map((m) => (
            <button key={m} aria-current={m === mode} onClick={() => { setMode(m); save('practice', m); }}>
              {MODES[m]}
            </button>
          ))}
        </div>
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
