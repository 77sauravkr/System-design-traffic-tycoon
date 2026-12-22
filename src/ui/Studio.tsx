import { Background, Controls, MarkerType, ReactFlow, ReactFlowProvider, useNodesState, type Edge, type Node } from '@xyflow/react';
import { marked } from 'marked';
import { useEffect, useState } from 'react';
import { review, skeleton, type Cls, type Design } from '../games/studio';
import { NOTES } from '../learn/notes';
import type { Kind } from '../lldgame/levels';
import { illegal, VERB } from '../lldgame/score';
import { load, save } from '../store/storage';
import { edgeTypes, LINES } from './LldGame';

const problems = NOTES.filter((n) => n.section === 'Interview Problems');

type Saved = Design & { at: Record<string, { x: number; y: number }> };

const label = (c: Cls) => (
  <>
    {c.kind !== 'class' && <small>{c.kind}</small>}
    <b>{c.name}</b>
    {c.members.trim() && <pre>{c.members.trim()}</pre>}
  </>
);
const node = (c: Cls, position: { x: number; y: number }): Node => ({
  id: c.id,
  position,
  data: { label: label(c) },
  className: c.kind === 'interface' ? 'is-interface' : '',
});

function Desk({ title }: { title: string }) {
  const note = problems.find((n) => n.title === title)!;
  const [start] = useState<Saved>(() => load(`studio:${title}`, { classes: [], wires: [], at: {} }));
  const [classes, setClasses] = useState(start.classes);
  const [wires, setWires] = useState(start.wires);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(start.classes.map((c) => node(c, start.at[c.id] ?? { x: 0, y: 0 })));
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Cls['kind']>('class');
  const [line, setLine] = useState<Kind>('dep');
  const [wiring, setWiring] = useState(false);
  const [from, setFrom] = useState('');
  const [chosen, setChosen] = useState('');
  const [message, setMessage] = useState('');
  const [show, setShow] = useState<'' | 'review' | 'code' | 'model'>('');

  useEffect(() => {
    save(`studio:${title}`, { classes, wires, at: Object.fromEntries(nodes.map((n) => [n.id, n.position])) });
  }, [title, classes, wires, nodes]);

  const picked = classes.find((c) => c.id === from);
  const tag = (c: Cls) => (c.kind === 'interface' ? `<<${c.name}>>` : c.name);

  function add() {
    const clean = name.trim().replace(/\s+/g, '');
    if (!clean) return;
    if (classes.some((c) => c.name.toLowerCase() === clean.toLowerCase())) return setMessage(`${clean} already exists.`);
    const c: Cls = { id: `c${Date.now()}`, name: clean, kind, members: '' };
    const n = classes.length;
    setClasses([...classes, c]);
    setNodes([...nodes, node(c, { x: (n % 3) * 240, y: Math.floor(n / 3) * 160 })]);
    setName('');
    setMessage('');
  }
  function edit(members: string) {
    const next = { ...picked!, members };
    setClasses(classes.map((c) => (c.id === next.id ? next : c)));
    setNodes(nodes.map((n) => (n.id === next.id ? { ...n, data: { label: label(next) } } : n)));
  }
  function tap(id: string) {
    setMessage('');
    setChosen('');
    if (!wiring || !from) return setFrom(from === id ? '' : id);
    if (from === id) return setFrom('');
    const a = classes.find((c) => c.id === from)!, b = classes.find((c) => c.id === id)!;
    const why = illegal(tag(a), line, tag(b));
    if (why) setMessage(why);
    else setWires([...wires.filter((w) => !(w[0] === from && w[2] === id)), [from, line, id]]);
    setFrom('');
  }
  function remove() {
    if (chosen) setWires(wires.filter((w) => `${w[0]}>${w[2]}` !== chosen));
    else {
      setClasses(classes.filter((c) => c.id !== from));
      setNodes(nodes.filter((n) => n.id !== from));
      setWires(wires.filter((w) => w[0] !== from && w[2] !== from));
    }
    setChosen('');
    setFrom('');
  }

  const edges: Edge[] = wires.map(([source, k, target]) => {
    const id = `${source}>${target}`;
    return {
      id,
      source,
      target,
      type: 'wire',
      data: { label: VERB[k] },
      markerEnd: { type: k === 'dep' ? MarkerType.Arrow : MarkerType.ArrowClosed, width: 22, height: 22 },
      style: { stroke: id === chosen ? 'var(--accent)' : 'var(--muted)', strokeWidth: 2, strokeDasharray: k === 'implements' ? '6 5' : undefined },
      interactionWidth: 30,
    };
  });

  const report = show === 'review' ? review({ classes, wires }, note.body) : null;
  const requirements = note.body.match(/^\*\*Requirements:\*\*.*$/m)?.[0] ?? '';

  return (
    <>
      <p dangerouslySetInnerHTML={{ __html: marked.parseInline(requirements, { async: false }) }} />
      <div className="controls">
        <input
          aria-label="Class name"
          placeholder="Class name, e.g. Ticket"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value as Cls['kind'])}>
          <option>class</option>
          <option>interface</option>
          <option>enum</option>
        </select>
        <button className="primary" onClick={add}>
          ＋ Add
        </button>
      </div>
      <div className="controls">
        <button aria-current={!wiring} onClick={() => { setWiring(false); setFrom(''); }}>
          ✏️ Edit cards
        </button>
        {(Object.keys(LINES) as Kind[]).map((k) => (
          <button key={k} aria-current={wiring && k === line} onClick={() => { setWiring(true); setLine(k); setFrom(''); }}>
            {LINES[k]}
          </button>
        ))}
      </div>
      <p className="help">
        {wiring
          ? picked
            ? `${picked.name} ${VERB[line]} … now tap the other card.`
            : 'Tap the class that does it, then the other one.'
          : 'Tap a card to add its methods or delete it. Drag to arrange.'}
      </p>
      {message && <p className="verdict bad">{message}</p>}
      <div className="board tap">
        <ReactFlow
          nodes={nodes.map((n) => ({ ...n, selected: n.id === from }))}
          edges={edges}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={(_, n) => tap(n.id)}
          onEdgeClick={(_, e) => { setChosen(e.id); setFrom(''); }}
          onPaneClick={() => { setFrom(''); setChosen(''); }}
          nodesConnectable={false}
          deleteKeyCode={null}
          fitView
          fitViewOptions={{ maxZoom: 1 }}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      {picked && !wiring && (
        <textarea
          aria-label={`Fields and methods of ${picked.name}`}
          rows={5}
          placeholder={`Fields and methods of ${picked.name}, one per line\npark(vehicle)\n- spots: Spot[]`}
          value={picked.members}
          onChange={(e) => edit(e.target.value)}
        />
      )}
      <div className="controls">
        <button className="primary" disabled={!classes.length} onClick={() => setShow('review')}>
          🧑‍⚖️ Review my design
        </button>
        <button disabled={!classes.length} onClick={() => setShow('code')}>
          {'</>'} Code skeleton
        </button>
        <button onClick={() => setShow('model')}>👀 Model design</button>
        <button disabled={!chosen && !(from && !wiring)} onClick={remove}>
          🗑 Delete selected
        </button>
      </div>
      {report && (
        <div className={`result ${report.score >= 70 && !report.smells.length ? 'won' : 'lost'}`} role="status">
          <h3>{report.score}% of the model's classes</h3>
          <p>✅ You have: {report.found.join(', ') || 'none yet'}</p>
          {report.missing.length > 0 && <p>❓ Did you think about: {report.missing.join(', ')}</p>}
          <ul className="goals">
            {report.smells.map((s) => (
              <li key={s}>⚠️ {s}</li>
            ))}
          </ul>
          <p className="help">A different name or split can also be right. Be ready to say why you chose yours.</p>
        </div>
      )}
      {show === 'code' && (
        <div className="prose">
          <pre>{skeleton({ classes, wires })}</pre>
          <button onClick={() => navigator.clipboard?.writeText(skeleton({ classes, wires }))}>Copy</button>
        </div>
      )}
      {/* The notes are files in this repository, not user input. */}
      {show === 'model' && <div className="result prose" dangerouslySetInnerHTML={{ __html: marked.parse(note.body, { async: false, breaks: true }) }} />}
    </>
  );
}

export function Studio() {
  const [title, setTitle] = useState(() => {
    const saved = load('studio-problem', '');
    return problems.some((p) => p.title === saved) ? saved : problems[0].title;
  });

  return (
    <>
      <div className="controls">
        <select aria-label="Problem" value={title} onChange={(e) => { setTitle(e.target.value); save('studio-problem', e.target.value); }}>
          {problems.map((p) => (
            <option key={p.title}>{p.title}</option>
          ))}
        </select>
      </div>
      <ReactFlowProvider key={title}>
        <Desk title={title} />
      </ReactFlowProvider>
    </>
  );
}
