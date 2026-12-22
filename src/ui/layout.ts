/** Where each part sits when the graph is arranged automatically. */
export interface Placed {
  id: string;
  /** Depth of the part in the request path: the client is 0. */
  layer: number;
}

const PER_LINE = 3;

/**
 * Top-to-bottom layout for narrow screens: layers go down, and a crowded layer
 * wraps into several lines so nothing runs off the side.
 */
export function arrangeVertical(parts: Placed[]): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  let y = 0;
  for (const layer of [...new Set(parts.map((p) => p.layer))].sort((a, b) => a - b)) {
    const group = parts.filter((p) => p.layer === layer);
    group.forEach((p, i) => {
      const line = Math.floor(i / PER_LINE);
      const inLine = Math.min(PER_LINE, group.length - line * PER_LINE);
      out.set(p.id, { x: (i % PER_LINE - (inLine - 1) / 2) * 140, y: y + line * 110 });
    });
    y += Math.ceil(group.length / PER_LINE) * 110 + 30;
  }
  return out;
}

/** Left-to-right layout for wide screens: one column per layer. */
export function arrangeHorizontal(parts: Placed[]): Map<string, { x: number; y: number }> {
  const layers = [...new Set(parts.map((p) => p.layer))].sort((a, b) => a - b);
  const rows = new Map<number, number>();
  const out = new Map<string, { x: number; y: number }>();
  for (const p of parts) {
    const row = rows.get(p.layer) ?? 0;
    rows.set(p.layer, row + 1);
    out.set(p.id, { x: layers.indexOf(p.layer) * 200, y: row * 110 });
  }
  return out;
}
