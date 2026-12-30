import { letter } from './carteles';
import { textWidth } from './font';
import { Iso } from './isopx';
import { C } from './palette';
import { Px, seeded } from './pixels';
import { K, cloud, dark, dots, fill, glass, lite, rnd as chance, siding } from './texturas';

/** Edificios de la ciudad y otras cosas grandes. `lit` dibuja solo las ventanas prendidas, para la noche. */
export interface Building { w: number; d: number; h: number; draw: (g: Iso) => void; lit?: (g: Iso) => void }
/** Una pared vista de frente, y sus luces aparte. */
interface Wall { day: HTMLCanvasElement; lit: HTMLCanvasElement }
type Side = 'south' | 'east';

export const px = (c: string, k: number) => { const n = parseInt(c.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0')).join('')}`; };
export class Facade {
  readonly day: Px; readonly glow: Px; private dark: number;
  constructor(readonly w: number, readonly h: number, side: Side, private rnd = seeded(7)) { this.day = new Px(w, h, K); this.glow = new Px(w, h); this.dark = side === 'east' ? 0.78 : 1; }
  c(color: string) { return this.dark === 1 ? color : px(color, this.dark); }
  /** y se cuenta desde el piso, como en una obra. */
  r(x: number, up: number, w: number, h: number, color: string) { this.day.r(x, this.h - up - h, w, h, this.c(color)); return this; }
  light(x: number, up: number, w: number, h: number, color: string = C.cream) { this.glow.r(x, this.h - up - h, w, h, color); return this; }
  bricks(color: string, up = 0, h = this.h) { fill(this.day, (f, W, H) => siding(f, W, H, this.c(color), true), 0, this.h - up - h, this.w, h); return this; }
  /** Revoque: manchas suaves y algún salpicado. */
  plaster(color: string) { const c = this.c(color), low = dark(c, 0.07), hi = lite(c, 0.09), dot = dark(c, 0.13); fill(this.day, (f, W, H) => { f.r(0, 0, W, H, c); dots(f, W, H, (x, y) => { const m = cloud(x, y, 34, 150), g = chance(x, y, 151); return g < 0.012 ? dot : g < 0.024 ? hi : m > 0.7 ? hi : m < 0.3 ? low : null; }); }, 0, 0, this.w, this.h); return this; }
  window(x: number, up: number, w = 12, h = 14, frame: string = C.bone, shutter?: string) {
    if (shutter) this.r(x - 5, up, 4, h, shutter).r(x + w + 1, up, 4, h, shutter);
    if (shutter) for (let i = 1; i < h; i += 1.4) this.r(x - 4.6, up + i, 3.2, 0.4, px(shutter, 0.7)).r(x + w + 1.4, up + i, 3.2, 0.4, px(shutter, 0.7));
    glass(this.day, x + 1, this.h - up - h + 1, w - 2, h - 2, frame, this.dark === 1 ? 0 : 0.24);
    if (this.rnd() < 0.7) this.light(x + 1, up + 1, w - 2, h - 2, this.rnd() < 0.7 ? C.cream : C.peach);
    return this;
  }
  /** Macetero de ventana, con flores. */
  pots(x: number, up: number, w = 14) { this.r(x, up, w, 3, C.wood).r(x, up + 3, w, 2, C.green); for (let i = 1; i < w; i += 3) this.r(x + i, up + 4, 2, 2, [C.coral, C.gold, C.pink][i % 3]).r(x + i + 0.7, up + 4.7, 0.7, 0.7, C.cream).r(x + i - 0.7, up + 3.4, 0.7, 1.4, C.leaf); return this.r(x, up + 2.6, w, 0.4, C.tan); }
  door(x: number, color: string, w = 12, h = 22) { this.r(x - 2, 0, w + 4, h + 2, C.ink).r(x - 1, 0, w + 2, h + 1, C.bone).r(x, 0, w, h, color).r(x + 2, 3, w - 4, 6, px(color, 0.8)).r(x + 2, h - 8, w - 4, 5, C.ice).r(x + w - 3, 10, 1, 2, C.gold).r(x - 3, 0, w + 6, 2, C.silver).r(x - 3, 1.6, w + 6, 0.4, C.white).r(x + 2, 11, w - 5.4, 1.4, px(color, 0.8)).r(x, 0, 0.4, h, px(color, 1.3)).r(x + 2, h - 8, w - 4, 0.4, C.ink).r(x + 3, h - 7, 1.4, 3, C.white); return this.light(x + 2, h - 8, w - 4, 5); }
  get wall(): Wall { return { day: this.day.canvas, lit: this.glow.canvas }; }
}
export const face = (w: number, h: number, side: Side, seed: number, paint: (f: Facade) => void) => { const f = new Facade(w, h, side, seeded(seed)); paint(f); return f.wall; };

/** Techo plano con pretil, y lo que suele haber arriba. */
export function flat(g: Iso, w: number, d: number, z: number, edge: string, extras = true) {
  g.top(0, 0, z, w, d, edge).top(2.4, 2.4, z, w - 4.8, d - 4.8, px(edge, 0.78)).top(3, 3, z, w - 6, d - 6, '#6f6a7c').top(3, 3, z, w - 6, 2, '#57526a').top(3, 3, z, 2, d - 6, '#57526a');
  for (let i = 14; i < w - 4; i += 18) g.top(i, 5, z, 0.4, d - 8, '#645f71');
  if (extras) { g.box(10, 10, z, 14, 10, 8, { top: C.silver, south: C.grey, east: C.slate }).top(13, 12, z + 8, 8, 6, C.slate); g.box(w - 26, d - 30, z, 12, 12, 10, { top: '#8b8698', south: C.bone, east: C.silver }); }
}
/** Toldo a rayas sobre la vereda. */
export function awning(g: Iso, x: number, y: number, z: number, w: number, a: string, b: string = C.bone) {
  for (let j = 0; j < 9; j += 1 / K) for (let i = 0; i < w; i += 6) g.top(x + i, y + j, z - j * 0.55, Math.min(6, w - i), 1 / K, (i / 6) % 2 ? b : a);
  for (let i = 0; i < w; i += 6) g.south(x + i, y + 9, z - 8, Math.min(6, w - i), 4, (i / 6) % 2 ? px(b, 0.86) : px(a, 0.86));
}
export const walls = (g: Iso, w: number, d: number, s: HTMLCanvasElement, e: HTMLCanvasElement) => g.south(0, d, 0, w, s.height / g.k, s).east(w, 0, 0, d, e.height / g.k, e);

export const BUILDINGS: Record<string, Building> = {
  municipal: (() => {
    const w = 160, d = 104, h = 56, wall = '#b5604e', trim = C.bone;
    const body = (f: Facade, W: number, front: boolean) => {
      f.bricks(wall).r(0, 0, W, 8, C.silver).r(0, 8, W, 1, C.grey);
      for (let x = 9; x < W - 14; x += 22) if (!front || Math.abs(x + 6 - W / 2) > 30) f.window(x, 14, 12, 14, trim).window(x, 36, 12, 13, trim).r(x - 2, 28, 16, 2, trim);
      f.r(0, 31, W, 2, trim).r(0, h - 5, W, 5, trim).r(0, h - 6, W, 1, px(wall, 0.6));
      if (front) { const m = W / 2; f.r(m - 28, 6, 56, h - 6, C.bone).r(m - 28, 6, 56, 1, C.grey); for (const x of [-26, -13, 8, 21]) f.r(m + x, 8, 5, 38, C.white).r(m + x + 4, 8, 1, 38, C.silver).r(m + x - 1, 44, 7, 3, C.white); f.door(m - 6, C.wood, 12, 26).window(m - 5, 36, 10, 10, trim); }
    };
    const S = face(w, h, 'south', 41, (f) => body(f, w, true)), E = face(d, h, 'east', 44, (f) => body(f, d, false));
    const clock = (k: number) => { const p = new Px(24, 26, K); p.r(0, 0, 24, 26, px('#e9dcc0', k)).r(2, 4, 0.4, 20, px('#c9b892', k)).r(21.6, 4, 0.4, 20, px('#c9b892', k)).r(0, 0, 24, 2, px(C.sand, k)).blob(5, 6, 14, 14, C.ink).blob(6, 7, 12, 12, C.white).r(12, 9, 1, 5, C.ink).r(12, 13, 4, 1, C.ink); return p.canvas; };
    const top = new Px(24, 26); top.blob(6, 7, 12, 12, C.cream);
    return { w, d: d + 8, h: 124, draw: (g) => {
      g.south(0, d, 0, w, h, S.day).east(w, 0, 0, d, h, E.day); flat(g, w, d, h, C.bone, false);
      // Frontón y escalinata
      for (let i = 0; i < 28; i++) g.south(w / 2 - 30 + i, d + 1, h - 2 + Math.floor(i / 2), 60 - i * 2, 1, i < 3 ? C.silver : C.bone); drawTextOn(g, 'INFO', w / 2 - 12, d + 2, h + 1);
      for (let i = 0; i < 4; i++) g.box(w / 2 - 34 + i * 2, d, 0, 68 - i * 4, 8 - i * 2, 2 + i * 2, { top: C.bone, south: C.silver, east: C.grey });
      // Torre del reloj
      const x = w / 2 - 12, y = 40; g.box(x, y, h, 24, 24, 26, { south: clock(1), east: clock(0.8) }).box(x - 2, y - 2, h + 26, 28, 28, 3, C.bone); for (let i = 0; i < 13; i++) g.box(x + i, y + i, h + 29 + i, 24 - i * 2, 24 - i * 2, 1, { top: i % 3 ? '#3f7a86' : '#336570', south: '#33656f', east: '#28505a' }); g.box(x + 11, y + 11, h + 42, 2, 2, 12, C.gold);
    }, lit: (g) => { g.south(0, d, 0, w, h, S.lit).east(w, 0, 0, d, h, E.lit); g.south(w / 2 - 12, 64, h, 24, 26, top.canvas).east(w / 2 + 12, 40, h, 24, 26, top.canvas); } };
  })(),
};
function drawTextOn(g: Iso, text: string, x: number, y: number, z: number) { const p = new Px(textWidth(text) + 2, 9, K); letter(p.ctx, text, (p.w / 2) * K, 4.5 * K, 30, C.brown); g.south(x, y, z, p.w, 9, p.canvas); }
