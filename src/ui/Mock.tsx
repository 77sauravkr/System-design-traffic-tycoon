import { marked } from 'marked';
import { useEffect, useState } from 'react';
import { CHALLENGES } from '../lab/challenges';
import { NOTES } from '../learn/notes';
import { followUps } from '../practice/followups';
import { FollowUps } from './FollowUps';
import { load, save } from '../store/storage';
import { Board } from './Board';

const KINDS = {
  hld: {
    name: 'HLD (system design)',
    minutes: 45,
    steps: ['Ask about features and scale (5 min)', 'Estimate traffic and storage (5 min)', 'API and data model (10 min)', 'Draw the design (15 min)', 'Deep dive and trade-offs (10 min)'],
  },
  lld: {
    name: 'LLD (machine coding)',
    minutes: 90,
    steps: ['Write down requirements (5 min)', 'Classes and methods (10 min)', 'Get one flow running (30 min)', 'Add the other features (35 min)', 'Edge cases and tests (10 min)'],
  },
};
type Kind = keyof typeof KINDS;

interface Session {
  kind: Kind;
  prompt: string;
  endsAt: number;
  finished: boolean;
  ticked: number[];
  answer: string;
  /** Ratings in the follow-up round. */
  ratings?: number[];
}

const caseStudies = NOTES.filter((n) => n.section === 'Case Studies');
const problems = CHALLENGES.filter((c) => NOTES.some((n) => n.section === 'Interview Problems' && n.title === c.topic));
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export function Mock({ onPractice }: { onPractice: (challengeId: string) => void }) {
  // Saved, so the clock keeps going while you are in Code Lab or the app is closed.
  const [session, setSession] = useState<Session | null>(() => load('mock', null));
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  function update(next: Session | null) {
    setSession(next);
    save('mock', next);
  }
  function start(kind: Kind) {
    const prompt = kind === 'hld' ? pick(caseStudies).title : pick(problems).id;
    // A mock starts from an empty board.
    if (kind === 'hld') save(`board:${prompt}`, { nodes: [], edges: [] });
    const t = Date.now();
    setNow(t);
    update({ kind, prompt, endsAt: t + KINDS[kind].minutes * 60_000, finished: false, ticked: [], answer: '' });
  }

  if (!session)
    return (
      <div className="cards">
        {(Object.keys(KINDS) as Kind[]).map((k) => (
          <div className="card" key={k}>
            <h3>{KINDS[k].name}</h3>
            <p className="help">A random question and a {KINDS[k].minutes} minute clock. Answer out loud, as in a real round.</p>
            <button className="primary" onClick={() => start(k)}>
              Start mock
            </button>
          </div>
        ))}
      </div>
    );

  const kind = KINDS[session.kind];
  const problem = problems.find((c) => c.id === session.prompt);
  const note = NOTES.find((n) => n.title === (session.kind === 'hld' ? session.prompt : problem?.topic));
  const left = Math.max(0, Math.round((session.endsAt - now) / 1000));
  const over = session.finished || left === 0;
  const follow = followUps(note?.body ?? '');
  const ratings = session.ratings ?? [];

  return (
    <>
      <div className="mock-head">
        <div>
          <p className="help">{kind.name}</p>
          <h3>Design: {session.kind === 'hld' ? session.prompt : problem?.title}</h3>
        </div>
        <span className={left < 300 ? 'clock low' : 'clock'} role="timer">
          {session.finished ? 'Done' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
        </span>
      </div>
      {note?.body.match(/^\*\*Requirements:\*\*.*$/m) && (
        <p dangerouslySetInnerHTML={{ __html: marked.parseInline(note.body.match(/^\*\*Requirements:\*\*.*$/m)![0], { async: false }) }} />
      )}
      <ul className="goals">
        {kind.steps.map((s, i) => (
          <li key={s}>
            <label>
              <input
                type="checkbox"
                checked={session.ticked.includes(i)}
                onChange={() =>
                  update({ ...session, ticked: session.ticked.includes(i) ? session.ticked.filter((x) => x !== i) : [...session.ticked, i] })
                }
              />{' '}
              {s}
            </label>
          </li>
        ))}
      </ul>
      {session.kind === 'hld' ? (
        <Board title={session.prompt} />
      ) : (
        <button onClick={() => onPractice(session.prompt)}>🧪 Write the code in Code Lab</button>
      )}
      <textarea
        rows={6}
        placeholder="Your notes: requirements, numbers, API, trade-offs"
        value={session.answer}
        onChange={(e) => update({ ...session, answer: e.target.value })}
      />
      <div className="controls">
        {!over && (
          <button className="primary" onClick={() => update({ ...session, finished: true })}>
            Finish, then follow-up questions
          </button>
        )}
        <button onClick={() => update(null)}>{over ? 'New mock' : 'Give up'}</button>
      </div>
      {over && note && follow.length > 0 && (
        <FollowUps title={note.title} list={follow} ratings={ratings} onRate={(next) => update({ ...session, ratings: next })} />
      )}
      {/* The model answer has the follow-up answers in it, so it waits for that round. */}
      {over && note && ratings.length >= follow.length && (
        <div className="result won prose">
          <h3>Model answer: {note.title}</h3>
          {session.kind === 'lld' && <p className="help">The working code is in the problem's Solution tab.</p>}
          {/* The notes are files in this repository, not user input. */}
          <div dangerouslySetInnerHTML={{ __html: marked.parse(note.body, { async: false, breaks: true }) }} />
        </div>
      )}
    </>
  );
}
