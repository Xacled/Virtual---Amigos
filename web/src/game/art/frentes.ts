import { letter } from './carteles';
import type { Iso } from './isopx';
import { type Building, type Facade, awning, face, flat, walls } from './buildings';
import { C } from './palette';
import { Px } from './pixels';
import { K, dark, lite } from './texturas';

/** Los cuatro edificios de la ciudad donde se entra, vistos de afuera. Ocupan 14 × 8 tiles y la puerta doble cae en el medio del frente. */
const W = 224, D = 128, MID = W / 2;
/** Puerta doble de vidrio. */
function doors(f: Facade, color: string, h = 27) {
  f.r(MID - 19, 0, 38, h + 3, C.ink).r(MID - 18, 0, 36, h + 2, lite(color, 0.35)).r(MID - 16, 0, 32, h, color);
  for (const x of [MID - 14, MID + 1]) { f.r(x, 6, 13, h - 9, C.ink).r(x + 0.7, 6.7, 11.6, h - 10.4, '#f2c878').r(x + 0.7, 6.7, 11.6, 5, '#d79a55').light(x + 0.7, 6.7, 11.6, h - 10.4, C.cream); for (let i = 0; i < 8; i += 0.34) f.r(x + 2 + i * 0.6, 12 + i, 1.4, 0.34, '#ffe9b8'); f.r(x + 1, 2, 11, 2.4, dark(color, 0.25)); }
  return f.r(MID - 3, 12, 1.4, 7, C.gold).r(MID + 1.6, 12, 1.4, 7, C.gold).r(MID - 21, 0, 42, 1.6, C.silver);
}
/** Vidriera grande con luz adentro. */
function pane(f: Facade, x: number, up: number, w: number, h: number, frame: string, inside: (x: number, up: number, w: number, h: number) => void) {
  f.r(x - 1.4, up - 1.4, w + 2.8, h + 2.8, C.ink).r(x - 0.7, up - 0.7, w + 1.4, h + 1.4, frame).r(x + 1, up + 1, w - 2, h - 2, '#e9b768').r(x + 1, up + h * 0.55, w - 2, h * 0.45 - 1, '#f5cf86').light(x + 1, up + 1, w - 2, h - 2, 'rgba(255,214,130,.85)'); inside(x, up, w, h);
  for (let i = x + w / 3; i < x + w - 3; i += w / 3) f.r(i, up, 1, h, frame).light(i, up, 1, h, '#5a3b2c'); for (let i = 0; i < h - 3; i += 0.34) f.r(x + 3 + i * 0.6, up + 1.4 + i, 2.4, 0.34, '#fbe3b4');
  return f.r(x - 2, up - 3, w + 4, 1.7, lite(frame, 0.3));
}
const bulbs = (f: Facade, x: number, up: number, w: number, step = 6) => { for (let i = x; i < x + w; i += step) f.r(i, up, 2, 2, C.cream).r(i + 0.4, up + 1, 0.7, 0.7, C.white).light(i, up, 2, 2, C.white); return f; };
/** Mesas y lámparas detrás del vidrio. */
const diners = (f: Facade) => (x: number, up: number, w: number, h: number) => { for (let i = x + 8; i < x + w - 6; i += 17) { f.r(i - 0.4, up + h - 6, 0.7, 5, C.brown).r(i - 3, up + h - 8, 6.6, 2.4, C.coral).r(i - 5, up + 5, 11, 1.4, C.bone).r(i, up + 1, 1, 4, C.brown).r(i - 7, up + 1, 1.6, 7, C.wood).r(i + 6.6, up + 1, 1.6, 7, C.wood).r(i - 1, up + 6.4, 2, 2, C.leaf); } };
const shelf = (f: Facade) => (x: number, up: number, w: number, h: number) => { const cs = [C.coral, C.leaf, C.sky, C.gold, C.lilac, C.wine]; for (let r = 0; r < 3; r++) { f.r(x + 1, up + 1 + r * 8, w - 2, 1, C.brown); for (let i = x + 2, k = r; i < x + w - 4; i += 2.4, k++) if (up + 3 + r * 8 < up + h - 6) f.r(i, up + 2 + r * 8, 2, 4 + (k % 3), cs[(k * 5 + r) % 6]); } };

const RESTO: Building = (() => {
  const h = 50, body = (f: Facade, w: number, front: boolean) => {
    f.plaster('#e2a263').r(0, 0, w, 11, '#8c4640').r(0, 11, w, 0.7, lite('#8c4640', 0.4)).r(0, h - 6, w, 6, '#8c4640').r(0, h - 1.4, w, 1.4, lite('#8c4640', 0.35)).r(0, h - 6.7, w, 0.7, dark('#8c4640', 0.4));
    for (let x = 0; x <= w - 5; x += (w - 5) / (front ? 4 : 2)) if (!front || Math.abs(x + 2 - MID) > 30) f.r(x, 0, 5, h - 6, '#c4643c').r(x, 0, 0.7, h - 6, lite('#c4643c', 0.3)).r(x + 4, 0, 1, h - 6, dark('#c4643c', 0.3));
    if (front) { pane(f, 13, 9, 70, 22, C.bone, diners(f)); pane(f, W - 83, 9, 70, 22, C.bone, diners(f)); doors(f, '#8f2f38'); }
    else for (const x of [14, 74]) { pane(f, x, 12, 40, 19, C.bone, diners(f)); f.pots(x + 2, 5, 36); }
  }, S = face(W, h, 'south', 71, (f) => body(f, W, true)), E = face(D, h, 'east', 72, (f) => body(f, D, false));
  return { w: W, d: D + 10, h: h + 30, draw: (g) => {
    walls(g, W, D, S.day, E.day); flat(g, W, D, h, '#a8564a', false);
    // La chimenea de la cocina y unas macetas en la terraza.
    g.box(24, 20, h, 18, 16, 20, { top: '#7a3a3c', south: '#b0604c', east: '#8c4640' }).box(22, 18, h + 20, 22, 20, 3, '#8c4640').top(28, 24, h + 23, 10, 8, C.ink); g.box(150, 26, h, 30, 18, 9, { top: C.silver, south: C.grey, east: C.slate }).top(154, 30, h + 9, 9, 9, C.slate).top(167, 30, h + 9, 9, 9, C.slate);
    for (const x of [60, 84, 108]) { g.box(x, 100, h, 16, 7, 5, C.wood).box(x + 1, 101, h + 5, 14, 5, 4, { top: C.lime, south: C.leaf, east: C.green }); }
    awning(g, 10, D, 35, 76, C.red); awning(g, W - 86, D, 35, 76, C.red); awning(g, MID - 22, D, 38, 44, C.gold);
  }, lit: (g) => walls(g, W, D, S.lit, E.lit) };
})();

const CINE: Building = (() => {
  const h = 74, wall = '#7a2a3e', body = (f: Facade, w: number, front: boolean) => {
    f.plaster(wall).r(0, 0, w, 7, C.brown).r(0, 7, w, 0.7, C.gold);
    for (let x = 6; x < w - 4; x += 14) if (!front || Math.abs(x - MID) > 44) f.r(x, 40, 5, h - 44, lite(wall, 0.12)).r(x, 40, 0.7, h - 44, lite(wall, 0.35)).r(x + 4, 40, 1, h - 44, dark(wall, 0.35));
    f.r(0, h - 4, w, 4, C.gold).r(0, h - 1, w, 1, C.cream).r(0, h - 7, w, 1, C.gold);
    if (front) {
      // Torre central con escalones de luz.
      for (const [d, c] of [[42, '#93304a'], [34, '#5a1c30'], [26, '#93304a']] as const) f.r(MID - d, 34, d * 2, h - 34, c).r(MID - d, 34, 1, h - 34, C.gold).r(MID + d - 1, 34, 1, h - 34, C.gold).light(MID - d, 56, 1, h - 62, C.gold).light(MID + d - 1, 56, 1, h - 62, C.gold);
      doors(f, '#5a1c30', 25);
      for (const [x, a, b, c] of [[2, C.navy, C.gold, C.coral], [28, C.pine, C.cream, C.pink], [164, C.plum, C.sky, C.gold], [193, C.wine, C.lime, C.ice]] as const) { f.r(x - 1, 9, 26, 33, C.ink).r(x, 10, 24, 31, C.gold).r(x + 1.4, 11.4, 21, 28, a).r(x + 6, 24, 12, 11, b).r(x + 8, 22, 8, 15, b).r(x + 4, 15, 16, 3, c).r(x + 6, 13, 12, 1, C.bone).light(x + 1.4, 11.4, 21, 28, 'rgba(255,240,200,.55)'); }
    } else for (const x of [16, 52, 88]) { f.r(x - 1, 11, 26, 28, C.ink).r(x, 12, 24, 26, C.gold).r(x + 1.4, 13.4, 21, 23, '#4e1a2c').r(x + 1.4, 24, 21, 0.7, C.gold); }
  }, S = face(W, h, 'south', 81, (f) => body(f, W, true)), E = face(D, h, 'east', 82, (f) => body(f, D, false));
  // La marquesina, con las lamparitas alrededor.
  const sign = (w: number, front: boolean) => face(w, 17, front ? 'south' : 'east', 5, (f) => { f.r(0, 0, w, 17, C.gold).r(1.4, 3, w - 2.8, 11, C.bone).light(1.4, 3, w - 2.8, 11, 'rgba(255,240,200,.42)'); bulbs(f, 2, 0.4, w - 3, 5); bulbs(f, 2, 14.6, w - 3, 5); if (front) letter(f.day.ctx, 'FUNCIÓN CONTINUA', (w / 2) * K, 8.5 * K + 1, 28, '#3a0f1e'); });
  const A = sign(88, true), B = sign(14, false);
  return { w: W, d: D + 14, h: h + 34, draw: (g) => {
    walls(g, W, D, S.day, E.day); flat(g, W, D, h, C.gold); g.box(MID - 26, 60, h, 52, D - 60, 14, { top: '#93304a', south: '#93304a', east: '#5a1c30' }).top(MID - 26, 60, h + 14, 52, D - 60, C.gold).top(MID - 24, 62, h + 14, 48, D - 64, '#5a1c30');
    g.top(MID - 44, D, 46, 88, 14, dark(C.gold, 0.2)).south(MID - 44, D + 14, 29, 88, 17, A.day).east(MID + 44, D, 29, 14, 17, B.day);
  }, lit: (g) => { walls(g, W, D, S.lit, E.lit); g.south(MID - 44, D + 14, 29, 88, 17, A.lit).east(MID + 44, D, 29, 14, 17, B.lit); } };
})();

const DISCO: Building = (() => {
  const h = 62, wall = '#35225a', cs = [C.pink, C.lilac, C.sky, C.lime, C.gold, C.coral], body = (f: Facade, w: number, front: boolean) => {
    f.plaster(wall).r(0, 0, w, 6, '#1c1033').r(0, h - 5, w, 5, '#1c1033');
    const tube = (x: number, up: number, a: number, b: number, c: string) => { f.r(x - 1, up - 1, a + 2, b + 2, dark(c, 0.55)).r(x, up, a, b, c).r(x + 0.4, up + 0.4, Math.max(0.4, a - 0.8), Math.max(0.4, b - 0.8), lite(c, 0.5)); f.light(x, up, a, b, lite(c, 0.25)); };
    for (let y = 14; y < h - 6; y += 12) f.r(0, y, w, 0.7, dark(wall, 0.35)).r(0, y + 0.7, w, 0.4, lite(wall, 0.12)); for (let x = 16; x < w; x += 24) f.r(x, 6, 0.7, h - 11, dark(wall, 0.35));
    tube(0, h - 7, w, 1.4, C.pink); if (front) { tube(0, 7, MID - 32, 0.8, C.sky); tube(MID + 32, 7, w - MID - 32, 0.8, C.sky); } else tube(0, 7, w, 0.8, C.sky);
    // El ecualizador que trepa por el frente.
    for (let x = 8, i = 0; x < w - 8; x += 9, i++) { if (front && Math.abs(x + 2 - MID) < 38) continue; const n = 2 + ((i * 7 + 3) % 5); for (let j = 0; j < n; j++) tube(x, 13 + j * 7, 5, 3.4, cs[(j + Math.floor(i / 3)) % 6]); }
    if (front) { f.r(MID - 32, 0, 64, 40, '#1c1033'); for (const [d, c] of [[30, C.pink], [26, C.sky]] as const) { tube(MID - d, 0, 1.4, 12 + d * 0.9, c); tube(MID + d - 1.4, 0, 1.4, 12 + d * 0.9, c); tube(MID - d, 12 + d * 0.9, d * 2, 1.4, c); } doors(f, '#4e2a62', 26); }
  }, S = face(W, h, 'south', 91, (f) => body(f, W, true)), E = face(D, h, 'east', 92, (f) => body(f, D, false));
  const ball = new Px(30, 30, K); for (let y = 0; y < 30; y += 2.67) for (let x = 0; x < 30; x += 2.67) { const u = (x - 13.7) / 14, v = (y - 13.7) / 14, d = Math.hypot(u, v); if (d < 1) ball.r(x, y, 2.33, 2.33, d > 0.86 ? '#6d6a90' : (Math.round(x * 3 + y * 7) % 5 === 0 ? C.white : u + v < -0.5 ? '#e6f1ff' : u + v < 0.3 ? '#a9b6dc' : '#7f86b8')); }
  return { w: W, d: D + 2, h: h + 48, draw: (g) => {
    walls(g, W, D, S.day, E.day); flat(g, W, D, h, '#4e3a80', false); g.box(MID - 20, 54, h, 40, 40, 8, { top: '#4e3a80', south: '#35225a', east: '#241640' }).box(MID - 3, 71, h + 8, 6, 6, 6, C.grey); g.stand(ball.canvas, MID, 74, h + 13);
    for (const x of [30, 180]) g.box(x, 96, h, 10, 10, 4, C.slate).box(x + 1, 98, h + 4, 8, 8, 8, { top: '#6a7090', south: C.cream, east: '#4b4d63' });
  }, lit: (g) => walls(g, W, D, S.lit, E.lit) };
})();

const LIBROS: Building = (() => {
  const h = 54, stone = '#d8c8a8', body = (f: Facade, w: number, front: boolean) => {
    f.bricks('#a65f4a').r(0, 0, w, 10, stone).r(0, 10, w, 0.7, dark(stone, 0.35)).r(0, h - 8, w, 8, stone).r(0, h - 8.7, w, 0.7, dark(stone, 0.45)).r(0, h - 1, w, 1, lite(stone, 0.4)); for (let x = 3; x < w; x += 7) f.r(x, h - 7, 4, 2.4, dark(stone, 0.18));
    if (front) {
      for (const x of [14, 42, W - 60, W - 32]) { pane(f, x, 14, 18, 26, C.wood, shelf(f)); f.r(x - 2, 41, 22, 3, stone).r(x + 7, 41, 4, 5, lite(stone, 0.2)); }
      f.r(MID - 44, 0, 88, h - 8, lite(stone, 0.12)); for (const x of [-41, -29, 22, 34]) { const X = MID + x; f.r(X - 1, 10, 9, 3, stone).r(X, 12, 7, h - 24, '#f1e6cc').r(X, 12, 1, h - 24, C.white).r(X + 5, 12, 2, h - 24, dark(stone, 0.15)).r(X + 2.4, 12, 0.4, h - 24, dark(stone, 0.12)).r(X - 1, h - 12, 9, 3, stone); } doors(f, '#5a3b2c', 29);
    } else for (const x of [12, 40, 68, 96]) { pane(f, x, 14, 18, 26, C.wood, shelf(f)); f.r(x - 2, 41, 22, 3, stone); }
  }, S = face(W, h, 'south', 101, (f) => body(f, W, true)), E = face(D, h, 'east', 102, (f) => body(f, D, false));
  return { w: W, d: D + 14, h: h + 38, draw: (g) => {
    walls(g, W, D, S.day, E.day);
    // Techo a dos aguas de pizarra, el frontón y la escalinata.
    for (let i = 0; i < 40; i++) g.box(4 + i, 4 + i, h + i * 0.45, W - 8 - i * 2, D - 8 - i * 2, 0.5, { top: i % 4 ? '#4f6f7c' : '#426070', south: '#3a5563', east: '#2f4653' });
    for (let i = 0; i < 46; i++) g.south(MID - 46 + i, D + 1, h - 3 + i * 0.42, 92 - i * 2, 0.8, i < 3 ? C.silver : lite(stone, 0.18));
    for (let i = 0; i < 3; i++) g.box(MID - 44 + i * 3, D, 0, 88 - i * 6, 13 - i * 4, 1.6 + i * 1.6, { top: C.bone, south: C.silver, east: C.grey }); doorsOver(g);
  }, lit: (g) => walls(g, W, D, S.lit, E.lit) };
})();
/** La escalinata no tapa el paso: una alfombra marca la entrada. */
function doorsOver(g: Iso) { for (let i = 0; i < 3; i++) g.top(MID - 13, D + (i ? 13 - (3 - i) * 4 : 0), 1.7 + (2 - i) * 1.6, 26, i ? 4 : 5, '#8f2f38'); }

export const FRONT_ART: Record<string, Building> = { 'frente-resto': RESTO, 'frente-cine': CINE, 'frente-disco': DISCO, 'frente-libros': LIBROS };
