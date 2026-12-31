/**
 * Muebles y objetos dibujados como los personajes: colores lisos en tres tonos (luz, medio y sombra), contorno
 * casi negro solo por fuera, sombra suave donde se juntan las piezas y triple detalle. Medidas en píxeles de piso (16 por baldosa); el origen es la esquina del fondo.
 */
import { type Part, type V3, ball, box, column, contour, darken, dot, hit, limb, norm, ready, strike, toRgb } from '../solid';
import { drawText, textWidth } from '../font';
import type { Px } from '../pixels';

export const HD = 3;
/** Línea, hueco, sombra, medio, luz y canto iluminado. */
const FLAT = [0.42, 0.6, 0.76, 0.9, 1, 1.1];
/** Cuánto se oscurece el borde entre dos piezas: apenas, para que se distingan sin que parezca una raya. */
const FOLD = 0.8;
const RAY: V3 = [1, 1, 1], LIGHT = norm([0.06, 0.5, 0.86]);
/** Color en un punto de una cara, medido desde su esquina de arriba a la izquierda. Con «!» adelante, brilla: no recibe sombra. Vacío = agujero. */
export type Face = (u: number, v: number) => string | null | undefined;
/** n = la espalda: se ve solo en los muebles girados. */
export interface Faces { s?: Face; e?: Face; t?: Face; n?: Face }
interface Soft { c: V3; r: V3; k: number }
interface Item { p: Part; soft?: Soft; bevel: number; ghost?: boolean }

export const dk = (c: string, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((parseInt(c.slice(1), 16) >> s) & 255) * k))); return `#${[16, 8, 0].map((s) => f(s).toString(16).padStart(2, '0')).join('')}`; };
export const rnd = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Dibujo plano para pegar en una cara. Las medidas aceptan tercios. */
export class Art {
  private g: (string | null)[]; readonly W: number; readonly H: number;
  constructor(readonly w: number, readonly h: number, bg: string | null = null) { this.W = Math.round(w * HD); this.H = Math.round(h * HD); this.g = new Array(this.W * this.H).fill(bg); }
  r(x: number, y: number, w: number, h: number, c: string | null) { const [a, b, e, f] = [x, y, x + w, y + h].map((n) => Math.round(n * HD)); for (let j = Math.max(0, b); j < Math.min(this.H, f); j++) for (let i = Math.max(0, a); i < Math.min(this.W, e); i++) this.g[j * this.W + i] = c; return this; }
  /** Óvalo. */
  o(cx: number, cy: number, rx: number, ry: number, c: string | null) { for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) if ((((i + 0.5) / HD - cx) / rx) ** 2 + (((j + 0.5) / HD - cy) / ry) ** 2 <= 1) this.g[j * this.W + i] = c; return this; }
  /** Panel en relieve: luz arriba, sombra abajo. */
  p(x: number, y: number, w: number, h: number, c: string) { const t = 1 / HD; return this.r(x - t, y - t, w + 2 * t, h + 2 * t, dk(c, 0.62)).r(x, y, w, h, c).r(x, y, w, t, dk(c, 1.2)).r(x, y + h - t, w, t, dk(c, 0.82)); }
  text(s: string, cx: number, y: number, c: string, k = 1) { const x0 = Math.round((cx - (textWidth(s) * k) / 2) * HD) / HD;
    const pen = { d: (col: string, ...q: number[]) => { for (let i = 0; i < q.length; i += 2) this.r(x0 + q[i] * k, y + q[i + 1] * k, k, k, col); } }; drawText(pen as unknown as Px, s, 0, 0, c); return this; }
  line(x0: number, y0: number, x1: number, y1: number, c: string, w = 1 / HD) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * HD); for (let i = 0; i <= n; i++) this.r(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, w, c); return this; }
  get at(): Face { return (u, v) => { const i = Math.floor(u * HD), j = Math.floor(v * HD); return i >= 0 && j >= 0 && i < this.W && j < this.H ? this.g[j * this.W + i] : null; }; }
}
export const art = (w: number, h: number, bg: string | null, draw: (a: Art) => void): Face => { const a = new Art(w, h, bg); draw(a); return a.at; };

/** Vetas de madera en las tres caras; `plank` = ancho de cada tabla. */
export const wood = (c: string, plank = 0): Faces => {
  const f = (seed: number): Face => (u, v) => { if (plank && v % plank < 0.34) return dk(c, 0.72); const row = Math.floor(v * 1.5), n = rnd(row, Math.floor(u / 6 + rnd(row, seed) * 5) + seed); return n < 0.13 ? dk(c, 0.88) : n > 0.93 ? dk(c, 1.07) : c; };
  return { t: f(1), s: f(2), e: f(3), n: f(4) };
};
/** Ladrillitos, tela rayada, puntitos: para cualquier cara. */
export const stripes = (a: string, b: string, n: number): Face => (u) => (Math.floor(u / n) % 2 ? b : a);
export const speck = (c: string, d: string, amount = 0.08): Face => (u, v) => (rnd(Math.floor(u * 2), Math.floor(v * 2)) < amount ? d : c);

export class Kit {
  readonly items: Item[] = [];
  private g = 1; private held = false; private far = false;
  private put(p: Part, bevel = 0, soft?: Soft) { p.group = this.g; if (!this.held) this.g++; this.items.push({ p, bevel, soft, ghost: this.far }); return this; }
  /** Lo que se agrega adentro se lee como una sola pieza, sin líneas entre partes. */
  join(f: () => void) { this.held = true; f(); this.held = false; this.g++; return this; }
  /** Lo que se agrega adentro ya está dibujado en otro objeto pegado a este: no se pinta, pero evita que quede un borde entre los dos. */
  beside(f: () => void) { this.far = true; f(); this.far = false; return this; }
  private paint(w: number, d: number, h: number, c: string, f?: Faces) { return !f ? c : (x: number, y: number, z: number) => { const a = Math.abs(x), b = Math.abs(y), e = Math.abs(z), U = ((x + 1) / 2) * w, V = ((y + 1) / 2) * d, Z = ((1 - z) / 2) * h; return (e >= a && e >= b ? f.t?.(U, V) : b >= a ? (y > 0 ? f.s : f.n)?.(U, Z) : f.e?.(d - V, Z)) ?? c; }; }
  box(x: number, y: number, z: number, w: number, d: number, h: number, c: string, f?: Faces) { return this.put(box([x + w / 2, y + d / 2, z + h / 2], [w / 2, d / 2, h / 2], this.paint(w, d, h, c, f), 0), 1); }
  /** Caja de bordes redondos: almohadones, plásticos. k = radio. */
  soft(x: number, y: number, z: number, w: number, d: number, h: number, c: string, k = 1.5, f?: Faces) { const o: V3 = [x + w / 2, y + d / 2, z + h / 2], r: V3 = [w / 2, d / 2, h / 2]; return this.put(box(o, r, this.paint(w, d, h, c, f), 0), 0, { c: o, r, k: Math.min(k, ...r) }); }
  /** Cilindro parado; k = cuánto se angosta arriba. paint: ángulo (0 = hacia quien mira) y altura desde abajo. */
  cyl(x: number, y: number, z: number, h: number, r: number, c: string, k = 1, paint?: (a: number, z: number, top: boolean, q: number) => string | null | undefined) { return this.put(column(x, y, z, z + h, r, r, paint ? (u, v, t) => paint(Math.atan2(u - v, u + v), ((t + 1) / 2) * h, t > 0.999, Math.hypot(u, v)) ?? c : c, 0, { taper: k })); }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, c: string, paint?: (x: number, y: number, z: number) => string | null | undefined) { return this.put(ball([x, y, z], [rx, ry, rz], paint ? (a, b, d) => { const q = paint(a, b, d); return q === undefined ? c : q; } : c, 0)); }
  rod(a: V3, b: V3, r: number, c: string, k = 1) { return this.put(limb(a, b, r, c, 0, k)); }
  /** Patas en las cuatro esquinas. */
  legs(x: number, y: number, w: number, d: number, h: number, c: string, t = 2) { for (const [a, b] of [[x, y], [x + w - t, y], [x, y + d - t], [x + w - t, y + d - t]]) this.box(a, b, 0, t, t, h, c); return this; }
}
/** frames = cuadros de su animación; `draw` recibe cuál es. */
export interface Model { w: number; d?: number; h: number; frames?: number; draw: (k: Kit, f: number) => void; /** Hacia dónde mira: ver `Turn` en core. */ turn?: 0 | 1 | 2 | 3; /** Cambia ancho por fondo, como en un espejo: para lo que va en varias capas. */ swap?: boolean }
/** Dibujo terminado, en colores RGBA. ox, oy: esquina del fondo de la huella, en píxeles del mapa. */
export interface Painted { W: number; H: number; px: Uint8ClampedArray; ox: number; oy: number; w: number; d: number }

/** Rayo contra una caja redondeada, avanzando de a pasos. */
function soft(s: Soft, o: V3): boolean {
  const L = Math.sqrt(3), q = (i: number, t: number) => o[i] + t - s.c[i];
  let far = Infinity, near = -Infinity; for (let i = 0; i < 3; i++) { far = Math.min(far, s.c[i] + s.r[i] - o[i]); near = Math.max(near, s.c[i] - s.r[i] - o[i]); }
  if (near > far) return false;
  const at = (t: number): V3 => [0, 1, 2].map((i) => Math.max(0, Math.abs(q(i, t)) - s.r[i] + s.k)) as V3;
  for (let t = far, n = 0; n < 40 && t >= near; n++) { const e = at(t), d = Math.hypot(...e) - s.k; if (d < 0.03) { hit.t = t; const v = [0, 1, 2].map((i) => e[i] * Math.sign(q(i, t))) as V3; hit.n = Math.hypot(...v) > 0 ? norm(v) : [0, 0, 1]; hit.at = [0, 1, 2].map((i) => q(i, t) / s.r[i]) as V3; return true; } t -= Math.max(0.02, d / L); }
  return false;
}

/** Pasa un punto (o una dirección, sin medidas) del mueble derecho al girado. */
function spin({ turn = 0, swap }: Model, [x, y, z]: V3, w = 0, d = 0): V3 { return swap ? [y, x, z] : turn === 1 ? [d - y, x, z] : turn === 2 ? [w - x, d - y, z] : turn === 3 ? [y, w - x, z] : [x, y, z]; }
/** Lo contrario, para saber qué parte del dibujo se está mirando. */
const unspin = (m: Model, v: V3) => (m.turn === 1 || m.turn === 3 ? spin({ ...m, turn: m.turn === 1 ? 3 : 1 }, v) : spin(m, v));

export function paintModel(m: Model, f = 0): Painted {
  const kit = new Kit(), W0 = m.w, D0 = m.d ?? 16, side = !!m.swap || (m.turn ?? 0) % 2 === 1; m.draw(kit, f);
  if (m.swap || m.turn) for (const i of kit.items) {
    i.p.c = spin(m, i.p.c, W0, D0); i.p.axes = i.p.axes.map((a) => spin(m, a)) as [V3, V3, V3];
    if (i.soft) { const { c, r, k } = i.soft, paint = i.p.paint; i.soft = { c: spin(m, c, W0, D0), r: spin(m, r).map(Math.abs) as V3, k }; if (typeof paint !== 'string') i.p.paint = (x, y, z) => paint(...unspin(m, [x, y, z])); }
  }
  // Las cajas redondeadas se tocan en la grilla; las demás piezas ya giran con sus ejes.
  const mw = side ? D0 : W0, dp = side ? W0 : D0, PAD = 3, w = mw + dp + PAD * 2, h = Math.ceil((mw + dp) / 2) + m.h + PAD * 2, ox = dp + PAD, oy = m.h + PAD, W = w * HD, H = h * HD;
  const all = kit.items.map((i) => ({ ...i, r: ready(i.p) })), big = all.filter((a) => a.r.reach > 1.6), depth = new Float32Array(W * H).fill(-1e9), id = new Int16Array(W * H).fill(-1), tones = new Uint8Array(W * H), color: string[] = new Array(W * H), nx = new Float32Array(W * H * 3), add = new Int8Array(W * H);
  const origin = (x: number, y: number): V3 => { const sx = (x + 0.5) / HD - ox, sy = (y + 0.5) / HD - oy; return [sy + sx / 2, sy - sx / 2, 0]; };
  const cast = (a: (typeof all)[number], o: V3) => (a.soft ? soft(a.soft, o) : strike(a.r, o, RAY));
  all.forEach((a, i) => {
    const [X, Y, Z] = a.p.c, cx = (X - Y + ox) * HD, cy = ((X + Y) / 2 - Z + oy) * HD, q = a.r.reach * Math.max(1, a.p.taper ?? 1) * 1.45 * HD + 2;
    for (let y = Math.max(0, Math.floor(cy - q)); y < Math.min(H, cy + q); y++) for (let x = Math.max(0, Math.floor(cx - q)); x < Math.min(W, cx + q); x++) {
      const k = y * W + x; if (!cast(a, origin(x, y)) || hit.t <= depth[k] + 1e-4) continue;
      const c = typeof a.p.paint === 'string' ? a.p.paint : a.p.paint(...hit.at); if (!c) continue;
      depth[k] = hit.t; id[k] = i; color[k] = c; nx.set(hit.n, k * 3);
      // Cantos: una línea de luz arriba y una de sombra contra el piso.
      add[k] = 0; if (a.bevel && Math.abs(hit.at[2]) < 0.999) { const tall = a.p.axes[2][2] * 2, up = ((1 - hit.at[2]) / 2) * tall; if (tall > 1.4) add[k] = up < 0.4 ? 1 : tall - up < 0.4 && tall > 3 ? -1 : 0; }
    }
  });
  for (let k = 0; k < W * H; k++) {
    if (id[k] < 0) continue; if (color[k][0] === '!') { tones[k] = 4; color[k] = color[k].slice(1); add[k] = 9; continue; }
    const n: V3 = [nx[k * 3], nx[k * 3 + 1], nx[k * 3 + 2]], t = depth[k], o0 = origin(k % W, Math.floor(k / W)); let l = dot(n, LIGHT);
    if (l > 0.1) { const o: V3 = [o0[0] + t + n[0] * 0.4, o0[1] + t + n[1] * 0.4, o0[2] + t + n[2] * 0.4]; for (const b of big) if (b !== all[id[k]] && strike(b.r, o, LIGHT) && hit.t > 0.3 && hit.t < 40 && (typeof b.p.paint === 'string' || b.p.paint(...hit.at))) { l *= 0.6; break; } }
    tones[k] = Math.max(0, Math.min(5, (l < 0.24 ? 2 : l < 0.56 ? 3 : 4) + add[k]));
  }
  const px = new Uint8ClampedArray(W * H * 4), put = (k: number, c: V3) => { px[k * 4] = c[0]; px[k * 4 + 1] = c[1]; px[k * 4 + 2] = c[2]; px[k * 4 + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, near = [x ? k - 1 : k, x < W - 1 ? k + 1 : k, y ? k - W : k, y < H - 1 ? k + W : k];
    if (id[k] >= 0) {
      if (all[id[k]].ghost) continue;
      let fold = 1; const g = all[id[k]].p.group;
      for (const m2 of near) if (id[m2] >= 0 && all[id[m2]].p.group !== g && depth[m2] - depth[k] > 0.8) { fold = FOLD; break; }
      put(k, darken(toRgb(color[k]), FLAT[tones[k]] * fold));
    } else { const m2 = near.find((q) => id[q] >= 0); if (m2 !== undefined && !all[id[m2]].ghost) put(k, contour(toRgb(color[m2]))); }
  }
  return { W, H, px, ox, oy, w: mw, d: dp };
}
