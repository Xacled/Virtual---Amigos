import { roadCost } from './city';
import { NEW, newRoadCost } from './nueva';
import { floorAt, portalFrom } from './office';
import type { Tile } from './types';

/** El más barato siempre arriba: con una ciudad grande, buscarlo a mano en la lista era lo más lento. */
class Heap {
  private a: { k: number; f: number }[] = [];
  get size() { return this.a.length; }
  push(v: { k: number; f: number }) { const a = this.a; let i = a.length; a.push(v); while (i) { const up = (i - 1) >> 1; if (a[up].f <= v.f) break; a[i] = a[up]; i = up; } a[i] = v; }
  pop() {
    const a = this.a, top = a[0], v = a.pop()!; if (!a.length) return top;
    let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= v.f) break; a[i] = a[c]; i = c; }
    a[i] = v; return top;
  }
}

/** A* en 4 direcciones, con el ascensor entre pisos. Origen y destino siempre se aceptan (por ejemplo, una silla). */
export function findPath(walk: boolean[][], from: Tile, to: Tile): Tile[] | null {
  const h = walk.length, w = walk[0].length;
  const key = (x: number, y: number) => y * w + x;
  const goal = key(to.x, to.y), start = key(from.x, from.y);
  if (start === goal) return [from];
  const g = new Map<number, number>([[start, 0]]);
  const came = new Map<number, number>();
  const open = new Heap(); open.push({ k: start, f: 0 });
  const closed = new Set<number>();
  while (open.size) {
    const { k } = open.pop();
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
      const cost = g.get(k)! + 1 + turn + (nx < NEW - 50 ? roadCost(nx, ny) : nx < NEW + 150 ? newRoadCost(nx, ny) : 0);
      if (cost < (g.get(nk) ?? Infinity)) {
        g.set(nk, cost); came.set(nk, k);
        open.push({ k: nk, f: cost + (floorAt(nx) === floorAt(to.x) ? Math.abs(nx - to.x) + Math.abs(ny - to.y) : 0) });
      }
    }
  }
  return null;
}
