import { useRef, useState } from 'react';
import { CHALLENGES } from '../lab/challenges';
import { COMPILED } from '../lab/compiled';
import { META, type Difficulty } from '../lab/meta';
import { runCompiled } from '../lab/remote';
import { inWorker } from '../lab/sandbox';
import type { Challenge, TestResult } from '../lab/types';
import { noteHtml } from '../learn/html';
import { NOTES } from '../learn/notes';
import { load, save } from '../store/storage';
import { CodeEditor, type EditorHandle, type Language } from './CodeEditor';

const LANGS: Record<Language, string> = { js: 'JavaScript', java: 'Java', cpp: 'C++' };
/** JavaScript drafts keep the key they always had. */
const draftKey = (id: string, lang: Language) => (lang === 'js' ? `code:${id}` : `code:${id}:${lang}`);

// Characters that take several taps on a phone keyboard.
const KEYS = ['Tab', '{', '}', '(', ')', '[', ']', '=', '=>', ';', '.', "'", '!', '<', '>', '+'];

interface Props {
  /** Id of the open problem, or '' for the list. */
  open: string;
  onOpen: (id: string) => void;
}

export function CodeLab({ open, onOpen }: Props) {
  const challenge = CHALLENGES.find((c) => c.id === open);
  return challenge ? <Problem key={challenge.id} challenge={challenge} onOpen={onOpen} /> : <ProblemList onOpen={onOpen} />;
}

function ProblemList({ onOpen }: { onOpen: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<'' | Difficulty>('');
  const [group, setGroup] = useState('');
  const [compiled, setCompiled] = useState(false);
  const passed = load<string[]>('passed', []);
  const groups = [...new Set(CHALLENGES.map((c) => META[c.id][1]))];
  const q = query.trim().toLowerCase();
  const shown = CHALLENGES.filter(
    (c) =>
      (!q || c.title.toLowerCase().includes(q)) &&
      (!difficulty || META[c.id][0] === difficulty) &&
      (!group || META[c.id][1] === group) &&
      (!compiled || c.id in COMPILED),
  );

  return (
    <div className="scroll">
      <div className="wrap">
        <div className="filters">
          <input type="search" placeholder="Search problems" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
            <option value="">All difficulties</option>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
          <select aria-label="Category" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">All categories</option>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <label className="check">
            <input type="checkbox" checked={compiled} onChange={(e) => setCompiled(e.target.checked)} /> Java and C++ too ({Object.keys(COMPILED).length})
          </label>
          <span className="help">
            {passed.length} / {CHALLENGES.length} solved
          </span>
        </div>
        <table className="problems">
          <thead>
            <tr>
              <th>Status</th>
              <th>Problem</th>
              <th>Category</th>
              <th>Difficulty</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td>{passed.includes(c.id) ? '✅' : '–'}</td>
                <td>
                  <button className="link" onClick={() => onOpen(c.id)}>
                    {CHALLENGES.indexOf(c) + 1}. {c.title}
                  </button>
                  {c.id in COMPILED && <span className="pill langs">Java · C++</span>}
                </td>
                <td>{META[c.id][1]}</td>
                <td className={META[c.id][0]}>{META[c.id][0]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="help">No problem matches this filter.</p>}
      </div>
    </div>
  );
}

const PANES = { description: 'Description', notes: 'Notes', solution: 'Solution' };
type Pane = keyof typeof PANES;

function Problem({ challenge, onOpen }: { challenge: Challenge; onOpen: (id: string) => void }) {
  const [pane, setPane] = useState<Pane>('description');
  const other = COMPILED[challenge.id];
  const [lang, setLang] = useState<Language>(() => (other ? load<Language>('lab-lang', 'js') : 'js'));
  const text = lang === 'js' ? challenge : { starter: other[lang].starter, solution: other[lang].solution, brief: other.brief };
  const [code, setCode] = useState(() => load(draftKey(challenge.id, lang), text.starter));
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  // On phones only one half is on screen at a time.
  const [view, setView] = useState<'question' | 'code'>('question');
  const editor = useRef<EditorHandle>(null);
  const at = CHALLENGES.indexOf(challenge);
  const [difficulty, group] = META[challenge.id];
  const note = NOTES.find((n) => n.title === challenge.topic);
  const solved = results?.every((r) => r.ok);

  function choose(next: Language) {
    save('lab-lang', next);
    setLang(next);
    setCode(load(draftKey(challenge.id, next), next === 'js' ? challenge.starter : other[next].starter));
    setResults(null);
    setError('');
  }

  function edit(value: string) {
    setCode(value);
    save(draftKey(challenge.id, lang), value);
    setResults(null);
    setError('');
  }

  async function run() {
    if (running) return;
    setRunning(true);
    setError('');
    setResults(null);
    // Read from storage: the editor's shortcut can fire before React re-renders.
    const source = load(draftKey(challenge.id, lang), code);
    try {
      const out = lang === 'js' ? await inWorker<TestResult[]>({ type: 'test', id: challenge.id, code: source }) : await runCompiled(challenge.id, lang, source);
      setResults(out);
      if (out.every((r) => r.ok)) {
        save('passed', [...new Set([...load<string[]>('passed', []), challenge.id])]);
        // The game runs this one, so it must be JavaScript.
        if (lang === 'js') save(`passed-code:${challenge.id}`, source);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="split" data-view={view}>
      <div className="switch only-compact">
        <button aria-current={view === 'question'} onClick={() => setView('question')}>
          Question
        </button>
        <button aria-current={view === 'code'} onClick={() => setView('code')}>
          Code
        </button>
      </div>
      <section className="pane question">
        <div className="pane-tabs">
          <button onClick={() => onOpen('')}>Problem list</button>
          <button aria-label="Previous problem" disabled={at === 0} onClick={() => onOpen(CHALLENGES[at - 1].id)}>
            ‹
          </button>
          <button aria-label="Next problem" disabled={at === CHALLENGES.length - 1} onClick={() => onOpen(CHALLENGES[at + 1].id)}>
            ›
          </button>
          {(Object.keys(PANES) as Pane[]).map((p) => (
            <button key={p} aria-current={p === pane} onClick={() => setPane(p)}>
              {PANES[p]}
            </button>
          ))}
        </div>
        <div className="pane-body prose">
          <h2>
            {at + 1}. {challenge.title}
          </h2>
          <p>
            <span className={`pill ${difficulty}`}>{difficulty}</span> <span className="pill">{group}</span>
          </p>
          {pane === 'description' && (
            <>
              <p className="brief">{text.brief}</p>
              <h3>Tests</h3>
              <ul>
                {(lang === 'js' ? challenge.tests : other.tests).map(([name]) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              <p className="help">Names you must define: {lang === 'js' ? challenge.exports.join(', ') : other.entry}</p>
            </>
          )}
          {/* The notes are files in this repository, not user input. */}
          {pane === 'notes' && note && <div dangerouslySetInnerHTML={{ __html: noteHtml(note.body) }} />}
          {pane === 'solution' && (
            <>
              <p className="help">Try it yourself first. This is one way; there are others.</p>
              <pre>{text.solution}</pre>
            </>
          )}
        </div>
      </section>
      <section className="pane code">
        <div className="pane-tabs">
          {other ? (
            <select aria-label="Language" value={lang} disabled={running} onChange={(e) => choose(e.target.value as Language)}>
              {(Object.keys(LANGS) as Language[]).map((l) => (
                <option key={l} value={l}>
                  {LANGS[l]}
                </option>
              ))}
            </select>
          ) : (
            <span className="help">JavaScript</span>
          )}
          <span className="help"><span className="more"> · ⌘/Ctrl + Enter to run</span></span>
          <span className="grow" />
          <button onClick={() => edit(text.starter)}>↺ Reset</button>
          <button className="primary" disabled={running} onClick={() => void run()}>
            {running ? 'Running…' : '▶ Run tests'}
          </button>
        </div>
        <CodeEditor key={lang} ref={editor} language={lang} value={code} onChange={edit} onRun={() => void run()} />
        <div className="keys only-compact">
          {KEYS.map((k) => (
            // Preventing the pointer default keeps the phone keyboard open.
            <button key={k} onPointerDown={(e) => e.preventDefault()} onClick={() => editor.current?.insert(k === 'Tab' ? '  ' : k)}>
              {k}
            </button>
          ))}
        </div>
        <div className="console" aria-live="polite">
          {!results && !error && (
            <p className="help">
              {running && lang !== 'js'
                ? 'Compiling on the code runner. The first run after a quiet time can take up to a minute.'
                : `Test results will show here.${lang === 'js' ? '' : ' Java and C++ run on our code runner, so they need the internet.'}`}
            </p>
          )}
          {error && <p className="verdict bad">{error}</p>}
          {results && (
            <>
              <p className={`verdict ${solved ? 'good' : 'bad'}`}>
                {solved ? 'Accepted' : 'Wrong Answer'} · {results.filter((r) => r.ok).length} / {results.length} pass
              </p>
              {results.map((r) => (
                <p key={r.name} className="case">
                  {r.ok ? '✅' : '❌'} {r.name}
                  {r.message && <code>{r.message}</code>}
                </p>
              ))}
              {solved && at < CHALLENGES.length - 1 && (
                <button onClick={() => onOpen(CHALLENGES[at + 1].id)}>Next problem →</button>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
