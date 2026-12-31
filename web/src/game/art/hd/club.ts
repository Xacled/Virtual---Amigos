import { C } from '../palette';
import { type M, bottle, glass } from './indoor';
import { type Face, type Kit, type Model, art, dk } from './kit';

/** Muebles propios de la discoteca: tapizados oscuros con costura en rombos, vidrio iluminado y tiras de luz. No salen en el catálogo de las casas. */
const INK = '#1f1a33', BLACK = '#2a2342', CHROME = '#b9c0d8', PINK = '#ff6fb5', CYAN = '#6fdcff', VIOLET = '#b98aff', LIME = '#b4f07a';
interface Trim { c: string; led: string }
const PLUM: Trim = { c: '#6b3a94', led: PINK }, NIGHT: Trim = { c: '#2f5fa0', led: CYAN };
/** Costura en rombos, con un botón en cada cruce. */
const quilt = (c: string, h: number): Face => (u, v) => { const a = (((u + v * 1.2) % 6) + 6) % 6, b = (((u - v * 1.2) % 6) + 6) % 6; if (v < 0.9 || v > h - 1) return null; return a < 0.5 && b < 0.5 ? C.gold : a < 0.36 || b < 0.36 ? dk(c, 0.6) : null; };
const glow = (c: string): Face => () => `!${c}`;
const arm = (k: Kit, w: number, { c }: Trim, up = false) => k.soft(w - 5, up ? 1 : 3, 2.4, 4.2, up ? 11.4 : 12, 9, c, 2, { s: (u, v) => (Math.abs(Math.hypot(u - 2.1, v - 2.4) - 1.2) < 0.2 ? C.gold : null) });
/** Reservado: zócalo con tira de luz, asiento corrido y respaldo acolchado. up = mira al norte, con el respaldo aparte. */
function booth(k: Kit, w: number, t: Trim, up = false) {
  const { c, led } = t;
  k.box(1.6, 1.8, 0, w - 3.2, 12, 1.4, INK).box(1.2, 1.4, 1.4, w - 2.4, 13, 0.9, led, { s: glow(led), e: glow(led), n: glow(led) }).soft(1, 1.2, 2.3, w - 2, 13.2, 3.2, dk(c, 0.72), 0.9);
  if (!up) k.soft(1.2, 0.8, 3, w - 2.4, 5.6, 15.4, c, 2, { s: quilt(c, 15) }).rod([3.6, 3.6, 18.4], [w - 3.6, 3.6, 18.4], 0.55, C.gold);
  const n = Math.max(1, Math.round((w - 8) / 14)), cw = (w - 8) / n; for (let i = 0; i < n; i++) k.soft(4.1 + i * cw, up ? 1 : 5.4, 4.8, cw - 0.2, up ? 10.4 : 9.2, 3, dk(c, 1.14), 1.2);
  k.soft(0.8, up ? 1 : 3, 2.4, 4.2, up ? 11.4 : 12, 9, c, 2, { s: (u, v) => (Math.abs(Math.hypot(u - 2.1, v - 2.4) - 1.2) < 0.2 ? C.gold : null) }); arm(k, w, t, up);
}
const back = (k: Kit, w: number, t: Trim) => { arm(k, w, t, true); k.soft(1, 11, 2.3, w - 2, 4.4, 11.6, t.c, 1.8, { s: quilt(t.c, 11) }).rod([3, 13.2, 14], [w - 3, 13.2, 14], 0.5, C.gold).box(1.4, 14.2, 0.9, w - 2.8, 0.8, 1, t.led, { s: glow(t.led), e: glow(t.led) }); };
const layers = (name: string, w: number, t: Trim): M => ({ [name]: { w, h: 22, draw: (k) => booth(k, w, t) }, [`${name}Front`]: { w, h: 22, draw: (k) => { arm(k, w, t); } }, [`${name}Up`]: { w, h: 22, draw: (k) => booth(k, w, t, true) }, [`${name}UpBack`]: { w, h: 22, draw: (k) => back(k, w, t) } });
/** Copa de cóctel, con su rodaja. */
const cocktail = (k: Kit, x: number, y: number, z: number, c: string) => k.join(() => k.cyl(x, y, z, 0.4, 1.1, C.ice).cyl(x, y, z + 0.4, 1.8, 0.35, C.ice).cyl(x, y, z + 2.2, 1.7, 0.6, C.ice, 2.6, (_a, _h, top, q) => (top ? (q < 0.85 ? `!${c}` : C.white) : c))).ball(x + 1.3, y - 0.4, z + 4.2, 0.7, 0.5, 0.7, C.gold);
const cube = (c: string): Model => ({ w: 16, h: 14, draw: (k) => { const f: Face = (u, v) => (u < 0.8 || v < 0.8 || u > 11.2 || v > 7.6 ? `!${dk(c, 1.3)}` : (u + v) % 7 < 0.5 ? `!${dk(c, 1.12)}` : `!${c}`); k.box(2.4, 2.4, 0, 11.2, 11.2, 0.8, INK).soft(2, 2, 0.8, 12, 12, 8.4, c, 0.9, { s: f, e: (u, v) => (f(u, v) as string).replace('!', ''), n: f }).soft(1.8, 1.8, 9.2, 12.4, 12.4, 1.8, C.white, 0.9, { t: (u, v) => (Math.abs(u - 6.2) < 0.2 || Math.abs(v - 6.2) < 0.2 ? '#cfd3e6' : null) }); } });

export const CLUB: M = {
  ...layers('sofaPista', 48, PLUM), ...layers('sofaNoche', 48, NIGHT),
  mesaLuz: { w: 32, h: 20, draw: (k) => {
    k.box(6, 4, 0, 20, 8, 1, INK).box(8, 5, 1, 16, 6, 5, BLACK, { s: glow(VIOLET), e: glow('#8f62e0'), n: glow(VIOLET) }).soft(1, 1, 6, 30, 14, 1.2, INK, 0.6).box(1.8, 1.8, 7.2, 28.4, 12.4, 0.8, CYAN, { t: (u, v) => (u < 0.8 || v < 0.8 || u > 27.6 || v > 11.6 ? '!#e4f8ff' : (u - v + 40) % 9 < 1 ? '!#a4ecff' : '!#58bfe8'), s: glow('#c9f4ff'), e: glow('#a4ecff') });
    cocktail(k, 7, 6, 8, PINK); cocktail(k, 13, 10, 8, LIME); cocktail(k, 25, 7, 8, '#ffb14a'); k.cyl(19.4, 6.6, 8, 1.2, 2.2, INK, 1.2).ball(18.8, 6.6, 9.6, 0.9, 0.9, 0.7, C.leaf).ball(20.2, 6.2, 9.6, 0.9, 0.9, 0.7, C.leaf).ball(19.6, 7.6, 9.6, 0.9, 0.9, 0.7, '#8fc750');
  } },
  mesaVip: { w: 32, h: 26, draw: (k) => {
    k.legs(3, 3, 26, 10, 6, C.gold, 1.4).box(3.4, 3.4, 1.6, 25.2, 9.2, 0.7, C.gold).soft(1, 1, 6, 30, 14, 1.8, '#f4eef6', 0.7, { t: (u, v) => { const q = (u * 0.8 + v * 1.7 + Math.sin(u * 0.7) * 1.8) % 11; return q < 0.5 ? '#c9bcd6' : q > 5.4 && q < 5.8 ? '#ddd2e6' : null; } }).rod([1, 15, 6.6], [31, 15, 6.6], 0.45, C.gold);
    // El balde con hielo y dos botellas.
    k.cyl(11, 7.6, 7.8, 5.4, 2.8, CHROME, 1.25, (a, z, top, q) => (top ? (q < 0.82 ? '#dff2fb' : null) : Math.abs(a + 0.7) < 0.14 ? C.white : z > 4.4 ? C.gold : null)).rod([10, 7, 12], [8.6, 6.4, 18.6], 1.1, '#2f7a4c').rod([8.7, 6.4, 17.6], [8.2, 6.2, 20], 0.7, C.gold).rod([12, 8, 12], [13.6, 8.8, 18], 1.1, '#8f2c44').rod([13.5, 8.7, 17], [13.9, 9, 19.4], 0.7, C.gold);
    for (const [x, y] of [[19, 5.4], [22.6, 9.6], [26.4, 5.6]]) k.join(() => k.cyl(x, y, 7.8, 0.4, 1.1, C.ice).cyl(x, y, 8.2, 1.4, 0.3, C.ice).cyl(x, y, 9.6, 3.6, 0.75, C.ice, 1.15, (_a, z, top, q) => (top ? (q < 0.8 ? '!#ffe28a' : C.white) : z < 2.8 ? '#ffd76a' : C.white)));
  } },
  cuboRosa: cube('#f77fc0'), cuboCeleste: cube('#6cc8f2'),
  banquetaPista: { w: 16, h: 16, draw: (k) => { k.cyl(8, 8, 0, 0.9, 3.7, CHROME, 0.86, (a, _z, top, q) => (top && q > 0.7 ? C.white : Math.abs(a + 0.6) < 0.16 ? C.white : null)).cyl(8, 8, 0.9, 6.6, 0.95, CHROME).cyl(8, 8, 3.2, 0.7, 2.7, CHROME, 1, (_a, _z, top, q) => (top && q < 0.74 ? null : C.white)).cyl(8, 8, 7.4, 0.9, 4.2, PINK, 1, () => `!${PINK}`).ball(8, 8, 8.9, 4.5, 4.5, 2, '#5a3a86', (x, y, z) => (z > 0.5 && Math.hypot(x, y) < 0.14 ? C.gold : undefined)); } },
  barraLuz: { w: 80, h: 30, draw: (k) => {
    const cs = [PINK, VIOLET, CYAN, LIME, '#ffd76a'];
    k.box(0.6, 3, 0, 78.8, 11, 1.4, INK).box(0.4, 14, 0.4, 79.2, 0.7, 1, PINK, { s: glow(PINK), e: glow(PINK) }).box(0, 2, 1.4, 80, 12.4, 14.6, BLACK, { s: art(80, 14.6, BLACK, (a) => { for (let i = 0; i < 10; i++) { const x = 0.9 + i * 7.9, c = cs[i % 5]; a.r(x, 1.2, 7.1, 12, INK).r(x + 0.6, 1.8, 5.9, 10.8, dk(c, 0.42)); for (let j = 0; j < 5; j++) a.line(x + 3.5 - j * 0.62, 3 + j * 1.05, x + 3.5 + j * 0.62, 3 + j * 1.05, `!${c}`, 0.5).line(x + 3.5 - j * 0.62, 11.4 - j * 1.05, x + 3.5 + j * 0.62, 11.4 - j * 1.05, `!${dk(c, 0.84)}`, 0.5); } a.r(0, 0, 80, 0.6, C.gold); }) });
    k.soft(-0.4, 1, 16, 80.8, 14.2, 1.6, '#3b3160', 0.6, { t: (u, v) => ((u * 0.7 + v) % 23 < 1.4 ? '#574a86' : null) }).box(0, 14.8, 16.4, 80, 0.7, 0.8, CYAN, { s: glow(CYAN), e: glow(CYAN) }).rod([0, 15.8, 4.6], [80, 15.8, 4.6], 0.5, C.gold);
    // Canillas, coctelera, copas y botellas.
    k.cyl(40, 6, 17.6, 6, 1.4, CHROME).box(34, 5, 23.4, 12, 2.2, 2, CHROME); [PINK, '#ffd76a', CYAN].forEach((c, i) => k.rod([35.6 + i * 4.4, 7, 23.6], [35.6 + i * 4.4, 8, 21.6], 0.5, CHROME).cyl(35.6 + i * 4.4, 6, 25.4, 3, 0.8, c, 0.8));
    cocktail(k, 9, 9, 17.6, PINK); cocktail(k, 14, 11.6, 17.6, LIME); cocktail(k, 57, 10, 17.6, '#ffb14a'); glass(k, 62, 7, 17.6, CYAN); glass(k, 65.4, 9.4, 17.6, C.gold);
    k.cyl(24, 7, 17.6, 4.6, 1.7, CHROME, 0.9, (a) => (Math.abs(a + 0.7) < 0.2 ? C.white : null)).cyl(24, 7, 22.2, 1.6, 1.5, CHROME, 0.5).cyl(24, 7, 23.8, 0.8, 0.8, C.gold); bottle(k, 71, 6, 17.6, '#8a62d8', 7.4); bottle(k, 75, 8, 17.6, '#d9504f', 6.6); bottle(k, 4, 5, 17.6, '#3fa36a', 7);
  } },
  tuboLuz: { w: 16, h: 42, frames: 2, draw: (k, f) => {
    const [a, b] = f ? [PINK, VIOLET] : [CYAN, '#8a9bff']; k.cyl(8, 8, 0, 2.4, 4.8, INK, 0.9).cyl(8, 8, 2.4, 0.8, 4, C.gold).cyl(8, 8, 3.2, 32, 2.9, a, 1, (q, z) => (z % 8 < 0.7 ? INK : Math.abs(q + 0.5) < 0.2 ? '!#ffffff' : `!${Math.floor(z / 8) % 2 ? a : b}`)).cyl(8, 8, 35.2, 1.4, 3.8, C.gold).cyl(8, 8, 36.6, 1, 2.6, INK);
  } },
  champanera: { w: 16, h: 40, draw: (k) => {
    k.box(1.4, 1.8, 0, 13.2, 11.8, 1.4, INK).box(0.8, 1.2, 1.4, 14.4, 12.8, 33, '#3a2a52', { s: art(14.4, 33, '#3a2a52', (a) => { a.r(0.8, 1, 12.8, 31, C.gold).r(1.4, 1.6, 11.6, 29.8, '!#5a3f86'); for (let j = 0; j < 4; j++) { const y = 8.6 + j * 7.4; a.r(1.4, y - 7, 11.6, 1.6, '!#ffe6b0').r(1.4, y, 11.6, 0.6, C.gold); for (let i = 0; i < 4; i++) { const c = ['#2f7a4c', '#8f2c44', '#d9a13c', '#3f6fb0'][(i + j) % 4], x = 2.2 + i * 2.8; a.r(x + 0.6, y - 5.4, 0.7, 1.6, C.gold).r(x, y - 3.8, 1.9, 3.8, c).r(x, y - 2.6, 1.9, 1, C.cream).r(x, y - 3.8, 0.4, 3.8, dk(c, 1.4)); } } a.line(3, 28, 11, 6, '#8a6fb8', 0.4); }) }).soft(0.4, 0.8, 34.4, 15.2, 13.6, 1.4, C.gold, 0.5);
  } },
};
