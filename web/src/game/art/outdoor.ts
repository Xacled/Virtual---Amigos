import { C } from './palette';
import { Iso, shade } from './isopx';
import { Px } from './pixels';
import { drawText, textWidth } from './font';

/** Muebles de la ciudad. Los de `POLES` son redondos y se dibujan de frente; los de `BUILT` tienen volumen. */
interface Pole { w: number; h: number; tiles?: number; frames?: number; draw: (p: Px, f: number) => void }
interface Built { w: number; d?: number; h: number; frames?: number; draw: (g: Iso, f: number) => void }

export const POLES: Record<string, Pole> = {
  shade: { w: 38, h: 46, draw: (p) => {
    p.r(18, 8, 2, 37, C.bone).r(19, 8, 1, 37, C.silver);
    const rows = [[14, 0, 10, 2], [8, 2, 22, 3], [4, 5, 30, 4], [1, 9, 36, 4]];
    for (const [x, y, w, h] of rows) for (let i = 0; i < w; i++) p.r(x + i, y, 1, h, Math.floor(((i - w / 2) / w) * 6 + 30) % 2 ? C.sky : C.white);
    p.r(1, 13, 36, 1, C.blue).r(18, -1, 2, 2, C.gold);
  } },
  parada: { w: 30, h: 44, draw: (p) => { p.r(14, 12, 2, 31, C.coal).r(12, 41, 6, 2, C.ink).r(0, 0, 30, 14, C.ink).r(1, 1, 28, 12, C.gold); drawText(p, 'REMIS', 15 - Math.floor(textWidth('REMIS') / 2), 4, C.ink); } },
  flag: { w: 14, h: 24, frames: 2, draw: (p, f) => { p.r(3, 0, 2, 23, C.white).r(5, 1 + f, 8, 5, C.coral).r(5, 1, 4, 5, C.coral).r(5, 5, 4, 1, C.red); } },
  statue: { w: 18, h: 44, draw: (p) => {
    p.r(1, 28, 16, 15, C.grey).r(1, 28, 16, 2, C.silver).r(0, 40, 18, 3, C.slate).r(5, 33, 8, 4, C.gold);
    p.r(6, 20, 3, 8, C.silver).r(10, 20, 3, 8, C.silver).r(5, 11, 9, 10, C.silver).blob(5, 2, 9, 9, C.silver).r(7, 5, 1, 2, C.slate).r(11, 5, 1, 2, C.slate).r(13, 3, 2, 10, C.silver).r(13, 0, 2, 3, C.silver).r(3, 12, 2, 7, C.grey).r(12, 13, 2, 7, C.grey);
  } },
  bush: { w: 18, h: 14, draw: (p) => { p.blob(0, 3, 18, 10, C.green).blob(4, 0, 11, 8, C.green).r(5, 1, 5, 1, C.leaf).r(2, 5, 4, 1, C.leaf).r(1, 11, 16, 2, C.pine).d(C.pink, 5, 4, 12, 6, 8, 8).d(C.cream, 14, 9, 3, 8); } },
  sandcastle: { w: 24, h: 18, draw: (p) => { p.r(2, 9, 20, 8, C.sand).r(2, 14, 20, 3, C.tan).r(3, 4, 5, 8, C.sand).r(16, 4, 5, 8, C.sand).r(9, 1, 6, 10, C.sand).d(C.sand, 3, 3, 5, 3, 7, 3, 16, 3, 18, 3, 20, 3).r(11, 12, 3, 5, C.wood).r(12, -1, 1, 2, C.brown).r(7, 6, 1, 8, C.tan).r(20, 6, 1, 8, C.tan).r(14, 3, 1, 8, C.tan).r(13, -1, 3, 1, C.coral); } },
  surf: { w: 28, h: 42, tiles: 2, draw: (p) => { for (const [x, a, b, h] of [[1, C.coral, C.cream, 0], [10, C.sky, C.white, 3], [19, C.gold, C.red, 1]] as const) p.blob(x, h + 2, 8, 38 - h, a).blob(x + 1, h, 6, 6, a).r(x + 4, h + 1, 1, 36 - h, b).r(x, 14, 8, 2, b); } },
  buoy: { w: 16, h: 30, draw: (p) => { p.r(6, 10, 3, 19, C.wood).blob(1, 1, 14, 14, C.coral).r(6, 1, 4, 3, C.white).r(6, 12, 4, 3, C.white).r(1, 6, 3, 4, C.white).r(12, 6, 3, 4, C.white).clear(6, 6, 4, 4).r(6, 6, 4, 4, C.wood); } },
  neonPalm: { w: 20, h: 38, frames: 2, draw: (p, f) => { const a = f ? C.pink : C.lilac, b = f ? C.lime : C.leaf; p.r(4, 33, 12, 4, C.coal).r(9, 14, 2, 20, a).r(3, 8, 6, 2, b).r(11, 8, 6, 2, b).r(1, 10, 3, 2, b).r(16, 10, 3, 2, b).r(5, 4, 5, 2, b).r(10, 4, 5, 2, b).r(3, 5, 2, 2, b).r(15, 5, 2, 2, b).r(8, 6, 4, 9, b); } },
};

const plank = (g: Iso, w: number, y: number, z: number, d = 2) => g.box(1, y, z, w - 2, d, 2, C.wood);
const stripes = (g: Iso, x: number, y: number, z: number, w: number, d: number, a: string, b: string) => { for (let i = 0; i < w; i += 3) g.top(x + i, y, z, Math.min(3, w - i), d, (i / 3) % 2 ? b : a); };
const reposera = (a: string): Built => ({ w: 16, h: 24, draw: (g) => {
  for (const [x, y] of [[2, 4], [12, 4], [2, 13], [12, 13]]) g.box(x, y, 0, 2, 2, 5, C.wood);
  g.box(2, 4, 5, 12, 11, 1, C.white); stripes(g, 2, 4, 6, 12, 11, a, C.white);
  const back = new Px(12, 15); for (let i = 0; i < 12; i += 3) back.r(i, 0, 3, 15, (i / 3) % 2 ? C.white : a); back.r(0, 0, 12, 1, C.wood).r(2, 2, 8, 4, C.cream);
  g.box(2, 2, 5, 12, 2, 15, { top: C.wood, south: back.canvas, east: shade(a, 0.75) });
} });
const lona = (a: string, b: string): Built => ({ w: 16, d: 32, h: 4, draw: (g) => { g.box(2, 2, 0, 12, 28, 1, { top: a, south: shade(a, 0.75), east: shade(a, 0.6) }); for (let y = 5; y < 28; y += 6) g.top(2, y, 1, 12, 2, b); } });
const bin = (g: Iso, x: number, y: number, z: number, c: string) => g.box(x, y, z, 3, 3, 5, c);
/** Puesto abierto de dos filas: atrás se para quien atiende y adelante va el mostrador. */
const cart = (roof: [string, string], body: string, sign: string): Built => ({ w: 32, d: 32, h: 62, draw: (g) => {
  const f = new Px(30, 12); f.r(0, 0, 30, 12, body).r(0, 0, 30, 2, C.cream).r(5, 4, 20, 5, C.ink).r(7, 5, 16, 3, sign).r(0, 10, 30, 2, shade(body, 0.75));
  g.box(29, 3, 0, 2, 2, 49, C.slate);
  g.box(4, 17, 0, 5, 9, 4, C.ink).box(23, 17, 0, 5, 9, 4, C.ink).box(1, 17, 3, 30, 10, 11, { top: C.silver, south: f.canvas, east: shade(body, 0.7) });
  for (const [x, c] of [[19, C.red], [23, C.gold], [27, C.leaf]] as const) bin(g, x, 21, 14, c);
  g.box(3, 21, 14, 7, 4, 2, C.wood).box(3, 22, 16, 7, 2, 2, C.coral);
  g.box(0, 27, 0, 2, 2, 49, C.slate);
  for (let i = 0; i < 8; i++) g.box(i * 4, 1, 49, 4, 28, 4, roof[i % 2]);
} });

export const BUILT: Record<string, Built> = {
  banco: { w: 32, h: 22, draw: (g) => { for (const x of [4, 25]) g.box(x, 5, 0, 3, 9, 6, C.coal).box(x, 3, 0, 3, 2, 17, C.coal); plank(g, 32, 3, 10); plank(g, 32, 3, 14); for (const y of [5, 8, 11]) plank(g, 32, y, 6, 2); } },
  bancoUp: { w: 32, h: 22, draw: (g) => { for (const x of [4, 25]) g.box(x, 2, 0, 3, 9, 6, C.coal); for (const y of [2, 5, 8]) plank(g, 32, y, 6, 2); } },
  bancoUpBack: { w: 32, h: 22, draw: (g) => { for (const x of [4, 25]) g.box(x, 12, 0, 3, 2, 13, C.coal); plank(g, 32, 12, 7); plank(g, 32, 12, 11); } },
  grada: { w: 80, d: 32, h: 24, draw: (g) => {
    g.box(0, 1, 0, 80, 14, 15, { top: C.tan, south: C.slate, east: C.coal }).box(0, 15, 0, 80, 16, 7, { top: C.tan, south: C.grey, east: C.slate });
    for (const y of [3, 8]) g.top(0, y, 15, 80, 4, C.sand); for (const y of [17, 23]) g.top(0, y, 7, 80, 5, C.sand);
    for (let i = 0; i < 5; i++) g.top(i * 16, 1, 15, 1, 14, C.brown).top(i * 16, 15, 7, 1, 16, C.brown);
  } },
  manta: { w: 32, h: 12, draw: (g) => { g.box(0, 0, 0, 32, 16, 1, C.red); for (let x = 0; x < 32; x += 4) for (let y = (x / 4) % 2 ? 4 : 0; y < 16; y += 8) g.top(x, y, 1, 4, 4, C.white); g.box(13, 1, 1, 7, 5, 5, C.wood).top(14, 2, 6, 5, 3, C.gold); } },
  picnic: { w: 48, h: 20, draw: (g) => {
    for (const x of [6, 38]) g.box(x, 1, 0, 3, 13, 11, C.brown); g.box(1, 0, 11, 46, 8, 2, { top: C.tan, south: C.wood, east: C.brown }).top(1, 2, 13, 46, 1, C.wood).top(1, 5, 13, 46, 1, C.wood).box(2, 11, 5, 44, 4, 2, { top: C.tan, south: C.wood, east: C.brown });
    g.box(8, 2, 13, 6, 5, 1, C.white).box(9, 3, 14, 3, 3, 2, C.coral).box(22, 2, 13, 3, 3, 6, C.sky).box(33, 2, 13, 7, 4, 2, C.leaf);
  } },
  reposeraA: reposera(C.coral), reposeraB: reposera(C.sky), lonaA: lona(C.gold, C.coral), lonaB: lona(C.sky, C.white),
  voley: { w: 80, h: 34, draw: (g) => { const n = new Px(74, 13); for (let x = 0; x < 74; x += 4) n.r(x, 0, 1, 13, 'rgba(255,250,240,.75)'); for (let y = 0; y < 13; y += 4) n.r(0, y, 74, 1, 'rgba(255,250,240,.75)'); n.r(0, 0, 74, 2, C.white).r(0, 12, 74, 1, C.white); g.box(1, 7, 0, 2, 2, 30, C.red).south(3, 8, 15, 74, 13, n.canvas).box(77, 7, 0, 2, 2, 30, C.red); } },
  lifeguard: { w: 16, h: 48, draw: (g) => { for (const [x, y] of [[1, 1], [13, 1], [1, 13], [13, 13]]) g.box(x, y, 0, 2, 2, 24, C.bone); for (const z of [6, 12, 18]) g.box(3, 13, z, 10, 1, 2, C.wood); g.box(0, 0, 24, 16, 16, 2, C.red).box(2, 2, 26, 12, 3, 13, { top: C.white, south: C.coral, east: C.red }).box(2, 5, 26, 12, 8, 4, C.white); } },
  beachBar: { w: 64, d: 32, h: 64, draw: (g) => {
    const f = new Px(64, 14); for (let x = 0; x < 64; x += 4) f.r(x, 0, 3, 14, C.tan).r(x + 3, 0, 1, 14, C.wood); f.r(0, 4, 64, 1, C.brown).r(0, 11, 64, 1, C.brown);
    g.box(2, 3, 0, 2, 2, 50, C.brown).box(60, 3, 0, 2, 2, 50, C.brown).box(0, 17, 0, 64, 10, 14, { top: C.sand, south: f.canvas, east: C.brown });
    for (const [x, c] of [[6, C.lime], [14, C.coral], [44, C.gold], [51, C.pink], [58, C.sky]] as const) g.box(x, 21, 14, 3, 3, 5, c).box(x + 1, 22, 19, 1, 1, 3, C.white);
    g.box(1, 26, 0, 2, 2, 50, C.brown).box(61, 26, 0, 2, 2, 50, C.brown);
    g.box(-1, 1, 50, 66, 28, 3, { top: C.gold, south: C.amber, east: C.wood }).box(5, 6, 53, 54, 18, 3, { top: C.cream, south: C.gold, east: C.amber }); for (let x = 0; x < 64; x += 4) g.south(x, 29, 47, 2, 4, C.amber);
  } },
  cana: { w: 16, h: 38, draw: (g) => { const { ox, oy } = g; for (let i = 0; i <= 23; i++) g.px.r(ox - 14 + i, oy - 9 - Math.round(i * 1.05), 1, 2, i < 7 ? C.wood : C.tan); g.px.r(ox + 9, oy - 32, 1, 42, 'rgba(255,250,240,.8)').r(ox + 8, oy + 9, 3, 2, C.red).r(ox + 8, oy + 11, 3, 1, C.white); } },
  choripan: cart([C.red, C.cream], C.coral, C.gold), iceCream: cart([C.pink, C.white], C.sky, C.pink),
  board: { w: 16, h: 24, draw: (g) => { const f = new Px(12, 15); f.r(0, 0, 12, 15, C.wood).r(1, 1, 10, 12, C.night).r(3, 3, 6, 1, C.gold).r(3, 5, 5, 1, C.bone).r(3, 7, 6, 1, C.bone).r(3, 9, 4, 1, C.coral); g.box(2, 7, 0, 12, 3, 15, { top: C.tan, south: f.canvas, east: C.brown }); } },
  planter: { w: 16, h: 24, draw: (g) => { g.box(2, 3, 0, 12, 11, 7, { top: C.brown, south: C.bone, east: C.silver }); const p = new Px(16, 13); p.blob(0, 3, 16, 9, C.green).blob(3, 0, 10, 8, C.leaf).d(C.pink, 4, 3, 10, 5, 13, 7).d(C.gold, 7, 2, 2, 7, 11, 9).d(C.white, 7, 7, 5, 9).r(1, 10, 14, 1, C.pine); g.stand(p.canvas, 8, 8, 6); } },
  flowers: { w: 32, h: 12, draw: (g) => { g.box(1, 2, 0, 30, 12, 2, { top: C.brown, south: C.silver, east: C.grey }); [C.coral, C.gold, C.pink, C.white, C.lilac].forEach((c, i) => { for (const y of [5, 11]) { const p = new Px(5, 7); p.r(2, 3, 1, 4, C.green).r(1, 4, 1, 1, C.leaf).r(1, 0, 3, 3, c).d(C.cream, 2, 1); g.stand(p.canvas, 5 + i * 5 + (y > 6 ? 2 : 0), y, 2); } }); } },
  bikes: { w: 48, h: 20, draw: (g) => { g.box(1, 7, 0, 46, 2, 2, C.slate); [C.coral, C.sky, C.gold].forEach((c, i) => { const p = new Px(20, 15); for (const x of [0, 11]) { p.blob(x, 6, 8, 8, C.ink); p.clear(x + 2, 8, 4, 4).d(C.silver, x + 3, 9, x + 4, 10); } p.r(4, 6, 9, 1, c).r(4, 6, 1, 4, c).d(c, 6, 8, 7, 9, 8, 10, 9, 9, 10, 8, 11, 7).r(13, 3, 1, 7, c).r(12, 2, 4, 1, C.coal).r(3, 4, 4, 1, C.coal); g.stand(p.canvas, 9 + i * 15, 8, 0); }); } },
  slide: { w: 48, h: 40, draw: (g) => {
    for (const [x, y] of [[1, 2], [1, 12], [13, 2], [13, 12]]) g.box(x, y, 0, 2, 2, 32, C.coral); for (const z of [4, 9, 14]) g.box(0, 4, z, 1, 8, 1, C.gold);
    g.box(1, 2, 20, 14, 12, 2, C.gold); for (let i = 0; i < 30; i++) g.top(15 + i, 3, 20 - Math.round(i * 0.6), 2, 10, i % 6 ? C.sky : C.ice).top(15 + i, 2, 22 - Math.round(i * 0.6), 2, 1, C.blue).south(15 + i, 13, 19 - Math.round(i * 0.6), 1, 3, C.blue);
    g.box(0, 0, 32, 17, 16, 3, { top: C.lilac, south: C.violet, east: C.plum });
  } },
  mesa: { w: 32, h: 24, frames: 2, draw: (g, f) => {
    g.box(13, 6, 0, 6, 4, 10, C.brown).box(1, 1, 7, 30, 14, 5, { top: C.white, south: C.bone, east: C.silver }); g.top(4, 3, 12, 24, 10, C.red).top(5, 4, 12, 22, 8, C.white);
    for (const [x, y, c] of [[7, 2, C.leaf], [20, 2, C.coral], [7, 9, C.gold], [20, 9, C.wood]] as const) g.box(x, y, 12, 5, 5, 1, C.silver).top(x + 1, y + 1, 13, 3, 3, c);
    g.box(15, 7, 12, 2, 2, 4, C.cream).box(15, 7, 16, 1 + f, 1, 3, f ? C.gold : C.amber);
  } },
  reading: { w: 64, h: 28, draw: (g) => {
    for (const x of [3, 58]) for (const y of [2, 11]) g.box(x, y, 0, 3, 3, 10, C.bark); g.box(0, 0, 10, 64, 16, 2, { top: C.wood, south: C.brown, east: C.bark });
    for (const [x, y] of [[5, 2], [50, 2], [5, 9], [50, 9]]) g.top(x, y, 12, 9, 5, C.white).top(x + 4, y, 12, 1, 5, C.silver).top(x + 1, y + 2, 12, 2, 1, C.grey).top(x + 6, y + 2, 12, 2, 1, C.grey);
    for (const x of [22, 38]) g.box(x, 6, 12, 4, 4, 1, C.gold).box(x + 1, 7, 13, 1, 1, 6, C.gold).box(x - 2, 5, 19, 8, 5, 3, { top: C.leaf, south: C.green, east: C.pine });
    for (const [z, c] of [[12, C.coral], [14, C.sky], [16, C.gold]] as const) g.box(29, 5, z, 6, 6, 2, c);
  } },
  books: { w: 16, h: 24, draw: (g) => { [C.coral, C.sky, C.bone, C.green, C.gold, C.lilac].forEach((c, i) => g.box(3 + (i % 3), 4 + (i % 2), i * 3, 9, 8, 3, { top: shade(c, 1.1), south: c, east: C.white })); } },
  stove: { w: 48, h: 34, frames: 2, draw: (g, f) => {
    const s = new Px(48, 16); s.r(0, 0, 48, 16, C.silver).r(3, 4, 18, 10, C.coal).r(5, 6, 14, 6, f ? C.amber : C.coral).r(26, 4, 18, 10, C.grey).r(28, 6, 14, 1, C.slate); for (let i = 0; i < 6; i++) s.r(3 + i * 7, 1, 2, 2, C.red);
    g.box(0, 1, 0, 48, 13, 16, { top: C.grey, south: s.canvas, east: C.slate }); for (const x of [3, 14, 27]) g.top(x, 4, 16, 8, 7, C.ink);
    g.box(4, 5, 16, 6, 5, 5, { top: C.coral, south: C.slate, east: C.coal }).box(28, 5, 16, 7, 5, 7, { top: C.gold, south: C.red, east: C.wine }).box(15, 5, 16, 7, 6, 2, C.coal).top(17, 7, 18, 3, 3, C.white);
    for (const [x, h] of [[7, 24], [31, 26]]) g.px.r(g.ox + x - 7 + (f ? 1 : 0), g.oy + 7 - h - (f ? 3 : 1), 1, 3, 'rgba(255,255,255,.9)');
  } },
  aquarium: { w: 32, h: 34, frames: 4, draw: (g, f) => {
    const w = new Px(30, 16); w.r(0, 0, 30, 16, C.sky).r(0, 0, 30, 2, C.ice).r(0, 13, 30, 3, C.sand).r(5, 7, 1, 6, C.green).r(7, 9, 1, 4, C.leaf).r(24, 6, 1, 7, C.green);
    const x = [6, 12, 18, 12][f]; w.r(x, 5, 4, 2, C.coral).d(C.white, x + 1, 5).d(C.coral, x + (f < 2 ? -1 : 4), 5).r(20 - x / 2, 9, 3, 2, C.gold).d(C.white, 14, 11 - f * 2, 26, 9 - f);
    g.box(0, 1, 0, 32, 13, 12, C.brown).box(1, 2, 12, 30, 11, 16, { top: C.ice, south: w.canvas, east: C.blue }).box(1, 2, 28, 30, 11, 2, C.coal);
  } },
  poster: { w: 16, h: 32, draw: (g) => { const f = new Px(14, 24); f.r(0, 0, 14, 24, C.gold).r(1, 1, 12, 22, C.navy).blob(3, 4, 8, 8, C.coral).r(2, 13, 10, 5, C.plum).r(3, 19, 8, 1, C.cream).r(4, 21, 6, 1, C.cream); g.box(1, 7, 0, 14, 3, 26, { top: C.cream, south: f.canvas, east: C.amber }); } },
  seatWood: { w: 16, h: 24, draw: (g) => { for (const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) g.box(x, y, 0, 2, 2, 6, C.brown); g.box(3, 3, 6, 10, 10, 2, { top: C.coral, south: C.wood, east: C.brown }); } },
  woodSouth: { w: 16, h: 24, draw: (g) => g.box(3, 11, 6, 2, 2, 11, C.wood).box(11, 11, 6, 2, 2, 11, C.wood).box(3, 11, 9, 10, 2, 3, C.tan).box(3, 11, 14, 10, 2, 3, C.tan) },
  woodNorth: { w: 16, h: 24, draw: (g) => g.box(3, 2, 6, 2, 2, 14, C.wood).box(11, 2, 6, 2, 2, 14, C.wood).box(3, 2, 10, 10, 2, 3, C.tan).box(3, 2, 16, 10, 2, 4, C.tan) },
};
