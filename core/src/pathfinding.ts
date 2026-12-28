import { floorAt, portalFrom } from './office';
import type { Tile } from './types';

/** A* en 4 direcciones, con el ascensor entre pisos. Origen y destino siempre se aceptan (por ejemplo, una silla). */
export function findPath(walk: boolean[][], from: Tile, to: Tile): Tile[] | null {
  const h = walk.length, w = walk[0].length;
  const key = (x: number, y: number) => y * w + x;
  const goal = key(to.x, to.y), start = key(from.x, from.y);
  if (start === goal) return [from];
  const g = new Map<number, number>([[start, 0]]);
  const came = new Map<number, number>();
  const open: { k: number; f: number }[] = [{ k: start, f: 0 }];
  const closed = new Set<number>();
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const { k } = open.splice(bi, 1)[0];
    if (k === goal) {
      const path: Tile[] = [];
      for (let c: number | undefined = k; c !== undefined; c = came.get(c)) path.push({ x: c % w, y: Math.floor(c / w) });
      return path.reverse();
    }
    if (closed.has(k)) continue;
    closed.add(k);
    const x = k % w, y = Math.floor(k / w), prev = came.get(k);
    const next = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    const portal = portalFrom(x, y);
    if (portal) next.push([portal.x, portal.y]);
    for (const [nx, ny] of next) {
      const nk = key(nx, ny);
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || closed.has(nk)) continue;
      if (!walk[ny][nx] && nk !== goal) continue;
      // Un pequeño costo por girar da recorridos más naturales.
      const turn = prev !== undefined && k - prev !== nk - k ? 0.3 : 0;
      const cost = g.get(k)! + 1 + turn;
      if (cost < (g.get(nk) ?? Infinity)) {
        g.set(nk, cost); came.set(nk, k);
        open.push({ k: nk, f: cost + (floorAt(nx) === floorAt(to.x) ? Math.abs(nx - to.x) + Math.abs(ny - to.y) : 0) });
      }
    }
  }
  return null;
}
