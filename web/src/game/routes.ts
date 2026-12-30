import { AVENUES, CITY_W, RING, ROAD_W, STREETS, TAXI } from '@la-ofi/core';

/** Recorridos de los autos, en tiles de la ciudad. Se maneja por la derecha. */
export interface Route { points: { x: number; y: number }[]; at: number[]; length: number }
/** Del medio de la calle al medio del carril, y del centro de la rotonda al carril. */
const OFF = 1.25, R = 4.2, IN = Math.asin(OFF / R);
const [A, B] = AVENUES.map((y) => y + ROAD_W / 2), [S, V] = STREETS.map((s) => s.x + ROAD_W / 2);
/** La rotonda se recorre siempre para el mismo lado. */
const arc = (from: number, to: number) => Array.from({ length: 13 }, (_, i) => { const a = from + ((to - from) * i) / 12; return [RING.x + Math.cos(a) * R, RING.y + Math.sin(a) * R] as [number, number]; });
const route = (...ps: [number, number][]): Route => {
  const points = ps.map(([x, y]) => ({ x, y })), at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return { points, at, length: at[at.length - 1] };
};
const P = Math.PI, W = 0, E = CITY_W, N = 0; // Entran y salen por el borde del cuadrado.
export const ROUTES: Route[] = [
  route([W, A + OFF], [E, A + OFF]), route([E, A - OFF], [W, A - OFF]),
  route([W, B + OFF], ...arc(P - IN, IN), [E, B + OFF]), route([E, B - OFF], ...arc(-IN, IN - P), [W, B - OFF]),
  // Las calles terminan en la segunda avenida: el que baja dobla, y el que sube viene de ahí
  route([S - OFF, N], ...arc(-P / 2 - IN, IN - 2 * P), [E, B + OFF]), route([E, B - OFF], ...arc(-IN, IN - P / 2), [S + OFF, N]),
  route([V - OFF, N], [V - OFF, B - OFF], ...arc(-IN, IN - P), [W, B - OFF]), route([W, B + OFF], ...arc(P - IN, IN), [V + OFF, B + OFF], [V + OFF, N]),
];
/** El remis de la oficina: sale de la parada hacia afuera del mapa, y llega bajando por la primera calle. */
export const STAND = { x: TAXI.x + 2.5, y: TAXI.y + 1 };
export const LEAVE = route([STAND.x, STAND.y], [STAND.x - 3, A - OFF], [W, A - OFF]), COME = route([S - OFF, N], [S - OFF, A - OFF], [STAND.x + 4.5, A - OFF], [STAND.x + 1.5, STAND.y], [STAND.x, STAND.y]);
export function along(r: Route, s: number) {
  let i = 1; while (i < r.at.length - 1 && r.at[i] < s) i++;
  const a = r.points[i - 1], b = r.points[i], n = r.at[i] - r.at[i - 1], k = (s - r.at[i - 1]) / n;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: (b.x - a.x) / n, dy: (b.y - a.y) / n };
}
