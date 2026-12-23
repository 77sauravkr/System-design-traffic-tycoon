import { addEdge, Background, Controls, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, type Edge, type Node } from '@xyflow/react';
import { useEffect, useState } from 'react';
import { checkBoard, modelText, PARTS, type Part, type Report } from '../practice/board';
import { load, save } from '../store/storage';

type BoardNode = Node<{ label: string; part: Part }>;

function Canvas({ title }: { title: string }) {
  const saved = load<{ nodes: BoardNode[]; edges: Edge[] }>(`board:${title}`, { nodes: [], edges: [] });
  const [nodes, setNodes, onNodesChange] = useNodesState<BoardNode>(saved.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(saved.edges);
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => save(`board:${title}`, { nodes, edges }), [title, nodes, edges]);

  function add(part: Part) {
    const n = nodes.length;
    setNodes([
      ...nodes,
      { id: `${part}-${Date.now()}`, position: { x: (n % 2) * 200, y: n * 60 }, data: { label: PARTS[part], part } },
    ]);
    setReport(null);
  }
  const selected = nodes.some((n) => n.selected) || edges.some((e) => e.selected);
  function removeSelected() {
    const gone = new Set(nodes.filter((n) => n.selected).map((n) => n.id));
    setNodes(nodes.filter((n) => !gone.has(n.id)));
    setEdges(edges.filter((e) => !e.selected && !gone.has(e.source) && !gone.has(e.target)));
    setReport(null);
  }

  return (
    <>
      <div className="parts">
        {(Object.keys(PARTS) as Part[]).map((p) => (
          <button key={p} onClick={() => add(p)}>
            {PARTS[p]}
          </button>
        ))}
      </div>
      <p className="help">Add parts, then drag from a bottom dot to a top dot (or tap one, then the other) to wire them.</p>
      <div className="board">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={(c) => {
            setEdges((e) => addEdge({ ...c, animated: true }, e));
            setReport(null);
          }}
          fitView
          fitViewOptions={{ maxZoom: 1 }}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <div className="controls">
        <button
          className="primary"
          onClick={() => setReport(checkBoard(title, nodes.map((n) => ({ id: n.id, part: n.data.part })), edges))}
        >
          Check my design
        </button>
        <button disabled={!selected} onClick={removeSelected}>
          Remove selected
        </button>
        <button disabled={!nodes.length} onClick={() => { setNodes([]); setEdges([]); setReport(null); }}>
          Clear
        </button>
      </div>
      {report && (
        <div className={`result ${report.missing.length || report.loose.length || report.problems.length ? 'lost' : 'won'}`}>
          <p>✅ Parts you have: {report.found.join(', ') || 'none yet'}</p>
          {report.missing.length > 0 && <p>❓ Consider adding: {report.missing.join(', ')}</p>}
          {report.loose.length > 0 && <p>🔌 Not wired: {report.loose.join(', ')}</p>}
          <Lines title="⛔ Wiring to fix" lines={report.problems} />
          <Lines title="💡 The model answer also has these wires" lines={report.hints} />
          {!report.missing.length && !report.loose.length && !report.problems.length && !report.hints.length && (
            <p>🏆 Parts and wiring match the model answer. Now explain out loud what happens when one part fails.</p>
          )}
          <details>
            <summary>Show the model answer</summary>
            <ul>
              {modelText(title).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </details>
          <p className="help">There is more than one good design. If you can say why yours is different, that is a good answer too.</p>
        </div>
      )}
    </>
  );
}

function Lines({ title, lines }: { title: string; lines: string[] }) {
  if (!lines.length) return null;
  return (
    <>
      <p>{title}:</p>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}

export const Board = ({ title }: { title: string }) => (
  <ReactFlowProvider key={title}>
    <Canvas title={title} />
  </ReactFlowProvider>
);
