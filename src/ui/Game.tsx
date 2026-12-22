import { addEdge, useEdgesState, useNodesState, useReactFlow, useUpdateNodeInternals, type Connection } from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import type { Strategy } from '../engine/engine';
import { isServer } from '../engine/components';
import { SPECS } from '../engine/specs';
import { inWorker } from '../lab/sandbox';
import { load } from '../store/storage';
import { LABELS } from './labels';
import { buildCost, canAdd, canConnect } from '../engine/rules';
import type { Graph, Level, NodeType } from '../engine/types';
import { Canvas, FIT } from './Canvas';
import type { ComponentNodeType } from './ComponentNode';
import type { FlowEdgeType } from './FlowEdge';
import { LessonCard } from './LessonCard';
import { MetricsBar } from './MetricsBar';
import { arrangeHorizontal, arrangeVertical } from './layout';
import { Palette } from './Palette';
import { COMPACT, NARROW, useMedia } from './useMedia';
import { useSimulation } from './useSimulation';

const CLIENT: ComponentNodeType = {
  id: 'client',
  type: 'component',
  position: { x: 0, y: 0 },
  data: { type: 'client' },
  deletable: false,
};

interface Props {
  level: Level;
  onWin: () => void;
  onNext?: () => void;
  onNote: (title: string) => void;
}

export function Game({ level, onWin, onNext, onNote }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState<ComponentNodeType>([CLIENT]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>([]);
  const { fitView } = useReactFlow();
  const nextId = useRef(1);

  const graph: Graph = {
    nodes: nodes.map((n) => ({ id: n.id, type: n.data.type })),
    edges: edges.map((e) => ({ from: e.source, to: e.target })),
  };
  const [choice, setChoice] = useState<'round-robin' | 'weighted' | 'mine'>('round-robin');
  const [custom, setCustom] = useState<Record<string, number>>({});
  const [codeError, setCodeError] = useState('');
  const myCode: string | null = load('passed-code:weighted', load('passed-code:round-robin', null));
  const strategy: Strategy = choice === 'mine' ? custom : choice;
  const sim = useSimulation(graph, level, strategy, onWin);
  const status = new Map(sim.frame?.nodes.map((n) => [n.id, n]));

  const compact = useMedia(COMPACT);
  const vertical = useMedia(NARROW);
  const updateInternals = useUpdateNodeInternals();
  // On phones the mission is a sheet that opens at the start and with each result.
  const [sheet, setSheet] = useState(true);
  useEffect(() => {
    if (sim.verdict) setSheet(true);
  }, [sim.verdict]);

  const layer = (type: NodeType) => LABELS[type].column;
  function arranged(all: ComponentNodeType[]) {
    const at = (vertical ? arrangeVertical : arrangeHorizontal)(all.map((n) => ({ id: n.id, layer: layer(n.data.type) })));
    return all.map((n) => ({ ...n, position: at.get(n.id)! }));
  }

  // A rotated phone (or resized window) flips the direction of the whole design.
  const wasVertical = useRef(false);
  useEffect(() => {
    if (wasVertical.current === vertical) return;
    wasVertical.current = vertical;
    setNodes(arranged);
    setTimeout(() => {
      updateInternals(nodes.map((n) => n.id));
      void fitView(FIT);
    }, 50);
  }, [vertical]);

  const selected = edges.filter((e) => e.selected);

  async function start() {
    setCodeError('');
    setSheet(false);
    if (choice !== 'mine' || !myCode) return sim.start(strategy);
    const servers = graph.nodes.filter((n) => isServer(n.type)).map((n) => ({ id: n.id, capacity: SPECS[n.type].capacity }));
    try {
      const weights = await inWorker<Record<string, number>>({ type: 'weights', code: myCode, servers });
      setCustom(weights);
      sim.start(weights);
    } catch (e) {
      setCodeError((e as Error).message);
    }
  }

  function add(type: NodeType, position?: { x: number; y: number }) {
    if (sim.playing || !canAdd(graph, level, type)) return;
    // Columns follow only the parts this level has, so there are no empty gaps.
    const columns = [...new Set(['client' as const, ...level.unlocked].map((t) => LABELS[t].column))].sort((a, b) => a - b);
    const column = columns.indexOf(LABELS[type].column);
    // First free row, so a new part never lands on top of one left after a delete.
    const taken = new Set(nodes.filter((n) => LABELS[n.data.type].column === LABELS[type].column).map((n) => n.position.y));
    let row = 0;
    while (taken.has(row * 110)) row += 1;
    const id = `${type}-${nextId.current++}`;
    setNodes((all) => {
      const next: ComponentNodeType[] = [
        ...all,
        { id, type: 'component', position: position ?? { x: column * 200, y: row * 110 }, data: { type } },
      ];
      // A narrow screen has no room to place parts by hand, so tidy them up.
      return vertical ? arranged(next) : next;
    });
    // Wait for the new box to be measured before fitting it into view.
    if (!position) setTimeout(() => void fitView({ ...FIT, duration: 200 }), 50);
  }

  function connect(c: Connection) {
    if (!canConnect(graph, c.source, c.target)) return;
    setEdges((all) => addEdge({ ...c, type: 'flow' }, all));
  }

  const shownNodes = nodes.map((n) => ({
    ...n,
    data: { ...n.data, status: status.get(n.id)?.status, util: status.get(n.id)?.util, locked: sim.playing, vertical },
  }));
  const shownEdges = edges.map((e) => {
    const target = status.get(e.target);
    const flowing = sim.playing && (target?.util ?? 0) > 0 && target?.status !== 'down';
    return { ...e, data: { flowing } };
  });

  return (
    <div className="game">
      <Palette level={level} graph={graph} canAdd={(t) => !sim.playing && canAdd(graph, level, t)} onAdd={add} draggable={!compact} />
      <main>
        <MetricsBar level={level} cost={buildCost(graph)} tick={sim.tick} soFar={sim.soFar} frame={sim.frame} />
        <Canvas
          nodes={shownNodes}
          edges={shownEdges}
          locked={sim.playing}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={connect}
          isValidConnection={(from, to) => canConnect(graph, from, to)}
          onDropComponent={add}
        />
      </main>
      <aside className={sheet ? 'side open' : 'side'}>
        {level.chooseStrategy && (
          <label className="strategy">
            Load balancer algorithm
            <select value={choice} disabled={sim.playing} onChange={(e) => setChoice(e.target.value as typeof choice)}>
              <option value="round-robin">Round robin</option>
              <option value="weighted">Weighted round robin</option>
              <option value="mine" disabled={!myCode}>
                {myCode ? 'My code (Code Lab)' : 'My code (pass it in Code Lab first)'}
              </option>
            </select>
          </label>
        )}
        {codeError && <p className="result lost">{codeError}</p>}
        <div className="controls">
          {sim.playing ? (
            <>
              <button className="primary" onClick={sim.stop}>
                ■ Stop
              </button>
              <button onClick={sim.skip}>⏭ Show result</button>
            </>
          ) : (
            <>
              <button className="primary" onClick={() => void start()}>
                ▶ Run traffic
              </button>
              <button
                onClick={() => {
                  sim.stop();
                  setNodes([CLIENT]);
                  setEdges([]);
                }}
              >
                Clear
              </button>
            </>
          )}
          {!sim.playing && selected.length > 0 && (
            <button onClick={() => setEdges((all) => all.filter((e) => !e.selected))}>✂ Remove wire</button>
          )}
          <button className="only-compact" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
            {sheet ? '▼ Close' : '📋 Mission'}
          </button>
        </div>
        <div className="sheet">
          <p className="help only-compact">
            Add parts from the list. To wire them, tap one dot and then another. To remove a wire, tap it first.
          </p>
          <LessonCard level={level} verdict={sim.verdict} onNext={onNext} onNote={onNote} />
        </div>
      </aside>
    </div>
  );
}
