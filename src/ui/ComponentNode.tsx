import { Handle, Position, useReactFlow, type Node, type NodeProps } from '@xyflow/react';
import { SPECS } from '../engine/specs';
import type { NodeType, Status } from '../engine/types';
import { LABELS, STATUS_LABELS } from './labels';

export type ComponentData = {
  type: NodeType;
  status?: Status;
  util?: number;
  locked?: boolean;
  vertical?: boolean;
};

export type ComponentNodeType = Node<ComponentData, 'component'>;

export function ComponentNode({ id, data }: NodeProps<ComponentNodeType>) {
  const { deleteElements } = useReactFlow();
  const { type, status, util, locked, vertical } = data;
  const spec = SPECS[type];
  return (
    <div className={`node ${status ?? ''}`}>
      {type !== 'client' && <Handle type="target" position={vertical ? Position.Top : Position.Left} />}
      {type !== 'client' && !locked && (
        <button
          className="node-delete nodrag"
          aria-label={`Remove ${LABELS[type].name}`}
          onClick={() => void deleteElements({ nodes: [{ id }] })}
        >
          ×
        </button>
      )}
      <div className="node-icon">{LABELS[type].icon}</div>
      <div className="node-name">{LABELS[type].name}</div>
      {type !== 'client' && (
        <div className="node-meta">
          {status ? `${STATUS_LABELS[status]} · ${Math.round((util ?? 0) * 100)}%` : `${spec.capacity} rps`}
        </div>
      )}
      {spec.targets.length > 0 && <Handle type="source" position={vertical ? Position.Bottom : Position.Right} />}
    </div>
  );
}
