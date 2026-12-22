import { describe, expect, it } from 'vitest';
import { NOTES } from '../learn/notes';
import { LEVELS } from '../levels/levels';
import { SimulationEngine, type Strategy } from './engine';
import { canAdd, canConnect } from './rules';
import type { Graph, NodeType } from './types';

/** "lb>server*3 server>db" : nodes named by type, `*n` makes n copies of the child. */
function design(level: number, spec: string): Graph {
  const graph: Graph = { nodes: [{ id: 'client', type: 'client' }], edges: [] };
  const ids = (name: string): string[] => {
    const [type, count] = name.split('*') as [NodeType, string?];
    if (type === 'client') return ['client'];
    const existing = graph.nodes.filter((n) => n.type === type).map((n) => n.id);
    while (existing.length < Number(count ?? 1)) {
      if (!canAdd(graph, LEVELS[level - 1], type)) throw new Error(`level ${level}: cannot add ${type}`);
      const id = `${type}${existing.length}`;
      graph.nodes.push({ id, type });
      existing.push(id);
    }
    return existing;
  };
  for (const link of spec.split(' ')) {
    const [from, to] = link.split('>');
    for (const a of ids(from)) {
      for (const b of ids(to)) {
        if (!canConnect(graph, a, b)) throw new Error(`level ${level}: cannot connect ${a} to ${b}`);
        graph.edges.push({ from: a, to: b });
      }
    }
  }
  return graph;
}

const play = (level: number, spec: string, strategy?: Strategy) =>
  new SimulationEngine(design(level, spec), LEVELS[level - 1], strategy).run().verdict;

const BOSS =
  'client>cdn cdn>limiter limiter>gateway gateway>lb gateway>search lb>server*6 server>cache server>storage ' +
  'server>breaker breaker>payment cache>db db>replica';

const WINS: [number, string, Strategy?][] = [
  [5, 'client>cdn cdn>lb lb>server*4 server>db server>storage'],
  [6, 'client>lb lb>server*9 server>db db>replica*2'],
  [7, 'client>lb lb>server*3 server>db db>replica'],
  [8, 'client>lb lb>server*9 server>router router>db*3'],
  [9, 'client>lb lb>server*8 server>cache server>queue cache>db queue>db'],
  [10, 'client>limiter limiter>lb lb>server*4 server>db'],
  [11, 'client>lb lb>server*4 server>db server>breaker breaker>payment'],
  [12, 'client>lb lb>bigServer lb>server*2 bigServer>cache server>cache cache>db', 'weighted'],
  [13, 'client>gateway gateway>search gateway>lb lb>server*3 server>cache cache>db'],
  [14, 'client>lb*2 lb>server*4 server>cache cache>db'],
  [15, 'client>lb lb>autoscale autoscale>cache cache>db'],
  [16, BOSS],
];

const LOSSES: [number, string, string][] = [
  [5, 'no CDN', 'client>lb lb>server*4 server>db server>storage'],
  [6, 'one replica', 'client>lb lb>server*9 server>db db>replica'],
  [7, 'no replica', 'client>lb lb>server*3 server>db'],
  [8, 'two shards', 'client>lb lb>server*9 server>router router>db*2'],
  [9, 'no queue', 'client>lb lb>server*8 server>cache cache>db'],
  [10, 'no limiter', 'client>lb lb>server*4 server>db'],
  [11, 'no breaker', 'client>lb lb>server*4 server>db server>payment'],
  [12, 'round robin', 'client>lb lb>bigServer lb>server*2 bigServer>cache server>cache cache>db'],
  [13, 'no search service', 'client>lb lb>server*5 server>cache cache>db'],
  [14, 'one load balancer', 'client>lb lb>server*4 server>cache cache>db'],
  [15, 'fixed servers', 'client>lb lb>server*4 server>cache cache>db'],
  [16, 'no replica', BOSS.replace(' db>replica', '')],
];

describe('levels 5 to 16', () => {
  it.each(WINS)('level %i has a winning design', (level, spec, strategy) => {
    expect(play(level, spec, strategy)).toMatchObject({ won: true });
  });

  it.each(LOSSES)('level %i is lost with %s', (level, _why, spec) => {
    expect(play(level, spec).won).toBe(false);
  });
});

describe('level data', () => {
  it('links every level to a real note', () => {
    const titles = new Set(NOTES.map((n) => n.title));
    expect(LEVELS.filter((l) => !titles.has(l.topic)).map((l) => l.topic)).toEqual([]);
  });

  it('cannot win level 5 by adding servers instead of a CDN', () => {
    expect(play(5, 'client>lb lb>server*6 server>db server>storage').won).toBe(false);
    expect(play(5, 'client>lb lb>server*7 server>db server>storage').won).toBe(false);
  });
});

describe('connection rules', () => {
  it('lets a server use one part per job', () => {
    const graph = design(16, 'client>server server>cache server>storage');
    graph.nodes.push({ id: 'db', type: 'db' });
    expect(canConnect(graph, 'server0', 'db')).toBe(false);
  });
});
