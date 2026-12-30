import { type Building, type Facade, awning, face, flat, px, walls } from './buildings';
import { letter, wide } from './carteles';
import type { Iso } from './isopx';
import { C } from './palette';
import { Px } from './pixels';
import { K, dark, lite, rnd } from './texturas';

/**
 * Los edificios que sirven para algo: cada uno con su forma, para reconocerlo de lejos sin leer el cartel.
 * Las medidas van en píxeles del mapa (16 por tile) y tienen que coincidir con su lugar en `city.ts` o `nueva.ts`.
 */
const E = 1 / K, INK = C.ink;
/** De noche brillan las letras de los carteles que van sueltos sobre el techo. */
const litSign = (g: Iso, text: string, mid: number, y: number, z: number, h: number, size: number, ink: string) => { const p = new Px(Math.ceil(wide(text, size) / K) + 4, h); letter(p.ctx, text, p.w / 2, h / 2, size / K, ink); g.south(Math.round(mid - p.w / 2), y, z, p.w, h, p.canvas); };
interface Plan {
  /** Paredes: ancho, fondo y alto. */
  w: number; d: number; h: number;
  /** Cuánto sube lo que va arriba, y cuánto sobresale el alero. */
  up: number; over?: number; seed: number;
  front: (f: Facade) => void; side: (f: Facade) => void; top: (g: Iso) => void;
  /** Lo que además se prende de noche. Va sin decimales. */
  glow?: (g: Iso) => void;
}
const build = ({ w, d, h, up, over = 0, seed, front, side, top, glow }: Plan): Building => {
  const s = face(w, h, 'south', seed, front), e = face(d, h, 'east', seed + 50, side);
  return { w: w + over * 2, d: d + over * 2, h: h + up, draw: (g) => { walls(g, w, d, s.day, e.day); top(g); }, lit: (g) => { walls(g, w, d, s.lit, e.lit); glow?.(g); } };
};

/* ───────── Herramientas ───────── */
const oval = (p: Px, cx: number, cy: number, rx: number, ry: number, c: string) => { for (let y = -ry + E / 2; y < ry; y += E) { const a = rx * Math.sqrt(1 - (y / ry) ** 2); p.r(cx - a, cy + y - E / 2, a * 2, E, c); } return p; };
/** Hueco con la parte de arriba redonda. */
const arch = (f: Facade, x: number, up: number, w: number, h: number, c: string) => { const r = w / 2; f.r(x, up, w, h - r, c); for (let y = 0; y < r; y += E) { const a = Math.sqrt(r * r - y * y); f.r(x + r - a, up + h - r + y, a * 2, E, c); } return f; };
const board = (f: Facade, text: string, cx: number, up: number, w: number, bg: string, ink: string = C.white, size = 32) => {
  const W = Math.max(w, wide(text, size) / K + 8), x = Math.round(cx - W / 2); f.r(x - 1, up - 1, W + 2, 15, INK).r(x, up, W, 13, bg).r(x, up + 12.3, W, 0.7, lite(bg, 0.35)).r(x, up, W, 0.7, dark(bg, 0.35)).r(x + 1.4, up + 1.4, W - 2.8, 0.4, lite(bg, 0.3)).r(x + 1.4, up + 11, W - 2.8, 0.4, lite(bg, 0.3));
  letter(f.day.ctx, text, cx * K, (f.h - up - 6.5) * K + 1, size, ink); letter(f.glow.ctx, text, cx, f.h - up - 6.2, size / K, ink); return f.light(x + 2, Math.round(up) + 1, Math.floor(W) - 4, 1, ink).light(x + 2, Math.round(up) + 11, Math.floor(W) - 4, 1, ink);
};
/** Persiana de chapa. */
const roller = (f: Facade, x: number, w: number, h: number, c: string = C.silver) => { f.r(x - 1.4, 0, w + 2.8, h + 1.4, INK).r(x, 0, w, h, c); for (let j = 2; j < h; j += 3) f.r(x, j, w, 0.7, dark(c, 0.25)).r(x, j + 0.7, w, 0.4, lite(c, 0.5)); return f; };
/** Vidrio con luz adentro. */
const pane = (f: Facade, x: number, up: number, w: number, h: number, frame: string, back = '#f0c67c') => f.r(x - 1.7, up - 1.7, w + 3.4, h + 3.4, INK).r(x - 1, up - 1, w + 2, h + 2, frame).r(x, up, w, h, back).r(x, up + h * 0.6, w, h * 0.4, lite(back, 0.22)).light(x, up, w, h, 'rgba(255,220,140,.8)');
const shine = (f: Facade, x: number, up: number, h: number) => { for (let i = 0; i < h; i += E) f.r(x + i * 0.6, up + i, 2.2, E, '#fdf3d6').r(x + 3.4 + i * 0.6, up + i, 0.7, E, '#fdf3d6'); return f; };
const step = (f: Facade, x: number, w: number) => f.r(x, 0, w, 1.7, C.silver).r(x, 1.4, w, 0.4, C.white);

interface Roof { color: string; east: string; /** Redondo en vez de a dos aguas. */ curve?: boolean; /** Cuánto se achica por los costados: a cuatro aguas. */ hip?: number; /** Corta la punta. */ stop?: number; /** Cada cuánto va una línea de tejas. */ row?: number; /** Colores propios sobre la falda del frente. */ paint?: (i: number, dab: (x: number, w: number, c: string) => void) => void }
/** Techo hecho por capas, con la cumbrera de lado a lado. */
function roof(g: Iso, x: number, y: number, z: number, w: number, d: number, rise: number, { color, east, curve, hip = 0, stop = d / 2, row = 4, paint }: Roof) {
  const half = d / 2, high = (i: number) => rise * (curve ? Math.sin((Math.min(i, half) / half) * (Math.PI / 2)) : i / half), S = 0.5;
  for (let i = 0; i < stop; i += S) {
    const a = high(i), h = Math.max(high(i + S) - a, E), c = i < 1 ? lite(color, 0.25) : i % row < S ? dark(color, 0.24) : i % row < S * 2 ? lite(color, 0.12) : color, s = hip * i;
    g.box(x + s, y + i, z + a, w - s * 2, d - i * 2, h, { top: c, south: c, east: hip ? dark(c, 0.26) : east });
    paint?.(i, (from, wide, tone) => { const px0 = Math.max(from, s), len = Math.min(from + wide, w - s) - px0; if (len <= 0) return; g.top(x + px0, y + d - i - S, z + a + h, len, S, tone).south(x + px0, y + d - i, z + a, len, h, tone); });
  }
  if (!hip) for (let i = 0; i < half; i += S) { const a = high(i); g.east(x + w, y + i, z + a - 1.4, S, 2, dark(color, 0.4)).east(x + w, y + d - i - S, z + a - 1.4, S, 2, dark(color, 0.4)); }
  return z + high(stop);
}
/** Tejas: algunas de otro tono. */
const shingles = (w: number, c: string, row = 4) => (i: number, dab: (x: number, w: number, c: string) => void) => { const r = Math.floor(i / row); if (i % row < 1) return; for (let n = 0, x = r % 2 ? 3 : 0; x < w - 6; x += 6, n++) { const v = rnd(n, r, 12); if (v < 0.13) dab(x, 6, dark(c, 0.12)); else if (v > 0.88) dab(x, 6, lite(c, 0.12)); dab(x, E, dark(c, 0.2)); } };
const tint = (p: Px, c: string) => { const o = new Px(p.w, p.h, p.k); o.img(p.canvas, 0, 0); o.ctx.globalCompositeOperation = 'source-in'; o.r(0, 0, p.w, p.h, c); return o.canvas; };
/** Figura recortada con espesor, paralela al frente. */
function slab(g: Iso, p: Px, x: number, y: number, z: number, deep: number, edge: string) { p.outline(); const side = tint(p, edge), back = tint(p, INK); g.south(x, y - deep - E, z, p.w, p.h, back); for (let j = deep; j > 0; j -= E) g.south(x, y - j, z, p.w, p.h, side); g.south(x, y, z, p.w, p.h, p.canvas); }
const stand = (g: Iso, p: Px, x: number, y: number, z: number) => { p.outline(); g.stand(p.canvas, x, y, z); };
const post = (g: Iso, x: number, y: number, z: number, h: number, c: string = C.slate) => g.box(x, y, z, 2, 2, h, c);
/** Dibujo por letras: cada una es un color, y el punto, nada. */
const pixels = (f: { r: (x: number, y: number, w: number, h: number, c: string) => unknown }, x: number, y: number, size: number, rows: string[], c: string, flip = false) => rows.forEach((l, j) => [...l].forEach((v, i) => { if (v !== '.') f.r(x + i * size, y + (flip ? rows.length - 1 - j : j) * size, size, size, c); }));

/* ───────── Centro comercial ───────── */
/** Casita con horno de leña y un pan enorme en el techo. */
const PAN = build({ w: 80, d: 96, h: 46, up: 58, over: 4, seed: 5,
  front: (f) => {
    f.plaster('#f0d2a0').bricks('#b9694f', 0, 9).r(0, 9, 80, 1, lite('#b9694f', 0.4)); for (const x of [0, 76]) f.r(x, 0, 4, 46, '#8a4f36').r(x, 0, 0.7, 46, '#b9764f');
    pane(f, 7, 9, 42, 17, '#8a4f36'); for (const up of [9, 16]) { f.r(7, up, 42, 1.4, '#a8653f').r(7, up + 1, 42, 0.4, C.sand); for (let i = 0, x = 9; x < 45; x += 7, i++) if ((i + up) % 2) f.r(x, up + 1.4, 6, 2.7, '#d0893f').r(x + 0.7, up + 4, 4.6, 0.7, '#eebd6c').r(x + 1.4, up + 2.4, 0.7, 1.4, '#f6dba0').r(x + 3.4, up + 2.4, 0.7, 1.4, '#f6dba0'); else f.r(x + 0.7, up + 1.4, 4, 4, '#a8653f').r(x + 1.4, up + 4.4, 2.6, 0.7, '#e2a45a').r(x + 2, up + 2, 1.4, 1.4, '#6d3d2a'); } shine(f, 34, 12, 11);
    arch(f, 56, 0, 18, 29, INK); arch(f, 57, 0, 16, 28, '#8a4f36'); arch(f, 59, 8, 12, 18, '#f0c67c').r(64.6, 8, 0.8, 18, '#8a4f36').r(70, 9, 1, 3, C.gold).r(59, 2, 12, 4, '#6d3d2a').light(59, 8, 12, 14); step(f, 54, 22); board(f, 'Panadería', 40, 32, 64, '#a4482f', C.cream);
  },
  side: (f) => {
    f.plaster('#f0d2a0').bricks('#b9694f', 0, 9).r(0, 9, 96, 1, lite('#b9694f', 0.4)).window(10, 15, 15, 17, C.bone, '#a4482f').pots(9, 10, 17).window(74, 15, 14, 17, C.bone, '#a4482f').pots(73, 10, 16);
    // El horno, con el fuego prendido.
    f.bricks('#a65f4a', 0, 1).r(36, 0, 28, 30, INK); for (let j = 0; j < 29; j += 4) for (let i = 0; i < 27; i += 6) f.r(37 + i, j, 5.6, 3.6, (i + j) % 5 ? '#a65f4a' : '#bd735a'); arch(f, 42, 5, 16, 18, '#6b382e'); arch(f, 44, 6, 12, 14, '#2c1520'); f.r(45, 6, 10, 3, '#7a3a22'); for (const [x, h, c] of [[46, 6, C.coral], [49, 9, C.amber], [52, 5, C.coral], [50, 5, C.cream]] as const) f.r(x, 8, 2, h, c); f.light(45, 7, 10, 11, '#ffb04a');
  },
  top: (g) => {
    const c = '#c8583a'; roof(g, -4, -4, 46, 88, 104, 30, { color: c, east: '#c9a879', paint: shingles(88, c) }); g.east(80 + 4.4, 40, 54, 14, 13, (() => { const p = new Px(14, 13, K); oval(p, 7, 6.5, 6.4, 6.4, INK); oval(p, 7, 6.5, 5.4, 5.4, C.bone); oval(p, 7, 6.5, 4, 4, '#e9b768'); p.r(6.6, 2, 0.8, 9, C.bone).r(3, 6.1, 8, 0.8, C.bone); return p.canvas; })());
    g.box(60, 22, 58, 13, 13, 34, { top: INK, south: '#a65f4a', east: '#7d4336' }).box(58, 20, 90, 17, 17, 3, '#8a4f36').top(61, 23, 93, 11, 11, INK); for (let z = 62; z < 90; z += 4) g.south(60, 35, z, 13, 0.7, '#7d4336').east(73, 22, z, 13, 0.7, '#5f3229');
    const p = new Px(56, 25, K); oval(p, 28, 13, 26, 10.5, '#a45a2a'); oval(p, 28, 11.6, 25, 9, '#d58d3f'); oval(p, 27, 9, 20, 5, '#eab35f'); for (const x of [12, 22, 32, 42]) for (let i = 0; i < 9; i += E) p.r(x + 3 - i * 0.55, 5 + i, 2.4, E, i < 1.4 ? '#c47a35' : '#fbe0a6'); post(g, 22, 84, 50, 12, '#6d3d2a'); post(g, 56, 84, 50, 12, '#6d3d2a'); slab(g, p, 12, 90, 58, 5, '#8a4a22'); awning(g, 4, 96, 32, 48, '#d9602f');
  } });

/** Vivero: paredes de listones y un invernadero de vidrio encima. */
const FLORES = build({ w: 80, d: 86, h: 44, up: 40, over: 5, seed: 11,
  front: (f) => {
    f.r(0, 0, 80, 44, '#eef3df'); for (let x = 0; x < 80; x += 5) f.r(x, 0, 0.7, 44, '#c5d3b4').r(x + 0.7, 0, 0.4, 44, C.white); f.r(0, 0, 80, 4, '#4f7a55'); for (const x of [0, 76]) f.r(x, 0, 4, 44, '#3f7f58').r(x, 0, 0.7, 44, '#6fb07c');
    pane(f, 7, 8, 42, 19, '#3f7f58', '#cfe9d0'); for (let i = 0, x = 9; x < 46; x += 6.4, i++) { const c = [C.coral, C.pink, C.gold, C.lilac, C.white, C.red][i % 6]; f.r(x, 8, 5, 5, i % 2 ? '#8fb8c8' : '#c98a5a').r(x + 2, 13, 0.7, 5, C.green).r(x, 15, 5, 3, C.leaf).r(x, 18, 2.4, 2.4, c).r(x + 2.7, 18.7, 2.4, 2.4, c).r(x + 1.4, 20.4, 2.4, 2.4, lite(c, 0.25)); } shine(f, 36, 10, 12);
    f.door(58, '#3f7f58', 13, 25); for (let i = 0; i < 13; i += 2.4) f.r(58 + i, 24.5 + (i % 5) * 0.4, 2.6, 2.6, [C.pink, C.leaf, C.coral, C.leaf, C.gold][Math.floor(i / 2.4) % 5]); board(f, 'Flores', 40, 30, 58, '#2f7a5b', C.white);
    for (let i = 0; i < 46; i++) { const x = rnd(i, 1, 4) * 7, y = 44 - rnd(i, 2, 4) * 34; f.r(x, y, 2.4, 2, rnd(i, 3) < 0.2 ? C.pink : rnd(i, 4) < 0.5 ? C.leaf : C.green); }
  },
  side: (f) => { f.r(0, 0, 86, 44, '#eef3df'); for (let x = 0; x < 86; x += 5) f.r(x, 0, 0.7, 44, '#c5d3b4'); f.r(0, 0, 86, 4, '#4f7a55').r(0, 41, 86, 3, '#3f7f58'); for (const x of [8, 34, 60]) { pane(f, x, 12, 18, 22, '#3f7f58', '#bfe0d8'); for (let i = 0; i < 14; i++) f.r(x + rnd(i, x, 6) * 15, 12 + rnd(i, x, 7) * 11, 3, 3, rnd(i, x, 8) < 0.3 ? [C.pink, C.gold, C.coral][i % 3] : i % 2 ? C.leaf : C.green); f.r(x + 8.6, 12, 0.8, 22, '#3f7f58').pots(x - 1, 6, 20); } },
  top: (g) => {
    const glassy = '#9fd3d6', plants = [C.leaf, C.green, '#7cc06a', C.pink, C.gold];
    roof(g, -3, -3, 44, 86, 92, 32, { color: glassy, east: '#86bcc4', row: 99, paint: (i, dab) => { for (let n = 0; n < 9; n++) { const q = rnd(n, Math.floor(i / 3), 21); if (i < 30 && q < 0.62 - i / 60) dab(2 + n * 9.4 + q * 3, 6, mixGlass(plants[Math.floor(q * 37) % 5])); } if (i % 11.5 < 1) dab(0, 86, C.white); else for (let x = 0; x <= 85; x += 9.4) dab(x, 1.2, C.white); if (i > 44.5) dab(0, 86, '#3f7f58'); } });
    for (let y = 0; y < 86; y += 10) { const i = Math.min(y + 3, 89 - y), h = (32 * i) / 46; g.east(83.4, y, 44, 1.4, h, C.white); } g.east(83.4, 15, 56, 56, 1.2, C.white);
    // Los escalones con macetas, en la vereda del local.
    for (const [z, y, dd] of [[8, 87, 4], [4, 91, 4]]) { g.box(6, y, 0, 46, dd, z, { top: '#c98a5a', south: '#a8653f', east: '#7a4536' }); for (let i = 0, x = 8; x < 49; x += 7, i++) { const c = [C.coral, C.gold, C.pink, C.lilac, C.white][(i + z) % 5]; g.box(x, y + 0.6, z, 4, 3, 3, '#d9774c').box(x - 0.6, y, z + 3, 5, 4, 2.6, C.leaf).box(x + 0.4, y + 0.7, z + 5.4, 3, 2.4, 1.7, c); } }
  }, glow: (g) => { for (let x = 6; x < 80; x += 9) g.south(x, 88, 48, 5, 5, 'rgba(200,255,220,.28)'); } });
function mixGlass(c: string) { return lite(c, 0.28); }

const ALIEN = ['..a.....a..', '...a...a...', '..aaaaaaa..', '.aa.aaa.aa.', 'aaaaaaaaaaa', 'a.aaaaaaa.a', 'a.a.....a.a', '...aa.aa...'], BUG = ['...aa...', '..aaaa..', '.aaaaaa.', 'aa.aa.aa', 'aaaaaaaa', '..a..a..', '.a.aa.a.', 'a.a..a.a'];
/** Sala de juegos: un gabinete gigante, con su palanca y sus botones en el techo. */
const JUEGOS = build({ w: 80, d: 96, h: 58, up: 54, seed: 17,
  front: (f) => {
    f.r(0, 0, 80, 58, '#3b2a6e').r(0, 0, 80, 4, '#1c1033'); for (const [x, c] of [[0, C.pink], [77, C.sky]] as const) f.r(x, 0, 3, 58, dark(c, 0.3)).r(x + 1, 0, 1, 58, lite(c, 0.4)).light(x + 1, 0, 1, 58, c);
    f.r(5, 5, 48, 20, INK).r(6, 6, 46, 18, '#251848'); for (let i = 0, x = 8; x < 48; x += 11, i++) { const c = [C.coral, C.sky, C.gold, C.lime][i]; f.r(x, 6, 9, 15, dark(c, 0.35)).r(x, 6, 1, 15, c).r(x + 1.7, 13, 6, 5.4, INK).r(x + 2.4, 13.7, 4.6, 4, c).r(x + 3.4, 15, 1.4, 1.4, C.white).r(x + 1, 10.7, 7.6, 1.4, lite(c, 0.4)).r(x + 1, 19, 7.4, 1.4, C.cream).light(x + 2, 14, 5, 4, c).light(x + 1, 19, 7, 1); }
    f.r(56, 0, 19, 27, C.sky).r(57, 0, 17, 26, INK).r(58, 0, 15, 25, '#6a4a9c').r(60, 5, 11, 17, '#251848').light(56, 0, 1, 27, C.sky).light(74, 0, 1, 27, C.sky).light(56, 26, 19, 1, C.sky); pixels(f, 61, 9, 1.1, BUG, C.lime, true);
    board(f, 'Juegos', 40, 29, 66, '#b8327a', C.cream);
    f.r(5, 45, 70, 11, INK); for (const [x, c] of [[8, C.lime], [24, C.pink], [40, C.gold], [56, C.sky]] as const) { pixels(f, x + 1, 46.4, 1, ALIEN, c, true); f.light(x + 3, 48, 7, 5, c); }
  },
  side: (f) => { f.r(0, 0, 96, 58, '#4a358a').r(0, 0, 96, 4, '#1c1033'); for (let i = 0; i < 5; i++) f.r(0, 5 + i * 2.4, 96, 1.2, [C.pink, C.coral, C.gold, C.lime, C.sky][i]); for (let i = 0; i < 26; i++) f.r(rnd(i, 1, 31) * 94, 22 + rnd(i, 2, 31) * 33, 1, 1, i % 3 ? '#8d78cf' : C.cream); pixels(f, 12, 25, 2.7, ALIEN, C.lime, true); pixels(f, 56, 25, 3.2, BUG, C.pink, true); f.light(18, 34, 16, 6, 'rgba(167,212,106,.6)').light(60, 34, 16, 6, 'rgba(238,143,176,.6)').r(0, 55, 96, 3, C.pink).light(0, 56, 96, 1, C.pink); },
  top: (g) => {
    flat(g, 80, 96, 58, '#6a4a9c', false); g.box(8, 14, 58, 64, 70, 6, { top: '#2b2140', south: C.pink, east: dark(C.pink, 0.35) }).top(10, 16, 64, 60, 66, '#3b2a6e');
    // La palanca y tres botones.
    const dish = new Px(34, 18, K); oval(dish, 17, 9, 16, 8, INK); oval(dish, 17, 8, 14, 6.6, '#5f6279'); oval(dish, 17, 8, 9, 4, INK); g.stand(dish.canvas, 34, 38, 58);
    const s = new Px(28, 50, K); s.r(11.4, 22, 5, 26, C.silver).r(11.4, 22, 1.4, 26, C.white).r(14.7, 22, 1.7, 26, C.grey); oval(s, 14, 13.4, 12.4, 12.4, '#b3263c'); oval(s, 13, 12.2, 10.6, 10.6, '#e6485a'); oval(s, 10, 8, 4, 3.4, '#ffb3b0'); stand(g, s, 34, 38, 64);
    for (const [x, y, c] of [[24, 72, C.gold], [42, 72, C.lime], [60, 72, C.sky]] as const) { const b = new Px(18, 14, K); oval(b, 9, 8.4, 8, 4.6, dark(c, 0.4)); b.r(1, 6, 16, 2.4, dark(c, 0.25)); oval(b, 9, 5.6, 8, 4.6, c); oval(b, 7.6, 4.7, 4, 1.8, lite(c, 0.5)); stand(g, b, x, y, 64); }
  }, glow: (g) => g.south(8, 84, 59, 64, 2, C.pink) });

/** Boutique: piedra clara, maniquíes, balcones, mansarda y una percha dorada. */
const MODA = build({ w: 80, d: 96, h: 64, up: 58, over: 3, seed: 23,
  front: (f) => {
    const s = '#f0ddd2'; f.plaster(s).r(0, 0, 80, 29, '#25304f').r(0, 0, 80, 3, INK);
    for (const [x, a, b] of [[5, C.red, C.gold], [52, C.lilac, C.pink]] as const) { pane(f, x, 5, 23, 21, C.gold, '#f7e3c6'); for (const [i, c] of [[5, a], [16, b]] as const) { const m = x + i; f.r(m - 0.4, 5, 0.8, 5, INK).r(m - 2, 5, 4, 0.8, INK).r(m - 1.4, 18.6, 2.8, 3, '#e8b48e').r(m - 2.6, 13, 5.2, 5.4, c).r(m - 3.4, 9, 6.8, 4, c).r(m - 4, 8, 8, 1.7, dark(c, 0.15)).r(m - 2.6, 13, 5.2, 0.7, dark(c, 0.35)).r(m - 2, 14, 0.7, 4, lite(c, 0.45)); } shine(f, x + 11, 8, 6); }
    f.r(33, 0, 14, 28, C.gold).r(34, 0, 12, 27, INK).r(35, 3, 4.6, 22, '#f0c67c').r(40.4, 3, 4.6, 22, '#f0c67c').r(38.6, 11, 0.7, 5, C.gold).r(40.7, 11, 0.7, 5, C.gold).light(35, 3, 10, 22); step(f, 31, 18); board(f, 'La Moda', 40, 30, 74, '#25304f', C.gold);
    for (const x of [7, 33, 59]) { arch(f, x - 1, 45, 16, 17, INK); arch(f, x, 45, 14, 16, C.white); arch(f, x + 1.4, 46, 11.2, 13.4, '#8fbfd4').r(x + 6.6, 45, 0.8, 15, C.white); f.light(x + 2, 46, 10, 10).r(x - 2, 45, 18, 1.4, INK); for (let i = 0; i < 18; i += 2) f.r(x - 2 + i, 46, 0.7, 4, INK); f.r(x - 2, 50, 17, 0.7, C.gold); }
  },
  side: (f) => { f.plaster('#f0ddd2').r(0, 0, 96, 29, '#25304f').r(0, 0, 96, 3, INK).r(0, 29, 96, 1.4, C.gold); pane(f, 8, 6, 34, 19, C.gold, '#f7e3c6'); f.r(10, 20, 30, 0.8, INK); [C.coral, C.sky, C.gold, C.lilac, C.leaf, C.pink].forEach((c, i) => f.r(11.4 + i * 4.8, 10, 3.6, 9.4, c).r(12.4 + i * 4.8, 19, 1.4, 1.4, INK).r(11.4 + i * 4.8, 10, 0.7, 9.4, lite(c, 0.4))); shine(f, 30, 8, 12); f.r(54, 6, 34, 19, INK).r(55, 7, 32, 17, C.gold).r(56, 8, 30, 15, '#c25a78'); letter(f.day.ctx, 'Rebajas', 71 * K, (64 - 15.5) * K, 24, C.cream); for (const x of [10, 41, 72]) { arch(f, x - 1, 39, 16, 20, INK); arch(f, x, 40, 14, 18, C.white); arch(f, x + 1.4, 41, 11.2, 15.4, '#8fbfd4').r(x + 6.6, 41, 0.8, 16, C.white).light(x + 2, 42, 10, 10); f.pots(x - 1, 34, 16); } },
  top: (g) => {
    g.box(-3, -3, 62, 86, 102, 3, { top: C.gold, south: C.bone, east: dark(C.bone, 0.25) }); const c = '#3b4d7c', z = roof(g, 0, 0, 65, 80, 96, 56, { color: c, east: c, hip: 0.6, stop: 13, row: 3, paint: (i, dab) => { const r = Math.floor(i / 3); for (let x = i * 0.6 + (r % 2) * 2; x < 76 - i * 0.6; x += 4) dab(x, E, dark(c, 0.3)); } });
    g.box(7, 12, z, 66, 72, 2, C.gold).top(9, 14, z + 2, 62, 68, '#57526a'); for (const x of [16, 52]) g.box(x, 84, 66, 13, 8, 11, { top: C.gold, south: C.bone, east: C.silver }).south(x + 2.4, 92, 67.4, 8.2, 8, '#8fbfd4').south(x + 6, 92, 67.4, 0.8, 8, C.bone);
    const p = new Px(56, 34, K); for (let i = 0; i < 25; i += E) p.r(28 - i, 13 + i * 0.62, 2.6, 2.7, C.gold).r(26 + i, 13 + i * 0.62, 2.6, 2.7, C.gold); p.r(3, 28, 50, 3, C.gold).r(3, 28, 50, 0.7, C.cream).r(27, 8, 2.4, 6, C.gold); for (let a = -2.9; a < 1.4; a += 0.04) p.r(28 + Math.cos(a) * 4, 5.6 + Math.sin(a) * 4, 2.3, 2.3, C.gold); post(g, 24, 58, z, 6); post(g, 54, 58, z, 6); slab(g, p, 12, 62, z + 5, 4, '#a96a1e');
  }, glow: (g) => g.south(16, 62, 86, 48, 2, 'rgba(255,220,120,.7)') });

/* ───────── Servicios ───────── */
const clock = (k: number, w = 24) => { const p = new Px(w, 28, K); p.r(0, 0, w, 28, px('#e9e4d8', k)).r(0, 0, w, 1.4, px(C.gold, k)).r(0, 26, w, 2, px(C.gold, k)); oval(p, w / 2, 13.6, 10, 10, INK); oval(p, w / 2, 13.6, 8.7, 8.7, px(C.white, Math.max(k, 0.9))); for (let a = 0; a < 12; a++) p.r(w / 2 + Math.cos((a * Math.PI) / 6) * 7.2 - 0.5, 13.6 + Math.sin((a * Math.PI) / 6) * 7.2 - 0.5, 1, 1, C.slate); p.r(w / 2 - 0.6, 8, 1.2, 6, INK).r(w / 2 - 0.6, 13, 5, 1.2, INK); return p.canvas; };
/** Terminal: nave de bóveda vidriada, tablero de salidas y torre con reloj. */
const TERMINAL = build({ w: 128, d: 90, h: 36, up: 82, over: 3, seed: 51,
  front: (f) => {
    f.r(0, 0, 128, 36, '#e6e1d4').r(0, 0, 128, 4, '#2f6a78').r(0, 33, 128, 3, '#2f6a78'); for (const x of [36, 54, 72, 90, 108]) { arch(f, x - 1, 0, 17, 23, INK); arch(f, x, 0, 15, 22, '#2f6a78'); arch(f, x + 1.4, 1.4, 12.2, 19, '#9fd3e0').r(x + 7.1, 1, 0.8, 20, '#2f6a78').r(x + 1.4, 12, 12.2, 0.7, '#2f6a78').light(x + 2, 2, 11, 15); for (let i = 0; i < 6; i += E) f.r(x + 2.4 + i * 0.5, 4 + i, 1.7, E, '#e6f7fa'); }
    f.r(42, 23.6, 78, 9, INK); for (let r = 0; r < 2; r++) for (let x = 44; x < 116; x += 2) if (rnd(x, r, 9) > 0.22 && x % 18 > 1) f.r(x, 25 + r * 3.7, 1.3, 2, r ? C.gold : C.amber); f.light(44, 25, 74, 5, 'rgba(245,191,69,.55)');
  },
  side: (f) => { f.r(0, 0, 90, 36, '#e6e1d4').r(0, 0, 90, 4, '#2f6a78').r(0, 33, 90, 3, '#2f6a78'); for (const x of [8, 34, 60]) { arch(f, x - 1, 3, 22, 27, INK); arch(f, x, 4, 20, 25, '#2f6a78'); arch(f, x + 1.4, 5.4, 17.2, 22, '#9fd3e0').r(x + 9.6, 5, 0.8, 23, '#2f6a78').r(x + 1, 15, 18, 0.8, '#2f6a78').light(x + 2, 6, 16, 14); } },
  top: (g) => {
    const c = '#3f8794'; roof(g, -2, -3, 36, 132, 96, 34, { color: c, east: '#8cc6d6', curve: true, row: 12, paint: (i, dab) => { for (let x = 0; x < 131; x += 16.3) dab(x, 1.4, '#e6e1d4'); if (i > 14 && i < 40) for (let x = 3; x < 124; x += 16.3) dab(x, 11.6, i % 8 < 0.6 ? '#e6e1d4' : i % 8 < 4 ? '#bfe6ee' : '#9fd3e0'); } });
    for (let y = 2; y < 90; y += 9) { const i = Math.min(y + 3, 93 - y); g.east(130.4, y, 36, 1.2, 34 * Math.sin((Math.min(i, 48) / 48) * (Math.PI / 2)), '#e6e1d4'); } g.east(130.4, 11, 50, 68, 1.2, '#e6e1d4').east(130.4, -3, 36, 96, 2, '#2f6a78');
    // La torre del reloj, por delante de la nave.
    g.box(4, 68, 0, 26, 25, 78, { south: '#e6e1d4', east: '#b7b2a8' }); for (let z = 6; z < 74; z += 8) g.south(4, 93, z, 26, 0.7, '#cbc4b2').east(30, 68, z, 25, 0.7, '#9c978f'); g.south(4, 93, 0, 26, 5, '#2f6a78').east(30, 68, 0, 25, 5, '#235260'); for (const z of [14, 36]) g.south(13, 93, z, 8, 14, INK).south(14, 93, z + 1, 6, 12, '#9fd3e0');
    g.box(2, 66, 78, 30, 29, 3, C.gold).box(4, 68, 81, 26, 25, 28, { south: clock(1, 26), east: clock(0.8, 25), top: C.bone }).box(2, 66, 107, 30, 29, 2, C.gold); for (let i = 0; i < 13; i += 0.5) g.box(3 + i, 67 + i, 109 + i * 0.8, 28 - i * 2, 27 - i * 2, 0.5, { top: '#3f8794', south: '#3f8794', east: '#2b626d' });
    const t = 'Terminal', w = Math.ceil(wide(t, 40) / K) + 12, s = new Px(w, 18, K); s.r(1, 1, w - 2, 16, '#1f4d63').r(2, 2, w - 4, 0.7, C.gold).r(2, 15.3, w - 4, 0.7, C.gold); letter(s.ctx, t, (w / 2) * K, 9 * K + 1, 40, C.gold); slab(g, s, 84 - w / 2, 94, 39, 3, '#163848');
  }, glow: (g) => { const p = new Px(26, 28); p.blob(4, 5, 18, 18, C.cream); g.south(4, 93, 81, 26, 28, p.canvas).east(30, 68, 81, 25, 28, p.canvas); litSign(g, 'Terminal', 84, 94, 39, 18, 40, C.gold); } });

/** Correo: casona amarilla con techo azul, un sobre gigante y el muelle de los paquetes al costado. */
const CORREO = build({ w: 128, d: 88, h: 46, up: 56, over: 4, seed: 56,
  front: (f) => {
    const y = '#efb93f'; f.plaster(y).r(0, 0, 128, 8, '#2c4a86').r(0, 8, 128, 1, C.white).r(0, 41, 128, 5, C.white).r(0, 40.3, 128, 0.7, dark(y, 0.4)); for (const x of [0, 40, 83, 123]) f.r(x, 8, 5, 34, C.white).r(x + 4, 8, 1, 34, C.silver);
    for (const x of [8, 24, 91, 107]) { pane(f, x, 14, 11, 20, C.white, '#a9d6e8'); f.r(x + 5.1, 14, 0.8, 20, C.white).r(x, 24, 11, 0.8, C.white).r(x - 2, 11, 15, 1.7, C.white); }
    arch(f, 52, 0, 24, 33, INK); arch(f, 53, 0, 22, 32, '#2c4a86'); arch(f, 55, 5, 18, 25, '#f0c67c').r(63.6, 2, 0.8, 28, '#2c4a86').r(55, 19, 18, 1, '#2c4a86').r(61.6, 11, 0.8, 5, C.gold).r(65.6, 11, 0.8, 5, C.gold).light(55, 5, 18, 18); step(f, 48, 32);
    // Los buzones de la pared.
    f.r(45, 11, 6, 10, INK).r(45.7, 11.7, 4.6, 8.6, C.red).r(46.4, 17, 3.2, 1, INK).r(46.4, 13, 3.2, 2, C.cream).r(77, 11, 6, 10, INK).r(77.7, 11.7, 4.6, 8.6, '#2c4a86').r(78.4, 17, 3.2, 1, INK).r(78.4, 13, 3.2, 2, C.cream);
  },
  side: (f) => { const y = '#efb93f'; f.plaster(y).r(0, 0, 88, 8, '#2c4a86').r(0, 8, 88, 1, C.white).r(0, 41, 88, 5, C.white); roller(f, 10, 34, 29, '#d7dbe4'); f.r(8, 31, 38, 3, '#2c4a86').r(10, 0, 34, 16, '#2b2140'); for (const [x, u, w, h] of [[12, 0, 12, 9], [25, 0, 9, 7], [35, 0, 8, 10], [14, 9, 8, 6], [26, 7, 8, 5]]) f.r(x, u, w, h, '#d0935a').r(x, u + h - 0.7, w, 0.7, C.sand).r(x + w / 2 - 0.7, u, 1.4, h, '#f0d4a4').r(x + w - 0.7, u, 0.7, h, '#a8653f'); pane(f, 56, 14, 22, 20, C.white, '#a9d6e8'); f.r(66.6, 14, 0.8, 20, C.white).r(56, 24, 22, 0.8, C.white); },
  top: (g) => {
    const c = '#33579c', z = roof(g, -4, -4, 46, 136, 96, 40, { color: c, east: c, hip: 1, stop: 24, paint: shingles(130, c) }); g.box(20, 20, z, 88, 48, 2, C.white).top(22, 22, z + 2, 84, 44, '#57526a'); g.box(84, 30, z + 2, 14, 12, 9, '#d0935a').box(76, 44, z + 2, 11, 11, 7, C.tan);
    const p = new Px(54, 35, K); p.r(1, 1, 52, 33, C.white).r(1, 31, 52, 3, C.silver); for (let i = 0; i < 26; i += E) p.r(1 + i, 2 + i * 0.72, 1.6, 1.6, C.grey).r(51.4 - i, 2 + i * 0.72, 1.6, 1.6, C.grey).r(1 + i, 1, 52 - i * 2, i * 0.72 + 1, '#eef0f4'); for (let i = 0; i < 26; i += E) p.r(1 + i, 2 + i * 0.72, 1.4, 1.4, C.slate).r(51.6 - i, 2 + i * 0.72, 1.4, 1.4, C.slate); oval(p, 27, 20, 5.4, 5.4, '#8f1f33'); oval(p, 27, 19.6, 4.4, 4.4, C.red); oval(p, 26, 18.4, 1.7, 1.4, C.coral); post(g, 48, 68, z, 6); post(g, 78, 68, z, 6); slab(g, p, 37, 72, z + 4, 6, '#a9b0c4');
    const w = Math.ceil(wide('Correo', 34) / K) + 14, s = new Px(w, 16, K); s.r(1, 1, w - 2, 14, '#2c4a86').r(2, 2, w - 4, 0.7, C.gold).r(2, 13.3, w - 4, 0.7, C.gold); letter(s.ctx, 'Correo', (w / 2) * K, 8 * K + 1, 34, C.white); slab(g, s, 64 - w / 2, 92, 36, 3, '#1b2f58');
  }, glow: (g) => { litSign(g, 'Correo', 64, 92, 36, 16, 34, C.white); } });

/* ───────── Zona industrial ───────── */
/** Fábrica: ladrillo, techo en dientes de sierra, engranaje y caños. */
const FABRICA = build({ w: 128, d: 96, h: 40, up: 34, seed: 66,
  front: (f) => {
    f.bricks('#a8553f').r(0, 0, 128, 5, C.slate).r(0, 5, 128, 0.7, C.grey).r(0, 37, 128, 3, '#6d3529'); for (const x of [0, 31, 62, 93, 124]) f.r(x, 5, 4, 33, '#8a4433').r(x, 5, 0.7, 33, '#c4745a');
    roller(f, 69, 48, 25, '#8c97a6'); for (let i = 0; i < 48; i += 8) f.r(69 + i, 25, 4, 3, C.gold).r(73 + i, 25, 4, 3, INK); f.r(66, 0, 2.4, 7, C.gold).r(118, 0, 2.4, 7, C.gold); f.door(41, '#3f7f77', 13, 24); f.r(8, 11, 20, 18, INK); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) f.r(8.7 + i * 4.8, 11.7 + j * 5.8, 4.2, 5, (i + j * 3) % 5 ? '#8fc4d2' : '#cfeef2'); f.light(9, 12, 18, 16); board(f, 'Fábrica Píxel', 92, 26.6, 60, '#2b2f45', C.gold, 28);
  },
  side: (f) => { f.bricks('#a8553f').r(0, 0, 96, 5, C.slate).r(0, 37, 96, 3, '#6d3529'); for (const x of [10, 38, 66]) { f.r(x, 13, 20, 18, INK); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) f.r(x + 0.7 + i * 4.8, 13.7 + j * 5.8, 4.2, 5, (i + j * 2 + x) % 5 ? '#8fc4d2' : '#cfeef2'); f.light(x + 1, 14, 18, 16); } f.r(0, 7, 96, 3, C.gold).r(0, 9.3, 96, 0.7, C.cream).r(33, 7, 3, 33, C.silver).r(33, 7, 1, 33, C.white).r(61, 7, 3, 33, C.silver).r(61, 7, 1, 33, C.white); for (const x of [32, 60]) f.r(x, 20, 5, 2, C.slate).r(x, 32, 5, 2, C.slate); },
  top: (g) => {
    for (let n = 0; n < 4; n++) for (let i = 0; i < 32; i += 0.5) { const c = i % 5 < 0.5 ? '#6f7c90' : '#8c9aae', h = 2 + i * 0.6, last = i > 31; g.box(n * 32 + i, 0, 40, 0.5, 96, h, { top: c, south: '#a8553f', ...(last && { east: '#6d3529' }) }).south(n * 32 + i, 96, 40 + h - 2, 0.5, 2, '#5f6279'); if (last) { g.east(n * 32 + 32, 3, 44, 90, h - 6, '#a6dbe6'); for (let y = 3; y <= 93; y += 9) g.east(n * 32 + 32, Math.min(y, 92), 44, 1, h - 6, '#4d566b'); g.east(n * 32 + 32, 3, 44 + (h - 6) / 2, 90, 0.7, '#4d566b'); } }
    const p = new Px(32, 32, K); for (let a = 0; a < 8; a++) { const t = (a * Math.PI) / 4, x = 16 + Math.cos(t) * 12.4, y = 16 + Math.sin(t) * 12.4; p.r(x - 3, y - 3, 6, 6, '#7f8aa0').r(x - 3, y - 3, 6, 0.7, C.silver); } oval(p, 16, 16, 11.6, 11.6, '#7f8aa0'); oval(p, 15.4, 15.4, 9.8, 9.8, '#b7c0cf'); oval(p, 16, 16, 7.4, 7.4, '#7f8aa0'); oval(p, 16, 16, 4.7, 4.7, C.gold); oval(p, 16, 16, 2.4, 2.4, INK); post(g, 20, 88, 42, 14); post(g, 32, 88, 42, 14); slab(g, p, 11, 92, 48, 4, '#4d566b');
  }, glow: (g) => { for (let n = 1; n <= 4; n++) for (let y = 4; y < 93; y += 9) if ((y + n * 5) % 4) g.east(n * 32, y, 45, 7, 14, 'rgba(255,226,150,.7)'); } });

/** Depósito: tres muelles de carga numerados y una caja de cartón en lo alto. */
const DEPOSITO = build({ w: 144, d: 96, h: 42, up: 54, over: 3, seed: 61,
  front: (f) => {
    const c = '#4f8f8c'; f.r(0, 0, 144, 42, c); for (let x = 0; x < 144; x += 3) f.r(x, 9, 0.7, 33, dark(c, 0.22)).r(x + 0.7, 9, 0.7, 33, lite(c, 0.16)); f.r(0, 0, 144, 9, '#a9a7ad').r(0, 8.6, 144, 0.7, '#d3d1d6');
    [8, 46, 84].forEach((x, i) => { roller(f, x, 29, 27, '#d9dde2'); f.r(x - 3, 0, 3, 28, C.gold); for (let j = 0; j < 28; j += 6) f.r(x - 3, j, 3, 3, INK).r(x + 29, j, 3, 3, INK).r(x + 29, j + 3, 3, 3, C.gold); if (i === 1) { f.r(x, 0, 29, 21, '#2b2140').light(x, 0, 29, 21, 'rgba(255,214,130,.6)'); for (const [a, u, w, h] of [[1, 0, 13, 9], [15, 0, 13, 7], [3, 9, 9, 7], [16, 7, 10, 9]]) f.r(x + a, u, w, h, '#d0935a').r(x + a, u + h - 0.7, w, 0.7, C.sand).r(x + a + w / 2 - 0.7, u, 1.4, h, '#f3dcb2').r(x + a + w - 0.7, u, 0.7, h, '#a8653f'); } f.r(x + 9, 29, 11, 11, INK).r(x + 9.7, 29.7, 9.6, 9.6, C.gold); letter(f.day.ctx, String(i + 1), (x + 14.6) * K, (42 - 34.4) * K, 32, INK); });
    f.door(124, C.coral, 12, 23);
  },
  side: (f) => { const c = '#4f8f8c'; f.r(0, 0, 96, 42, c); for (let x = 0; x < 96; x += 3) f.r(x, 9, 0.7, 33, dark(c, 0.22)).r(x + 0.7, 9, 0.7, 33, lite(c, 0.16)); f.r(0, 0, 96, 9, '#a9a7ad'); for (const x of [12, 40, 68]) f.window(x, 21, 16, 11); },
  top: (g) => {
    const c = '#b9c3c9'; roof(g, -3, -3, 42, 150, 102, 18, { color: c, east: '#3d6f6d', row: 99, paint: (i, dab) => { for (let x = 0; x < 150; x += 6) dab(x, 0.7, dark(c, 0.2)); if (i > 14 && i < 38) for (const x of [16, 104]) dab(x, 24, i < 15 || i > 37 ? INK : i % 8 < 0.6 ? C.slate : '#a6dbe6'); } });
    const w = Math.ceil(wide('Depósito', 40) / K) + 12, s = new Px(w, 18, K); s.r(1, 1, w - 2, 16, '#263f52').r(2, 2, w - 4, 0.7, C.gold).r(2, 15.3, w - 4, 0.7, C.gold); letter(s.ctx, 'Depósito', (w / 2) * K, 9 * K + 1, 40, C.cream); post(g, 74 - w / 2 + 4, 90, 42, 6); post(g, 70 + w / 2 - 4, 90, 42, 6); slab(g, s, 72 - w / 2, 96, 46, 3, '#17293a');
    // La caja, con su cinta.
    g.box(58, 34, 56, 30, 30, 26, { top: '#e2b077', south: '#cf9458', east: '#a56c3c' }).top(70, 34, 82, 6, 30, '#f6e3bd').south(70, 64, 72, 6, 10, '#f6e3bd').south(62, 64, 60, 6, 6, '#7a4536').east(88, 40, 60, 8, 6, '#6b3b2a'); g.south(58, 64, 56, 30, 0.7, INK).east(88, 34, 56, 30, 0.7, INK).south(87.4, 64, 56, 0.6, 26, '#7a4536');
  }, glow: (g) => litSign(g, 'Depósito', 72, 96, 46, 18, 40, C.cream) });

/* ───────── Ciudad Nueva ───────── */
/** Mercado: galería con puestos de fruta, toldos de colores y techo de dos niveles. */
const MERCADO = build({ w: 160, d: 80, h: 36, up: 52, over: 4, seed: 71,
  front: (f) => {
    f.plaster('#f2e6c8').r(0, 0, 160, 4, '#2f6b52'); [4, 43, 82, 121].forEach((x, n) => {
      f.r(x, 0, 35, 28, INK).r(x + 1, 0, 33, 27, '#5a3b34').r(x + 1, 15, 33, 12, '#7d5544').light(x + 1, 9, 33, 18, 'rgba(255,214,130,.7)');
      const kinds = [[C.red, C.lime, C.gold], [C.amber, C.coral, C.leaf], [C.sky, C.silver, C.ice], [C.tan, C.sand, C.wine]][n]; for (let r = 0; r < 2; r++) kinds.forEach((c, i) => { const X = x + 2 + i * 10.6, u = r * 8; f.r(X, u, 10, 5, '#a8653f').r(X, u + 2, 10, 0.7, '#7a4536').r(X, u + 4.4, 10, 0.6, '#d0935a'); for (let k = 0; k < 4; k++) f.r(X + 0.4 + k * 2.4, u + 5, 2, 2, c).r(X + 0.7 + k * 2.4, u + 6, 0.7, 0.7, lite(c, 0.6)); for (let k = 0; k < 3; k++) f.r(X + 1.6 + k * 2.4, u + 6.7, 2, 1.7, lite(c, 0.12)); });
    }); for (const x of [0, 39, 78, 117, 156]) f.r(x, 0, 4, 36, '#2f6b52').r(x, 0, 1, 36, '#5fa381'); f.r(0, 33, 160, 3, '#2f6b52').r(0, 35.3, 160, 0.7, '#5fa381');
  },
  side: (f) => { f.plaster('#f2e6c8').r(0, 0, 80, 4, '#2f6b52').r(0, 33, 80, 3, '#2f6b52'); for (const x of [8, 32, 56]) { arch(f, x - 1, 6, 18, 23, INK); arch(f, x, 7, 16, 21, '#2f6b52'); arch(f, x + 1.4, 8.4, 13.2, 18, '#f0c67c').r(x + 7.6, 8, 0.8, 19, '#2f6b52').light(x + 2, 9, 12, 13); } },
  top: (g) => {
    const c = '#3f8a69', z = roof(g, -4, -4, 36, 168, 88, 30, { color: c, east: c, hip: 1, stop: 20, paint: shingles(164, c) });
    const s = face(128, 13, 'south', 3, (f) => { f.r(0, 0, 128, 13, '#2f6b52'); for (let x = 2; x < 124; x += 9) f.r(x, 2, 7, 9, '#cfeee6').r(x, 6, 7, 5, '#a6dbd8').light(x, 2, 7, 9); }), e = face(48, 13, 'east', 3, (f) => { f.r(0, 0, 48, 13, '#2f6b52'); for (let x = 2; x < 44; x += 9) f.r(x, 2, 7, 9, '#cfeee6').light(x, 2, 7, 9); });
    g.south(16, 64, z, 128, 13, s.day).east(144, 16, z, 48, 13, e.day); roof(g, 13, 13, z + 13, 134, 54, 14, { color: c, east: c, hip: 1, paint: shingles(130, c) });
    const cs = [C.red, C.amber, C.blue, C.wine]; [3, 42, 81, 120].forEach((x, i) => awning(g, x, 80, 31, 36, cs[i]));
    const w = Math.ceil(wide('Mercado', 44) / K) + 34, p = new Px(w, 22, K); p.r(1, 3, w - 2, 17, '#a4313a').r(2, 4, w - 4, 0.7, C.cream).r(2, 18.3, w - 4, 0.7, C.cream); letter(p.ctx, 'Mercado', (w / 2 + 10) * K, 11.6 * K, 44, C.cream); oval(p, 13, 12, 9, 8.6, C.red); oval(p, 11, 10, 4, 3.4, C.coral); p.r(12.3, 1, 1.7, 4, '#5a3b34').r(14, 1.4, 6, 2.6, C.leaf); post(g, 54, 76, 40, 8); post(g, 104, 76, 40, 8); slab(g, p, 80 - w / 2, 80, 46, 3, '#6d1f2a');
  }, glow: (g) => { for (let x = 18; x < 140; x += 9) g.south(x, 64, 51, 7, 9, 'rgba(255,226,150,.75)'); litSign(g, 'Mercado', 90, 80, 46, 21, 44, C.cream); } });

/** Ramen: casa de madera de dos aleros, farolitos, cortina y un tazón humeante. */
const RAMEN = build({ w: 72, d: 72, h: 34, up: 84, over: 8, seed: 76,
  front: (f) => {
    const c = '#6a4032'; f.r(0, 0, 72, 34, c); for (let y = 0; y < 34; y += 4) f.r(0, y, 72, 0.7, dark(c, 0.35)); f.r(0, 0, 72, 3, C.slate); for (const x of [0, 34, 69]) f.r(x, 0, 3, 34, '#3a2430').r(x, 0, 0.7, 34, '#6d4a50');
    f.r(4, 9, 29, 15, INK).r(4.7, 9.7, 27.6, 13.6, '#f6e2b0').light(5, 10, 27, 13); for (let x = 11; x < 32; x += 7) f.r(x, 9.7, 0.7, 13.6, '#3a2430'); f.r(4.7, 16, 27.6, 0.7, '#3a2430').r(3, 5, 31, 3.4, '#c98a5a').r(3, 7.7, 31, 0.7, C.sand); for (const x of [8, 17, 26]) f.r(x, 8.4, 5, 2.6, C.red).r(x, 10.6, 5, 0.7, C.cream);
    f.r(40, 0, 27, 26, INK).r(41, 0, 25, 25, '#f0c67c').light(41, 0, 25, 16).r(41, 0, 25, 3, '#b98a52'); for (let i = 0; i < 4; i++) f.r(41.4 + i * 6.2, 12, 5.6, 13, '#b8323f').r(41.4 + i * 6.2, 12, 5.6, 0.7, '#7d1f2d').r(46.4 + i * 6.2, 12, 0.6, 13, '#93273a'); const p = f.day; oval(p, 53.6, 34 - 18.4, 4.4, 4.4, C.cream); oval(p, 53.6, 34 - 18.4, 2.6, 2.6, '#b8323f'); oval(p, 53.6, 34 - 18.4, 1.2, 1.2, C.cream);
  },
  side: (f) => { const c = '#6a4032'; f.r(0, 0, 72, 34, c); for (let y = 0; y < 34; y += 4) f.r(0, y, 72, 0.7, dark(c, 0.35)); f.r(0, 0, 72, 3, C.slate); for (const x of [0, 35, 69]) f.r(x, 0, 3, 34, '#3a2430'); for (const x of [7, 42]) { f.r(x, 8, 24, 17, INK).r(x + 0.7, 8.7, 22.6, 15.6, '#f6e2b0').light(x + 1, 9, 22, 15); for (let i = 6; i < 22; i += 6) f.r(x + i, 8.7, 0.7, 15.6, '#3a2430'); f.r(x + 0.7, 13, 22.6, 0.7, '#3a2430').r(x + 0.7, 19, 22.6, 0.7, '#3a2430'); } },
  top: (g) => {
    const c = '#3d5a73', z = roof(g, -8, -8, 33, 88, 88, 34, { color: c, east: c, hip: 1, stop: 17, row: 4, paint: shingles(84, c) }); g.south(-8, 80, 32, 88, 1.7, '#b8323f').east(80, -8, 32, 88, 1.7, '#7d1f2d');
    const s = face(52, 24, 'south', 4, (f) => { f.r(0, 0, 52, 24, '#f2e4c4'); for (const x of [0, 16, 33, 49]) f.r(x, 0, 3, 24, '#5a3530'); f.r(0, 0, 52, 2, '#5a3530').r(0, 22, 52, 2, '#5a3530'); board(f, 'RAMEN', 26, 5.6, 40, '#b8323f', C.cream, 34); }), e = face(52, 24, 'east', 4, (f) => { f.r(0, 0, 52, 24, '#f2e4c4'); for (const x of [0, 16, 33, 49]) f.r(x, 0, 3, 24, '#5a3530'); f.r(0, 0, 52, 2, '#5a3530').r(0, 22, 52, 2, '#5a3530'); for (const x of [5, 21, 38]) f.r(x, 6, 9, 12, '#f0c67c').r(x + 4.2, 6, 0.7, 12, '#5a3530'); });
    g.south(10, 62, z, 52, 24, s.day).east(62, 10, z, 52, 24, e.day); const y = roof(g, 3, 3, z + 24, 66, 66, 26, { color: c, east: c, hip: 1, stop: 17, row: 4, paint: shingles(62, c) }); g.south(3, 69, z + 23, 66, 1.7, '#b8323f').east(69, 3, z + 23, 66, 1.7, '#7d1f2d'); g.box(20, 20, y, 32, 32, 2, '#5a3530');
    // El tazón, con sus fideos, un huevo y los palitos.
    const p = new Px(48, 46, K); for (let i = 0; i < 24; i += E) p.r(28 + i * 0.62, 20 - i * 0.78, 1.7, 1.7, '#c98a5a').r(33 + i * 0.52, 21 - i * 0.8, 1.7, 1.7, '#a8653f'); for (let v = 20; v < 41; v += E) { const t = (v - 20) / 21, a = 21 * Math.sqrt(1 - t * t * 0.78); p.r(23 - a, v, a * 2, E, t > 0.25 && t < 0.4 ? C.cream : '#c2323f').r(23 + a * 0.55, v, a * 0.45, E, t > 0.25 && t < 0.4 ? C.sand : '#8f2233').r(23 - a * 0.82, v, 2, E, t < 0.75 ? '#ea6f68' : '#c2323f'); } p.r(14, 41, 18, 3, '#8f2233'); oval(p, 23, 20, 21, 6.4, C.cream); oval(p, 23, 20, 19, 5, '#c97a35'); for (let i = 0; i < 9; i++) p.r(7 + i * 3, 18 + (i % 3) * 1.4, 7, 1, i % 2 ? '#f8dc8c' : '#eebd5c'); oval(p, 14, 18.6, 4.6, 2.8, C.white); oval(p, 14, 18.6, 2.2, 1.4, C.amber); p.r(24, 21, 5, 1.7, C.leaf).r(20, 16.6, 4, 1.4, C.leaf); oval(p, 32, 21.4, 4, 2, C.pink); oval(p, 32, 21.4, 2, 1, C.white); stand(g, p, 36, 36, y - 6);
    // Farolitos colgados del alero.
    for (const x of [2, 24, 46, 68]) { const l = new Px(9, 13, K); l.r(3, 1, 3, 1.4, INK); oval(l, 4.5, 6.6, 3.7, 4.7, '#d8343f'); l.r(1.4, 5, 6.2, 0.7, '#8f2233').r(1.4, 8, 6.2, 0.7, '#8f2233').r(2.4, 4, 1.4, 5, '#ff8b74').r(3, 11, 3, 1, C.gold); stand(g, l, x, 79, 20); }
  }, glow: (g) => { for (const x of [2, 24, 46, 68]) g.stand(new Px(5, 6).blob(0, 0, 5, 6, '#ffb08a').canvas, x, 79, 23); g.south(10, 62, 46, 52, 14, 'rgba(255,190,120,.35)'); } });

/** Regalos: el edificio es un paquete, con su tapa, su cinta y un moño enorme. */
const REGALOS = build({ w: 88, d: 88, h: 58, up: 60, over: 4, seed: 81,
  front: (f) => {
    const c = '#8d5cc0'; f.r(0, 0, 88, 58, c); for (let j = 0, y = 32; y < 56; y += 8, j++) for (let x = j % 2 ? 4 : 9; x < 86; x += 10) if (Math.abs(x + 1.5 - 44) > 11) f.r(x + 0.7, y, 1.6, 3, C.mist).r(x, y + 0.7, 3, 1.6, C.mist); f.r(0, 0, 88, 4, '#5b3687');
    f.r(35, 0, 18, 58, C.gold).r(35, 0, 1.4, 58, C.cream).r(51, 0, 2, 58, C.amber);
    for (const x of [5, 58]) { pane(f, x, 7, 25, 19, C.white, '#ffe6ef'); for (const [i, a, h, k, r] of [[1, 8, 7, C.coral, C.cream], [10, 6, 10, C.sky, C.white], [17, 7, 6, C.lime, C.red], [2, 5, 5, C.gold, C.wine]] as const) { const u = i === 2 ? 14 : 7; f.r(x + i, u, a, h, k).r(x + i + a / 2 - 0.7, u, 1.4, h, r).r(x + i, u + h - 2, a, 1, r).r(x + i + a / 2 - 2, u + h, 4, 1.4, r); } shine(f, x + 14, 12, 10); f.r(x - 2, 28, 29, 2, C.white); }
    arch(f, 35, 0, 18, 29, INK); arch(f, 36, 0, 16, 28, C.white); arch(f, 38, 2, 12, 24, '#d14f86'); arch(f, 40, 11, 8, 12, '#ffe6ef').light(40, 11, 8, 8); f.r(48, 8, 1, 3, C.gold); step(f, 33, 22);
  },
  side: (f) => { const c = '#8d5cc0'; f.r(0, 0, 88, 58, c); for (let j = 0, y = 8; y < 56; y += 8, j++) for (let x = j % 2 ? 4 : 9; x < 86; x += 10) if (Math.abs(x + 1.5 - 44) > 11) f.r(x + 0.7, y, 1.6, 3, C.mist).r(x, y + 0.7, 3, 1.6, C.mist); f.r(0, 0, 88, 4, '#5b3687').r(35, 0, 18, 58, C.gold).r(35, 0, 1.4, 58, C.cream); for (const x of [10, 62]) { f.r(x - 1.7, 20, 19.4, 21, INK); f.window(x, 21, 16, 18, C.white).pots(x, 16, 16); } },
  top: (g) => {
    g.box(-4, -4, 56, 96, 96, 17, { top: '#d14f86', south: '#c23f78', east: '#8a2857' }).south(-4, 92, 56, 96, 0.7, INK).east(92, -4, 56, 96, 0.7, INK).south(-4, 92, 71.7, 96, 1.3, C.pink).east(92, -4, 71.7, 96, 1.3, '#c25a8c');
    g.top(35, -4, 73, 18, 96, C.gold).top(-4, 35, 73, 96, 18, C.gold).top(35, -4, 73, 1.4, 96, C.cream).top(-4, 35, 73, 96, 1.4, C.cream).east(92, 35, 56, 18, 17, C.amber);
    const w = Math.ceil(wide('Regalos', 38) / K) + 14, s = new Px(w, 17, K); s.r(1, 1, w - 2, 15, C.cream).r(2, 2, w - 4, 0.7, C.gold).r(2, 14.3, w - 4, 0.7, C.gold); letter(s.ctx, 'Regalos', (w / 2) * K, 8.6 * K, 38, '#8a2857'); slab(g, s, 44 - w / 2, 94, 56, 2, C.amber);
    const p = new Px(72, 46, K), loop = (x: number, m: number) => { oval(p, x, 17, 17, 14, C.amber); oval(p, x - m, 16, 15, 12, C.gold); oval(p, x - m * 3, 12, 9, 5, C.cream); oval(p, x + m * 2, 18, 8, 6, '#9a5a1c'); }; for (let i = 0; i < 18; i += E) p.r(29 - i * 0.9, 25 + i, 9, E, i % 6 < E ? C.amber : C.gold).r(34 + i * 0.9, 25 + i, 9, E, C.amber); loop(19, 1); loop(53, -1); oval(p, 36, 19, 8, 9, C.amber); oval(p, 35.4, 18, 6.6, 7.6, C.gold); oval(p, 34, 15, 3, 2.4, C.cream); stand(g, p, 44, 44, 62);
  }, glow: (g) => litSign(g, 'Regalos', 44, 94, 56, 17, 38, C.cream) });

/** Hamburguesería de ruta: damero, taburetes y una hamburguesa del ancho del techo. */
const BURGER = build({ w: 64, d: 80, h: 50, up: 58, over: 2, seed: 86,
  front: (f) => {
    f.r(0, 0, 64, 50, C.white).r(0, 0, 64, 9, C.red).r(0, 9, 64, 1, C.silver); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) f.r(i * 4, 25 + j * 2.4, 4, 2.4, (i + j) % 2 ? INK : C.white); f.r(0, 47, 64, 3, C.red).light(0, 48, 64, 1, C.coral);
    f.r(3, 8, 36, 16, INK).r(4, 9, 34, 14, '#f7cf86').light(4, 9, 34, 14).r(4, 9, 34, 3, C.silver); for (const x of [8, 17, 26]) f.r(x, 9, 1, 4, C.slate).r(x - 2, 12.6, 5, 2, C.red); for (const x of [10, 24]) f.r(x + 0.7, 18, 0.7, 5, INK).r(x - 1.4, 16.6, 5, 2, C.coral); shine(f, 28, 10, 11); f.r(20.6, 9, 0.8, 14, C.silver);
    f.r(43, 0, 17, 25, INK).r(44, 0, 15, 24, C.silver).r(45.4, 1.4, 12.2, 21, '#f7cf86').r(51, 1, 1, 22, C.silver).r(49, 10, 1, 4, C.red).r(53, 10, 1, 4, C.red).light(46, 2, 12, 20); step(f, 42, 19); board(f, 'Burger', 32, 31.4, 50, '#b3263c', C.cream, 34);
  },
  side: (f) => { f.r(0, 0, 80, 50, C.white).r(0, 0, 80, 9, C.red).r(0, 9, 80, 1, C.silver); for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) f.r(i * 4, 29 + j * 2.4, 4, 2.4, (i + j) % 2 ? INK : C.white); f.r(0, 47, 80, 3, C.red).light(0, 48, 80, 1, C.coral).r(0, 38, 80, 2, C.red); for (const x of [6, 44]) { f.r(x, 11, 30, 16, INK).r(x + 1, 12, 28, 14, '#f7cf86').light(x + 1, 12, 28, 14).r(x + 14.6, 12, 0.8, 14, C.silver); for (const i of [4, 19]) f.r(x + i, 12, 6, 5, C.red).r(x + i, 16, 6, 0.8, C.coral); } },
  top: (g) => {
    g.box(-2, -2, 49, 68, 84, 3, { top: C.red, south: C.red, east: '#7d1f2d' }).top(1, 1, 52, 62, 78, '#57526a'); g.box(6, 14, 52, 52, 52, 3, { top: C.silver, south: C.grey, east: C.slate });
    const p = new Px(66, 50, K), layer = (y: number, rx: number, h: number, c: string) => { oval(p, 33, y + h, rx, 8, dark(c, 0.28)); p.r(33 - rx, y, rx * 2, h, dark(c, 0.14)); oval(p, 33, y, rx, 8, c); };
    layer(36, 29, 5, '#d98f45'); layer(32, 31, 2, C.leaf); for (let i = 0; i < 15; i++) p.r(2.6 + i * 4.1, 33 + Math.sqrt(Math.max(0, 1 - ((i - 7) / 8) ** 2)) * 7, 3, 3, i % 2 ? C.lime : C.leaf); layer(27, 29.4, 4, '#6d3a2c'); layer(24.6, 30, 1.7, C.gold); for (const [x, h] of [[14, 5], [30, 7], [47, 5]]) for (let i = 0; i < h; i += E) p.r(x + i * 0.7, 31 + (x === 30 ? 1.4 : 0) + i, 10 - i * 1.4, E, C.gold); layer(21, 29, 2.4, C.coral);
    for (let y = 0; y < 23; y += E) { const t = 1 - y / 19, a = 30 * Math.sqrt(Math.max(0, 1 - Math.max(0, t) ** 2)) * (y > 19 ? Math.sqrt(1 - ((y - 19) / 6) ** 2) : 1); p.r(33 - a, y + 2, a * 2, E, '#dd9447').r(33 + a * 0.6, y + 2, a * 0.4, E, '#bd7433'); } oval(p, 25, 10, 13, 4.6, '#f1b768'); for (const [x, y] of [[16, 13], [23, 7], [31, 11], [38, 6], [43, 13], [29, 17], [50, 17], [12, 18], [38, 18]]) p.r(x, y, 2.7, 1.4, C.cream).r(x, y + 1.4, 2.7, 0.4, '#bd7433'); stand(g, p, 32, 40, 47); awning(g, 1, 80, 28, 40, C.red);
  } });

export const SHOP_ART: Record<string, Building> = {
  local1: PAN, local2: FLORES, local3: JUEGOS, local4: MODA, terminal: TERMINAL, correo: CORREO, fabrica: FABRICA, galpon: DEPOSITO,
  'negocio-mercado': MERCADO, 'negocio-ramen': RAMEN, 'negocio-regalos': REGALOS, 'negocio-burger': BURGER,
};
