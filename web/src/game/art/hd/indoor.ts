import { C } from '../palette';
import { type Face, type Kit, type Model, art, dk, rnd, speck, wood } from './kit';

const TAU = Math.PI * 2, OAK = '#c98a55', WALNUT = '#8a5238', DARK = '#5e3a30', STEEL = '#aeb4c2';
export type M = Record<string, Model>;

/* ───────── Cositas para apoyar ───────── */
export const mug = (k: Kit, x: number, y: number, z: number, c: string) => k.join(() => k.cyl(x, y, z, 3.2, 1.35, c, 1.05, (_a, _h, top, q) => (top && q < 0.75 ? '#5a3428' : null)).rod([x + 1.2, y - 0.6, z + 2.4], [x + 2.2, y - 1, z + 1.6], 0.4, c));
export const bottle = (k: Kit, x: number, y: number, z: number, c: string, h = 5.4) => k.join(() => k.cyl(x, y, z, h * 0.62, 1.15, c, 1, (_a, t) => (t > h * 0.2 && t < h * 0.42 ? C.cream : null)).cyl(x, y, z + h * 0.62, h * 0.12, 1.15, c, 0.45).cyl(x, y, z + h * 0.74, h * 0.26, 0.5, c, 1, (_a, t) => (t > h * 0.17 ? C.gold : null)));
export const glass = (k: Kit, x: number, y: number, z: number, c: string) => k.cyl(x, y, z, 3.4, 0.95, C.ice, 1.2, (_a, t, top, q) => (top ? (q < 0.8 ? c : C.white) : t < 2.5 ? c : C.white));
export const plate = (k: Kit, x: number, y: number, z: number, c: string) => k.cyl(x, y, z, 0.6, 2.7, C.white, 1.15, (_a, _t, top, q) => (top && q > 0.7 && q < 0.8 ? '#d8d6e0' : null)).ball(x, y, z + 0.9, 1.5, 1.5, 1, c);
export const book = (k: Kit, x: number, y: number, z: number, c: string, w = 6, d = 4.4, h = 1.3) => { const pages: Face = (_u, v) => (v > 0.3 && v < h - 0.3 ? C.bone : c); return k.box(x, y, z, w, d, h, c, { e: pages, t: (u, v) => (u > 1 && u < 1.5 ? dk(c, 1.3) : v > d / 2 - 0.5 && v < d / 2 + 0.5 && u > 2.4 && u < w - 1.4 ? dk(c, 1.3) : null) }); };
const keyboard = (k: Kit, x: number, y: number, z: number, w = 12) => k.soft(x, y, z, w, 4, 0.9, '#dfe1ea', 0.4, { t: (u, v) => (u > 0.6 && u < w - 0.6 && v > 0.6 && v < 3.4 ? (v > 2.6 ? (u > 3 && u < w - 3 ? C.white : '#dfe1ea') : u % 1.34 < 0.4 || v % 1 < 0.34 ? '#b2b5c6' : C.white) : null) });
const mouse = (k: Kit, x: number, y: number, z: number) => k.ball(x, y, z + 0.4, 0.9, 1.4, 0.8, C.white);
const note = (k: Kit, x: number, y: number, z: number, c: string = C.cream) => k.box(x, y, z, 3, 3, 0.35, c, { t: (_u, v) => (v % 1 < 0.34 && v > 0.6 ? dk(c, 0.75) : null) });
/** Hoja de papel con renglones. */
const sheet = (k: Kit, x: number, y: number, z: number, w = 7, d = 5.6) => k.box(x, y, z, w, d, 0.35, C.white, { t: (u, v) => (u > 1 && u < w - 1.3 - rnd(Math.floor(v)) * 2 && v > 0.8 && v < d - 0.8 && v % 1 < 0.34 ? '#a9adbf' : null) });

/* ───────── Pantallas ───────── */
export type Look = 'code' | 'ui' | 'charts' | 'text' | 'terminal' | 'shield' | 'lab' | 'off';
export const screenArt = (w: number, h: number, kind: Look, f = 0): Face => art(w, h, '!#1d2036', (a) => {
  const c = ['!#ff8a7a', '!#7fd0ff', '!#ffd76a', '!#a9ec7c', '!#c9a4ff', '!#fff4e0'];
  if (kind === 'off') a.r(0, 0, w, h, '#23243a').line(w * 0.2, h * 0.7, w * 0.5, h * 0.1, '#33354f', 0.7).line(w * 0.34, h * 0.8, w * 0.68, h * 0.1, '#2c2e46', 0.4);
  if (kind === 'code' || kind === 'terminal') for (let y = 0.8, i = 0; y < h - 0.8; y += 1, i++) { let x = 0.8 + ((i + f) % 4 ? (1 + ((i + f) % 3)) * 0.8 : 0); for (let j = 0; j < 3; j++) { const l = 0.8 + rnd(i + f, j) * w * 0.22; if (x + l > w - 0.6) break; a.r(x, y, l, 0.4, kind === 'terminal' ? c[3] : c[Math.floor(rnd(j, i + f + 3) * 6)]); x += l + 0.5; } }
  if (kind === 'ui') { a.r(0, 0, w, h, '!#f4efff').r(0, 0, w, 1.4, '!#7a5ac0').r(0.5, 0.5, 0.4, 0.4, c[0]).r(1.3, 0.5, 0.4, 0.4, c[2]).r(0.6, 2, w * 0.22, h - 2.6, '!#d9cdf5'); for (let i = 0; i < 4; i++) a.r(w * 0.3 + (i % 2) * w * 0.35, 2 + Math.floor(i / 2) * (h - 2.4) * 0.5, w * 0.29, (h - 2.4) * 0.42, c[(i + f) % 4]); }
  if (kind === 'charts') { const n = Math.floor(w / 1.7); for (let i = 0; i < n; i++) { const t = (0.25 + rnd(i, 5 + f) * 0.55) * h; a.r(0.7 + i * 1.6, h - 0.7 - t, 1, t, c[i % 4]); } a.line(0.6, h * 0.55, w * 0.4, h * 0.3, c[5]).line(w * 0.4, h * 0.3, w * 0.7, h * 0.42, c[5]).line(w * 0.7, h * 0.42, w - 0.7, h * 0.12, c[5]); }
  if (kind === 'text') { a.r(w * 0.16, 0.6, w * 0.68, h - 0.6, '!#fffaf0'); for (let y = 1.6, i = 0; y < h - 0.6; y += 1, i++) a.r(w * 0.24, y, w * (0.3 + rnd(i + f) * 0.24), 0.34, '!#8e93ab'); }
  if (kind === 'shield') a.r(w / 2 - 2.6, 1, 5.2, 3.4, c[3]).o(w / 2, 4.4, 2.6, 2.8, c[3]).line(w / 2 - 1.2, 3.8, w / 2 - 0.2, 5, '!#1d2036', 0.6).line(w / 2 - 0.2, 5, w / 2 + 1.4, 2.6, '!#1d2036', 0.6).r(1, h - 1.2, (w - 2) * (0.4 + f * 0.3), 0.6, c[(f + 1) % 3]);
  if (kind === 'lab') a.r(0, 0, w, h, '!#1f5a4c').o(w * 0.3 + f * 0.6, h * 0.4, 2, 1.8, c[3]).o(w * 0.68 - f * 0.5, h * 0.62, 1.6, 1.5, c[1]).o(w * 0.3 + f * 0.6, h * 0.4, 0.6, 0.6, c[5]);
});
/** Monitor mirando a quien ve la pantalla (sur) o de espaldas. */
export function monitor(k: Kit, x: number, y: number, z: number, w: number, h: number, kind: Look, back = false, f = 0) {
  const scr = screenArt(w - 1.4, h - 1.8, kind, f);
  k.cyl(x + w / 2, y + 1.4, z, 0.6, 2.6, '#4b4d63').box(x + w / 2 - 0.8, y + 0.6, z, 1.6, 1.4, 3.4, '#5a5c74');
  k.soft(x, y, z + 2.4, w, 1.8, h, '#3a3a4f', 0.5, { s: (u, v) => (back ? (v > 1.4 && v < h - 1.6 && u > 2 && u < w - 2 && v % 1 < 0.4 ? '#2b2b3e' : Math.hypot(u - w / 2, v - h / 2) < 1 ? '#7f839a' : null) : u > 0.7 && u < w - 0.7 && v > 0.6 && v < h - 1.2 ? scr(u - 0.7, v - 0.6) : u > w - 1.8 && u < w - 1.2 && v > h - 0.9 && v < h - 0.5 ? '!#a9ec7c' : null) });
}

/* ───────── Asientos ───────── */
export type Cloth = [string, string]; // Tela y botones.
export const pillow = (k: Kit, x: number, y: number, z: number, c: string, d = dk(c, 1.25)) => k.soft(x, y, z, 6.4, 2.6, 6, c, 1.3, { s: (u, v) => (Math.abs(u - 3.2) + Math.abs(v - 3) < 1.5 ? d : null) });
/** Sillón: respaldo atrás (mira al sur) o sin respaldo, que va aparte (mira al norte). */
export function couch(k: Kit, w: number, [c, d]: Cloth, up = false, cushions: string[] = []) {
  const y = up ? 1 : 4.6, n = Math.max(1, Math.round((w - 8) / 14)), cw = (w - 8) / n;
  for (const [a, b] of [[2, 2.4], [w - 4, 2.4], [2, 12.6], [w - 4, 12.6]]) k.cyl(a + 1, b, 0, 2, 0.9, DARK);
  k.soft(1.4, 1.6, 1.4, w - 2.8, 12.8, 3.6, d, 1.2);
  if (!up) { k.soft(1.2, 0.8, 2, w - 2.4, 5, 15.4, c, 2.2); for (let i = 0; i < n; i++) k.soft(4.2 + i * cw, 3.6, 6.6, cw - 0.4, 3.4, 9.4, dk(c, 1.05), 1.5, { s: (u, v) => (Math.hypot(u - cw / 2, v - 4) < 0.55 ? d : null) }); }
  for (let i = 0; i < n; i++) k.soft(4.1 + i * cw, y, 4.4, cw - 0.2, up ? 10.4 : 10, 3.4, dk(c, 1.08), 1.3, { t: (u, v) => (v > 9.2 || u < 0.6 || u > cw - 0.9 ? c : null) });
  for (const x of [0.8, w - 5]) k.soft(x, up ? 1 : 3, 1.6, 4.2, up ? 11.4 : 12, 10, c, 1.9, { s: (u, v) => (Math.abs(Math.hypot(u - 2.1, v - 2) - 1.2) < 0.2 ? d : null) });
  cushions.forEach((q, i) => pillow(k, i ? w - 12.6 : 5.6, 7.2, 7.4, q));
}
/** El apoyabrazos de adelante, que tapa el costado de quien está sentado al lado. */
const arm = (k: Kit, w: number, [c, d]: Cloth, up = false) => k.soft(w - 5, up ? 1 : 3, 1.6, 4.2, up ? 11.4 : 12, 10, c, 1.9, { s: (u, v) => (Math.abs(Math.hypot(u - 2.1, v - 2) - 1.2) < 0.2 ? d : null) });
export const couchFront = (k: Kit, w: number, c: Cloth) => { arm(k, w, c); };
export const couchBack = (k: Kit, w: number, [c, d]: Cloth) => { arm(k, w, [c, d], true); k.soft(1, 11, 1.4, w - 2, 4.4, 12.4, c, 2, { s: (u, v) => (v > 9.8 && v < 10.2 ? d : u > 3 && u < w - 5 && Math.abs(((u - 3) % 13) - 6.5) < 0.2 && v > 1.6 && v < 9.8 ? d : null) }); for (const x of [2.5, w - 3.5]) k.cyl(x, 13.6, 0, 2, 0.9, DARK); };
export const RED: Cloth = ['#cf4a50', '#8f2c44'], TEAL: Cloth = ['#37917a', '#1f5a55'], BLUE: Cloth = ['#4778b8', '#2a4a80'];
const beanbag = (c: string): Model => ({ w: 16, h: 16, draw: (k) => k.join(() => { k.ball(8, 8, 3.6, 7.2, 7, 4, c, (x, y) => (Math.abs(((Math.atan2(x - y, x + y) + 9) % 1.05) - 0.5) < 0.045 ? dk(c, 0.72) : undefined)).ball(7, 6.8, 7, 5.2, 5, 4.6, c, (x, y, z) => (z < 0.75 && Math.abs(((Math.atan2(x - y, x + y) + 9) % 1.05) - 0.5) < 0.05 ? dk(c, 0.72) : undefined)).ball(6.8, 6.6, 11.4, 1.3, 1.3, 1, dk(c, 0.72)); }) });
const swivel = (k: Kit) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.5, x = 8 + Math.cos(a) * 4.2, y = 8 + Math.sin(a) * 4.2; k.rod([8, 8, 1.8], [x, y, 1], 0.7, '#4b4d63').ball(x, y, 0.8, 0.9, 0.9, 0.8, '#2b2b3e'); } k.cyl(8, 8, 1, 2.8, 0.9, STEEL).soft(3.4, 3.6, 3.2, 9.2, 8.2, 2.2, '#59607e', 1.2, { t: (u, v) => (Math.abs(u - 4.6) < 3.5 && Math.abs(v - 4.1) < 3.1 ? null : '#454b66') }); };
const mesh: Face = (u, v) => (v > 1.2 && v < 7.4 && u > 1.2 && u < 7.4 ? ((Math.floor(u * 1.5) + Math.floor(v * 1.5)) % 2 ? '#4a506c' : '#5b6282') : null);

/* ───────── Hojas ───────── */
export function leaves(k: Kit, x: number, y: number, z: number, n: number, len: number, c: string, up = 0.8) {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(i, n) * 0.5, l = len * (0.75 + rnd(i, 3) * 0.4), h = z + l * up * (0.6 + rnd(i, 7) * 0.7), q = i % 3 ? c : dk(c, 1.18), mx = x + Math.cos(a) * l * 0.55, my = y + Math.sin(a) * l * 0.55; k.join(() => k.rod([x, y, z], [mx, my, h], 0.8, q, 2).rod([mx, my, h], [x + Math.cos(a) * l, y + Math.sin(a) * l, h - l * 0.22], 1.6, q, 0.1)); }
}
/**
 * Copa de árbol o mata, dibujada como el pelo de los personajes: cada mechón de hojas tiene luz arriba a la izquierda,
 * color liso en el medio y sombra abajo, con el corte en puntas. Se pinta según cómo se ve en pantalla, no por el volumen.
 * layer: cuánto se adelanta cada mechón al anterior, para que se encimen como escamas en vez de cortarse derecho.
 */
export const crown = (k: Kit, balls: [number, number, number, number][], c: string, hi: string, bloom?: string, layer = 0) => k.join(() => balls.forEach(([bx, by, bz, r], n) => {
  const x = bx + n * layer, y = by + n * layer, z = bz + n * layer;
  const low = dk(c, 0.74), paint = (px: number, py: number, pz: number, at: number) => {
    const u = (px - py) * 0.707, v = pz * 0.816 - (px + py) * 0.408, step = 1.9 / r, col = Math.floor(u / step + n * 7 + at), tip = (rnd(col, n) - 0.5) * 0.3 + (Math.abs(((u / step + n * 7 + at) % 1) - 0.5) - 0.25) * 0.5;
    const s = v - u * 0.45 + tip, leaf = rnd(Math.floor(u * r * 0.9 + 60), Math.floor(v * r * 1.3 + 60) + n * 31);
    if (bloom && leaf > 0.95 && s > -0.3) return `!${bloom}`;
    return `!${s > 0.42 ? (leaf > 0.9 ? c : hi) : s > -0.42 ? (leaf > 0.93 ? hi : leaf < 0.05 ? low : c) : leaf > 0.9 ? c : low}`;
  };
  k.ball(x, y, z, r, r, r * 0.9, c, (a, b, d) => paint(a, b, d, 0));
  // Puntas de hojas en el borde, para que no sea una pelota.
  const m = Math.max(5, Math.round(r * 1.5)); for (let q = 0; q < m; q++) { const t = (q / m) * TAU + n, e = r * 0.94, sx = Math.cos(t) * e, sy = Math.sin(t) * e, p = 1.2 + rnd(q, n) * 0.8; k.ball(x + sx * 0.707 - sy * 0.408, y - sx * 0.707 - sy * 0.408, z + sy * 0.816, p, p, p, c, () => { const s = Math.sin(t) - Math.cos(t) * 0.45; return `!${s > 0.5 ? hi : s > -0.35 ? c : low}`; }); }
}));
export const pot = (k: Kit, x: number, y: number, r: number, h: number, c: string) => k.join(() => k.cyl(x, y, 0, h - 1.6, r * 0.76, c, 1.22).cyl(x, y, h - 1.6, 1.8, r, dk(c, 1.12), 1, (_a, _t, top, q) => (top && q < 0.82 ? '#4e3029' : null)));

/* ───────── Frentes ───────── */
export const table = (k: Kit, w: number, d: number, h: number, c: string) => k.legs(1.6, 1.6, w - 3.2, d - 3.2, h - 2, dk(c, 0.72), 2.2).box(2.4, 2.4, h - 4, w - 4.8, d - 4.8, 2, dk(c, 0.8)).soft(0, 0, h - 2, w, d, 2, c, 0.7, wood(c));
const booksIn = (a: import('./kit').Art, x: number, y: number, w: number, h: number, seed: number) => { const cs = [C.coral, C.gold, C.sky, C.leaf, C.lilac, C.bone, C.red, C.blue, '#3fb0a0', C.pink]; let i = 0; for (let u = x; u < x + w - 1;) { const t = 1 + Math.round(rnd(i, seed) * 3) / 3, l = h * (0.7 + rnd(i, seed + 9) * 0.27), c = cs[Math.floor(rnd(i, seed + 4) * cs.length)]; if (u + t > x + w) break; if (rnd(i, seed + 2) > 0.1) a.r(u, y + h - l, t, l, c).r(u, y + h - l, 1 / 3, l, dk(c, 1.2)).r(u + t - 1 / 3, y + h - l, 1 / 3, l, dk(c, 0.66)).r(u, y + h - l + 1, t, 1 / 3, dk(c, 1.35)); u += t; i++; } };
const vending = (c: string, name: string): Model => ({ w: 16, h: 34, draw: (k) => {
  const f = art(14, 31, c, (a) => { a.p(0.8, 0.8, 12.4, 4, dk(c, 1.15)).text(name, 7, 1.7, C.white, 1 / 3).p(1, 6, 8.6, 17, '#1d2240'); const cs = [C.gold, C.coral, C.lime, C.sky, C.pink, C.white, C.peach]; for (let j = 0; j < 4; j++) { a.r(1.2, 9.6 + j * 4, 8.2, 0.5, '#8b90ab'); for (let i = 0; i < 4; i++) { const q = cs[(i * 3 + j * 2) % 7]; a.r(1.6 + i * 2, 7 + j * 4, 1.4, 2.6, `!${q}`).r(1.6 + i * 2, 8 + j * 4, 1.4, 0.5, '!#fffaf0'); } } a.line(2, 13, 6.4, 6.2, '!#5a68a0', 0.5).p(10.6, 7, 2.4, 3, '!#a9ec7c').p(10.6, 11, 2.4, 4.4, '#dfe1ea'); for (let i = 0; i < 6; i++) a.r(11 + (i % 2) * 1, 11.5 + Math.floor(i / 2) * 1.3, 0.6, 0.7, '#6a6f88'); a.p(11, 17, 1.6, 2, '#2b2b3e').p(2, 25, 8.6, 3.6, '#2b2140').r(2.4, 26.6, 7.8, 0.4, '#5f6279'); });
  k.box(1.6, 1.4, 0, 12.8, 12.4, 1, '#2b2140').soft(1, 1, 1, 14, 13, 31, c, 0.9, { s: f, e: (u, v) => (u > 2 && u < 11 && v > 20 && v < 26 && v % 1.4 < 0.5 ? dk(c, 0.7) : null) });
} });
const cooked = (k: Kit, x: number, y: number, z: number, i: number) => (i % 3 === 0 ? k.soft(x, y, z, 5.4, 3, 1.4, '#a3483a', 0.6, { t: (u) => (u % 1.6 < 0.4 ? '#5e2a28' : null) }) : i % 3 === 1 ? k.rod([x + 0.6, y + 1, z + 0.8], [x + 5, y + 2, z + 0.8], 0.85, '#c2583e') : k.cyl(x + 2, y + 1.6, z, 1, 1.7, '#8a4a34'));

export const INDOOR: M = {
  plant: { w: 16, h: 30, draw: (k) => { pot(k, 8, 8, 4.4, 9, '#d8694f'); leaves(k, 8, 8, 8.6, 9, 7.4, '#3d9160', 1.3); leaves(k, 8, 8, 9, 5, 4, '#5fb56a', 3); } },
  bookshelf: { w: 32, h: 36, draw: (k) => {
    const f = art(32, 34, OAK, (a) => { for (let i = 0; i < 3; i++) { a.r(2, 2 + i * 8.4, 28, 7.2, '#4a2f33'); booksIn(a, 2.4, 2 + i * 8.4, i === 1 ? 17 : 27, 7.2, i + 2); } a.o(24, 15, 2, 2, C.sky).o(23.4, 14.6, 0.8, 0.7, C.leaf).r(23.6, 16.8, 0.9, 0.9, C.gold); for (const x of [2, 16.6]) a.p(x, 27.6, 13.4, 5, OAK).o(x + 6.7, 30, 0.7, 0.7, C.gold); });
    k.box(0.6, 1.4, 0, 30.8, 9.4, 1.4, DARK).box(0, 1, 1.4, 32, 10, 32, OAK, { ...wood(OAK), s: f }).soft(-0.4, 0.6, 33, 32.8, 11, 1.6, dk(OAK, 1.08), 0.5, wood(dk(OAK, 1.08)));
  } },
  trophy: { w: 32, h: 30, draw: (k) => {
    const f = art(30, 14, WALNUT, (a) => { for (const x of [1.6, 15.8]) a.p(x, 2, 12.6, 9.6, dk(WALNUT, 1.08)).p(x + 1.4, 3.4, 9.8, 6.8, WALNUT).o(x === 1.6 ? 12.6 : 17.2, 6.8, 0.7, 0.7, C.gold); });
    k.legs(2, 2, 28, 10, 2, DARK).box(1, 1.4, 2, 30, 12, 13, WALNUT, { ...wood(WALNUT), s: f }).soft(0.4, 0.8, 14.6, 31.2, 13, 1.4, OAK, 0.5, wood(OAK));
    k.box(6.4, 5.4, 16, 5, 5, 1.4, DARK).join(() => k.cyl(8.9, 7.9, 17.4, 2, 0.8, C.amber).cyl(8.9, 7.9, 19.4, 5, 1.6, C.gold, 1.9).rod([5.4, 7.9, 23.4], [7.4, 7.9, 20.8], 0.5, C.amber).rod([12.4, 7.9, 23.4], [10.4, 7.9, 20.8], 0.5, C.amber));
    k.box(19, 7, 16, 8, 1.2, 7, WALNUT, { s: art(8, 7, WALNUT, (a) => a.r(0.8, 0.8, 6.4, 5.4, '#a5dcea').r(0.8, 4.2, 6.4, 2, '#5fae5c').o(4, 3, 1.1, 1.1, '#f7c9a0').r(2.8, 4, 2.4, 2.2, C.coral)) });
  } },
  globe: { w: 16, h: 28, draw: (k) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.8; k.rod([8, 8, 7], [8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5, 0.6], 0.8, WALNUT); } k.cyl(8, 8, 6.4, 5, 0.9, WALNUT).cyl(8, 8, 11, 1, 3.4, WALNUT).ball(8, 8, 18.2, 6.2, 6.2, 6.2, '#4f9fd6', (x, y, z) => { const n = Math.sin(x * 4.2 + 1) + Math.sin(z * 5.1 + x * 2) + Math.sin(y * 4.4 + z * 3 + 1.6); return Math.abs(z) > 0.9 ? C.white : n > 0.7 ? '#6cba5e' : n > 0.5 ? C.sand : undefined; }).rod([8, 8, 24], [8, 8, 26], 0.5, C.gold); } },
  lamp: { w: 16, h: 36, draw: (k) => { k.cyl(8, 8, 0, 1.2, 4.2, DARK, 0.9).cyl(8, 8, 1, 24, 0.7, WALNUT).join(() => k.cyl(8, 8, 23.4, 9.6, 6.6, '#f7cf6a', 0.6, (a, z, top) => (top ? '!#fff3c4' : z < 0.9 || z > 8.8 ? '#d98a2b' : Math.abs(((a + 9) % 0.52) - 0.26) < 0.03 ? '#e8b34e' : null))).rod([11, 11, 23], [11, 11, 20], 0.25, C.gold).ball(11, 11, 19.6, 0.6, 0.6, 0.6, C.gold); } },
  rack: { w: 16, h: 38, frames: 3, draw: (k, t) => { const f = art(14, 35, '#3c405a', (a) => { a.r(1, 1, 12, 33, '#20223a'); for (let i = 0; i < 8; i++) { const y = 1.8 + i * 4; a.p(1.6, y, 10.8, 3, '#4d5270'); for (let j = 0; j < 4; j++) a.r(2.2 + j * 1, y + 0.8, 0.5, 1.5, '#282a42'); for (let j = 0; j < 4; j++) a.r(7.4 + j * 1.1, y + 1.1, 0.6, 0.6, ['!#a9ec7c', '!#7fd0ff', '!#ffd76a', '!#ff8a7a', '!#a9ec7c'][Math.floor(rnd(i, j + t * 5) * 5)]); } }); k.box(1.4, 1.4, 0, 13.2, 13, 1, '#1f2036').box(1, 1, 1, 14, 13.4, 35, '#4b5070', { s: f, e: (u, v) => (u > 2 && u < 11.4 && v > 3 && v < 32 && v % 2 < 0.6 ? '#353953' : null) }); } },
  beanbagA: beanbag('#8d66c4'), beanbagB: beanbag('#eeb142'),
  arcade: { w: 16, h: 38, frames: 2, draw: (k, f) => {
    const c = '#e9973a', side: Face = (u, v) => (Math.abs(u - 6 + Math.sin(v * 0.5) * 2.2) < 1 ? '#ffd76a' : Math.abs(u - 8.4 + Math.sin(v * 0.5) * 2.2) < 0.7 ? '#cf4a50' : '#5a3f86');
    k.box(1.4, 2, 0, 13.2, 12, 1.2, '#1f2036').box(1, 1.4, 1.2, 14, 13, 12.8, '#5a3f86', { e: side, s: art(14, 12.8, c, (a) => a.p(4, 2.6, 6, 8, '#3a3a4f').r(5.2, 4.2, 1, 2, C.gold).r(7.8, 4.2, 1, 2, C.gold)) });
    k.box(1, 1.4, 14, 14, 8, 22, '#5a3f86', { e: side, s: art(14, 22, '#2b2140', (a) => { a.p(0.7, 0.6, 12.6, 4.2, '#ffd76a').text('PIXEL', 7, 1.6, '#8f2c44', 1 / 3).r(1.4, 6, 11.2, 10, '!#14162c'); for (let i = 0; i < 10; i++) a.r(2 + f * 0.8 + (i % 5) * 1.9, 7 + Math.floor(i / 5) * 1.9, 1.2, 1, ['!#ff8a7a', '!#7fd0ff'][Math.floor(i / 5)]); a.r(5.4 + f * 2, 14, 1.6, 0.8, '!#a9ec7c').r(7, 12 - f * 0.7, 0.4, 1.2, '!#fff4e0'); }) });
    k.box(1, 9.4, 14, 14, 6, 2.4, '#3a3a4f', { t: (u, v) => (Math.hypot(u - 8.2, v - 2.6) < 0.8 ? '#ff8a7a' : Math.hypot(u - 10.4, v - 2) < 0.8 ? '#7fd0ff' : Math.hypot(u - 12.2, v - 3) < 0.8 ? '#a9ec7c' : null) }).rod([4.4, 12.2, 16.4], [4.4, 12.2, 18.8], 0.35, STEEL).ball(4.4, 12.2, 19.2, 0.9, 0.9, 0.9, C.red);
  } },
  vending: vending('#d9504f', 'SNACK'), vendingB: vending('#4b90cf', 'FRIO'),
  labBench: { w: 48, h: 34, draw: (k) => {
    k.box(1, 2, 0, 46, 12, 13, '#e6e8f0', { s: art(46, 13, '#e6e8f0', (a) => { for (let i = 0; i < 3; i++) { a.p(1.4 + i * 15, 1.6, 13.4, 3, '#f7f8fc').r(6.4 + i * 15, 2.8, 3.4, 0.6, '#8a90a8').p(1.4 + i * 15, 5.8, 13.4, 6, '#f7f8fc').r(6.4 + i * 15, 7, 3.4, 0.6, '#8a90a8'); } }) }).soft(0, 1, 13, 48, 14, 1.8, '#6a7090', 0.5);
    const z = 14.8, flask = (x: number, y: number, c: string) => k.join(() => k.cyl(x, y, z, 4, 2.6, c, 0.36, (_a, t) => (t > 2.8 ? C.ice : null)).cyl(x, y, z + 4, 2.6, 0.9, C.ice).cyl(x, y, z + 6.4, 0.5, 1.2, C.white));
    flask(6, 7, '#6fd06a'); flask(13, 6, '#ff8a7a'); k.box(18, 5, z, 10, 4, 1, OAK).box(18, 5, z + 4, 10, 4, 0.8, OAK); for (let i = 0; i < 4; i++) k.cyl(19.6 + i * 2.3, 7, z + 1, 6, 0.8, [C.gold, C.pink, C.sky, C.lime][i], 1, (_a, t) => (t > 3.6 ? C.ice : null));
    k.cyl(36, 8, z, 1, 3.4, '#3a3a4f').rod([36, 4.8, z], [36, 4.8, z + 9], 1.2, '#4b4d63').box(33.4, 5.4, z + 3.6, 5.4, 5.4, 0.8, '#3a3a4f').rod([36, 8.2, z + 5], [36, 5.6, z + 12], 1.2, C.white).rod([36, 5.6, z + 12], [36, 5, z + 13.6], 1, '#3a3a4f'); sheet(k, 41, 4, z, 5.6, 7);
  } },
  specimens: { w: 16, h: 30, draw: (k) => { k.box(1, 2, 0, 14, 12, 14, '#e6e8f0', { s: art(14, 14, '#e6e8f0', (a) => { for (const y of [1.4, 7.4]) a.p(1.2, y, 11.6, 5, '#f7f8fc').r(5, y + 1.6, 4, 0.7, '#8a90a8'); }) }).soft(0.4, 1.4, 14, 15.2, 13, 1.4, '#6a7090', 0.5).cyl(8, 7.6, 15.4, 1, 4, '#4b4d63').cyl(8, 7.6, 16.4, 9, 3.6, '#9fe6d2', 1, (a, z, top) => (top ? '#c9f5e8' : Math.abs(a + 0.9) < 0.12 ? C.white : Math.hypot(a * 3, z - 4) < 1.8 ? '!#ff9fc0' : Math.hypot(a * 3 + 0.5, z - 4.6) < 0.4 ? C.ink : null)).cyl(8, 7.6, 25.4, 1.6, 4, '#4b4d63'); } },
  core: { w: 32, h: 48, frames: 4, draw: (k, f) => {
    k.cyl(16, 8, 0, 3, 11, '#4b4d63', 0.92, (a, z) => (z > 1 && z < 2 && Math.abs(((a + 9) % 0.5) - 0.25) < 0.07 ? '!#a9ec7c' : null)).cyl(16, 8, 3, 3, 8.6, '#6a7090');
    k.cyl(16, 8, 6, 30, 6.4, '#57d6a4', 1, (a, z, top) => (top ? '!#d9ffe9' : Math.abs(a + 0.95) < 0.09 ? '!#e8fff4' : Math.hypot(a * 5, (z - 15) * 0.8) < 3.4 ? '!#f3ffd9' : Math.hypot(a * 5, (z - 15) * 0.8) < 5.4 ? '!#b8f7a6' : rnd(Math.floor(a * 7), Math.floor(z) - f * 2) > 0.94 ? '!#d9ffe9' : '!#3fbf94'));
    for (const [x, y] of [[8.6, 8], [16, 15.4], [23.4, 8]]) k.box(x - 1, y - 1, 5, 2, 2, 32, '#7f86a4'); k.cyl(16, 8, 36, 4, 8.6, '#6a7090').cyl(16, 8, 40, 3, 6, '#4b4d63', 0.7).ball(16, 8, 44, 1.4, 1.4, 1.4, C.coral);
  } },
  telescope: { w: 16, h: 30, draw: (k) => { for (const [x, y] of [[3, 11], [13, 12], [9, 2]]) k.rod([8, 8, 15], [x, y, 0.5], 0.75, OAK); k.cyl(8, 8, 14.4, 2.4, 1.4, '#4b4d63').join(() => k.rod([12.4, 5.4, 15], [6, 9.4, 20.4], 1.6, '#3f6fb0').rod([6, 9.4, 20.4], [1.4, 12.2, 24.2], 2.3, '#4f86c8').rod([2, 11.8, 23.8], [1, 12.4, 24.6], 2.7, C.gold)).rod([13.6, 4.6, 14], [12.4, 5.4, 15], 1.1, '#3a3a4f').rod([8, 6, 21.6], [4.8, 8, 24.4], 0.7, C.gold); } },
  cabinet: { w: 16, h: 34, draw: (k) => k.box(1.4, 1.8, 0, 13.2, 11.6, 1, '#4b4d63').box(1, 1.4, 1, 14, 12.4, 31, '#a9afc0', { s: art(14, 31, '#a9afc0', (a) => { for (let i = 0; i < 4; i++) { const y = 1 + i * 7.4; a.p(1, y, 12, 6.6, '#bcc2d1').p(4.4, y + 1, 5.2, 1.8, C.white).r(5, y + 1.6, 3, 0.4, '#8a90a8').p(4.8, y + 4, 4.4, 0.9, '#6a7090'); } }) }).soft(0.6, 1, 32, 14.8, 13.2, 0.9, '#c9cedb', 0.4) },
  printer: { w: 16, h: 28, draw: (k) => { k.box(1, 2, 0, 14, 12, 11, OAK, { ...wood(OAK), s: art(14, 11, OAK, (a) => a.p(1.2, 1.4, 11.6, 8.4, dk(OAK, 1.06)).o(11.4, 5.6, 0.6, 0.6, C.gold)) }).soft(1, 2, 11, 14, 11, 7, '#eceef4', 1.2, { s: art(14, 7, null, (a) => a.r(2, 3.6, 10, 1.2, '#4b4d63').r(1.6, 1.4, 1, 0.7, '!#a9ec7c').r(3.2, 1.4, 1, 0.7, '!#7fd0ff')) }).box(3.4, 3, 18, 9.2, 0.8, 6, C.white).box(3, 12.6, 13, 10, 3, 0.5, C.white); } },
  safe: { w: 16, h: 22, draw: (k) => k.legs(2, 2, 12, 11, 1.4, '#2b2b3e').box(1, 1, 1.4, 14, 13, 17, '#5a607e', { s: art(14, 17, '#5a607e', (a) => { a.p(1.4, 1.4, 11.2, 14.2, '#6b7192').o(7, 8, 3.6, 3.6, '#8a5a1e').o(7, 8, 3.2, 3.2, C.gold).o(7, 8, 2, 2, C.cream).line(7, 8, 8.4, 6.6, C.brown, 0.5).r(2, 3.4, 0.8, 2.4, '#3f4460').r(2, 11, 0.8, 2.4, '#3f4460').p(10.8, 7, 1, 3, STEEL); }) }) },
  stool: { w: 16, h: 14, draw: (k) => { for (const [x, y] of [[5.4, 5.4], [10.6, 5.4], [5.4, 10.6], [10.6, 10.6]]) k.rod([x * 0.8 + 1.6, y * 0.8 + 1.6, 8], [x, y, 0.5], 0.7, WALNUT); k.cyl(8, 8, 7.4, 1.2, 4.1, DARK).ball(8, 8, 9, 4.5, 4.5, 2, '#a27bd0', (x, y, z) => (z > 0.5 && Math.hypot(x, y) < 0.13 ? '#6a4a9c' : undefined)); } },
  water: { w: 16, h: 34, draw: (k) => { k.soft(3, 3, 0, 10, 10, 17, '#eceef4', 0.9, { s: art(10, 17, null, (a) => a.p(1.6, 2, 6.8, 5.6, '#4b5070').r(3, 3, 0.9, 1.4, C.sky).r(6, 3, 0.9, 1.4, C.coral).r(2.2, 6.6, 5.6, 0.6, '#8a90a8').r(1.4, 10, 7.2, 0.4, '#c3c6d4')) }).cyl(8, 8, 17, 1.4, 3.4, '#8a90a8').join(() => k.cyl(8, 8, 18.2, 2, 2.8, '#7cc4ea', 1.6).cyl(8, 8, 20, 9, 4.5, '#7cc4ea', 1, (a, z) => (Math.abs(a + 0.8) < 0.12 ? C.white : Math.abs(z - 3) < 0.3 || Math.abs(z - 6) < 0.3 ? '#5aa9d8' : z > 7.4 ? '#c4ecfa' : null)).cyl(8, 8, 29, 1, 4.5, '#5aa9d8', 0.8)); } },
  counter: { w: 64, h: 36, draw: (k) => {
    k.box(1, 2, 0, 62, 11.4, 1.6, DARK).box(0.6, 1.4, 1.6, 62.8, 12.4, 14.4, '#3f8f72', { s: art(62.8, 14.4, '#3f8f72', (a) => { for (let i = 0; i < 4; i++) { const x = 1.4 + i * 15.3; a.p(x, 1.4, 14, 3, '#4fa584').r(x + 5.4, 2.6, 3.2, 0.7, C.gold).p(x, 5.8, 6.6, 7.4, '#4fa584').p(x + 7.4, 5.8, 6.6, 7.4, '#4fa584').r(x + 5.4, 8, 0.7, 2.4, C.gold).r(x + 8, 8, 0.7, 2.4, C.gold); } }) }).soft(0, 0.8, 16, 64, 13.8, 2, '#f1e6d2', 0.6, { t: speck('#f1e6d2', '#dccab0', 0.1) });
    k.soft(5, 3, 18, 14, 9, 12, '#d9504f', 1.2, { s: art(14, 12, null, (a) => a.p(1.4, 1.2, 11.2, 2.6, '#3a3a4f').r(2, 2, 0.8, 0.8, '!#a9ec7c').r(3.6, 2, 0.8, 0.8, '!#ffd76a').o(10.6, 2.5, 0.8, 0.8, C.white).p(2.2, 5, 9.6, 5.8, '#2b2140').r(6, 5, 2, 1.4, STEEL)) }); mug(k, 12, 11.4, 18, C.white);
    [C.gold, C.sky, C.coral].forEach((c, i) => mug(k, 27 + i * 5, 7 + (i % 2) * 2, 18, c)); k.cyl(52, 7.4, 18, 2, 4.4, OAK, 1.2); k.ball(50, 7, 20.6, 1.8, 1.8, 1.8, C.red).ball(53.6, 6, 20.8, 1.8, 1.8, 1.8, '#8fc750').ball(52.6, 9.6, 20.8, 1.8, 1.8, 1.8, '#f0a040').rod([49, 8.4, 21], [54, 10.8, 21.6], 0.8, C.gold);
  } },
  reception: { w: 48, h: 28, draw: (k) => {
    k.box(1, 1.4, 0, 46, 12.6, 1.4, DARK).box(0.6, 1, 1.4, 46.8, 13, 11.6, OAK, { ...wood(OAK), s: art(46.8, 11.6, OAK, (a) => { for (let i = 0; i < 16; i++) a.r(i * 3, 0, 1 / 3, 11.6, dk(OAK, 0.78)); a.p(16.4, 2.6, 14, 6, WALNUT).text('HOLA', 23.4, 3.8, C.gold, 2 / 3); }) }).soft(0, 0.4, 13, 48, 14.2, 1.8, dk(OAK, 1.14), 0.6, wood(dk(OAK, 1.14)));
    monitor(k, 5, 4, 14.8, 12, 8, 'off', true); keyboard(k, 6, 1, 14.8, 9); k.ball(36, 9, 14.8, 2.2, 2.2, 2, C.gold).ball(36, 9, 17, 0.6, 0.6, 0.6, C.amber); sheet(k, 23, 5, 14.8); pot(k, 43, 6, 2, 0.1, C.coral); k.cyl(43, 6, 14.8, 3, 1.6, C.coral, 1.2); leaves(k, 43, 6, 17.6, 6, 3, '#4fa35e', 1.3);
  } },
  // La misma, girada: quien atiende está a la izquierda y el frente mira a la derecha.
  receptionSide: { w: 16, d: 48, h: 28, draw: (k) => {
    k.box(2, 1, 0, 12.6, 46, 1.4, DARK).box(2, 0.6, 1.4, 13, 46.8, 11.6, OAK, { ...wood(OAK), e: art(46.8, 11.6, OAK, (a) => { for (let i = 0; i < 16; i++) a.r(i * 3, 0, 1 / 3, 11.6, dk(OAK, 0.78)); a.p(16.4, 2.6, 14, 6, WALNUT).text('HOLA', 23.4, 3.8, C.gold, 2 / 3); }) }).soft(1.4, 0, 13, 14.2, 48, 1.8, dk(OAK, 1.14), 0.6, wood(dk(OAK, 1.14)));
    k.cyl(10.4, 9, 14.8, 0.6, 2.6, '#4b4d63').box(10, 8.2, 14.8, 1.4, 1.6, 3.4, '#5a5c74').soft(9.8, 3, 17.2, 1.8, 12, 8, '#3a3a4f', 0.5, { e: (u, v) => (v > 1.4 && v < 6.4 && u > 2 && u < 10 && v % 1 < 0.4 ? '#2b2b3e' : Math.hypot(u - 6, v - 4) < 1 ? '#7f839a' : null) });
    k.box(5, 21, 14.8, 5.6, 7, 0.35, C.white, { t: (u, v) => (v > 1 && v < 5.8 && u > 0.8 && u < 4.8 && u % 1 < 0.34 ? '#a9adbf' : null) }).ball(9, 34, 14.8, 2.2, 2.2, 2, C.gold).ball(9, 34, 17, 0.6, 0.6, 0.6, C.amber); k.cyl(10, 43, 14.8, 3, 1.6, C.coral, 1.2); leaves(k, 10, 43, 17.6, 6, 3, '#4fa35e', 1.3);
  } },
  flipchart: { w: 16, h: 38, draw: (k) => { for (const [x, y] of [[1, 9], [15, 9], [8, 1]]) k.rod([8 + (x - 8) * 0.5, 9, 32], [x, y, 0.4], 0.6, '#6a7090'); k.box(-1, 10.4, 12, 18, 1.2, 22, C.white, { s: art(18, 22, C.white, (a) => { a.r(0, 0, 18, 1.4, '#6a7090').line(2.4, 5, 9, 5, C.coral, 0.6).line(2.4, 8, 14, 8, '#a9adbf').line(2.4, 10, 12, 10, '#a9adbf').r(3, 16.4, 2, 3, C.sky).r(6, 14.4, 2, 5, C.gold).r(9, 12.6, 2, 6.8, C.leaf).line(2, 19.6, 15, 19.6, '#4b4d63').line(3, 14.6, 8, 12.8, C.red).line(8, 12.8, 14, 11.6, C.red); }) }); } },
  bar: { w: 80, h: 48, draw: (k) => {
    const cs = [C.coral, C.leaf, C.gold, C.sky, C.pink, C.lilac, '#3fb0a0', C.amber];
    for (const x of [2, 76.4]) k.box(x, 0.4, 0, 1.6, 2.4, 25, dk(WALNUT, 0.9)); k.box(2, 0, 25, 76, 4, 18, WALNUT, { ...wood(WALNUT), s: art(76, 18, '#3b2433', (a) => { for (const y of [0, 8.4, 16.8]) a.r(0, y, 76, 1.2, WALNUT); a.r(0, 0, 1.2, 18, WALNUT).r(74.8, 0, 1.2, 18, WALNUT); for (let j = 0; j < 2; j++) for (let i = 0; i < 21; i++) { const x = 2.4 + i * 3.45, y = 1.6 + j * 8.4, c = cs[(i * 5 + j * 3) % 8]; a.r(x + 0.7, y, 0.7, 2.4, dk(c, 0.8)).r(x, y + 2.2, 2.1, 4.6, c).r(x, y + 2.2, 0.4, 4.6, dk(c, 1.3)).r(x, y + 3.8, 2.1, 1.4, C.cream); } }) });
    k.box(0.6, 7, 0, 78.8, 8, 1.4, '#2b2140').box(0, 6.6, 1.4, 80, 8.4, 15, '#a23a52', { s: art(80, 15, '#a23a52', (a) => { for (let i = 0; i < 8; i++) a.p(1 + i * 9.9, 1.6, 8.6, 11.4, '#b8465c').line(5.3 + i * 9.9, 4, 7.4 + i * 9.9, 7.2, C.gold).line(5.3 + i * 9.9, 10.4, 7.4 + i * 9.9, 7.2, C.gold).line(5.3 + i * 9.9, 4, 3.2 + i * 9.9, 7.2, C.gold).line(5.3 + i * 9.9, 10.4, 3.2 + i * 9.9, 7.2, C.gold); }) }).soft(-0.4, 5.6, 16.4, 80.8, 10, 1.8, '#e0a868', 0.7, wood('#e0a868')).rod([0, 16, 3.4], [80, 16, 3.4], 0.5, C.gold);
    glass(k, 13, 10, 18.2, C.gold); glass(k, 47, 10, 18.2, C.pink); glass(k, 51, 11.6, 18.2, '#7fd0ff'); mug(k, 28, 10.4, 18.2, C.amber); bottle(k, 64, 9.6, 18.2, '#3fa36a', 7); k.cyl(36, 10.4, 18.2, 1.6, 2.4, C.white, 1.3).ball(36, 10.4, 20, 2, 2, 1, '#e8b34e');
  } },
  speaker: { w: 16, h: 40, frames: 2, draw: (k, f) => k.box(1.6, 1.8, 0, 12.8, 12, 1, '#1f2036').box(1, 1, 1, 14, 13.4, 36, '#474a66', { s: art(14, 36, '#474a66', (a) => { a.p(1, 1, 12, 34, '#33354e'); for (const [y, r] of [[7, 3.2], [16.6, 4.2 + f * 0.4], [28, 4.6 + f * 0.6]]) a.o(7, y, r + 0.4, r + 0.4, '#6f7596').o(7, y, r, r, '#1d1f34').o(7, y, r * 0.72, r * 0.72, '#4a4e6c').o(7, y, r * 0.34, r * 0.34, '#8a90b0').o(6.4, y - 0.7, r * 0.12, r * 0.12, C.white); a.r(10.6, 33, 1.2, 0.6, '!#ff8a7a'); }) }).soft(0.7, 0.7, 36.6, 14.6, 14, 0.9, '#5d6284', 0.4) },
  djBooth: { w: 64, h: 28, frames: 3, draw: (k, f) => {
    k.box(1, 1.6, 0, 62, 12.6, 1.4, '#1f2036').box(0.4, 1, 1.4, 63.2, 13.6, 13, '#46366c', { s: art(63.2, 13, '#2b2140', (a) => { for (let i = 0; i < 20; i++) { const h = 2 + rnd(i, 8 + f) * 8; for (let y = 0; y < h; y += 1.2) a.r(2 + i * 3, 11.4 - y, 2.2, 0.8, y > 7 ? '!#ff8a7a' : y > 4.4 ? '!#ffd76a' : '!#8be3a0'); } }) }).soft(0, 0.6, 14.4, 64, 14.4, 1.4, '#5d6284', 0.5);
    for (const x of [12, 52]) k.box(x - 8, 2.4, 15.8, 16, 11, 1.2, '#33354e').cyl(x - 1, 8, 17, 0.7, 4.8, '#1d1f34', 1, (_a, _z, top, q) => (top ? (q < 0.12 ? C.white : q < 0.36 ? C.coral : Math.abs(q - 0.6) < 0.05 || Math.abs(q - 0.82) < 0.04 ? '#4a4e6c' : null) : null)).rod([x + 5.6, 4, 18.6], [x + 5, 9, 18], 0.4, STEEL).cyl(x + 5.6, 4, 17, 1.6, 0.9, STEEL);
    k.soft(23, 2.6, 15.8, 18, 10.8, 2, '#33354e', 0.5, { t: art(18, 10.8, null, (a) => { for (let i = 0; i < 6; i++) a.r(2 + i * 2.6, 1.4, 1, 1, ['!#ffd76a', '!#ff8a7a', '!#7fd0ff'][i % 3]).r(2.3 + i * 2.6, 4, 0.4, 5, '#1d1f34').r(1.8 + i * 2.6, 4.6 + rnd(i) * 3, 1.4, 0.8, C.white); }) }); k.join(() => k.rod([44, 11, 16.6], [47, 12.6, 16.6], 1.3, C.gold).ball(44, 11, 16.8, 1.5, 1.5, 1.2, '#3a3a4f').ball(47.4, 12.8, 16.8, 1.5, 1.5, 1.2, '#3a3a4f'));
  } },
  jukebox: { w: 16, h: 38, frames: 2, draw: (k, t) => { const f = art(15, 34, '#c9444c', (a) => { a.o(7.5, 9, 6.6, 8.4, C.gold).r(0.9, 9, 13.2, 15, C.gold).o(7.5, 9, 5.8, 7.6, '!#ff9a6a').r(1.7, 9, 11.6, 8, '!#ff9a6a').o(7.5, 9.6, 4.8, 6.4, '#4a2540').r(2.7, 9.6, 9.6, 6.4, '#4a2540').o(7.5, 9.4, 3.4, 3.4, '#1d1f34').o(7.5, 9.4, 1.2, 1.2, '!#ffd76a').p(3, 17.6, 9, 3, '!#fff4e0'); for (let i = 0; i < 6; i++) a.r(3.6 + i * 1.4, 18.4, 0.8, 1.4, '#c9444c'); for (let i = 0; i < 4; i++) a.p(3 + i * 2.4, 23, 1.6, 8.6, ['!#ffd76a', '!#ff9fc0', '!#7fd0ff', '!#a9ec7c'][(i + t) % 4]); }); k.box(1, 2, 0, 14, 11.6, 1.4, '#4a2540').soft(0.5, 1.4, 1.4, 15, 12.4, 34, '#c9444c', 2.4, { s: f }); } },
  buffet: { w: 64, h: 36, draw: (k) => {
    k.legs(2, 2, 60, 12, 14, WALNUT).box(0.2, 0.4, 5, 63.6, 15.2, 10, '#fff4ee', { s: (u, v) => { const e = 8.4 + Math.abs(Math.sin(u * 0.4)) * 1.5; return v > e ? '#e98aa8' : v > e - 0.7 ? '#f7c0d0' : Math.floor(u / 3.9) % 2 ? '#fff4ee' : '#f3dfe0'; }, e: (u, v) => { const e = 8.4 + Math.abs(Math.sin(u * 0.4)) * 1.5; return v > e ? '#e98aa8' : null; } }).soft(-0.2, 0, 15, 64.4, 16, 1.2, C.white, 0.5);
    k.cyl(32, 8, 16.2, 1, 6.6, STEEL).cyl(32, 8, 17.2, 4.6, 5.8, '#f7c0d0', 1, (a, z) => (z > 3.4 - Math.abs(Math.sin(a * 5)) ? C.white : null)).cyl(32, 8, 21.8, 3.6, 3.8, '#f7c0d0', 1, (a, z) => (z > 2.6 - Math.abs(Math.sin(a * 5)) * 0.8 ? C.white : null)); for (let i = 0; i < 4; i++) { const x = 30.4 + (i % 2) * 3, y = 6.6 + Math.floor(i / 2) * 3; k.cyl(x, y, 25.4, 2.6, 0.4, C.sky).ball(x, y, 28.6, 0.4, 0.4, 0.7, '#ffd76a', () => '!#ffd76a'); }
    k.cyl(11, 8, 16.2, 0.8, 5.4, STEEL, 1.1); for (let i = 0; i < 7; i++) { const a = (i / 6) * TAU, r = i < 6 ? 3 : 0; k.ball(11 + Math.cos(a) * r, 8 + Math.sin(a) * r, 18.4 + (i < 6 ? 0 : 1.4), 1.6, 1.6, 1.3, i % 2 ? '#d99a4e' : '#c97e40'); }
    [C.gold, C.coral, '#7fd0ff', C.lime].forEach((c, i) => glass(k, 46 + i * 4, 5 + (i % 2) * 5, 16.2, c)); 
  } },
  grill: { w: 48, h: 36, frames: 2, draw: (k, f) => {
    k.box(0.6, 1.4, 0, 46.8, 12.8, 18, '#b0604c', { s: art(46.8, 18, '#b0604c', (a) => { for (let j = 0; j < 6; j++) { a.r(0, j * 3, 46.8, 1 / 3, '#7c3d38'); for (let i = 0; i < 9; i++) { a.r(i * 6 + (j % 2) * 3, j * 3, 1 / 3, 3, '#7c3d38'); if (rnd(i, j) < 0.25) a.r(i * 6 + (j % 2) * 3 + 1 / 3, j * 3 + 1 / 3, 5.67, 2.67, '#c27860'); } } a.o(16, 13, 11, 8, '#2a1a22').r(5, 12, 22, 6, '#2a1a22'); for (let i = 0; i < 11; i++) a.o(6.6 + i * 1.9, 16.8 - rnd(i) * 1.4, 1.2, 1.2, (i + f) % 3 ? '!#ff7a3a' : '!#ffd76a'); a.p(32, 5, 12, 11, WALNUT).r(37.6, 5, 1 / 3, 11, DARK).o(36.6, 10, 0.5, 0.5, C.gold).o(39.4, 10, 0.5, 0.5, C.gold); }) }).soft(0, 0.8, 18, 48, 14, 2, '#d8d4cc', 0.5);
    k.box(4, 2.6, 20, 26, 10, 0.8, '#2b2b3e', { t: (u) => (u % 1.6 < 0.6 ? '#7f839a' : '!#e2602f') }); for (let i = 0; i < 6; i++) cooked(k, 5.4 + (i % 3) * 8, 3.6 + Math.floor(i / 3) * 4.6, 20.8, i + 1);
    k.box(33, 4, 20, 11, 7, 1, OAK, wood(OAK)); k.soft(34.4, 5.4, 21, 5, 3.6, 1.6, '#c2583e', 0.6).rod([41, 5, 21.4], [41, 10, 21.4], 0.4, STEEL);
  } },
  sofaRed: { w: 48, h: 20, draw: (k) => couch(k, 48, RED, false, [C.gold, '#f1e6d2']) }, sofaTeal: { w: 48, h: 20, draw: (k) => couch(k, 48, TEAL, false, ['#e98a4e', '#f1e6d2']) }, bench: { w: 32, h: 20, draw: (k) => couch(k, 32, BLUE) },
  sofaRedFront: { w: 48, h: 20, draw: (k) => couchFront(k, 48, RED) }, sofaTealFront: { w: 48, h: 20, draw: (k) => couchFront(k, 48, TEAL) }, benchFront: { w: 32, h: 20, draw: (k) => couchFront(k, 32, BLUE) },
  sofaRedUp: { w: 48, h: 20, draw: (k) => couch(k, 48, RED, true) }, sofaRedUpBack: { w: 48, h: 20, draw: (k) => couchBack(k, 48, RED) }, sofaTealUp: { w: 48, h: 20, draw: (k) => couch(k, 48, TEAL, true) }, sofaTealUpBack: { w: 48, h: 20, draw: (k) => couchBack(k, 48, TEAL) }, benchUp: { w: 32, h: 20, draw: (k) => couch(k, 32, BLUE, true) }, benchUpBack: { w: 32, h: 20, draw: (k) => couchBack(k, 32, BLUE) },
  boxes: { w: 16, h: 24, draw: (k) => { const c = '#d3a06a', tape: Faces2 = (x) => ({ t: (_u, v) => (Math.abs(v - x) < 1 ? '#eed2a0' : null), e: (u, v) => (Math.abs(u - x) < 1 && v < 3 ? '#eed2a0' : null), s: (u, v) => (u > 1.4 && u < 4.4 && v > 5 && v < 7.4 ? '#9a6a42' : null) }); k.box(0.8, 1.6, 0, 14.4, 12.8, 10, c, tape(6.4)).box(2.6, 3.4, 10, 10, 9, 8, dk(c, 1.08), tape(4.5)); } },
  workbench: { w: 64, h: 28, draw: (k) => {
    table(k, 64, 15.4, 13.4, '#dba368'); k.box(5, 4, 3, 54, 8, 1.2, WALNUT).box(8, 5, 4.2, 9, 6, 5, C.sky).box(36, 5, 4.2, 14, 6, 4, '#c9cedb');
    k.soft(3, 3, 13.4, 14, 8, 6, '#cf4a50', 0.8, { s: art(14, 6, null, (a) => a.r(0, 2, 14, 0.4, '#8f2c44').r(3, 1.4, 1.6, 1.6, STEEL).r(9.4, 1.4, 1.6, 1.6, STEEL)) }).rod([7, 7, 19.4], [7, 7, 21.4], 0.5, '#3a3a4f').rod([13, 7, 19.4], [13, 7, 21.4], 0.5, '#3a3a4f').rod([6.8, 7, 21.4], [13.2, 7, 21.4], 0.6, '#3a3a4f');
    k.rod([22, 8, 14.4], [30, 6, 14.4], 0.7, OAK).box(29, 4, 13.4, 2.4, 4.4, 2, STEEL); k.box(36, 3.4, 13.4, 11, 8, 1, '#3fa36a', { t: art(11, 8, null, (a) => a.r(2, 2, 3, 3, '#1d1f34').r(7, 1.4, 2, 1.4, C.gold).r(7, 4.4, 2.4, 2, '#1d1f34').line(5, 3, 7, 2, C.cream).line(3.4, 5, 3.4, 7.4, C.cream)) }).rod([50, 11, 14.2], [55, 12.4, 14.2], 0.6, C.gold); k.box(52, 3, 13.4, 8.4, 6.6, 5, '#4778b8').cyl(54.6, 6, 18.4, 1.4, 1.2, STEEL).cyl(58, 6, 18.4, 2, 0.8, C.coral);
  } },
  lunch: { w: 64, h: 26, draw: (k) => { table(k, 64, 15.4, 12.4, OAK); k.box(20, 0.2, 12.4, 24, 15, 0.4, '#f1e6d2', { t: (u, v) => (u < 1 || u > 23 || v < 1 || v > 14 ? C.coral : Math.floor(u / 2) % 2 && Math.floor(v / 2) % 2 ? '#f5c9b0' : null) }); plate(k, 6, 4.4, 12.4, '#d9504f'); plate(k, 6, 11, 12.4, C.gold); plate(k, 57, 4.4, 12.4, '#6cba5e'); plate(k, 57, 11, 12.4, '#c97e40'); mug(k, 13, 5, 12.4, C.sky); mug(k, 49, 11, 12.4, C.gold); k.cyl(32, 7.6, 12.8, 2, 4, WALNUT, 1.25).ball(30.4, 7, 15.6, 1.8, 1.8, 1.8, '#8fc750').ball(33.8, 6.4, 15.6, 1.8, 1.8, 1.8, '#f0a040').ball(32.8, 9.6, 15.6, 1.8, 1.8, 1.8, C.red); } },
  bigTable: { w: 160, d: 32, h: 28, draw: (k) => {
    for (const x of [18, 78, 138]) k.box(x, 9, 0, 5, 14, 12, WALNUT).box(x - 3, 7, 0, 11, 18, 1.6, DARK); k.soft(0, 0, 12, 160, 32, 2.4, '#c98a55', 1.4, { ...wood('#c98a55', 8), s: (_u, v) => (v < 0.5 ? '#e0a868' : null) });
    for (let i = 0; i < 5; i++) { const x = 15 + i * 32, c = [C.coral, C.gold, C.sky, C.leaf, C.pink][i]; sheet(k, x, 2.6, 14.4, 8, 6); mug(k, x + 12, 5, 14.4, c); k.soft(x - 1, 21, 14.4, 11, 7.6, 0.8, '#c9cedb', 0.3).box(x - 1, 20.4, 15, 11, 0.8, 7, '#aeb4c2'); mug(k, x + 13, 25, 14.4, dk(c, 0.9)); }
    k.join(() => k.cyl(80, 15, 14.4, 6, 2, '#f1e6d2', 1.2)); leaves(k, 80, 15, 20, 7, 4.4, '#4fa35e', 1.1); for (let i = 0; i < 4; i++) k.ball(78 + i * 1.6, 13 + (i % 2) * 3, 24 + (i % 3), 1.1, 1.1, 1.1, [C.pink, C.gold, C.coral, C.white][i]);
  } },
  ...Object.fromEntries((['code', 'ui', 'charts', 'text', 'terminal', 'shield', 'lab'] as const).map((l) => [`desk-${l}`, { w: 48, h: 32, frames: 4, draw: (k: Kit, f: number) => desk(k, OAK, true, l, f - 1) }])),
  deskDown: { w: 48, h: 32, draw: (k) => desk(k, OAK, false, 'off') }, deskCeo: { w: 48, h: 32, draw: (k) => desk(k, '#8a4a34', false, 'off') },
  // Las sillas van en dos partes: el respaldo queda delante o detrás de quien se sienta.
  seat: { w: 16, h: 26, draw: swivel },
  backNorth: { w: 16, h: 26, draw: (k) => k.box(7, 2.6, 4, 2, 1.4, 5, '#4b4d63').soft(3.4, 1.8, 7, 9.2, 1.8, 9.2, '#454b66', 0.9, { s: mesh }) },
  backSouth: { w: 16, h: 26, draw: (k) => k.box(7, 12.2, 4, 2, 1.4, 5, '#4b4d63').soft(3.4, 11.8, 7, 9.2, 1.8, 9.2, '#454b66', 0.9, { s: mesh }) },
  seatCeo: { w: 16, h: 36, draw: (k) => { for (const [x, y] of [[3, 4], [13, 4], [3, 13], [13, 13]]) k.cyl(x, y, 0, 4, 1, C.amber); k.soft(1.4, 3, 3.6, 13.2, 11.6, 4.6, '#cf4a50', 1.4); for (const x of [0.4, 13]) k.soft(x, 3, 9.6, 2.6, 9, 2, '#b03a48', 0.9).box(x + 0.6, 10, 5, 1.4, 1.4, 5, C.amber); } },
  backCeo: { w: 16, h: 36, draw: (k) => k.soft(1, 0.6, 4, 14, 3.4, 27, '#b03a48', 1.5, { s: art(14, 27, null, (a) => { a.r(1.6, 1.6, 10.8, 21, '#cf4a50'); for (let j = 0; j < 5; j++) for (let i = 0; i < 3 - (j % 2); i++) a.o(4 + i * 3 + (j % 2) * 1.5, 4 + j * 4, 0.5, 0.5, C.gold); }) }) },
};
type Faces2 = (x: number) => { t: Face; e: Face; s: Face };

/** Escritorio. up = quien trabaja está del lado de acá y se ve su pantalla. */
function desk(k: Kit, c: string, up: boolean, kind: Look, f = 0) {
  const z = 13;
  if (up) {
    k.box(1.4, 1.4, 0, 45, 1.2, 11, dk(c, 0.7)).box(1.4, 2.6, 0, 1.8, 11.6, 11, dk(c, 0.85)).box(33, 2.6, 0, 13.6, 11.6, 11, dk(c, 0.92), { s: art(13.6, 11, dk(c, 0.92), (a) => { for (let i = 0; i < 3; i++) a.p(1, 0.8 + i * 3.4, 11.6, 2.8, c).r(5.2, 1.8 + i * 3.4, 3.2, 0.7, C.gold); }) }).soft(0, 0.4, 11, 48, 15, 2, c, 0.6, wood(c));
    // f = -1: nadie trabajando, pantallas apagadas.
    const mon = (x: number, w: number, h: number, l: Look) => monitor(k, x, 3, z, w, h, f < 0 ? 'off' : l, false, f);
    if (kind === 'ui') mon(11, 21, 13, 'ui'); else if (kind === 'code') { mon(2.4, 13, 10, 'terminal'); mon(17, 15, 11.4, 'code'); mon(33.6, 13, 10, 'charts'); } else { mon(5, 17, 11.4, kind); mon(25, 14, 10, kind === 'text' ? 'charts' : 'text'); }
    k.box(16, 9, z, 17, 5.6, 0.3, '#59607e'); keyboard(k, 17.4, 9.8, z + 0.3, 11); mouse(k, 31, 12, z + 0.3); mug(k, 6, 11.4, z, C.coral); note(k, 38, 10, z); if (kind === 'ui') k.soft(36, 4, z, 9, 5.6, 0.7, '#33354e', 0.3).rod([38, 5, z + 1], [43, 8, z + 1], 0.35, C.pink); 
  } else {
    const gold = c !== OAK; k.box(1, 1.6, 0, 46, 13, 1.4, DARK).box(0.6, 1.2, 1.4, 46.8, 13.6, 9.8, c, { ...wood(c), s: art(46.8, 9.8, c, (a) => { for (const x of [1.6, 27.4]) a.p(x, 1.6, 17.8, 6.8, dk(c, 1.08)).p(x + 1.6, 3, 14.6, 4, c); a.p(21.4, 1.6, 4, 6.8, dk(c, 0.9)); if (gold) a.o(23.4, 5, 1.4, 1.4, C.gold); }) }).soft(0, 0.4, 11, 48, 15, 2, dk(c, 1.1), 0.6, wood(dk(c, 1.1)));
    monitor(k, 16, 8.4, z, 16, 10, 'off', true); keyboard(k, 18, 2.6, z, 11); sheet(k, 3.4, 4.4, z, 8, 6); note(k, 9, 9.6, z, C.pink); mug(k, 39, 11, z, gold ? C.gold : C.coral); if (gold) k.cyl(42.6, 5, z, 1, 2, DARK).cyl(42.6, 5, z + 1, 5, 0.4, C.gold).soft(38.6, 3.6, z + 5.6, 8, 3.2, 2.4, '#3fa36a', 0.9); else for (let i = 0; i < 3; i++) book(k, 37.6 + (i % 2) * 0.6, 3.4, z + i * 1.3, [C.lilac, C.gold, C.sky][i]);
  }
}
