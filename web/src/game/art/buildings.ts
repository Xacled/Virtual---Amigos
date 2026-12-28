import { drawText, textWidth } from './font';
import { Iso, shade } from './isopx';
import { C } from './palette';
import { Px, seeded } from './pixels';
import { drawCar } from './vehicles';

/** Edificios de la ciudad y otras cosas grandes. `lit` dibuja solo las ventanas prendidas, para la noche. */
export interface Building { w: number; d: number; h: number; frames?: number; draw: (g: Iso, f: number) => void; lit?: (g: Iso) => void }
/** Una pared vista de frente, y sus luces aparte. */
interface Wall { day: HTMLCanvasElement; lit: HTMLCanvasElement }
type Side = 'south' | 'east';

const px = (c: string, k: number) => shade(c, k);
class Facade {
  readonly day: Px; readonly glow: Px; private dark: number;
  constructor(readonly w: number, readonly h: number, side: Side, private rnd = seeded(7)) { this.day = new Px(w, h); this.glow = new Px(w, h); this.dark = side === 'east' ? 0.78 : 1; }
  c(color: string) { return this.dark === 1 ? color : px(color, this.dark); }
  /** y se cuenta desde el piso, como en una obra. */
  r(x: number, up: number, w: number, h: number, color: string) { this.day.r(x, this.h - up - h, w, h, this.c(color)); return this; }
  light(x: number, up: number, w: number, h: number, color: string = C.cream) { this.glow.r(x, this.h - up - h, w, h, color); return this; }
  bricks(color: string, up = 0, h = this.h) { this.r(0, up, this.w, h, color); for (let j = 0; j < h; j += 4) { this.r(0, up + j, this.w, 1, px(color, 0.86)); for (let i = (j % 8) * 1.5; i < this.w; i += 12) this.r(i, up + j, 1, 4, px(color, 0.86)); } return this; }
  window(x: number, up: number, w = 12, h = 14, frame: string = C.bone, shutter?: string) {
    if (shutter) this.r(x - 5, up, 4, h, shutter).r(x + w + 1, up, 4, h, shutter);
    this.r(x - 1, up - 1, w + 2, h + 2, C.ink).r(x, up, w, h, frame).r(x + 1, up + 1, w - 2, h - 2, C.sky).r(x + 1, up + 1, w - 2, Math.floor(h / 2) - 1, C.ice).r(x + (w >> 1), up + 1, 1, h - 2, frame).r(x - 2, up - 2, w + 4, 2, C.sand);
    this.r(x + 2, up + h - 5, 2, 2, C.white);
    if (this.rnd() < 0.7) this.light(x + 1, up + 1, w - 2, h - 2, this.rnd() < 0.7 ? C.cream : C.peach);
    return this;
  }
  /** Macetero de ventana, con flores. */
  pots(x: number, up: number, w = 14) { this.r(x, up, w, 3, C.wood).r(x, up + 3, w, 2, C.green); for (let i = 1; i < w; i += 3) this.r(x + i, up + 4, 2, 2, [C.coral, C.gold, C.pink][i % 3]); return this; }
  door(x: number, color: string, w = 12, h = 22) { this.r(x - 2, 0, w + 4, h + 2, C.ink).r(x - 1, 0, w + 2, h + 1, C.bone).r(x, 0, w, h, color).r(x + 2, 3, w - 4, 6, px(color, 0.8)).r(x + 2, h - 8, w - 4, 5, C.ice).r(x + w - 3, 10, 1, 2, C.gold).r(x - 3, 0, w + 6, 2, C.silver); return this.light(x + 2, h - 8, w - 4, 5); }
  shop(x: number, w: number, goods: string[], h = 18) {
    this.r(x - 1, 4, w + 2, h + 2, C.ink).r(x, 5, w, h, C.bone).r(x + 1, 6, w - 2, h - 2, '#cfe8ee');
    for (let i = 0; i < Math.floor((w - 4) / 6); i++) { this.r(x + 3 + i * 6, 7, 4, 4, goods[i % goods.length]).r(x + 3 + i * 6, 14, 4, 3, goods[(i + 1) % goods.length]); }
    this.r(x + 1, 12, w - 2, 1, C.tan).r(x + 1, 6, w - 2, 1, C.tan).r(x + 3, h - 1, 4, 3, C.white); return this.light(x + 1, 6, w - 2, h - 5, 'rgba(251,226,138,.5)');
  }
  sign(text: string, up: number, bg: string, color: string = C.white, wide = 0) { const w = Math.max(textWidth(text) + 8, wide), x = Math.round((this.w - w) / 2); this.r(x - 1, up - 1, w + 2, 14, C.ink).r(x, up, w, 12, bg).r(x, up + 11, w, 1, px(bg, 1.25)); drawText(this.day, text, x + Math.round((w - textWidth(text)) / 2), this.h - up - 9, color); return this.light(x + 2, up + 1, w - 4, 1, color); }
  get wall(): Wall { return { day: this.day.canvas, lit: this.glow.canvas }; }
}
const face = (w: number, h: number, side: Side, seed: number, paint: (f: Facade) => void) => { const f = new Facade(w, h, side, seeded(seed)); paint(f); return f.wall; };

/** Techo a dos aguas de tejas, con el hastial hacia la derecha. rise = cuánto sube por cada píxel que avanza. */
function gable(g: Iso, w: number, d: number, z: number, roof: string, wall: string, rise = 0.62) {
  const o = 3, W = w + o * 2, D = d + o * 2, half = D / 2, up = (i: number) => z + Math.floor(i * rise);
  const [light, dark] = [px(roof, 1.13), px(roof, 0.8)];
  g.south(-o, d + o, z - 2, W, 3, dark).east(w + o, -o, z - 2, D, 3, px(roof, 0.55));
  for (let i = 0; i < half; i++) {
    g.top(-o, -o + i, up(i), W, D - i * 2, i % 4 === 0 ? dark : i % 4 === 3 ? light : roof);
    if (i % 4 === 1 || i % 4 === 2) for (let x = (Math.floor(i / 4) % 2) * 4; x < W; x += 8) g.top(-o + x, d + o - i - 2, up(i), 1, 2, dark);
  }
  g.top(-o, d / 2 - 1, up(half - 1) + 1, W, 3, light);
  // Hastial: triángulo de pared con su moldura
  const h = Math.floor(half * rise) + 1, t = new Px(D, h);
  for (let i = 0; i < D; i++) { const k = Math.floor(Math.min(i, D - 1 - i) * rise) + 1; t.r(i, h - k, 1, k, px(wall, 0.78)).r(i, h - k, 1, Math.min(3, k), px(roof, 0.62)); }
  if (h > 15) t.r(half - 5, h - 11, 10, 8, C.ink).r(half - 4, h - 10, 8, 6, C.ice).r(half - 1, h - 10, 1, 6, C.bone);
  g.east(w + o, -o, z, D, h, t.canvas);
}
/** Techo plano con pretil, y lo que suele haber arriba. */
function flat(g: Iso, w: number, d: number, z: number, edge: string, extras = true) {
  g.top(0, 0, z, w, d, edge).top(3, 3, z, w - 6, d - 6, '#6f6a7c').top(3, 3, z, w - 6, 2, '#57526a').top(3, 3, z, 2, d - 6, '#57526a');
  if (extras) { g.box(10, 10, z, 14, 10, 8, { top: C.silver, south: C.grey, east: C.slate }).top(13, 12, z + 8, 8, 6, C.slate); g.box(w - 26, d - 30, z, 12, 12, 10, { top: '#8b8698', south: C.bone, east: C.silver }); }
}
/** Toldo a rayas sobre la vereda. */
function awning(g: Iso, x: number, y: number, z: number, w: number, a: string, b: string = C.bone) {
  for (let j = 0; j < 9; j++) for (let i = 0; i < w; i += 6) g.top(x + i, y + j, z - Math.floor(j * 0.55), Math.min(6, w - i), 1, (i / 6) % 2 ? b : a);
  for (let i = 0; i < w; i += 6) g.south(x + i, y + 9, z - 8, Math.min(6, w - i), 4, (i / 6) % 2 ? px(b, 0.86) : px(a, 0.86));
}
const walls = (g: Iso, w: number, d: number, s: HTMLCanvasElement, e: HTMLCanvasElement) => g.south(0, d, 0, w, s.height, s).east(w, 0, 0, d, e.height, e);

/** Casa de barrio: 5 × 4 tiles. */
function house(seed: number, wall: string, roof: string, door: string, shutter: string, wing = false): Building {
  const w = 80, d = 64, h = 34;
  const S = face(w, h, 'south', seed, (f) => { f.r(0, 0, w, h, wall).bricks('#b98a72', 0, 6).window(11, 11, 14, 14, C.bone, shutter).pots(10, 6, 16).door(34, door).window(57, 11, 14, 14, C.bone, shutter).pots(56, 6, 16).r(0, h - 2, w, 2, px(wall, 0.75)); });
  const E = face(d, h, 'east', seed + 40, (f) => { f.r(0, 0, d, h, wall).bricks('#b98a72', 0, 6).window(12, 11, 14, 14, C.bone, shutter).window(40, 11, 12, 14, C.bone, shutter).r(0, h - 2, d, 2, px(wall, 0.75)); });
  return { w, d, h: 70, draw: (g) => {
    walls(g, w, d, S.day, E.day); gable(g, w, d, h, roof, wall);
    // Alero de la entrada, y chimenea o antena
    g.box(30, d, 24, 22, 7, 2, { top: roof, south: px(roof, 0.8), east: px(roof, 0.6) });
    if (wing) { g.box(16, 38, 44, 8, 8, 16, { top: C.ink, south: '#b0604c', east: '#8c4640' }).box(15, 37, 58, 10, 10, 2, C.silver); } else { g.box(58, 30, 54, 1, 1, 12, C.slate).box(53, 30, 63, 11, 1, 1, C.slate).box(55, 30, 60, 7, 1, 1, C.slate); }
  }, lit: (g) => walls(g, w, d, S.lit, E.lit) };
}
/** Local comercial: 5 × 6 tiles, con vidriera, cartel y departamentos arriba. */
function store(seed: number, name: string, wall: string, color: string, goods: string[], floors: number, brick = false): Building {
  const w = 80, d = 96, h = 34 + floors * 24;
  const body = (f: Facade, W: number, front: boolean) => {
    if (brick) f.bricks(wall); else f.r(0, 0, W, h, wall); f.r(0, 0, W, 4, C.slate);
    if (front) f.shop(5, 42, goods).door(58, color, 13, 23).sign(name, 34, color, C.white, 62); else f.shop(8, 34, goods).window(56, 9, 16, 14);
    for (let k = 0; k < floors; k++) for (let x = front ? 9 : 12; x < W - 16; x += front ? 23 : 26) { f.window(x, 52 + k * 24 - (front ? 0 : 6), 13, 14, C.bone); if ((k + x) % 2) f.pots(x - 1, 47 + k * 24 - (front ? 0 : 6), 15); }
    f.r(0, h - 5, W, 5, px(wall, 0.8)).r(0, h - 6, W, 1, C.ink).r(0, h - 2, W, 2, C.bone);
  };
  const S = face(w, h, 'south', seed, (f) => body(f, w, true)), E = face(d, h, 'east', seed + 50, (f) => body(f, d, false));
  return { w, d, h: h + 14, draw: (g) => { walls(g, w, d, S.day, E.day); flat(g, w, d, h, C.bone); awning(g, 2, d, 32, 50, color); }, lit: (g) => walls(g, w, d, S.lit, E.lit) };
}

/** Galpón de chapa con techo curvo. */
function shed(w: number, d: number, seed: number, name: string, color: string): Building {
  const h = 34, body = (f: Facade, W: number, front: boolean) => {
    f.r(0, 0, W, h, color); for (let x = 0; x < W; x += 4) f.r(x, 0, 1, h, px(color, 0.85)); f.r(0, 0, W, 4, C.slate).r(0, h - 2, W, 2, px(color, 1.2));
    if (front) { f.r(W / 2 - 24, 0, 48, 25, C.ink).r(W / 2 - 23, 0, 46, 24, C.silver); for (let j = 3; j < 24; j += 4) f.r(W / 2 - 23, j, 46, 1, C.grey); for (let i = 0; i < 48; i += 8) f.r(W / 2 - 24 + i, 25, 4, 3, C.gold).r(W / 2 - 20 + i, 25, 4, 3, C.ink); f.window(8, 11, 14, 11).door(W - 22, C.red, 11, 20); }
    else for (let x = 10; x < W - 14; x += 24) f.window(x, 14, 14, 10);
  };
  const S = face(w, h, 'south', seed, (f) => body(f, w, true)), E = face(d, h, 'east', seed + 9, (f) => body(f, d, false));
  return { w, d, h: 66, draw: (g) => {
    walls(g, w, d, S.day, E.day);
    const D = d + 4, half = D / 2, z = (i: number) => h + Math.round(22 * Math.sin((Math.min(i, half) / half) * (Math.PI / 2))), t = new Px(D, 23);
    for (let i = 0; i < half; i++) { const c = px('#8fa0b4', 0.78 + (i / half) * 0.34); g.top(-2, -2 + i, z(i), w + 4, D - i * 2, c); for (let x = 4; x < w + 4; x += 12) g.top(-2 + x, d + 2 - i - 1, z(i), 1, 1, px('#8fa0b4', 0.7)); if (z(i + 1) - z(i) > 1) g.south(-2, d + 2 - i - 1, z(i), w + 4, z(i + 1) - z(i), c); }
    for (let i = 0; i < D; i++) { const k = z(Math.min(i, D - 1 - i)) - h; t.r(i, 23 - k, 1, k, px(color, 0.7)).r(i, 23 - k, 1, Math.min(2, k), C.slate); }
    t.r(half - 9, 8, 18, 10, C.ink).r(half - 8, 9, 16, 8, C.ice).r(half - 1, 9, 1, 8, C.slate); g.east(w + 2, -2, h, D, 23, t.canvas);
    const s = new Px(textWidth(name) + 10, 13); s.r(0, 0, s.w, 13, C.ink).r(1, 1, s.w - 2, 11, C.navy); drawText(s, name, 5, 3, C.gold); g.south(Math.round((w - s.w) / 2), d + 3, 30, s.w, 13, s.canvas);
  }, lit: (g) => walls(g, w, d, S.lit, E.lit) };
}
const ribs = (w: number, c: string) => { const p = new Px(w, 20); p.r(0, 0, w, 20, c).r(0, 0, w, 2, px(c, 1.2)).r(0, 18, w, 2, px(c, 0.6)); for (let x = 2; x < w; x += 4) p.r(x, 2, 1, 16, px(c, 0.78)); return p.canvas; };
const container = (g: Iso, x: number, y: number, z: number, c: string, w = 62, d = 26) => g.box(x, y, z, w, d, 20, { top: px(c, 1.12), south: ribs(w, c), east: ribs(d, px(c, 0.75)) });
const parked = (color: string, ahead: boolean): Building => ({ w: 32, d: 48, h: 24, draw: (g) => drawCar(g, 6, 3, color, ahead, true) });

export const BUILDINGS: Record<string, Building> = {
  casa1: house(3, '#f0dcb4', '#c0503f', C.green, C.leaf, true), casa2: house(8, '#e9c0a4', '#3f7a86', C.blue, C.sky), casa3: house(14, '#dfe3cf', '#a8623c', C.red, C.coral, true),
  casa4: house(21, '#d9cbe6', '#5a5f8e', C.violet, C.lilac), casa5: house(29, '#f3e3c0', '#4c8a63', C.brown, C.tan, true), casa6: house(35, '#f0c9b8', '#8e3f4c', C.navy, C.blue),
  local1: store(5, 'Panadería', '#e8c48e', '#c4643c', [C.tan, C.gold, C.wood], 1), local2: store(11, 'Flores', '#a9c7a0', '#2f7a5b', [C.coral, C.pink, C.gold, C.lilac], 2),
  local3: store(17, 'Jueguitos', '#8d86b8', '#6a4a9c', [C.sky, C.lime, C.pink], 1), local4: store(23, 'La Moda', '#b9694f', '#243a63', [C.coral, C.ice, C.gold], 2, true),
  municipal: (() => {
    const w = 160, d = 104, h = 56, wall = '#b5604e', trim = C.bone;
    const body = (f: Facade, W: number, front: boolean) => {
      f.bricks(wall).r(0, 0, W, 8, C.silver).r(0, 8, W, 1, C.grey);
      for (let x = 9; x < W - 14; x += 22) if (!front || Math.abs(x + 6 - W / 2) > 30) f.window(x, 14, 12, 14, trim).window(x, 36, 12, 13, trim).r(x - 2, 28, 16, 2, trim);
      f.r(0, 31, W, 2, trim).r(0, h - 5, W, 5, trim).r(0, h - 6, W, 1, px(wall, 0.6));
      if (front) { const m = W / 2; f.r(m - 28, 6, 56, h - 6, C.bone).r(m - 28, 6, 56, 1, C.grey); for (const x of [-26, -13, 8, 21]) f.r(m + x, 8, 5, 38, C.white).r(m + x + 4, 8, 1, 38, C.silver).r(m + x - 1, 44, 7, 3, C.white); f.door(m - 6, C.wood, 12, 26).window(m - 5, 36, 10, 10, trim); }
    };
    const S = face(w, h, 'south', 41, (f) => body(f, w, true)), E = face(d, h, 'east', 44, (f) => body(f, d, false));
    const clock = (k: number) => { const p = new Px(24, 26); p.r(0, 0, 24, 26, px('#e9dcc0', k)).r(0, 0, 24, 2, px(C.sand, k)).blob(5, 6, 14, 14, C.ink).blob(6, 7, 12, 12, C.white).r(12, 9, 1, 5, C.ink).r(12, 13, 4, 1, C.ink); return p.canvas; };
    const top = new Px(24, 26); top.blob(6, 7, 12, 12, C.cream);
    return { w, d: d + 8, h: 124, draw: (g) => {
      g.south(0, d, 0, w, h, S.day).east(w, 0, 0, d, h, E.day); flat(g, w, d, h, C.bone, false);
      // Frontón y escalinata
      for (let i = 0; i < 28; i++) g.south(w / 2 - 30 + i, d + 1, h - 2 + Math.floor(i / 2), 60 - i * 2, 1, i < 3 ? C.silver : C.bone); drawTextOn(g, 'MUNI', w / 2 - 12, d + 2, h + 1);
      for (let i = 0; i < 4; i++) g.box(w / 2 - 34 + i * 2, d, 0, 68 - i * 4, 8 - i * 2, 2 + i * 2, { top: C.bone, south: C.silver, east: C.grey });
      // Torre del reloj
      const x = w / 2 - 12, y = 40; g.box(x, y, h, 24, 24, 26, { south: clock(1), east: clock(0.8) }).box(x - 2, y - 2, h + 26, 28, 28, 3, C.bone); for (let i = 0; i < 13; i++) g.box(x + i, y + i, h + 29 + i, 24 - i * 2, 24 - i * 2, 1, { top: i % 3 ? '#3f7a86' : '#336570', south: '#33656f', east: '#28505a' }); g.box(x + 11, y + 11, h + 42, 2, 2, 12, C.gold);
    }, lit: (g) => { g.south(0, d, 0, w, h, S.lit).east(w, 0, 0, d, h, E.lit); g.south(w / 2 - 12, 64, h, 24, 26, top.canvas).east(w / 2 + 12, 40, h, 24, 26, top.canvas); } };
  })(),
  terminal: (() => {
    const w = 128, d = 88, h = 40, body = (f: Facade, W: number, front: boolean) => { f.r(0, 0, W, h, '#d9e0e4').r(0, 0, W, 4, C.slate); for (let x = 6; x < W - 16; x += 19) { f.r(x - 1, 4, 17, 21, C.ink).r(x, 5, 15, 19, C.sky).r(x, 14, 15, 10, C.ice).r(x + 7, 5, 1, 19, C.white).light(x, 5, 15, 19); } f.r(0, h - 11, W, 11, C.blue).r(0, h - 2, W, 2, C.gold); if (front) f.sign('Terminal', h - 13, C.navy, C.gold, 72); };
    const S = face(w, h, 'south', 51, (f) => body(f, w, true)), E = face(d, h, 'east', 52, (f) => body(f, d, false));
    return { w, d: 96, h: 70, draw: (g) => { walls(g, w, d, S.day, E.day); flat(g, w, d, h, C.silver); g.box(52, 30, h, 26, 26, 14, { top: C.gold, south: C.amber, east: C.wood }); const p = new Px(24, 12); p.r(0, 0, 24, 9, C.white).r(2, 2, 5, 4, C.blue).r(9, 2, 5, 4, C.blue).r(16, 2, 6, 4, C.blue).blob(3, 7, 5, 5, C.ink).blob(16, 7, 5, 5, C.ink); g.south(53, 56, h + 1, 24, 12, p.canvas); }, lit: (g) => walls(g, w, d, S.lit, E.lit) };
  })(),
  galpon: shed(144, 96, 61, 'Fábrica Píxel', '#8fa3ae'), fabrica: shed(128, 96, 66, 'Depósito', '#c09a72'),
  chimenea: { w: 32, d: 32, h: 118, frames: 4, draw: (g, f) => {
    g.box(5, 5, 0, 22, 22, 8, C.slate); for (let z = 8; z < 84; z += 4) { const i = Math.floor(z / 26); g.box(8 + i, 8 + i, z, 16 - i * 2, 16 - i * 2, 4, z > 70 ? C.bone : z > 58 ? C.red : z % 8 ? '#b0604c' : '#a5584a'); }
    for (let i = 0; i < 4; i++) { const k = (i + f / 4) / 4; g.px.blob(g.ox - 4 + Math.round(k * 9), g.oy + 14 - 86 - Math.round(k * 28), 5 + Math.round(k * 6), 5 + Math.round(k * 4), `rgba(233,228,238,${(0.95 - k * 0.75).toFixed(2)})`); }
  } },
  grua: { w: 128, d: 48, h: 84, draw: (g) => {
    for (const x of [4, 116]) { for (const y of [2, 40]) g.box(x, y, 0, 6, 6, 58, C.gold).box(x - 1, y - 1, 0, 8, 8, 4, C.coal); g.box(x + 1, 8, 28, 3, 32, 3, C.amber); }
    container(g, 40, 10, 14, C.coral, 48, 24); g.box(62, 20, 34, 2, 2, 24, C.ink).box(56, 16, 34, 14, 12, 3, C.coal);
    const b = new Px(128, 9); b.r(0, 0, 128, 9, C.gold); for (let x = 0; x < 128; x += 10) b.r(x, 2, 6, 5, C.amber).r(x + 2, 3, 2, 3, C.ink); g.box(0, 16, 58, 128, 14, 9, { top: C.cream, south: b.canvas, east: C.wood }).box(54, 14, 67, 18, 18, 9, { top: C.coal, south: C.slate, east: C.ink });
  } },
  conteA: { w: 64, d: 32, h: 24, draw: (g) => container(g, 1, 3, 0, C.blue) }, conteB: { w: 64, d: 32, h: 44, draw: (g) => { container(g, 1, 3, 0, C.green); container(g, 1, 3, 20, C.amber); } },
  camion: { w: 64, d: 32, h: 40, draw: (g) => { for (const x of [4, 18, 48]) g.box(x, 5, 0, 9, 22, 6, C.ink); g.box(0, 5, 6, 64, 22, 3, C.coal); container(g, 0, 5, 9, C.bone, 42, 22); const f = new Px(18, 20), n = new Px(22, 20); f.r(0, 0, 18, 20, C.red).r(3, 3, 11, 7, C.ink).r(4, 4, 9, 5, C.ice); n.r(0, 0, 22, 20, C.wine).r(2, 3, 18, 8, C.ink).r(3, 4, 16, 6, C.sky).r(2, 14, 4, 3, C.cream).r(16, 14, 4, 3, C.cream); g.box(45, 5, 6, 18, 22, 20, { top: C.coral, south: f.canvas, east: n.canvas }); } },
  tanque: { w: 48, d: 48, h: 48, draw: (g) => { const p = new Px(38, 48); for (let x = 0; x < 38; x++) { const e = Math.round(5 * Math.sqrt(1 - ((x - 18.5) / 19) ** 2)), k = 1.08 - (x / 38) * 0.42; p.r(x, 5 - e + 3, 1, 35 + e * 2, px(C.silver, k)).r(x, 20 - 5 + e, 1, 5, px(C.coral, k)); p.r(x, 8 - e, 1, e * 2, px(C.white, 0.96)); } p.r(30, 10, 1, 34, C.slate).r(33, 11, 1, 33, C.slate); for (let y = 12; y < 44; y += 4) p.r(30, y, 4, 1, C.slate); g.top(3, 3, 0, 42, 42, C.slate).stand(p.canvas, 32, 32); } },
  obelisco: { w: 48, d: 48, h: 100, draw: (g) => {
    g.box(3, 3, 0, 42, 42, 4, { top: C.leaf, south: C.silver, east: C.grey }).top(6, 6, 4, 36, 36, C.green).box(14, 14, 4, 20, 20, 5, { top: C.white, south: C.bone, east: C.silver });
    for (const [x, y, c] of [[8, 8, C.coral], [16, 7, C.gold], [30, 7, C.pink], [38, 12, C.white], [38, 24, C.coral], [37, 37, C.gold], [26, 38, C.pink], [12, 38, C.coral], [7, 28, C.gold], [7, 18, C.white]] as const) g.box(x, y, 4, 3, 3, 3, c);
    for (let z = 9; z < 80; z++) { const i = Math.floor((z - 9) / 26); g.box(17 + i, 17 + i, z, 14 - i * 2, 14 - i * 2, 1, { top: C.white, south: '#f3ecdc', east: '#bcb4bc' }); } for (let i = 0; i < 5; i++) g.box(19 + i, 19 + i, 80 + i * 2, 10 - i * 2, 10 - i * 2, 2, { top: C.white, south: C.white, east: C.silver }); g.south(22, 31, 14, 3, 5, C.slate);
  } },
  faro: { w: 48, d: 48, h: 108, draw: (g) => {
    for (const [x, y, w, d, h] of [[2, 6, 40, 38, 6], [8, 2, 34, 40, 9], [6, 28, 16, 16, 10]]) g.box(x, y, 0, w, d, h, { top: C.grey, south: '#7f7a86', east: '#625e6e' });
    const p = new Px(26, 88); for (let y = 0; y < 66; y++) { const n = Math.round(7 + (y / 66) * 4), x0 = 13 - n; for (let x = 0; x < n * 2; x++) p.r(x0 + x, 22 + y, 1, 1, px(Math.floor(y / 13) % 2 ? C.white : C.red, 1.08 - (x / (n * 2)) * 0.42)); }
    p.r(3, 19, 20, 3, C.coal).r(4, 14, 1, 5, C.coal).r(21, 14, 1, 5, C.coal).r(8, 9, 10, 10, C.cream).r(8, 9, 3, 10, C.white).r(12, 9, 1, 10, C.amber).r(6, 6, 14, 3, C.red).r(8, 4, 10, 2, C.red).r(12, 0, 2, 4, C.gold).r(10, 74, 6, 12, C.ink).r(11, 75, 4, 11, C.wood).r(11, 48, 4, 5, C.ink).r(12, 49, 2, 3, C.ice); g.stand(p.canvas, 24, 24, 6);
  } },
  noria: { w: 96, d: 32, h: 112, frames: 6, draw: (g, f) => {
    const p = new Px(96, 100), cx = 48, cy = 46, R = 38, colors = [C.coral, C.gold, C.leaf, C.sky, C.lilac, C.pink, C.amber, C.blue];
    const line = (x1: number, y1: number, x2: number, y2: number, c: string, t = 1) => { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)); for (let i = 0; i <= n; i++) p.r(Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), t, t, c); };
    for (let a = 0; a < 260; a++) { const k = (a / 260) * Math.PI * 2; p.r(Math.round(cx + Math.cos(k) * R), Math.round(cy + Math.sin(k) * R), 2, 2, C.white).r(Math.round(cx + Math.cos(k) * (R - 6)), Math.round(cy + Math.sin(k) * (R - 6)), 1, 1, C.silver); }
    const at = (i: number) => ((i + f / 6) / 8) * Math.PI * 2;
    for (let i = 0; i < 8; i++) line(cx, cy, cx + Math.cos(at(i)) * R, cy + Math.sin(at(i)) * R, C.silver);
    line(cx, cy, cx - 24, 99, C.coral, 3); line(cx, cy, cx + 24, 99, C.red, 3); p.blob(cx - 4, cy - 4, 9, 9, C.gold);
    for (let i = 0; i < 8; i++) { const x = Math.round(cx + Math.cos(at(i)) * R), y = Math.round(cy + Math.sin(at(i)) * R); p.r(x - 5, y, 11, 3, C.white).r(x - 5, y + 3, 1, 3, C.slate).r(x + 5, y + 3, 1, 3, C.slate).blob(x - 6, y + 6, 13, 6, colors[i]); }
    g.box(8, 6, 0, 80, 22, 4, { top: C.tan, south: C.wood, east: C.brown }).south(0, 18, 3, 96, 100, p.canvas);
    g.box(38, 20, 4, 20, 6, 8, { top: C.gold, south: C.coral, east: C.red });
  } },
  autoA: parked(C.lilac, true), autoB: parked(C.bone, false), autoC: parked('#4f9a8a', true),
  atm: { w: 16, d: 16, h: 32, draw: (g) => { const f = new Px(12, 26); f.r(0, 0, 12, 26, C.blue).r(1, 1, 10, 4, C.gold).r(2, 7, 8, 6, C.ink).r(3, 8, 6, 4, C.lime).r(3, 15, 6, 4, C.silver).r(3, 21, 6, 1, C.ink); g.box(2, 3, 0, 12, 10, 26, { top: C.sky, south: f.canvas, east: C.navy }); } },
  tender: { w: 48, d: 16, h: 32, draw: (g) => { g.box(2, 7, 0, 2, 2, 27, C.wood).box(44, 7, 0, 2, 2, 27, C.wood); const p = new Px(40, 18); p.r(0, 1, 40, 1, C.bone).blob(2, 2, 9, 12, C.coral).r(1, 3, 11, 3, C.coral).r(15, 2, 8, 14, C.sky).clear(18, 9, 2, 7).r(27, 2, 11, 10, C.white).r(27, 10, 11, 1, C.pink); g.south(4, 9, 8, 40, 18, p.canvas); } },
  pileta: { w: 32, d: 32, h: 12, draw: (g) => { const s = new Px(28, 7); s.r(0, 0, 28, 7, C.coral); for (let x = 0; x < 28; x += 8) s.r(x, 0, 4, 7, C.white); g.box(2, 2, 0, 28, 28, 7, { top: C.white, south: s.canvas, east: C.red }).top(4, 4, 7, 24, 24, C.sky).top(8, 8, 7, 8, 2, C.ice).top(16, 18, 7, 8, 2, C.ice).box(18, 9, 7, 5, 4, 4, C.gold); } },
  cucha: { w: 16, d: 16, h: 24, draw: (g) => { const f = new Px(14, 12); f.r(0, 0, 14, 12, C.tan).blob(4, 3, 6, 10, C.ink).r(3, 1, 8, 1, C.bone); g.box(1, 2, 0, 14, 12, 11, { south: f.canvas, east: C.wood }); for (let i = 0; i < 8; i++) g.top(-1, 1 + i, 11 + Math.floor(i * 0.8), 18, 15 - i * 2, i % 3 ? C.red : C.wine); } },
  huerta: { w: 48, d: 32, h: 14, draw: (g) => { g.box(1, 1, 0, 46, 30, 3, { top: C.brown, south: C.tan, east: C.wood }); for (const y of [6, 14, 22]) { g.top(3, y + 3, 3, 42, 2, C.bark); for (let x = 6; x < 44; x += 8) { const p = new Px(7, 8); p.blob(0, 2, 7, 5, y === 14 ? C.leaf : C.green).r(3, 6, 1, 2, C.pine); if (y !== 14) p.r(1, 3, 2, 2, C.red).r(4, 4, 2, 2, C.coral); g.stand(p.canvas, x, y + 2, 3); } } } },
  swing: { w: 48, d: 16, h: 36, frames: 1, draw: (g) => { for (const x of [2, 43]) g.box(x, 3, 0, 2, 2, 28, C.sky).box(x, 11, 0, 2, 2, 28, C.sky); g.box(1, 7, 28, 46, 2, 3, C.blue); for (const x of [11, 28]) { g.box(x, 8, 9, 1, 1, 19, C.silver).box(x + 8, 8, 9, 1, 1, 19, C.silver).box(x - 1, 6, 7, 11, 5, 2, C.coral); } } },
};
function drawTextOn(g: Iso, text: string, x: number, y: number, z: number) { const p = new Px(textWidth(text) + 2, 9); drawText(p, text, 0, 1, C.brown); g.south(x, y, z, p.w, 9, p.canvas); }
