import { marked } from 'marked';
import { useState } from 'react';
import { CHALLENGES } from '../lab/challenges';
import { NOTES } from '../learn/notes';
import { load, save } from '../store/storage';

interface Props {
  title: string;
  onTitle: (title: string) => void;
  onPractice: (challengeId: string) => void;
}

export function Notes({ title, onTitle, onPractice }: Props) {
  const [query, setQuery] = useState('');
  // On phones the list and the article are separate screens.
  const [reading, setReading] = useState(title !== '');
  const open = (t: string) => {
    setReading(true);
    onTitle(t);
  };
  const [done, setDone] = useState<string[]>(() => load('read', []));
  const note = NOTES.find((n) => n.title === title) ?? NOTES[0];
  const at = NOTES.indexOf(note);
  const q = query.trim().toLowerCase();
  const shown = NOTES.filter((n) => !q || `${n.title} ${n.body}`.toLowerCase().includes(q));
  const sections = [...new Set(shown.map((n) => `${n.track}: ${n.section}`))];
  const practice = CHALLENGES.filter((c) => c.topic === note.title);

  function toggle() {
    const next = done.includes(note.title) ? done.filter((t) => t !== note.title) : [...done, note.title];
    setDone(next);
    save('read', next);
  }

  return (
    <div className={reading ? 'page reading' : 'page'}>
      <nav className="index">
        <input type="search" placeholder="Search topics" value={query} onChange={(e) => setQuery(e.target.value)} />
        <p className="help">
          {done.length} / {NOTES.length} read
        </p>
        {sections.map((section) => (
          <div key={section}>
            <h3>{section}</h3>
            {shown
              .filter((n) => `${n.track}: ${n.section}` === section)
              .map((n) => (
                <button key={n.title} aria-current={n === note} onClick={() => open(n.title)}>
                  {done.includes(n.title) ? '✅' : '⬜'} {n.title}
                </button>
              ))}
          </div>
        ))}
      </nav>
      <article className="article" key={note.title}>
        <button className="only-compact" onClick={() => setReading(false)}>
          ‹ All topics
        </button>
        <p className="help">
          {note.track} · {note.section}
        </p>
        <h2>{note.title}</h2>
        {/* The notes are files in this repository, not user input. */}
        <div dangerouslySetInnerHTML={{ __html: marked.parse(note.body, { async: false, breaks: true }) }} />
        <div className="controls">
          <button onClick={toggle}>{done.includes(note.title) ? '✅ Read' : 'Mark as read'}</button>
          {practice.map((c) => (
            <button key={c.id} onClick={() => onPractice(c.id)}>
              🧪 Practice: {c.title}
            </button>
          ))}
          {at + 1 < NOTES.length && (
            <button className="primary" onClick={() => onTitle(NOTES[at + 1].title)}>
              Next topic →
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
