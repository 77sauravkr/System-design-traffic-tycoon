import { ReactFlowProvider } from '@xyflow/react';
import { useCallback, useState } from 'react';
import { LEVELS } from './levels/levels';
import { loadUnlocked, saveUnlocked } from './store/progress';
import { load, save } from './store/storage';
import { CodeLab } from './ui/CodeLab';
import { Game } from './ui/Game';
import { Home } from './ui/Home';
import { LevelSelect } from './ui/LevelSelect';
import { Notes } from './ui/Notes';
import { Practice } from './ui/Practice';

const TABS = { home: '🏠 Home', game: '🎮 Game', notes: '📚 Notes', lab: '🧪 Code Lab', practice: '🎯 Practice' };
type Tab = keyof typeof TABS;

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  // The canvas needs a visible size to lay out, so it mounts on the first visit.
  const [played, setPlayed] = useState(false);
  if (tab === 'game' && !played) setPlayed(true);
  const [problem, setProblem] = useState('');
  const [note, setNote] = useState(() => load('note', ''));
  const [unlocked, setUnlocked] = useState(() => loadUnlocked(LEVELS.length));
  const [current, setCurrentLevel] = useState(() => Math.min(Math.max(load('level', unlocked), 1), unlocked));
  const setCurrent = (id: number) => {
    setCurrentLevel(id);
    save('level', id);
  };
  const level = LEVELS[current - 1];
  const next = current < LEVELS.length ? current + 1 : null;

  const unlock = useCallback((id: number) => {
    setUnlocked((u) => {
      const value = Math.max(u, Math.min(id, LEVELS.length));
      saveUnlocked(value);
      return value;
    });
  }, []);
  const win = useCallback(() => {
    save('won', [...new Set([...load<number[]>('won', []), current])]);
    unlock(current + 1);
  }, [current, unlock]);

  function openNote(title: string) {
    setNote(title);
    save('note', title);
    setTab('notes');
  }

  return (
    <div className="app">
      <header>
        <h1>🚦 Traffic Tycoon</h1>
        <div className="tabs">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <button key={t} aria-current={t === tab} onClick={() => setTab(t)}>
              {TABS[t]}
            </button>
          ))}
        </div>
        {tab === 'game' && (
          <LevelSelect
            levels={LEVELS}
            current={current}
            unlocked={unlocked}
            onSelect={setCurrent}
            onUnlockAll={() => unlock(LEVELS.length)}
          />
        )}
      </header>
      {tab === 'home' && (
        <Home level={current} unlocked={unlocked} onPlay={() => setTab('game')} onNotes={() => setTab('notes')} onLab={() => setTab('lab')} />
      )}
      {/* The game stays mounted while hidden, so a design survives a trip to the notes. */}
      {played && (
        <div className="view" hidden={tab !== 'game'}>
          <ReactFlowProvider key={level.id}>
            <Game level={level} onWin={win} onNext={next ? () => setCurrent(next) : undefined} onNote={openNote} />
          </ReactFlowProvider>
        </div>
      )}
      {tab === 'notes' && (
        <Notes title={note} onTitle={openNote} onPractice={(id) => { setProblem(id); setTab('lab'); }} />
      )}
      {tab === 'lab' && <CodeLab open={problem} onOpen={setProblem} />}
      {tab === 'practice' && (
        <Practice onNote={openNote} onPractice={(id) => { setProblem(id); setTab('lab'); }} />
      )}
    </div>
  );
}
