import { ReactFlowProvider } from '@xyflow/react';
import { Capacitor } from '@capacitor/core';
import { App as Native } from '@capacitor/app';
import { useCallback, useEffect, useState } from 'react';
import { estimateRound } from './games/estimate';
import { FAILURES } from './games/failures';
import { Sequence } from './ui/Sequence';
import { SMELLS } from './games/smells';
import { LEVELS } from './levels/levels';
import { loadUnlocked, saveUnlocked } from './store/progress';
import { load, save } from './store/storage';
import { CodeLab } from './ui/CodeLab';
import { Game } from './ui/Game';
import { Home } from './ui/Home';
import { Icon } from './ui/Icon';
import { LevelSelect } from './ui/LevelSelect';
import { LldGame } from './ui/LldGame';
import { Notes } from './ui/Notes';
import { Practice } from './ui/Practice';
import { Quest } from './ui/Quest';
import { Quiz } from './ui/Quiz';

const GAMES = {
  hld: 'Traffic (HLD)',
  lld: 'Change Request (LLD)',
  quest: 'Topic Quest',
  smells: 'Code Smells',
  estimate: 'Estimator',
  sequence: 'Sequence',
  failure: 'Failure',
};
type GameName = keyof typeof GAMES;

const TABS = { home: 'Home', game: 'Game', notes: 'Notes', lab: 'Code Lab', practice: 'Practice' };
type Tab = keyof typeof TABS;

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [game, setGame] = useState<GameName>(() => load('game', 'hld'));
  // The canvas needs a visible size to lay out, so it mounts on the first visit.
  const [played, setPlayed] = useState(false);
  if (tab === 'game' && game === 'hld' && !played) setPlayed(true);
  const [problem, setProblem] = useState('');
  const [note, setNote] = useState(() => load('note', ''));
  const [unlocked, setUnlocked] = useState(() => loadUnlocked(LEVELS.length));
  const [current, setCurrentLevel] = useState(() => Math.min(Math.max(load('level', unlocked), 1), unlocked));
  const setCurrent = (id: number) => {
    setCurrentLevel(id);
    save('level', id);
  };
  // Android's back button goes Home first, and leaves the app from there.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = Native.addListener('backButton', () => (tab === 'home' ? void Native.exitApp() : setTab('home')));
    return () => void listener.then((l) => l.remove());
  }, [tab]);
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
        <h1>Traffic Tycoon</h1>
        <div className="tabs">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <button key={t} aria-current={t === tab} onClick={() => setTab(t)}>
              <Icon name={t} />
              <span>{TABS[t]}</span>
            </button>
          ))}
        </div>
        {tab === 'game' && game === 'hld' && (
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
        <Home level={current} unlocked={unlocked} onPlay={() => { setGame('hld'); save('game', 'hld'); setTab('game'); }} onPlayLld={() => { setGame('lld'); save('game', 'lld'); setTab('game'); }} onNotes={() => setTab('notes')} onLab={() => setTab('lab')} onPlan={() => { save('practice', 'plan'); setTab('practice'); }} />
      )}
      {tab === 'game' && (
        <div className="mode">
          {(Object.keys(GAMES) as GameName[]).map((g) => (
            <button key={g} aria-current={g === game} onClick={() => { setGame(g); save('game', g); }}>
              {GAMES[g]}
            </button>
          ))}
        </div>
      )}
      {tab === 'game' && game === 'lld' && <LldGame onNote={openNote} />}
      {tab === 'game' && game !== 'hld' && game !== 'lld' && (
        <div className="scroll">
          <div className="wrap">
            {game === 'quest' && <Quest onNote={openNote} />}
            {game === 'smells' && <Quiz key="smells" storeKey="smells" questions={() => SMELLS} />}
            {game === 'estimate' && <Quiz key="estimate" storeKey="estimate" questions={estimateRound} />}
            {game === 'sequence' && <Sequence />}
            {game === 'failure' && <Quiz key="failure" storeKey="failure" questions={() => FAILURES} />}
          </div>
        </div>
      )}
      {/* The game stays mounted while hidden, so a design survives a trip to the notes. */}
      {played && (
        <div className="view" hidden={tab !== 'game' || game !== 'hld'}>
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
