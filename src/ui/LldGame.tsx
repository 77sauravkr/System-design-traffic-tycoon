import { Background, Controls, MarkerType, ReactFlow, ReactFlowProvider, useInternalNode, useNodesState, BaseEdge, EdgeLabelRenderer, type Edge, type EdgeProps, type Node } from '@xyflow/react';
import { useState } from 'react';
import { bare, isInterface, LLD_LEVELS, type Kind, type LldLevel, type Rule } from '../lldgame/levels';
import { answer, illegal, ship, VERB } from '../lldgame/score';
import { load, save } from '../store/storage';

export const LINES: Record<Kind, string> = { dep: '──▶ uses / has', implements: '┄┄▷ implements', extends: '──▷ extends' };

type Box = NonNullable<ReturnType<typeof useInternalNode>>;

/** Where the line from this card towards the other one leaves the card. */
function border(a: Box, b: Box) {
  const w = (a.measured.width ?? 0) / 2, h = (a.measured.height ?? 0) / 2;
  const x = a.internals.positionAbsolute.x + w, y = a.internals.positionAbsolute.y + h;
  const dx = b.internals.positionAbsolute.x + (b.measured.width ?? 0) / 2 - x;
  const dy = b.internals.positionAbsolute.y + (b.measured.height ?? 0) / 2 - y;
  const t = Math.min(w / Math.abs(dx || 1e-6), h / Math.abs(dy || 1e-6));
  return { x: x + dx * t, y: y + dy * t };
}

function Wire({ id, source, target, markerEnd, style, data }: EdgeProps) {
  const a = useInternalNode(source), b = useInternalNode(target);
  if (!a || !b) return null;
  const from = border(a, b), to = border(b, a);
  return (
    <>
      <BaseEdge id={id} path={`M${from.x},${from.y} L${to.x},${to.y}`} markerEnd={markerEnd} style={style} />
      <EdgeLabelRenderer>
        {/* Nearer the start, so two wires into one card do not stack their labels. */}
        <span className="wire-label" style={{ transform: `translate(-50%, -50%) translate(${from.x + (to.x - from.x) * 0.4}px, ${from.y + (to.y - from.y) * 0.4}px)` }}>
          {String(data?.label)}
        </span>
      </EdgeLabelRenderer>
    </>
  );
}
export const edgeTypes = { wire: Wire };

const cards = (level: LldLevel): Node[] => {
  const widest = Math.max(...level.rows.map((r) => r.length));
  return level.rows.flatMap((row, y) =>
    row.map((name, x) => ({
      id: name,
      position: { x: (x + (widest - row.length) / 2) * 165, y: y * 110 },
      data: { label: isInterface(name) ? <><small>interface</small><br />{bare(name)}</> : name },
      className: isInterface(name) ? 'is-interface' : '',
    })),
  );
};

function Board({ level, onWin, onNext, onNote }: { level: LldLevel; onWin: (stars: number) => void; onNext?: () => void; onNote: (title: string) => void }) {
  const [wires, setWires] = useState<Rule[]>(() => load(`lld-wires:${level.id}`, []));
  const [nodes, , onNodesChange] = useNodesState(cards(level));
  const [kind, setKind] = useState<Kind>('dep');
  const [from, setFrom] = useState('');
  const [chosen, setChosen] = useState('');
  const [message, setMessage] = useState('');
  const [report, setReport] = useState<ReturnType<typeof ship> | null>(null);
  const [fails, setFails] = useState(0);

  function change(next: Rule[]) {
    setWires(next);
    save(`lld-wires:${level.id}`, next);
    setReport(null);
    setChosen('');
    setFrom('');
  }

  function tap(name: string) {
    setMessage('');
    if (!from) return setFrom(name);
    if (from === name) return setFrom('');
    const why = illegal(from, kind, name);
    if (why) {
      setMessage(why);
      return setFrom('');
    }
    change([...wires.filter((w) => !(w[0] === from && w[2] === name)), [from, kind, name]]);
  }

  const edges: Edge[] = wires.map(([source, k, target]) => {
    const id = `${source}>${target}`;
    const color = id === chosen ? 'var(--accent)' : 'var(--muted)';
    return {
      id,
      source,
      target,
      type: 'wire',
      data: { label: VERB[k] },
      markerEnd: { type: k === 'dep' ? MarkerType.Arrow : MarkerType.ArrowClosed, width: 22, height: 22 },
      style: { stroke: color, strokeWidth: 2, strokeDasharray: k === 'implements' ? '6 5' : undefined },
      interactionWidth: 30,
    };
  });

  return (
    <>
      <h3>
        Level {level.id}: {level.title}
      </h3>
      <p>{level.brief}</p>
      <div className="controls">
        {(Object.keys(LINES) as Kind[]).map((k) => (
          <button key={k} aria-current={k === kind} onClick={() => setKind(k)}>
            {LINES[k]}
          </button>
        ))}
      </div>
      <p className="help">
        {from ? `${bare(from)} ${VERB[kind]} … now tap the other card.` : 'Pick a line, tap the class that does it, then tap the other one. Not every card needs a wire.'}
      </p>
      {message && <p className="verdict bad">{message}</p>}
      <div className="board tap">
        <ReactFlow
          nodes={nodes.map((n) => ({ ...n, selected: n.id === from }))}
          edges={edges}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={(_, n) => tap(n.id)}
          onEdgeClick={(_, e) => setChosen(e.id)}
          onPaneClick={() => { setFrom(''); setChosen(''); }}
          nodesConnectable={false}
          deleteKeyCode={null}
          fitView
          fitViewOptions={{ maxZoom: 1, padding: 0.04 }}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <div className="controls">
        <button
          className="primary"
          disabled={!wires.length}
          onClick={() => {
            const next = ship(level, wires);
            setReport(next);
            if (next.won) onWin(next.stars);
            else setFails((f) => f + 1);
          }}
        >
          🚀 Ship it
        </button>
        <button disabled={!chosen} onClick={() => change(wires.filter((w) => `${w[0]}>${w[2]}` !== chosen))}>
          ✂ Remove wire
        </button>
        <button disabled={!wires.length} onClick={() => change([])}>
          Clear
        </button>
        {fails >= 2 && <button onClick={() => change(answer(level))}>💡 Show a good design</button>}
      </div>
      {report && (
        <div className={`result ${report.won ? 'won' : 'lost'}`} role="status">
          <h3>{report.won ? `${'⭐'.repeat(report.stars)} Change-proof!` : 'New requirements arrived…'}</h3>
          <ul className="goals">
            {report.results.map((r) => (
              <li key={r.text}>
                {r.ok ? '➕' : '✏️'} <b>{r.text}:</b> {r.ok ? 'only new code needed.' : r.edit}
              </li>
            ))}
            {report.traps.map((why) => (
              <li key={why}>💥 {why}</li>
            ))}
          </ul>
          {report.won && report.extra.length > 0 && (
            <p className="help">For 3 stars remove: {report.extra.map(([a, k, b]) => `${bare(a)} ${VERB[k]} ${bare(b)}`).join(', ')}.</p>
          )}
          <div className="controls">
            <button onClick={() => onNote(level.note)}>📖 {level.note}</button>
            {report.won && onNext && (
              <button className="primary" onClick={onNext}>
                Next level →
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function LldGame({ onNote }: { onNote: (title: string) => void }) {
  const [id, setId] = useState(() => load('lld-level', 1));
  const [stars, setStars] = useState<Record<number, number>>(() => load('lld-stars', {}));
  const level = LLD_LEVELS.find((l) => l.id === id) ?? LLD_LEVELS[0];

  function open(next: number) {
    setId(next);
    save('lld-level', next);
  }
  function win(count: number) {
    const next = { ...stars, [level.id]: Math.max(count, stars[level.id] ?? 0) };
    setStars(next);
    save('lld-stars', next);
  }

  return (
    <div className="scroll">
      <div className="wrap">
        <div className="controls">
          <select aria-label="Level" value={level.id} onChange={(e) => open(Number(e.target.value))}>
            {LLD_LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id}. {l.title} {'⭐'.repeat(stars[l.id] ?? 0)}
              </option>
            ))}
          </select>
        </div>
        <ReactFlowProvider key={level.id}>
          <Board level={level} onWin={win} onNote={onNote} onNext={level.id < LLD_LEVELS.length ? () => open(level.id + 1) : undefined} />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
