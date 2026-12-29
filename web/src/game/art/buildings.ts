import { drawText, textWidth } from './font';
import { Iso, shade } from './isopx';
import { C } from './palette';
import { Px, seeded } from './pixels';

/** Edificios de la ciudad y otras cosas grandes. `lit` dibuja solo las ventanas prendidas, para la noche. */
export interface Building { w: number; d: number; h: number; draw: (g: Iso) => void; lit?: (g: Iso) => void }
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
function house(seed: number, wall: string, roof: string, door: string, shutter: string): Building {
  const w = 80, d = 64, h = 34;
  const S = face(w, h, 'south', seed, (f) => { f.r(0, 0, w, h, wall).bricks('#b98a72', 0, 6).window(11, 11, 14, 14, C.bone, shutter).pots(10, 6, 16).door(34, door).window(57, 11, 14, 14, C.bone, shutter).pots(56, 6, 16).r(0, h - 2, w, 2, px(wall, 0.75)); });
  const E = face(d, h, 'east', seed + 40, (f) => { f.r(0, 0, d, h, wall).bricks('#b98a72', 0, 6).window(12, 11, 14, 14, C.bone, shutter).window(40, 11, 12, 14, C.bone, shutter).r(0, h - 2, d, 2, px(wall, 0.75)); });
  return { w, d, h: 70, draw: (g) => {
    walls(g, w, d, S.day, E.day); gable(g, w, d, h, roof, wall);
    // Alero de la entrada, y chimenea
    g.box(30, d, 24, 22, 7, 2, { top: roof, south: px(roof, 0.8), east: px(roof, 0.6) });
    g.box(16, 38, 44, 8, 8, 16, { top: C.ink, south: '#b0604c', east: '#8c4640' }).box(15, 37, 58, 10, 10, 2, C.silver);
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

/** Edificio vidriado de un servicio público, con su dibujo en el techo. */
function station(name: string, ink: string, bus: boolean): Building {
  const w = 128, d = 88, h = 40, body = (f: Facade, W: number, front: boolean) => { f.r(0, 0, W, h, '#d9e0e4').r(0, 0, W, 4, C.slate); for (let x = 6; x < W - 16; x += 19) { f.r(x - 1, 4, 17, 21, C.ink).r(x, 5, 15, 19, C.sky).r(x, 14, 15, 10, C.ice).r(x + 7, 5, 1, 19, C.white).light(x, 5, 15, 19); } f.r(0, h - 11, W, 11, C.blue).r(0, h - 2, W, 2, C.gold); if (front) f.sign(name, h - 13, C.navy, ink, 72); };
  const S = face(w, h, 'south', 51, (f) => body(f, w, true)), E = face(d, h, 'east', 52, (f) => body(f, d, false));
  return { w, d: 96, h: 70, draw: (g) => { walls(g, w, d, S.day, E.day); flat(g, w, d, h, C.silver); g.box(52, 30, h, 26, 26, 14, { top: C.gold, south: C.amber, east: C.wood }); const p = new Px(24, 12); if (bus) p.r(0, 0, 24, 9, C.white).r(2, 2, 5, 4, C.blue).r(9, 2, 5, 4, C.blue).r(16, 2, 6, 4, C.blue).blob(3, 7, 5, 5, C.ink).blob(16, 7, 5, 5, C.ink); else { p.r(3, 0, 18, 11, C.white).r(3, 0, 18, 1, C.silver); for (let i = 0; i < 9; i++) p.r(3 + i, Math.floor(i * 0.7), 1, 1, C.slate).r(20 - i, Math.floor(i * 0.7), 1, 1, C.slate); } g.south(53, 56, h + 1, 24, 12, p.canvas); }, lit: (g) => walls(g, w, d, S.lit, E.lit) };
}

export const BUILDINGS: Record<string, Building> = {
  casa2: house(8, '#e9c0a4', '#3f7a86', C.blue, C.sky), 
  casa4: house(21, '#d9cbe6', '#5a5f8e', C.violet, C.lilac), casa6: house(35, '#f0c9b8', '#8e3f4c', C.navy, C.blue),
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
  terminal: station('Terminal', C.gold, true), correo: station('Correo', C.white, false),
  galpon: shed(144, 96, 61, 'Fábrica Píxel', '#8fa3ae'), fabrica: shed(128, 96, 66, 'Depósito', '#c09a72'),
};
function drawTextOn(g: Iso, text: string, x: number, y: number, z: number) { const p = new Px(textWidth(text) + 2, 9); drawText(p, text, 0, 1, C.brown); g.south(x, y, z, p.w, 9, p.canvas); }
