import { addEdge, Background, Controls, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, type Edge, type Node } from '@xyflow/react';
import { useEffect, useState } from 'react';
import { checkBoard, PARTS, type Part } from '../practice/board';
import { load, save } from '../store/storage';

type BoardNode = Node<{ label: string; part: Part }>;

function Canvas({ title }: { title: string }) {
  const saved = load<{ nodes: BoardNode[]; edges: Edge[] }>(`board:${title}`, { nodes: [], edges: [] });
  const [nodes, setNodes, onNodesChange] = useNodesState<BoardNode>(saved.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(saved.edges);
  const [report, setReport] = useState<ReturnType<typeof checkBoard> | null>(null);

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
        <div className={`result ${report.missing.length || report.loose.length ? 'lost' : 'won'}`}>
          <p>✅ Present: {report.found.join(', ') || 'none yet'}</p>
          {report.missing.length > 0 && <p>❓ Consider adding: {report.missing.join(', ')}</p>}
          {report.loose.length > 0 && <p>🔌 Not wired: {report.loose.join(', ')}</p>}
          <p className="help">This checks which parts you used, not whether the wiring is right. Compare with the model answer.</p>
        </div>
      )}
    </>
  );
}

export const Board = ({ title }: { title: string }) => (
  <ReactFlowProvider key={title}>
    <Canvas title={title} />
  </ReactFlowProvider>
);
