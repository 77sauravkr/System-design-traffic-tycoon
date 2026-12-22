/** Asks the player's Balancer where 1000 requests go, and turns that into a share per server. */
export function weightsFromCode(code: string, servers: { id: string; capacity: number }[]): Record<string, number> {
  const Balancer = new Function(`"use strict";\n${code}\nreturn Balancer;`)();
  const balancer = new Balancer(servers.map((s) => ({ ...s })));
  const weights: Record<string, number> = Object.fromEntries(servers.map((s) => [s.id, 0]));
  for (let i = 0; i < 1000; i++) {
    const id = balancer.next()?.id;
    if (!(id in weights)) throw new Error('next() did not return a server');
    weights[id] += 1 / 1000;
  }
  return weights;
}
