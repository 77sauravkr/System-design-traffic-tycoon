import { useState } from 'react';
import { NOTES } from '../learn/notes';
import { add, addDays, average, build, catchUp, minutesOf, move, overdue, remove, sectionOf, span, toDate, toggle, type Plan as StudyPlan, type PlanDay, type Task } from '../plan/plan';
import { day } from '../review/history';
import { load, save } from '../store/storage';

const SECTIONS = [...new Set(NOTES.map(sectionOf))];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const label = (date: string) => toDate(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export function Plan({ onOpen }: { onOpen: (task: Task) => void }) {
  const [plan, setPlan] = useState<StudyPlan | null>(() => load('plan', null));
  const update = (next: StudyPlan | null) => {
    setPlan(next);
    save('plan', next);
  };
  return plan ? <Days plan={plan} update={update} onOpen={onOpen} /> : <Setup onCreate={update} />;
}

function Setup({ onCreate }: { onCreate: (plan: StudyPlan) => void }) {
  const today = day();
  const [days, setDays] = useState(30);
  const [minutes, setMinutes] = useState(120);
  const [restDays, setRestDays] = useState<number[]>([]);
  const [sections, setSections] = useState(SECTIONS);
  const preview = build({ start: today, days, minutes, restDays, sections }, NOTES);
  const flip = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  return (
    <div className="card plan-setup">
      <h3>Make your own study plan</h3>
      <div className="controls">
        {[15, 30, 60, 90].map((n) => (
          <button key={n} aria-current={n === days} onClick={() => setDays(n)}>
            {n} days
          </button>
        ))}
      </div>
      <div className="fields">
        <label>
          Number of days
          <input type="number" min={1} max={365} value={days || ''} onChange={(e) => setDays(Math.min(365, Math.max(0, Math.floor(+e.target.value))))} />
        </label>
        <label>
          or your interview date
          <input type="date" min={today} value={days ? addDays(today, days - 1) : ''} onChange={(e) => e.target.value && setDays(Math.min(365, Math.max(1, span(today, e.target.value))))} />
        </label>
        <label>
          Minutes a day
          <input type="number" min={10} max={600} step={10} value={minutes || ''} onChange={(e) => setMinutes(Math.max(0, +e.target.value))} />
        </label>
      </div>
      <p className="help">Days off</p>
      <div className="controls">
        {WEEKDAYS.map((w, i) => (
          <button key={w} aria-pressed={restDays.includes(i)} onClick={() => setRestDays(flip(restDays, i))}>
            {w}
          </button>
        ))}
      </div>
      <p className="help">What to study. Untick everything to start empty and add only your own tasks.</p>
      <div className="controls">
        <button onClick={() => setSections(SECTIONS)}>All</button>
        <button onClick={() => setSections(SECTIONS.filter((s) => s.startsWith('HLD')))}>Only HLD</button>
        <button onClick={() => setSections(SECTIONS.filter((s) => s.startsWith('LLD')))}>Only LLD</button>
        <button onClick={() => setSections([])}>None</button>
      </div>
      <div className="checks">
        {SECTIONS.map((s) => (
          <label key={s}>
            <input type="checkbox" checked={sections.includes(s)} onChange={() => setSections(flip(sections, s))} /> {s}
          </label>
        ))}
      </div>
      <p role="status">
        {preview.days.length} study days
        {sections.length > 0 && ` · about ${average(preview)} minutes a day`}
      </p>
      {average(preview) > minutes && <p className="warn">This needs more than your {minutes} minutes a day. Add days, remove sections, or keep it and study longer.</p>}
      <button className="primary" disabled={!preview.days.length} onClick={() => onCreate(preview)}>
        Create my plan
      </button>
    </div>
  );
}

function Days({ plan, update, onOpen }: { plan: StudyPlan; update: (p: StudyPlan | null) => void; onOpen: (task: Task) => void }) {
  const today = day();
  const tasks = plan.days.flatMap((d) => d.tasks);
  const done = tasks.filter((t) => t.done).length;
  const late = overdue(plan, today).length;
  // The day you are on: today, or the next study day.
  const now = plan.days.find((d) => d.date >= today)?.date;
  const [open, setOpen] = useState<string[]>(now ? [now] : []);

  return (
    <>
      <div className="mock-head">
        <div>
          <h3>My plan</h3>
          <p className="help">
            {done} of {tasks.length} tasks done · about {average(plan)} min a day
          </p>
        </div>
        <button onClick={() => window.confirm('Delete this plan and make a new one?') && update(null)}>New plan</button>
      </div>
      <progress value={done} max={tasks.length || 1} />
      {late > 0 && (
        <div className="controls">
          <span className="warn">{late} unfinished from earlier days.</span>
          <button className="primary" onClick={() => update(catchUp(plan, today))}>
            Spread them over the coming days
          </button>
        </div>
      )}
      {plan.days.map((d, i) => (
        <Day
          key={d.date}
          day={d}
          number={i + 1}
          today={today}
          plan={plan}
          update={update}
          onOpen={onOpen}
          open={open.includes(d.date)}
          onToggle={() => setOpen(open.includes(d.date) ? open.filter((x) => x !== d.date) : [...open, d.date])}
        />
      ))}
    </>
  );
}

interface DayProps {
  day: PlanDay;
  number: number;
  today: string;
  plan: StudyPlan;
  update: (p: StudyPlan) => void;
  onOpen: (task: Task) => void;
  open: boolean;
  onToggle: () => void;
}

function Day({ day: d, number, today, plan, update, onOpen, open, onToggle }: DayProps) {
  const [title, setTitle] = useState('');
  const done = d.tasks.filter((t) => t.done).length;
  return (
    <section className={d.date === today ? 'plan-day today' : 'plan-day'}>
      <button className="plan-head" aria-expanded={open} onClick={onToggle}>
        <span>
          {open ? '▾' : '▸'} Day {number} · {label(d.date)}
          {d.date === today && ' · Today'}
        </span>
        <small>
          {d.tasks.length > 0 && done === d.tasks.length ? '✅' : `${done}/${d.tasks.length}`} · {minutesOf(d)} min
        </small>
      </button>
      {open && (
        <>
          <ul>
            {d.tasks.map((t) => (
              <li key={t.id} className={t.done ? 'done' : ''}>
                <input type="checkbox" aria-label={`Done: ${t.title}`} checked={t.done} onChange={() => update(toggle(plan, t.id))} />
                {t.kind === 'own' ? (
                  <span className="name">{t.title}</span>
                ) : (
                  <button className="name link" onClick={() => onOpen(t)}>
                    {t.title}
                  </button>
                )}
                <small>{t.minutes}m</small>
                <select aria-label={`Move ${t.title}`} value={d.date} onChange={(e) => update(move(plan, t.id, e.target.value))}>
                  {plan.days.map((x, i) => (
                    <option key={x.date} value={x.date}>
                      Day {i + 1}
                    </option>
                  ))}
                </select>
                <button aria-label={`Remove ${t.title}`} onClick={() => update(remove(plan, t.id))}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <form
            className="controls"
            onSubmit={(e) => {
              e.preventDefault();
              update(add(plan, d.date, title, 30));
              setTitle('');
            }}
          >
            <input aria-label="New task" placeholder="Add your own task" value={title} onChange={(e) => setTitle(e.target.value)} />
            <button disabled={!title.trim()}>+ Add</button>
          </form>
        </>
      )}
    </section>
  );
}
