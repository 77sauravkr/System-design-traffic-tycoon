import {
  Background,
  Controls,
  ReactFlow,
  useReactFlow,
  type Connection,
  type OnEdgesChange,
  type OnNodesChange,
} from '@xyflow/react';
import { useEffect, useRef } from 'react';
import type { NodeType } from '../engine/types';
import { ComponentNode, type ComponentNodeType } from './ComponentNode';
import { FlowEdge, type FlowEdgeType } from './FlowEdge';
import { DRAG_TYPE } from './Palette';
import { COMPACT, useMedia } from './useMedia';

const nodeTypes = { component: ComponentNode };
const edgeTypes = { flow: FlowEdge };
export const FIT = { maxZoom: 1, minZoom: 0.2, padding: '24px' } as const;

interface Props {
  nodes: ComponentNodeType[];
  edges: FlowEdgeType[];
  locked: boolean;
  onNodesChange: OnNodesChange<ComponentNodeType>;
  onEdgesChange: OnEdgesChange<FlowEdgeType>;
  onConnect: (connection: Connection) => void;
  isValidConnection: (from: string, to: string) => boolean;
  onDropComponent: (type: NodeType, position: { x: number; y: number }) => void;
}

export function Canvas({ locked, onDropComponent, isValidConnection, ...flow }: Props) {
  const { screenToFlowPosition, fitView } = useReactFlow();
  const compact = useMedia(COMPACT);
  const host = useRef<HTMLDivElement>(null);
  // On phones the canvas changes height as panels open, so keep the design in view.
  useEffect(() => {
    if (!compact) return;
    const watcher = new ResizeObserver(() => void fitView(FIT));
    watcher.observe(host.current!);
    return () => watcher.disconnect();
  }, [compact, fitView]);
  return (
    <div
      ref={host}
      className="canvas"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData(DRAG_TYPE) as NodeType;
        if (type) onDropComponent(type, screenToFlowPosition({ x: e.clientX, y: e.clientY }));
      }}
    >
      <ReactFlow
        {...flow}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        isValidConnection={(c) => isValidConnection(c.source, c.target)}
        nodesConnectable={!locked}
        deleteKeyCode={locked ? null : ['Backspace', 'Delete']}
        fitView
        fitViewOptions={FIT}
        minZoom={0.2}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
