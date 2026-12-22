import { useEffect, useState } from 'react';
import { SimulationEngine, type Strategy } from '../engine/engine';
import type { Verdict } from '../engine/rules';
import type { Graph, Level, TickResult } from '../engine/types';

const TICK_MS = 200;

interface Run {
  signature: string;
  results: TickResult[];
  verdict: Verdict;
}

/** The whole run is computed at once and then played back one tick at a time. */
export function useSimulation(graph: Graph, level: Level, strategy: Strategy, onWin: () => void) {
  const [run, setRun] = useState<Run | null>(null);
  const [tick, setTick] = useState(0);

  // Changing parts, wires or the algorithm makes an old run stale; moving a box does not.
  const sign = (s: Strategy) => JSON.stringify([graph, s]);
  const signature = sign(strategy);
  const current = run?.signature === signature ? run : null;
  const playing = current !== null && tick < current.results.length - 1;
  const finished = current !== null && !playing;
  const won = finished && current.verdict.won;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setTick((t) => t + 1), TICK_MS);
    return () => clearTimeout(timer);
  }, [playing, tick]);

  useEffect(() => {
    if (won) onWin();
  }, [won, onWin]);

  return {
    playing,
    tick: current ? tick : 0,
    frame: current?.results[tick] ?? null,
    soFar: current ? current.results.slice(0, tick + 1) : [],
    verdict: finished ? current.verdict : null,
    start(using: Strategy) {
      setTick(0);
      setRun({ signature: sign(using), ...new SimulationEngine(graph, level, using).run() });
    },
    stop() {
      setRun(null);
      setTick(0);
    },
    skip() {
      if (current) setTick(current.results.length - 1);
    },
  };
}
