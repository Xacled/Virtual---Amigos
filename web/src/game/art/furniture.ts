import type { ScreenKind } from '@la-ofi/core';
import { C } from './palette';
import { Iso, cut, shade } from './isopx';
import { BUILDINGS } from './buildings';
import { BUILT, POLES } from './outdoor';
import { Px } from './pixels';

/** Dibujo de frente de cada mueble. Después se le da volumen. */
interface Piece { w: number; h: number; frames?: number; draw: (p: Px, f: number) => void }

const leaves = (p: Px, x: number, y: number) =>
  p.blob(x, y + 3, 12, 8, C.green).r(x + 2, y, 3, 6, C.green).r(x + 7, y + 1, 3, 5, C.green)
    .d(C.leaf, x + 3, y + 1, x + 3, y + 2, x + 8, y + 2, x + 8, y + 3, x + 2, y + 6, x + 5, y + 5, x + 9, y + 6, x + 6, y + 8, x + 3, y + 9)
    .d(C.lime, x + 4, y + 1, x + 9, y + 2, x + 5, y + 6).d(C.pine, x + 1, y + 9, x + 5, y + 10, x + 10, y + 9, x + 7, y + 6);

const vending = (body: string, dark: string, light: string): Piece => ({
  w: 15, h: 33, draw: (p) => {
    p.r(0, 0, 15, 31, body).r(0, 0, 15, 2, light).r(2, 5, 8, 17, C.night).r(1, 31, 3, 1, C.ink).r(11, 31, 3, 1, C.ink);
    [C.coral, C.gold, C.lime, C.sky, C.pink, C.cream].forEach((c, i) => p.r(3 + (i % 3) * 2 + (i % 3 ? 0 : 0), 6 + Math.floor(i / 3) * 5, 1, 3, c));
    [C.lime, C.coral, C.gold].forEach((c, i) => p.r(3 + i * 2, 16, 1, 3, c));
    p.r(11, 7, 3, 4, C.ice).r(11, 13, 3, 1, C.ink).r(2, 25, 8, 4, dark);
  },
});

const FRONT: Record<string, Piece> = {
  ...POLES,
  plant: { w: 14, h: 26, draw: (p) => { leaves(p, 1, 3); p.r(6, 13, 2, 4, C.brown).r(3, 16, 8, 9, C.coral).r(2, 15, 10, 3, C.peach).r(8, 18, 3, 7, C.red); } },
  bookshelf: { w: 32, h: 34, draw: (p) => {
    p.r(0, 0, 32, 33, C.brown).r(0, 0, 32, 2, C.wood);
    const cs = [C.coral, C.sky, C.gold, C.green, C.lilac, C.bone, C.red, C.blue, C.leaf, C.pink];
    for (let s = 0; s < 3; s++) {
      p.r(2, 3 + s * 10, 28, 8, C.bark);
      for (let i = 0, x = 3; x < 28; i++) { const w = 2 + ((i * 7 + s) % 2), h = 5 + ((i * 5 + s * 3) % 3); if ((i + s * 2) % 6 !== 5) p.r(x, 11 + s * 10 - h, w, h, cs[(i * 3 + s * 4) % 10]); x += w + ((i + s) % 4 === 0 ? 1 : 0); }
    }
  } },
  trophy: { w: 30, h: 28, draw: (p) => {
    p.r(0, 14, 30, 13, C.brown).r(0, 13, 30, 2, C.wood).r(2, 17, 12, 8, C.bark).r(16, 17, 12, 8, C.bark).d(C.gold, 12, 21, 17, 21);
    p.r(5, 5, 6, 5, C.gold).r(6, 10, 4, 1, C.amber).r(7, 11, 2, 1, C.amber).r(5, 12, 6, 1, C.wood).d(C.gold, 4, 6, 11, 6, 4, 7, 11, 7).r(6, 6, 1, 3, C.cream);
    p.r(18, 7, 8, 6, C.silver).r(19, 8, 6, 4, C.blue).d(C.cream, 21, 9, 22, 10, 23, 9);
  } },
  globe: { w: 14, h: 26, draw: (p) => { p.blob(1, 1, 12, 12, C.sky).r(4, 3, 4, 4, C.leaf).r(8, 7, 3, 3, C.leaf).r(3, 8, 3, 2, C.leaf).d(C.ice, 3, 3, 4, 2).r(6, 13, 2, 9, C.wood).r(3, 22, 8, 3, C.brown); } },
  lamp: { w: 14, h: 34, draw: (p) => { p.r(3, 0, 8, 2, C.cream).r(2, 2, 10, 4, C.gold).r(1, 6, 12, 3, C.gold).r(2, 6, 9, 1, C.cream).r(6, 9, 2, 21, C.slate).r(3, 30, 8, 3, C.coal); } },
  rack: { w: 16, h: 36, frames: 3, draw: (p, f) => {
    p.r(0, 0, 16, 35, C.coal).r(0, 0, 16, 2, C.slate).r(2, 3, 12, 30, C.ink);
    for (let i = 0; i < 6; i++) {
      p.r(2, 3 + i * 5, 12, 4, C.night).r(3, 4 + i * 5, 5, 1, C.slate).r(3, 6 + i * 5, 5, 1, C.slate);
      p.d((i + f) % 3 ? C.lime : C.pine, 10, 4 + i * 5).d((i * 2 + f) % 3 ? C.sky : C.navy, 12, 4 + i * 5).d((i + f * 2) % 5 === 0 ? C.coral : C.pine, 12, 6 + i * 5);
    }
  } },
  beanbagA: { w: 16, h: 16, draw: (p) => { p.blob(1, 3, 14, 12, C.violet).blob(3, 1, 9, 8, C.lilac).r(5, 2, 4, 1, C.mist).r(3, 12, 11, 2, C.plum); } },
  beanbagB: { w: 16, h: 16, draw: (p) => { p.blob(1, 3, 14, 12, C.amber).blob(3, 1, 9, 8, C.gold).r(5, 2, 4, 1, C.cream).r(3, 12, 11, 2, C.wood); } },
  arcade: { w: 16, h: 36, frames: 2, draw: (p, f) => {
    p.r(0, 2, 16, 33, C.violet).r(0, 2, 2, 33, C.plum).r(1, 0, 14, 6, C.gold).r(3, 2, 10, 2, C.coral).r(2, 8, 12, 11, C.ink).r(3, 9, 10, 9, C.navy);
    p.d(C.lime, 5 + f, 11, 8 + f, 11, 10, 13).d(C.coral, 7, 16, 8, 16, 9 - f, 14).d(C.cream, 4, 10, 11, 10).r(1, 20, 14, 4, C.mauve).d(C.coral, 4, 21).d(C.cream, 9, 21).d(C.lime, 12, 22).r(5, 27, 6, 6, C.plum).r(7, 28, 2, 1, C.gold);
  } },
  labBench: { w: 48, h: 32, frames: 2, draw: (p, f) => {
    p.r(0, 16, 48, 3, C.white).r(0, 19, 48, 12, C.silver).r(1, 21, 14, 8, C.grey).r(17, 21, 14, 8, C.grey).r(33, 21, 14, 8, C.grey).d(C.coal, 7, 23, 8, 23, 23, 23, 24, 23, 39, 23, 40, 23);
    p.r(4, 6, 3, 3, C.ice).r(3, 9, 5, 3, C.ice).r(2, 12, 7, 4, C.lime).d(C.white, 4, 13 - f);
    p.r(12, 5, 3, 11, C.ice).r(12, 9 + f, 3, 7 - f, C.pink).r(17, 7, 3, 9, C.ice).r(17, 11 - f, 3, 5 + f, C.sky);
    p.r(28, 13, 9, 3, C.coal).r(30, 5, 3, 9, C.slate).r(29, 3, 5, 3, C.silver).r(33, 8, 3, 2, C.silver).r(41, 11, 5, 5, C.coral).r(41, 11, 5, 1, C.peach);
  } },
  core: { w: 32, h: 46, frames: 4, draw: (p, f) => {
    p.r(1, 36, 30, 9, C.coal).r(1, 36, 30, 2, C.slate).r(3, 0, 26, 6, C.slate).r(3, 0, 26, 1, C.silver).r(5, 6, 22, 30, C.pine).r(6, 6, 2, 30, '#3a8f80');
    const y = 14 + [0, 1, 2, 1][f];
    p.blob(10, y, 12, 12, C.leaf).blob(12, y + 2, 8, 8, C.lime).r(14, y + 4, 4, 4, C.white);
    p.d(C.lime, 9, 30 - f * 3, 23, 27 - f * 4, 15, 32 - f, 20, 9 + f).r(25, 6, 1, 30, '#5fc0a8').d(C.coral, 5, 40, 8, 40).d(C.gold, 11, 40).r(18, 39, 10, 3, C.ink).r(19 + f, 40, 5, 1, C.lime);
  } },
  telescope: { w: 16, h: 28, draw: (p) => { p.r(2, 3, 5, 4, C.blue).r(5, 5, 5, 4, C.blue).r(9, 7, 4, 4, C.navy).r(1, 2, 2, 5, C.gold).r(7, 11, 2, 6, C.wood).d(C.wood, 6, 17, 5, 19, 4, 21, 3, 23, 9, 17, 10, 19, 11, 21, 12, 23).r(5, 17, 1, 3, C.wood).r(4, 20, 1, 3, C.wood).r(3, 23, 1, 4, C.wood).r(10, 17, 1, 3, C.wood).r(11, 20, 1, 3, C.wood).r(12, 23, 1, 4, C.wood); } },
  specimens: { w: 14, h: 28, draw: (p) => { p.r(0, 12, 14, 15, C.silver).r(0, 12, 14, 1, C.white).r(2, 16, 10, 4, C.grey).r(2, 21, 10, 4, C.grey).r(2, 3, 9, 9, C.ice).r(2, 2, 9, 1, C.brown).r(5, 6, 3, 4, C.leaf).d(C.lime, 6, 5, 4, 8, 8, 7); } },
  cabinet: { w: 16, h: 32, draw: (p) => { p.r(0, 0, 16, 31, C.slate).r(0, 0, 16, 2, C.grey); for (let i = 0; i < 3; i++) p.r(1, 3 + i * 9, 14, 8, C.grey).r(1, 3 + i * 9, 14, 1, C.silver).r(6, 6 + i * 9, 4, 1, C.coal).r(5, 8 + i * 9, 6, 2, C.bone); } },
  printer: { w: 16, h: 26, draw: (p) => { p.r(1, 14, 14, 11, C.wood).r(1, 14, 14, 1, C.tan).r(0, 5, 16, 9, C.silver).r(0, 5, 16, 1, C.white).r(3, 1, 10, 4, C.white).r(3, 9, 10, 2, C.coal).r(4, 10, 8, 4, C.white).d(C.lime, 13, 7).d(C.grey, 5, 12, 7, 12, 9, 12); } },
  safe: { w: 16, h: 22, draw: (p) => { p.r(0, 0, 16, 20, C.coal).r(0, 0, 16, 1, C.slate).r(2, 2, 12, 16, C.slate).blob(5, 6, 7, 7, C.gold).blob(7, 8, 3, 3, C.brown).d(C.amber, 13, 9, 13, 10).r(1, 20, 3, 1, C.ink).r(12, 20, 3, 1, C.ink); } },
  stool: { w: 14, h: 14, draw: (p) => { p.blob(1, 2, 12, 7, C.lilac).r(3, 3, 7, 1, C.mist).r(3, 9, 2, 4, C.bark).r(9, 9, 2, 4, C.bark); } },
  water: { w: 14, h: 32, draw: (p) => { p.blob(2, 0, 10, 11, C.sky).r(3, 2, 2, 7, C.ice).r(4, 11, 6, 1, C.blue).r(1, 12, 12, 19, C.white).r(1, 12, 12, 1, C.silver).r(3, 16, 8, 5, C.silver).d(C.blue, 5, 17).d(C.coral, 8, 17).r(10, 13, 3, 18, C.silver); } },
  counter: { w: 64, h: 34, frames: 3, draw: (p, f) => {
    p.r(0, 15, 64, 4, C.bone).r(0, 19, 64, 14, C.pine).r(0, 19, 64, 1, C.ink);
    for (let i = 0; i < 4; i++) p.r(2 + i * 16, 21, 12, 10, C.green).d(C.gold, 12 + i * 16, 25);
    p.r(6, 2, 15, 13, C.red).r(6, 2, 15, 2, C.coral).r(9, 7, 9, 8, C.ink).r(11, 10, 5, 4, C.white).d(C.cream, 8, 5).d(C.lime, 10, 5).d(C.silver, 12 + (f % 2), 8 - f, 14 - (f % 2), 7 - f);
    p.r(27, 9, 4, 5, C.white).r(33, 9, 4, 5, C.gold).r(39, 9, 4, 5, C.sky).blob(48, 9, 13, 6, C.wood).blob(49, 6, 5, 5, C.coral).blob(54, 5, 5, 6, C.lime).d(C.white, 50, 7);
  } },
  vending: vending(C.red, C.wine, C.coral),
  vendingB: vending(C.blue, C.navy, C.sky),
  reception: { w: 48, h: 26, draw: (p) => { p.r(0, 8, 48, 4, C.sand).r(0, 12, 48, 13, C.wood).r(0, 12, 48, 1, C.brown).r(3, 15, 42, 7, C.brown).r(18, 16, 12, 5, C.gold).d(C.brown, 21, 18, 23, 18, 25, 18, 27, 18).r(6, 2, 11, 7, C.coal).r(10, 9, 3, 1, C.slate).r(34, 5, 5, 4, C.gold).r(36, 3, 1, 2, C.amber); } },
  flipchart: { w: 20, h: 36, draw: (p) => { p.r(2, 0, 16, 2, C.slate).r(2, 2, 16, 20, C.white).r(4, 5, 8, 1, C.coral).r(4, 8, 12, 1, C.slate).r(4, 11, 10, 1, C.slate).r(5, 15, 3, 5, C.gold).r(9, 13, 3, 7, C.leaf).r(13, 16, 3, 4, C.sky).r(3, 22, 1, 13, C.wood).r(16, 22, 1, 13, C.wood).r(9, 22, 1, 9, C.brown); } },
  bar: { w: 80, h: 44, frames: 2, draw: (p, f) => {
    p.r(2, 0, 76, 16, C.bark).r(2, 7, 76, 1, C.wood).r(2, 15, 76, 1, C.wood);
    const cs = [C.coral, C.lime, C.gold, C.sky, C.pink, C.lilac, C.amber, C.leaf];
    for (let i = 0; i < 14; i++) { p.r(5 + i * 5, 2, 3, 5, cs[(i * 3 + f) % 8]).r(6 + i * 5, 1, 1, 1, C.white); p.r(5 + i * 5, 10, 3, 5, cs[(i * 5 + 2) % 8]).r(6 + i * 5, 9, 1, 1, C.white); }
    p.r(0, 25, 80, 4, C.sand).r(0, 29, 80, 14, C.wine).r(0, 29, 80, 1, C.ink);
    for (let i = 0; i < 5; i++) p.r(3 + i * 16, 32, 10, 9, C.red).d(C.gold, 8 + i * 16, 36);
    p.r(12, 20, 4, 5, C.coral).r(13, 18, 1, 2, C.white).r(26, 21, 5, 4, C.lime).d(C.coral, 30, 20).r(48, 19, 3, 6, C.gold).r(47, 18, 5, 1, C.white).r(62, 20, 4, 5, C.pink);
  } },
  speaker: { w: 16, h: 38, frames: 2, draw: (p, f) => { p.r(0, 0, 16, 37, C.coal).r(0, 0, 16, 1, C.slate).blob(4, 3, 8, 8, C.slate).blob(6, 5, 4, 4, C.ink); if (f) p.blob(1, 14, 14, 14, C.slate).blob(3, 16, 10, 10, C.ink).blob(6, 19, 4, 4, C.grey); else p.blob(2, 15, 12, 12, C.slate).blob(4, 17, 8, 8, C.ink).blob(6, 19, 4, 4, C.slate); p.d(C.lime, 3, 32).d(f ? C.coral : C.wine, 5, 32); } },
  djBooth: { w: 64, h: 28, frames: 2, draw: (p, f) => {
    p.r(0, 6, 64, 5, C.coal).r(0, 11, 64, 16, C.violet).r(0, 11, 64, 1, C.ink);
    p.blob(5, 0, 16, 8, C.ink).blob(8, 1, 10, 6, C.slate).r(12, 3, 2, 2, C.coral).d(C.white, 9 + f * 6, 2).blob(43, 0, 16, 8, C.ink).blob(46, 1, 10, 6, C.slate).r(50, 3, 2, 2, C.gold).d(C.white, 54 - f * 6, 5);
    p.r(25, 1, 14, 7, C.slate).d(C.lime, 27, 3, 30, 3).d(C.coral, 33, 3, 36, 3).r(27, 5, 1, 2, C.white).r(31, 5, 1, 2, C.white).r(35, 5, 1, 2, C.white);
    const hs = f ? [4, 9, 6, 11, 5, 8, 10, 4] : [8, 5, 10, 6, 9, 4, 6, 9]; hs.forEach((h, i) => p.r(7 + i * 6, 25 - h, 4, h, [C.coral, C.gold, C.lime, C.sky][i % 4]));
  } },
  jukebox: { w: 18, h: 36, frames: 2, draw: (p, f) => { p.blob(0, 0, 18, 35, C.red).r(3, 1, 12, 1, C.coral).blob(2, 3, 14, 12, f ? C.gold : C.cream).r(4, 5, 10, 8, C.night).blob(6, 6, 6, 6, C.ink).d(C.coral, 8, 8, 9, 9).r(3, 17, 12, 4, C.bone).d(C.slate, 5, 18, 7, 18, 9, 18, 11, 18, 5, 20, 8, 20).r(1, 23, 2, 10, f ? C.lime : C.sky).r(15, 23, 2, 10, f ? C.sky : C.lime).r(5, 24, 8, 8, C.wine).r(6, 26, 6, 1, C.gold).r(6, 29, 6, 1, C.gold); } },
  buffet: { w: 64, h: 34, draw: (p) => {
    p.r(0, 15, 64, 5, C.white).r(0, 20, 64, 11, C.pink); for (let i = 0; i < 8; i++) p.r(i * 8, 20, 4, 3 + (i % 2) * 2, C.white); p.r(2, 31, 3, 2, C.bark).r(59, 31, 3, 2, C.bark);
    p.r(24, 9, 16, 7, C.peach).r(24, 9, 16, 2, C.white).r(27, 4, 10, 5, C.pink).r(27, 4, 10, 2, C.white).r(29, 1, 1, 3, C.sky).r(32, 1, 1, 3, C.gold).r(35, 1, 1, 3, C.lime).d(C.cream, 29, 0, 32, 0, 35, 0);
    p.blob(4, 11, 13, 5, C.silver).r(6, 9, 3, 3, C.gold).r(9, 8, 3, 4, C.amber).r(12, 9, 3, 3, C.gold).r(45, 11, 4, 5, C.coral).r(51, 11, 4, 5, C.lime).r(57, 11, 4, 5, C.sky);
  } },
  grill: { w: 48, h: 34, frames: 2, draw: (p, f) => {
    p.r(0, 12, 48, 21, '#b0604c').r(0, 12, 48, 3, C.silver); for (let j = 0; j < 4; j++) for (let i = (j % 2) * 4; i < 46; i += 9) p.r(i, 18 + j * 4, 1, 3, '#8c4640'); for (let j = 0; j < 4; j++) p.r(0, 17 + j * 4, 48, 1, '#8c4640');
    p.r(7, 19, 24, 12, C.ink).r(9, 26, 20, 4, f ? C.coral : C.amber).d(C.gold, 11 + f * 3, 25, 18 - f, 24, 24 + f, 25).r(6, 11, 26, 2, C.coal);
    p.r(9, 8, 8, 4, C.brown).r(10, 8, 5, 1, C.coral).r(19, 9, 6, 3, C.wine).r(27, 9, 3, 3, C.amber).r(38, 7, 6, 5, C.leaf).r(37, 11, 8, 1, C.white).d(C.silver, 12, 5 - f, 14, 3 - f, 21, 6 - f, 23, 4 - f);
  } },
  farol: { w: 14, h: 50, draw: (p) => { p.r(5, 12, 3, 36, C.coal).r(3, 46, 7, 3, C.ink).r(2, 1, 9, 2, C.coal).r(3, 3, 7, 9, C.cream).r(3, 3, 1, 9, C.gold).r(9, 3, 1, 9, C.gold).r(5, 5, 3, 5, C.white).r(3, 12, 7, 1, C.coal); } },
  ...Object.fromEntries((['A', 'B', 'C'] as const).map((k, i): [string, Piece] => [`tree${k}`, { w: 34, h: 46, draw: (p) => {
    const [a, b, c] = [[C.green, C.leaf, C.pine], ['#3d8a58', C.lime, C.pine], ['#b8487c', C.pink, C.wine]][i];
    p.r(14, 30, 6, 14, C.brown).r(14, 30, 2, 14, C.wood).blob(4, 14, 26, 18, a).blob(8, 5, 18, 14, a).blob(1, 18, 32, 10, a).d(b, 10, 8, 11, 8, 14, 7, 9, 11, 17, 10, 6, 18, 7, 18, 12, 16, 20, 15, 5, 22, 15, 21, 24, 19, 10, 25, 22, 24).r(10, 7, 6, 2, b).r(6, 17, 5, 2, b).r(17, 14, 4, 1, b).r(6, 29, 22, 3, c);
  } }])),
  palm: { w: 34, h: 54, draw: (p) => { for (let i = 0; i < 32; i++) p.r(15 + Math.round(Math.sin(i / 14) * 3), 20 + i, 4, 1, i % 4 ? C.wood : C.brown); for (const [x, y, w] of [[1, 10, 15], [18, 10, 15], [4, 5, 13], [17, 5, 13], [2, 16, 8], [25, 16, 8]]) p.blob(x, y, w, 5, C.green).r(x + 2, y + 1, w - 4, 1, C.lime); p.blob(12, 2, 10, 12, C.green).r(14, 3, 5, 2, C.lime).r(14, 14, 3, 3, C.brown).r(18, 15, 3, 3, C.brown); } },
  hydrant: { w: 12, h: 18, draw: (p) => { p.blob(3, 0, 6, 4, C.coral).r(2, 4, 8, 11, C.red).r(3, 4, 2, 11, C.coral).r(0, 7, 12, 3, C.red).d(C.gold, 5, 8, 6, 8).r(1, 15, 10, 2, C.wine); } },
  trash: { w: 12, h: 18, draw: (p) => { p.r(1, 1, 10, 3, C.slate).r(2, 4, 8, 12, C.green).r(4, 5, 1, 10, C.pine).r(7, 5, 1, 10, C.pine); } },
  popcorn: { w: 16, h: 34, draw: (p) => { p.r(1, 0, 14, 5, C.red).r(3, 1, 2, 3, C.white).r(8, 1, 2, 3, C.white).r(12, 1, 2, 3, C.white).r(2, 5, 12, 12, C.ice).blob(3, 10, 10, 7, C.cream).d(C.gold, 5, 11, 8, 13, 11, 12, 6, 15).r(1, 17, 14, 14, C.red).r(3, 19, 10, 8, C.gold).d(C.ink, 3, 31, 4, 31, 11, 31, 12, 31); } },
  parasol: { w: 48, h: 48, draw: (p) => {
    p.r(23, 8, 2, 38, C.bone).blob(10, 34, 28, 8, C.wood).blob(10, 32, 28, 8, C.tan).r(14, 33, 18, 1, C.sand).r(16, 29, 4, 5, C.gold).r(29, 30, 4, 4, C.coral).r(18, 44, 12, 3, C.slate);
    p.r(20, 0, 8, 3, C.coral).r(13, 3, 22, 4, C.coral).r(6, 7, 36, 5, C.coral).r(2, 12, 44, 5, C.coral).r(16, 3, 5, 4, C.white).r(27, 3, 5, 4, C.white).r(12, 7, 7, 5, C.white).r(29, 7, 7, 5, C.white).r(9, 12, 8, 5, C.white).r(31, 12, 8, 5, C.white).r(2, 17, 7, 2, C.red).r(17, 17, 14, 2, C.red).r(39, 17, 7, 2, C.red);
  } },
};

/** Contenido de cada pantalla: 16×11, cambia con f mientras hay alguien sentado. */
function screen(p: Px, x: number, y: number, kind: ScreenKind, f: number, w = 14, h = 9) {
  const at = (c: string, X: number, Y: number, W = 1, H = 1) => p.r(x + X, y + Y, Math.min(W, w - X), H, c);
  const lines = (cs: string[], bg: string) => { p.r(x, y, w, h, bg); for (let i = 0; i < h - 2; i += 2) at(cs[(i / 2 + f) % cs.length], 1 + ((i + f) % 4 === 2 ? 2 : 0), 1 + i, 4 + ((i * 3 + f * 5) % 7)); };
  switch (kind) {
    case 'code': lines([C.lime, C.sky, C.gold, C.pink], C.night); break;
    case 'terminal': lines([C.lime, C.leaf], C.ink); break;
    case 'text': p.r(x, y, w, h, C.bone); for (let i = 1; i < h - 1; i += 2) at(C.slate, 2, i, 6 + ((i + f) % 4)); break;
    case 'ui': p.r(x, y, w, h, C.white); at(C.violet, 0, 0, w, 2); at([C.coral, C.gold, C.sky][f % 3], 1, 3, 5, 5); at(C.silver, 7, 3, 6, 1); at(C.silver, 7, 5, 5, 1); at(C.green, 7, 7, 3, 1); break;
    case 'tests': p.r(x, y, w, h, C.navy); for (let i = 0; i < 4; i++) { at(i <= f ? C.lime : C.coral, 1, 1 + i * 2, 2); at(C.ice, 4, 1 + i * 2, 7); } break;
    case 'charts': p.r(x, y, w, h, C.night); [3, 5, 4, 7].forEach((b, i) => { const k = Math.min(h - 1, b + ((f + i) % 2)); at([C.coral, C.gold, C.lime, C.sky][i], 1 + i * 3, h - k, 2, k); }); break;
    case 'graph': case 'ops': p.r(x, y, w, h, C.navy); for (let i = 0; i < w - 2; i++) at(C.lime, 1 + i, 4 + Math.round(Math.sin((i + f * 2) * 0.9) * 2)); at(C.slate, 1, h - 1, w - 2); break;
    case 'sheet': p.r(x, y, w, h, C.white); at(C.green, 0, 0, w, 1); for (let i = 2; i < h; i += 2) for (let j = 1; j < w; j += 4) at((i + j + f) % 5 ? C.grey : C.coral, j, i, 2); break;
    case 'lab': p.r(x, y, w, h, C.pine); at(C.lime, 2 + f, 2, 3, 3); at(C.mist, 8 - f, 4, 3, 3); at(C.white, 3 + f, 3); break;
    case 'shield': p.r(x, y, w, h, C.ink); at(C.lime, 4, 1, 6, 4); at(C.lime, 5, 5, 4, 1); at(C.lime, 6, 6, 2, 1); at(C.ink, 6 + (f % 2), 2, 1, 2); at([C.coral, C.gold, C.lime][f % 3], 1, h - 1, 4 + f * 3); break;
    default: p.r(x, y, w, h, C.blue); at(C.gold, 3 + f, 2, 5, 5);
  }
}

const shot = (kind: string, f = 0) => { const d = FRONT[kind], p = new Px(d.w, d.h); d.draw(p, f); return p.canvas; };

/* ───────── Muebles con volumen ───────── */
interface Solid { w: number; d?: number; h: number; frames?: number; draw: (g: Iso, f: number) => void }
/** Mueble recto: su dibujo de frente va en la cara sur. crop = parte del dibujo que es frente. */
const block = (kind: string, [x, y, w, h]: number[], depth: number, top: string, side: string, extra?: (g: Iso, art: HTMLCanvasElement, f: number) => void, high = 0): Solid => {
  const wide = Math.ceil(w / 16) * 16, off = (wide - w) >> 1;
  return { w: wide, h: h + high, frames: FRONT[kind].frames, draw: (g, f) => { const art = shot(kind, f); g.box(off, 1, 0, w, depth, h, { top, south: cut(art, x, y, w, h), east: side }); extra?.(g, art, f); } };
};
/** Redondos: de frente se ven igual desde cualquier lado. */
const round = (kind: string, tiles = 1): Solid => ({ w: tiles * 16, h: FRONT[kind].h, frames: FRONT[kind].frames, draw: (g, f) => g.stand(shot(kind, f), tiles * 8, 8) });
const sofa = (w: number, a: string, b: string, hi: string): Solid => ({ w, h: 20, draw: (g) => {
  g.box(1, 1, 0, w - 2, 4, 17, { top: hi, south: a, east: b }).box(1, 5, 0, 3, 10, 11, { top: hi, south: a, east: b }).box(4, 5, 0, w - 8, 10, 7, { top: a, south: b, east: b });
  const n = Math.round((w - 8) / 14); for (let i = 1; i < n; i++) g.top(4 + Math.round((i * (w - 8)) / n), 5, 7, 1, 10, b);
  g.box(w - 4, 5, 0, 3, 10, 11, { top: hi, south: a, east: b });
} });
/** El mismo sofá mirando para el otro lado. El respaldo, más bajo, queda adelante y va aparte, para tapar a quien se sienta. */
const sofaUp = (w: number, a: string, b: string, hi: string): Solid => ({ w, h: 20, draw: (g) => {
  g.box(1, 1, 0, 3, 10, 11, { top: hi, south: a, east: b }).box(4, 1, 0, w - 8, 10, 7, { top: a, south: b, east: b });
  const n = Math.round((w - 8) / 14); for (let i = 1; i < n; i++) g.top(4 + Math.round((i * (w - 8)) / n), 1, 7, 1, 10, b);
  g.box(w - 4, 1, 0, 3, 10, 11, { top: hi, south: a, east: b });
} });
const sofaBack = (w: number, a: string, b: string, hi: string): Solid => ({ w, h: 20, draw: (g) => { g.box(1, 11, 0, w - 2, 4, 13, { top: hi, south: a, east: b }); } });
const goal = (west: boolean): Solid => ({ w: 16, d: 64, h: 26, draw: (g) => {
  const net = (w: number, h: number) => { const p = new Px(w, h); for (let i = 0; i < w; i += 4) p.r(i, 0, 1, h, 'rgba(255,255,255,.55)'); for (let j = 0; j < h; j += 4) p.r(0, j, w, 1, 'rgba(255,255,255,.55)'); return p.canvas; }, mouth = west ? 14 : 0;
  if (!west) g.east(16, 0, 0, 64, 22, net(64, 22)); else g.east(1, 0, 0, 64, 22, net(64, 22));
  g.south(0, 1, 0, 16, 22, net(16, 22)).box(mouth, 0, 0, 2, 2, 22, C.white).box(mouth, 0, 22, 2, 64, 2, C.white).box(mouth, 62, 0, 2, 2, 22, C.white).south(0, 64, 0, 16, 22, net(16, 22));
} });
const TOP = C.tan, table = (g: Iso, w: number, d: number, h = 12, c: string = TOP) => {
  for (const [x, y] of [[2, 2], [2, d - 4], [w - 4, 2], [w - 4, d - 4]]) g.box(x, y, 0, 2, 2, h - 2, C.brown);
  g.box(0, 0, h - 2, w, d, 2, { top: c, south: C.wood, east: C.brown });
};
const plate = (g: Iso, x: number, y: number, z: number, c: string) => g.box(x, y, z, 6, 6, 1, C.white).box(x + 2, y + 2, z + 1, 2, 2, 1, c);
const cup = (g: Iso, x: number, y: number, z: number, c: string) => g.box(x, y, z, 2, 2, 4, c);

const SOLIDS: Record<string, Solid> = {
  ...BUILT, ...BUILDINGS, ...Object.fromEntries(Object.entries(POLES).map(([k, p]) => [k, round(k, p.tiles)])),
  plant: round('plant'), globe: round('globe'), lamp: round('lamp'), beanbagA: round('beanbagA'), beanbagB: round('beanbagB'), telescope: round('telescope'),
  stool: round('stool'), water: round('water'), flipchart: round('flipchart'), core: round('core', 2), parasol: round('parasol', 3),
  bookshelf: block('bookshelf', [0, 0, 32, 33], 9, C.wood, C.bark), rack: block('rack', [0, 0, 16, 35], 13, C.slate, C.night),
  arcade: block('arcade', [0, 0, 16, 35], 13, C.amber, C.plum), vending: block('vending', [0, 0, 15, 31], 13, C.coral, C.wine), vendingB: block('vendingB', [0, 0, 15, 31], 13, C.sky, C.navy),
  cabinet: block('cabinet', [0, 0, 16, 31], 12, C.silver, C.coal), safe: block('safe', [0, 0, 16, 20], 13, C.slate, C.ink), speaker: block('speaker', [0, 0, 16, 37], 13, C.slate, C.ink),
  jukebox: block('jukebox', [1, 0, 16, 35], 12, C.coral, C.wine),
  specimens: block('specimens', [0, 12, 14, 15], 12, C.white, C.grey, (g, a) => g.stand(cut(a, 2, 2, 9, 10), 8, 7, 15), 12),
  printer: { w: 16, h: 28, draw: (g) => { const a = shot('printer'); g.box(1, 2, 0, 14, 12, 11, { top: C.tan, south: cut(a, 1, 14, 14, 11), east: C.brown }).box(1, 2, 11, 14, 11, 8, { top: C.white, south: cut(a, 1, 5, 14, 8), east: C.grey }).box(4, 4, 19, 8, 3, 4, C.white); } },
  trophy: block('trophy', [0, 13, 30, 14], 11, C.wood, C.bark, (g, a) => g.stand(cut(a, 4, 5, 8, 8), 8, 6, 14).stand(cut(a, 18, 7, 8, 6), 23, 6, 14), 12),
  labBench: block('labBench', [0, 16, 48, 15], 13, C.white, C.grey, (g, a) => { for (const [x, w] of [[2, 8], [12, 8], [28, 9], [41, 5]]) g.stand(cut(a, x, 0, w, 16), x + w / 2, 7, 15); }, 18),
  counter: block('counter', [0, 15, 64, 18], 13, C.bone, C.pine, (g, a) => {
    g.box(6, 3, 18, 14, 8, 13, { top: C.coral, south: cut(a, 6, 2, 14, 13), east: C.wine });
    for (const x of [27, 33, 39]) g.stand(cut(a, x, 9, 4, 5), x + 2, 7, 18);
    g.stand(cut(a, 48, 5, 13, 10), 54, 7, 18);
  }, 18),
  reception: block('reception', [0, 12, 48, 13], 13, C.sand, C.brown, (g) => { g.box(6, 5, 13, 11, 2, 8, C.coal).box(34, 6, 13, 5, 4, 3, C.gold); }, 12),
  buffet: block('buffet', [0, 15, 64, 16], 14, C.white, '#c86f92', (g, a) => { g.stand(cut(a, 24, 0, 16, 16), 32, 8, 16).stand(cut(a, 4, 8, 13, 8), 11, 8, 16); for (const x of [45, 51, 57]) g.stand(cut(a, x, 11, 4, 5), x + 2, 8, 16); }, 18),
  grill: block('grill', [0, 12, 48, 21], 13, C.silver, '#8c4640', (g, a) => { g.top(6, 3, 21, 26, 9, C.coal); for (const [x, y, w, h] of [[9, 3, 8, 9], [19, 4, 6, 8], [27, 9, 3, 3], [37, 7, 8, 5]]) g.stand(cut(a, x, y, w, h), x + w / 2, 7, 21); }, 14),
  djBooth: block('djBooth', [0, 11, 64, 16], 14, C.coal, C.plum, (g, a) => { g.stand(cut(a, 5, 0, 16, 8), 13, 9, 15).stand(cut(a, 25, 1, 14, 7), 32, 9, 15).stand(cut(a, 43, 0, 16, 8), 51, 9, 15); }, 12),
  bar: { w: 80, h: 46, frames: 2, draw: (g, f) => {
    const a = shot('bar', f);
    g.box(2, 0, 26, 76, 3, 16, { top: C.wood, south: cut(a, 2, 0, 76, 16), east: C.bark }).box(0, 7, 0, 80, 8, 18, { top: C.sand, south: cut(a, 0, 25, 80, 18), east: C.wine });
    for (const [x, y, w, h] of [[12, 18, 4, 7], [26, 20, 5, 5], [47, 18, 5, 7], [62, 20, 4, 5]]) g.stand(cut(a, x, y, w, h), x + 2, 11, 18);
  } },
  sofaRed: sofa(48, C.red, C.wine, C.coral), sofaTeal: sofa(48, C.green, C.pine, C.leaf), bench: sofa(32, C.blue, C.navy, C.sky),
  sofaRedUp: sofaUp(48, C.red, C.wine, C.coral), sofaRedUpBack: sofaBack(48, C.red, C.wine, C.coral), sofaTealUp: sofaUp(48, C.green, C.pine, C.leaf), sofaTealUpBack: sofaBack(48, C.green, C.pine, C.leaf),
  farol: round('farol'), treeA: round('treeA', 2), treeB: round('treeB', 2), treeC: round('treeC', 2), palm: round('palm', 2), hydrant: round('hydrant'), trash: round('trash'), popcorn: round('popcorn'),
  cineUp: sofaUp(64, C.red, C.wine, C.coral), cineUpBack: sofaBack(64, C.red, C.wine, C.coral),
  mailbox: { w: 16, h: 24, draw: (g) => g.box(5, 5, 0, 6, 6, 8, C.navy).box(3, 3, 8, 10, 10, 12, { top: C.sky, south: C.blue, east: C.navy }).south(5, 13, 15, 6, 2, C.ink) },
  fireworks: { w: 16, h: 24, draw: (g) => { g.box(1, 2, 0, 14, 12, 8, { top: C.brown, south: C.red, east: C.wine }); for (const [x, y, c] of [[3, 4, C.gold], [8, 5, C.sky], [11, 9, C.pink], [5, 9, C.lime]] as const) g.box(x, y, 8, 3, 3, 11, c); } },
  goalW: goal(true), goalE: goal(false),
  score: { w: 48, h: 48, draw: (g) => { g.box(6, 6, 0, 3, 3, 22, C.slate).box(39, 6, 0, 3, 3, 22, C.slate).box(1, 5, 20, 46, 5, 25, { top: C.slate, south: C.night, east: C.ink }); } },
  busStop: { w: 64, h: 40, draw: (g) => { g.box(3, 2, 0, 58, 2, 28, { top: C.sky, south: '#8fc6d8', east: C.blue }).box(8, 6, 6, 48, 6, 2, C.wood).box(12, 7, 0, 2, 4, 6, C.coal).box(50, 7, 0, 2, 4, 6, C.coal).box(0, 0, 28, 64, 14, 3, { top: C.coral, south: C.red, east: C.wine }); } },
  kiosk: { w: 48, d: 32, h: 63, draw: (g) => {
    const f = new Px(46, 14), hang = new Px(9, 29); f.r(0, 0, 46, 14, C.green).r(2, 2, 42, 9, C.night); for (let i = 0; i < 9; i++) f.r(4 + i * 4 + (i > 4 ? 2 : 0), 4, 3, 6, [C.coral, C.gold, C.sky, C.lime, C.pink][i % 5]); f.r(0, 12, 46, 2, C.pine);
    hang.r(0, 0, 9, 29, C.pine); for (let i = 0; i < 6; i++) hang.r(1 + (i % 2) * 4, 1 + Math.floor(i / 2) * 8, 3, 6, [C.sky, C.gold, C.pink, C.lime, C.coral, C.lilac][i]);
    g.box(1, 3, 0, 2, 2, 49, C.pine).box(45, 3, 0, 2, 2, 49, C.pine).box(1, 17, 0, 46, 10, 14, { top: C.sand, south: f.canvas, east: C.pine });
    for (const [x, c] of [[5, C.gold], [9, C.coral], [36, C.pink], [40, C.lime]] as const) g.box(x, 21, 14, 3, 3, 5, c);
    g.box(1, 25, 20, 9, 2, 29, { top: C.pine, south: hang.canvas, east: C.pine });
    for (let i = 0; i < 6; i++) g.box(i * 8, 1, 49, 8, 28, 5, i % 2 ? C.bone : C.coral);
  } },
  fountain: { w: 64, d: 64, h: 44, frames: 2, draw: (g, f) => {
    g.box(2, 2, 0, 60, 60, 9, { top: C.silver, south: C.grey, east: C.slate }).top(6, 6, 9, 52, 52, C.blue).top(8, 8, 9, 48, 48, C.sky);
    for (const [x, y] of f ? [[14, 40], [44, 16], [40, 46]] : [[18, 46], [48, 22], [34, 50]]) g.top(x, y, 9, 8, 3, C.ice);
    g.box(27, 27, 9, 10, 10, 13, C.silver).box(21, 21, 21, 22, 22, 4, { top: C.sky, south: C.silver, east: C.grey }).box(29, 29, 25, 6, 6, 7, C.silver);
    for (const [dx, h] of [[-9, 8], [-6, 13], [-2, 17], [2, 17], [6, 13], [9, 8]]) g.px.r(g.ox + dx - (f ? 0 : 1), g.oy + 32 - 26 - h, 2, h - 1, f ? C.ice : C.white);
  } },
  boxes: { w: 16, h: 22, draw: (g) => { g.box(1, 2, 0, 14, 12, 10, C.tan).top(7, 2, 10, 2, 12, C.sand).box(3, 4, 10, 9, 8, 8, C.sand).top(7, 4, 18, 2, 8, C.tan); } },
  workbench: { w: 64, h: 24, draw: (g) => {
    table(g, 64, 15, 13, C.sand);
    g.box(4, 3, 13, 12, 7, 7, C.red).box(8, 6, 20, 4, 1, 2, C.coal).box(22, 5, 13, 9, 2, 1, C.silver).box(30, 4, 13, 3, 4, 1, C.grey).box(38, 4, 13, 9, 7, 4, C.green).top(40, 6, 17, 2, 2, C.gold).top(43, 7, 17, 2, 2, C.lime).box(52, 4, 13, 7, 7, 8, C.blue).top(54, 6, 21, 3, 3, C.ice);
  } },
  lunch: { w: 64, h: 24, draw: (g) => { table(g, 64, 15); for (const [x, c] of [[5, C.coral], [53, C.leaf]] as const) { plate(g, x, 1, 12, c); plate(g, x, 8, 12, C.gold); } cup(g, 14, 3, 12, C.sky); cup(g, 48, 10, 12, C.gold); g.box(27, 4, 12, 9, 7, 2, C.wood).box(29, 5, 14, 3, 3, 3, C.lime).box(32, 7, 14, 3, 3, 3, C.coral); } },
  bigTable: { w: 160, d: 32, h: 24, draw: (g) => {
    table(g, 160, 31, 13, C.tan); g.top(5, 5, 13, 150, 21, C.sand).top(6, 6, 13, 148, 19, C.tan);
    for (let i = 0; i < 5; i++) { const x = 18 + i * 32; g.top(x, 3, 13, 9, 6, C.white).box(x, 21, 13, 9, 6, 1, C.slate).box(x, 20, 14, 9, 1, 6, { top: C.silver, south: C.ice, east: C.slate }); cup(g, x + 12, 23, 13, [C.coral, C.gold, C.sky, C.leaf, C.pink][i]); }
    g.box(76, 13, 13, 5, 5, 8, C.ice);
  } },
  seat: { w: 16, h: 24, draw: (g) => { g.box(4, 4, 0, 8, 8, 1, C.ink).box(7, 7, 0, 2, 2, 6, C.slate).box(3, 3, 6, 10, 10, 2, C.slate); } },
  backSouth: { w: 16, h: 24, draw: (g) => g.box(3, 12, 7, 10, 2, 11, C.coal) },
  backNorth: { w: 16, h: 24, draw: (g) => g.box(3, 1, 7, 10, 2, 14, C.coal) },
  backCeo: { w: 16, h: 34, draw: (g) => g.box(1, 0, 5, 14, 3, 25, { top: C.coral, south: C.red, east: C.wine }) },
};

/** Un mueble ya dibujado: el lienzo y dónde queda, dentro de él, la esquina del fondo de su huella. w y d en píxeles de piso. */
export interface Sprite { canvas: HTMLCanvasElement; ox: number; oy: number; w: number; d: number }
const render = (s: Solid, f: number): Sprite => { const g = new Iso(s.w, s.d ?? 16, s.h); s.draw(g, f); g.outline(); return { canvas: g.canvas, ox: g.ox, oy: g.oy, w: s.w, d: s.d ?? 16 }; };
/** Un cuadro por animación. */
export const pieceFrames = (kind: string): Sprite[] => { const s = SOLIDS[kind]; if (!s) throw new Error(`Sin dibujo: ${kind}`); return Array.from({ length: s.frames ?? 1 }, (_, f) => render(s, f)); };
/** Las ventanas prendidas de un edificio, o null si no tiene. */
export function litPiece(kind: string): Sprite | null { const b = BUILDINGS[kind]; if (!b?.lit) return null; const g = new Iso(b.w, b.d, b.h); b.lit(g); return { canvas: g.canvas, ox: g.ox, oy: g.oy, w: b.w, d: b.d }; }
/** Caja suelta, para tabiques y marcos. */
export function boxSprite(w: number, d: number, h: number, faces: Parameters<Iso['box']>[6]): Sprite { const g = new Iso(w, d, h); g.box(0, 0, 0, w, d, h, faces); return { canvas: g.canvas, ox: g.ox, oy: g.oy, w, d }; }

const lcd = (kind: ScreenKind, f: number, w: number, h: number) => { const p = new Px(w + 2, h + 2); p.r(0, 0, w + 2, h + 2, C.coal); if (f < 0) p.r(1, 1, w, h, C.night).d(C.mauve, 2, 2, 3, 2); else screen(p, 1, 1, kind, f, w, h); return p.canvas; };
/** Quien trabaja está del lado sur: se ven las pantallas. */
function deskUp(g: Iso, kind: ScreenKind, f: number) {
  g.box(1, 1, 0, 46, 2, 11, C.brown).box(1, 1, 0, 3, 13, 11, C.wood).box(33, 3, 0, 14, 10, 11, C.wood).top(0, 0, 13, 48, 15, C.tan).south(0, 15, 11, 48, 2, C.wood).east(48, 0, 11, 15, 2, C.brown);
  const mon = (x: number, k: ScreenKind, w: number, h: number) => g.box(x + (w >> 1) - 1, 4, 13, 4, 3, 2, C.slate).box(x, 4, 15, w + 2, 2, h + 2, { top: C.slate, south: lcd(k, f, w, h), east: C.ink });
  if (kind === 'code') { mon(1, 'terminal', 12, 9); mon(17, kind, 14, 11); mon(33, 'graph', 12, 9); }
  else if (kind === 'ui') { mon(10, kind, 20, 12); g.box(37, 5, 13, 7, 5, 1, C.pink); }
  else { mon(6, kind, 15, 10); mon(26, kind === 'text' ? 'sheet' : 'charts', 13, 9); }
  g.top(18, 10, 13, 12, 3, C.silver); cup(g, 5, 9, 13, C.coral);
  if (kind === 'text') g.box(41, 3, 13, 5, 8, 4, C.white);
  if (kind === 'shield') g.box(42, 4, 13, 4, 3, 6, C.gold);
  if (kind === 'lab') g.box(42, 4, 13, 4, 4, 7, C.ice);
}
/** Quien trabaja está del lado norte: se le ve la cara por encima del monitor. */
function deskDown(g: Iso, kind: ScreenKind, f: number) {
  const boss = kind === 'ceo', a = boss ? C.wood : C.tan, b = boss ? C.brown : C.wood, c = boss ? C.bark : C.brown, p = new Px(48, 13);
  p.r(0, 0, 48, 13, b).r(3, 3, 19, 8, c).r(26, 3, 19, 8, c).r(4, 4, 17, 6, shade(b, 0.92)).r(27, 4, 17, 6, shade(b, 0.92)); if (boss) p.r(21, 4, 6, 5, C.gold);
  g.box(0, 1, 0, 48, 14, 13, { top: a, south: p.canvas, east: c });
  g.box(22, 8, 13, 4, 3, 2, C.slate).box(16, 8, 14, 16, 2, 9, C.coal);
  g.px.d(f >= 0 ? (f % 2 ? C.lime : C.leaf) : C.slate, g.ox + 14, g.oy + 17 - 18);
  g.top(4, 5, 13, 8, 6, C.white).top(5, 7, 13, 5, 1, C.grey); cup(g, 38, 8, 13, boss ? C.gold : C.coral);
  if (kind === 'terminal') g.box(40, 3, 13, 5, 4, 4, C.amber);
  if (kind === 'design') g.box(37, 3, 13, 9, 4, 1, C.pink);
  if (kind === 'graph') g.box(41, 3, 13, 5, 5, 6, C.lilac);
  if (kind === 'sheet') g.box(40, 3, 13, 6, 5, 2, C.slate).top(41, 4, 15, 3, 2, C.lime);
}
/** -1 apagado, 0 a 2 trabajando. */
export function deskFrames(kind: ScreenKind, facing: 'up' | 'down'): Sprite[] {
  return [-1, 0, 1, 2].map((f) => render({ w: 48, h: 32, draw: (g) => (facing === 'up' ? deskUp : deskDown)(g, kind, f) }, 0));
}
