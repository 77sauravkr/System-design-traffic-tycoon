import { SPECS } from '../engine/specs';
import type { Graph, Level, NodeType } from '../engine/types';
import { LABELS } from './labels';

export const DRAG_TYPE = 'application/x-component';

interface Props {
  level: Level;
  graph: Graph;
  canAdd: (type: NodeType) => boolean;
  onAdd: (type: NodeType) => void;
  /** Dragging is for mouse users; on touch it gets in the way of scrolling. */
  draggable: boolean;
}

export function Palette({ level, graph, canAdd, onAdd, draggable }: Props) {
  return (
    <aside className="palette">
      <h2>Parts</h2>
      {level.unlocked.map((type) => {
        const limit = level.maxCount?.[type];
        return (
          <button
            key={type}
            disabled={!canAdd(type)}
            draggable={draggable && canAdd(type)}
            onDragStart={(e) => e.dataTransfer.setData(DRAG_TYPE, type)}
            onClick={() => onAdd(type)}
          >
            <span>
              {LABELS[type].icon} {LABELS[type].name}
            </span>
            <small>
              {SPECS[type].cost} coins
              <span className="more"> · {LABELS[type].note}</span>
              {type !== 'autoscale' && ` · ${SPECS[type].capacity} rps`}
              {limit !== undefined && ` · max ${limit}, ${graph.nodes.filter((n) => n.type === type).length} used`}
            </small>
          </button>
        );
      })}
      <p className="help">
        Click or drag a part to add it. Drag a wire from one dot to another. To remove a wire, select it and press
        Backspace.
      </p>
    </aside>
  );
}
