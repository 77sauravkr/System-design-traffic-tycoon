import { describe, expect, it } from 'vitest';
import { LEVELS } from '../levels/levels';
import { createComponent } from './components';
import { SimulationEngine } from './engine';
import { canAdd, canConnect } from './rules';
import type { Graph, NodeType } from './types';

interface Design {
  servers: number;
  kind?: NodeType;
  lb?: boolean;
  cache?: boolean;
  db?: boolean;
}

function build({ servers, kind = 'server', lb = false, cache = false, db = true }: Design): Graph {
  const graph: Graph = { nodes: [{ id: 'client', type: 'client' }], edges: [] };
  const add = (id: string, type: NodeType) => graph.nodes.push({ id, type });
  const link = (from: string, to: string) => graph.edges.push({ from, to });
  if (lb) {
    add('lb', 'lb');
    link('client', 'lb');
  }
  if (cache) add('cache', 'cache');
  if (db) add('db', 'db');
  if (cache && db) link('cache', 'db');
  for (let i = 0; i < servers; i++) {
    add(`s${i}`, kind);
    link(lb ? 'lb' : 'client', `s${i}`);
    if (cache) link(`s${i}`, 'cache');
    else if (db) link(`s${i}`, 'db');
  }
  return graph;
}

const play = (level: number, design: Design) => new SimulationEngine(build(design), LEVELS[level - 1]).run();

describe('components', () => {
  it('cache forwards read misses and every write', () => {
    const cache = createComponent('c', 'cache');
    const db = [{ id: 'db', type: 'db' as const, down: false, weight: 1 }];
    expect(cache.route('read', db, false).to[0][1]).toBeCloseTo(0.2);
    expect(cache.route('write', db, false).to[0][1]).toBe(1);
  });
});

describe('engine', () => {
  it('serves level 1 with the expected latency', () => {
    const { verdict } = play(1, { servers: 1 });
    expect(verdict.successRate).toBeCloseTo(1);
    expect(verdict.avgLatencyMs).toBeCloseTo(88);
  });

  it('fails every request without a database', () => {
    expect(play(1, { servers: 1, db: false }).verdict.successRate).toBe(0);
  });

  it('crashes an overloaded server after 3 ticks and brings it back after 5', () => {
    const { results } = play(2, { servers: 1 });
    const status = results.map((r) => r.nodes.find((n) => n.id === 's0')!.status);
    expect(status.slice(0, 9)).toEqual([
      'overloaded', 'overloaded', 'overloaded',
      'down', 'down', 'down', 'down', 'down',
      'overloaded',
    ]);
  });

  it('gives the same result when run twice', () => {
    const engine = new SimulationEngine(build({ servers: 1 }), LEVELS[1]);
    expect(engine.run()).toEqual(engine.run());
  });

  it('rejects a graph with a forbidden connection', () => {
    const graph = build({ servers: 1 });
    graph.edges.push({ from: 'db', to: 's0' });
    expect(() => new SimulationEngine(graph, LEVELS[0])).toThrow('Invalid connection');
  });
});

describe('levels', () => {
  it.each<[number, string, Design]>([
    [1, 'server + db', { servers: 1 }],
    [2, 'big server', { servers: 1, kind: 'bigServer' }],
    [3, 'lb + 3 servers', { servers: 3, lb: true }],
    [4, 'lb + 6 servers + cache', { servers: 6, lb: true, cache: true }],
  ])('level %i is won with %s', (level, _name, design) => {
    expect(play(level, design).verdict.won).toBe(true);
  });

  it.each<[number, string, Design]>([
    [1, 'no database', { servers: 1, db: false }],
    [2, 'one small server', { servers: 1 }],
    [3, 'only 2 servers', { servers: 2, lb: true }],
    [3, 'one big server', { servers: 1, kind: 'bigServer' }],
    [4, 'no cache', { servers: 6, lb: true }],
    [4, 'too few servers', { servers: 4, lb: true, cache: true }],
    [1, 'an over-budget design', { servers: 1, kind: 'bigServer' }],
  ])('level %i is lost with %s', (level, _name, design) => {
    expect(play(level, design).verdict.won).toBe(false);
  });
});

describe('rules', () => {
  const graph = build({ servers: 1 });

  it('allows only the listed connections', () => {
    expect(canConnect(graph, 'client', 's0')).toBe(false); // already connected
    expect(canConnect(graph, 's0', 'db')).toBe(false); // already connected
    expect(canConnect(graph, 'db', 's0')).toBe(false);
  });

  it('allows one database and only unlocked parts', () => {
    expect(canAdd(graph, LEVELS[0], 'db')).toBe(false);
    expect(canAdd(graph, LEVELS[0], 'server')).toBe(true);
    expect(canAdd(graph, LEVELS[0], 'cache')).toBe(false);
  });
});
