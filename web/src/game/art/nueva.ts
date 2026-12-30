import { NEW, NEW_AVENUES, NEW_CARS, NEW_H, NEW_HOMES, NEW_PARK, NEW_POND, NEW_RING, NEW_ROAD, NEW_STREET, NEW_W, NEW_ZEBRAS, inPond, onNewRoad } from '@la-ofi/core';
import { iso, shift, siteOf } from '../iso';
import { Px, seeded } from './pixels';
import { type Plant, tree } from './world';

const G = siteOf(4).ground, rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16); };
const [road, road2, curb, line, zebra, walk, walk2, joint, grass, grassA, grassB, lawn, lawn2, tileA, tileB, tileC, ring, white, water, water2, shore, asphalt, flowerA, flowerB, dirt] =
  ['#4b4a5e', '#535267', '#cfc6b4', '#f5bf45', '#e6ddcb', '#b9b0b4', '#c6bdbf', '#9f96a0', '#6fae55', '#80c060', '#5b9a4c', '#74b85a', '#84c668', '#e3cfa8', '#d6bf97', '#c4a987', '#a4654f', '#f6ead0', '#4a9bd0', '#6fb4e0', '#d8c69a', '#5d5b6c', '#ee8fb0', '#f5bf45', '#c9a878'].map(rgb);
const inside = (r: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const paved = (x: number, y: number) => NEW_AVENUES.some((a) => y >= a - 2 && y < a + NEW_ROAD + 2) || (x >= NEW_STREET - 2 && x < NEW_STREET + NEW_ROAD + 2);
/** Puertas de las casas: de cada una sale un caminito. */
const DOORS: [x: number, from: number, to: number][] = [[4, 26, 29], [11, 26, 29], [21, 26, 29], [5, 34, 34.2], [10, 34, 34.2]];

/** Color del suelo en un punto del plano, en píxeles de piso. Los mismos colores que la otra ciudad. */
function color(u: number, v: number): number {
  const n = (Math.imul(u, 73856093) ^ Math.imul(v, 19349663)) >>> 0, speck = n % 97, x = (u + 0.5) / 16, y = (v + 0.5) / 16, e = 0.13;
  const garden = () => (n % 211 < 6 ? [flowerA, flowerB, white][n % 3] : speck < 12 ? lawn2 : lawn), tiles = () => (u % 8 === 0 || v % 8 === 0 ? tileC : ((u >> 3) + (v >> 3)) & 1 ? tileA : tileB);
  if (onNewRoad(x, y)) {
    if (!onNewRoad(x - e, y) || !onNewRoad(x + e, y) || !onNewRoad(x, y - e) || !onNewRoad(x, y + e)) return curb;
    for (const z of NEW_ZEBRAS) if (inside(z, x, y)) return ((z.down ? v - z.y * 16 : u - z.x * 16) + 2) % 11 < 6 ? zebra : road;
    const a = NEW_AVENUES.find((q) => y >= q && y < q + NEW_ROAD), s = x >= NEW_STREET && x < NEW_STREET + NEW_ROAD, mid = NEW_ROAD / 2;
    if (a !== undefined && !s && Math.abs(y - a - mid) < 0.07 && ((u % 48) + 48) % 48 < 28) return line;
    if (s && a === undefined && Math.abs(x - NEW_STREET - mid) < 0.07 && ((v % 48) + 48) % 48 < 28) return line;
    return speck < 5 ? road2 : road;
  }
  if (paved(x, y)) return u % 16 === 0 || v % 16 === 0 ? joint : ((u >> 4) + (v >> 4)) & 1 ? walk : walk2;
  if (y > 5 && y < 12 && x > 0.5 && x < NEW_W - 0.5) return tiles();
  if (inside(NEW_CARS, x, y)) { const k = u - NEW_CARS.x * 16; return v < NEW_CARS.y * 16 + 2 ? curb : k % 64 < 2 ? white : speck < 5 ? road2 : asphalt; }
  if (inside(NEW_HOMES, x, y)) return (y > 26.6 && y < 28.4 && x > 1.5 && x < 27) || DOORS.some(([a, b, c]) => Math.abs(x - a) < 0.6 && y > b && y < c) ? (u % 12 === 0 || v % 12 === 0 ? tileC : speck < 8 ? tileB : tileA) : garden();
  if (inside(NEW_PARK, x, y)) {
    if (inPond(x, y)) return (u * 2 + v * 5) % 83 < 4 ? water2 : inPond(x, y, -0.35) ? water : water2;
    if (inPond(x, y, 0.35)) return shore;
    const d = Math.hypot(x - NEW_RING.x, y - NEW_RING.y); if (d < NEW_RING.r) return d > NEW_RING.r - 0.3 ? ring : tiles();
    if ((Math.abs(x - NEW_RING.x) < 0.8 && y > NEW_RING.y) || (Math.abs(y - NEW_RING.y) < 0.7 && x < NEW_POND.x - 7)) return tiles();
    return Math.hypot(x - 43, y - 23) < 2 ? (speck < 20 ? tileB : dirt) : garden();
  }
  if (y > 43 && y < 47 && x > 36 && x < 62) return Math.abs(x - 47.5) < 1 && y < 46 ? tiles() : garden();
  return speck < 5 ? grassA : speck < 10 ? grassB : grass;
}
export function paintNew(): { ground: HTMLCanvasElement; plants: Plant[] } {
  const p = new Px(G.w, G.h), im = p.ctx.createImageData(G.w, G.h), buf = new Uint32Array(im.data.buffer), plants: Plant[] = [], rnd = seeded(8), trees: [number, number][] = [];
  for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) { const a = i + G.x + 0.5, b = (j + G.y + 0.5) * 2; buf[j * G.w + i] = color(Math.floor((a + b) / 2), Math.floor((b - a) / 2)); }
  p.ctx.putImageData(im, 0, 0);
  // Bosque alrededor, donde no tapa nada
  for (let k = 0; k < 3000; k++) {
    const x = -46 + rnd() * 156, y = -28 + rnd() * 122;
    if ((x < -1 || x > NEW_W + 2.5 || y > NEW_H + 2.5 || y < 3) && ![-3, -1, 0, 2].some((m) => onNewRoad(x + m, y) || onNewRoad(x, y + m) || onNewRoad(x + m, y + m))) { const o = iso(NEW + x, y); trees.push([Math.round(o.x) - shift(4) - G.x, Math.round(o.y) - G.y]); }
  }
  trees.filter(([x, y], i) => !trees.some(([a, b], j) => j < i && Math.hypot(a - x, (b - y) * 2) < 25)).forEach(([x, y], i) => plants.push(tree(p, x, y, i)));
  return { ground: p.canvas, plants };
}
/** Cartel de un local, inclinado como el frente del edificio. Tres puntos por píxel del mapa, como los muebles. */
export function shopSign(text: string, color: string): HTMLCanvasElement {
  const flat = document.createElement('canvas'), f = flat.getContext('2d')!, font = "33px 'La Ofi Numeros', 'Jersey 15', monospace"; f.font = font;
  const w = (Math.ceil(f.measureText(text).width) + 25) & ~1, h = 39; flat.width = w; flat.height = h;
  const r = (x: number, y: number, a: number, b: number, c: string) => { f.fillStyle = c; f.fillRect(x, y, a, b); };
  r(0, 0, w, h, '#1c1b2e'); r(3, 3, w - 6, h - 6, '#f6ead0'); r(6, 6, w - 12, h - 12, color); f.font = font; f.fillStyle = '#fff6e0'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText(text, w / 2, h / 2 + 1);
  const out = document.createElement('canvas'), g = out.getContext('2d')!; out.width = w; out.height = h + w / 2; for (let x = 0; x < w; x++) g.drawImage(flat, x, 0, 1, h, x, x >> 1, 1, h); return out;
}
