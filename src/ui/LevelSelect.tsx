import type { Level } from '../engine/types';

interface Props {
  levels: Level[];
  current: number;
  unlocked: number;
  onSelect: (id: number) => void;
  onUnlockAll: () => void;
}

export function LevelSelect({ levels, current, unlocked, onSelect, onUnlockAll }: Props) {
  return (
    <nav className="levels">
      <label>
        Level{' '}
        <select value={current} onChange={(e) => onSelect(Number(e.target.value))}>
          {levels.map((level) => (
            <option key={level.id} value={level.id} disabled={level.id > unlocked}>
              {level.id > unlocked ? '🔒 ' : ''}
              {level.id}. {level.name}
            </option>
          ))}
        </select>
      </label>
      {unlocked < levels.length && <button onClick={onUnlockAll}>Unlock all levels</button>}
    </nav>
  );
}
