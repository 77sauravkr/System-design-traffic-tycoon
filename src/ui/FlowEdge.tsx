import { BaseEdge, getBezierPath, type Edge, type EdgeProps } from '@xyflow/react';

export type FlowEdgeType = Edge<{ flowing?: boolean }, 'flow'>;

const DOTS = [0, 0.3, 0.6];

/** A wire with moving dots while traffic goes through it. The dots are decoration only. */
export function FlowEdge({ data, ...props }: EdgeProps<FlowEdgeType>) {
  const [path] = getBezierPath(props);
  return (
    <>
      <BaseEdge id={props.id} path={path} />
      {data?.flowing &&
        DOTS.map((delay) => (
          <circle key={delay} className="dot" r={4}>
            <animateMotion dur="0.9s" begin={`${delay}s`} repeatCount="indefinite" path={path} />
          </circle>
        ))}
    </>
  );
}
