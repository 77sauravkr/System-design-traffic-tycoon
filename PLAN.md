# Traffic Tycoon — PLAN

A browser game that teaches system design. The player drags components together, runs traffic, the system breaks, and the player fixes it.

## 1. Scope (v1)

**In:** 4 levels, 5 components (Client, Server, Load Balancer, Cache, Database), drag and drop, live metrics, a short lesson after each level, progress in localStorage.

**Out:** backend, login, leaderboard, CDN, queue, sharding, undo/redo, mobile layout. Later phases.

**v1 is done when:** all four levels can be won by playing in the browser, and `npm test` and `npm run build` pass.

## 2. HLD

```
┌──────────── Browser ─────────────────────────────┐
│ UI (React + React Flow)                          │
│   Palette │ Canvas │ Metrics │ Lesson card       │
│        │ graph                ▲ snapshot         │
│        ▼                      │                  │
│ Engine (pure TypeScript, no React)               │
│        ▲                                         │
│ Levels (data)            Progress (localStorage) │
└──────────────────────────────────────────────────┘
```

| Decision | Why | Rejected |
|---|---|---|
| Vite + React + TypeScript, Vitest | Simple, fast | Next.js: no server needed |
| `@xyflow/react` (React Flow) | Drag, connect and zoom ready-made | Raw canvas: a lot of extra work |
| Engine separate from UI | Testable without a browser | Logic inside components |
| Calculate **rates** (requests/sec) per tick, not single requests | Deterministic, fast, easy to test | Per-request simulation |
| Dots are only animation | Metrics come from the engine | Counting dots |

## 3. LLD

### 3.1 Folders

```
traffic-tycoon/
  src/
    engine/
      types.ts          Graph, NodeSpec, Flow, TickResult
      specs.ts          numbers for each component
      components.ts     SimComponent + subclasses
      engine.ts         SimulationEngine
      rules.ts          canConnect(), judge()
      engine.test.ts
    levels/levels.ts    4 levels
    ui/                 Canvas, Palette, MetricsBar, LessonCard, LevelSelect
    store/progress.ts
    App.tsx
```

### 3.2 Components (`specs.ts`)

| Type | Capacity (rps) | Base latency (ms) | Cost | Can connect to |
|---|---|---|---|---|
| client | – | 0 | 0 | 1 server or 1 lb |
| server | 100 | 20 | 20 | 1 cache or 1 db |
| bigServer | 250 | 20 | 70 | 1 cache or 1 db |
| lb | 1000 | 2 | 15 | many server / bigServer |
| cache | 1000 | 2 | 30 | 1 db |
| db | 300 | 40 | 50 | nothing |

These connection rules make cycles impossible, so no cycle check is needed.

### 3.3 Classes

```ts
type Flow = { read: number; write: number };   // requests/sec

abstract class SimComponent {
  constructor(readonly id: string, readonly spec: NodeSpec) {}
  overloadTicks = 0;
  downFor = 0;                                 // >0 means crashed
  process(input: Flow): { served: Flow; forwarded: Flow };
  latency(util: number): number;
  protected abstract forward(served: Flow): Flow;
}
```

| Class | `forward()` |
|---|---|
| `Server` | forwards everything (bigServer is the same class with another spec) |
| `LoadBalancer` | forwards everything; the engine splits it equally among live children |
| `Cache` | `read × (1 − 0.8)` + all `write` |
| `Database` | nothing |

`SimulationEngine`: `constructor(graph, level)`, `tick(): TickResult`, `reset()`.

LLD patterns that show up here: polymorphism (`forward`), factory (`createComponent(type)`), and in v2 a Strategy for the LB (RoundRobin, LeastConnections, ConsistentHash). v1 only splits equally, so no interface yet.

### 3.4 What happens in one tick

1. Apply level events (such as killing a server).
2. **Forward pass** (client → db): each node's input is the sum of its incoming flows.
   - `total = read + write`, `util = total / capacity`
   - `served = min(total, capacity)`, the rest is dropped (read/write ratio stays the same)
3. **Backward pass** (db → client):
   - `latency = base / (1 − min(util, 0.95))`
   - `f` = forwarded / served (0 for db)
   - `success(node) = (served/total) × (1 − f + f × success(child))`
   - `pathLatency(node) = latency + f × pathLatency(child)`
   - For an LB the child value is the traffic-weighted average of its live children.
   - A node that needs a child (client, server, lb, cache) and has none gets `success = 0`.
   - When `total = 0`, `success = 1`.
4. **Crash rule:** `util > 1` for 3 ticks in a row → the node is down for 5 ticks (capacity 0), then returns. An LB drops dead children at once (health check).

`TickResult`: `{ offered, succeeded, avgLatencyMs, nodes: { id, util, status }[] }`
`status`: `healthy` (util ≤ 0.7), `hot` (≤ 1), `overloaded` (> 1), `down`.

### 3.5 Win rules (`judge`)

A run is 60 ticks. In the UI 1 tick = 200 ms.

- success = total succeeded / total offered ≥ 99%
- latency (average weighted by succeeded requests) ≤ the level's limit
- build cost ≤ budget

### 3.6 Levels

Traffic is 90% read, 10% write. At most 1 `db` per level.

| # | Name | rps | Budget | Latency limit | Unlocked | One correct answer (cost) | Lesson |
|---|---|---|---|---|---|---|---|
| 1 | First user | 50 | 80 | 150 ms | server, db | server + db (70) | client–server, database |
| 2 | Server crash | 120 | 130 | 150 ms | + bigServer | bigServer + db (120) | vertical scaling |
| 3 | What if one dies? | 180 | 130 | 250 ms | + lb | lb + 3 server + db (125) | horizontal scaling, redundancy |
| 4 | Database struggling | 400 | 250 | 150 ms | + cache | lb + 6 server + cache + db (215) | caching |

Level 3 event: at tick 30 the first connected server stays down until the run ends.

## 4. Build steps

Move on only after the check for a step passes.

| # | Work | Check |
|---|---|---|
| 1 | Vite react-ts app in `traffic-tycoon/`, add `@xyflow/react` and `vitest`, a `test` script | `npm run build` pass |
| 2 | `types.ts`, `specs.ts`, `components.ts` (3.2, 3.3) | test: cache takes 360 read + 40 write and forwards 72 read + 40 write |
| 3 | `engine.ts` (3.4) | tests: level 1 answer → success 1.0, latency 88 ms; without db → success 0; 120 rps on one server → down after tick 3 |
| 4 | `rules.ts`, `levels.ts` (3.5, 3.6) | test: all four correct answers win; lb + 2 server + db loses level 3; level 4 loses without a cache |
| 5 | Canvas + Palette: drag, connect, delete; `canConnect` blocks wrong wires; budget shows | the level 1 graph can be built in the browser |
| 6 | Run/Reset, MetricsBar, node colour from status, moving dots on edges | in level 2 one server turns red and shows down |
| 7 | Win/lose screen, LessonCard, LevelSelect, progress save | the unlocked level survives a refresh |
| 8 | README: how to run + the concept of each level | play all four levels by hand |

Steps 2–4 are the core of the game; write tests first here. Steps 5–8 are plain UI work and can go to a model like Gemini Flash.

## 5. Where the model differs from the real world

Say this plainly in lesson cards:

- In cache-aside the app reads the DB itself; here a miss goes through the cache to the DB.
- The latency formula is a rough queueing estimate, not a percentile (p99).
- LBs and DBs fail in real life too; v1 has no redundancy for them.
- Cost is in "coins", not a real cloud bill.

## 6. Later (v2+)

Levels 5–11: CDN, DB replication, sharding (consistent hashing), queue + workers, rate limiter, circuit breaker, multi-region (CAP). Then a backend (login, leaderboard, design sharing) and boss levels (URL shortener, chat, feed).
