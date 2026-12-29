import { C } from '../palette';
import { type M } from './indoor';
import { type Kit, art, dk, wood } from './kit';

const TAU = Math.PI * 2, STEEL = '#aeb4c2', IRON = '#3f4259', BLUE = '#4778b8', OAK = '#cf8350', WALNUT = '#8a5238';

/** Baranda de la costanera: a lo largo de x, o de y. */
const rail = (k: Kit, along: boolean) => {
  const at = (u: number, z: number): [number, number, number] => (along ? [u, 8, z] : [8, u, z]);
  for (let u = 1; u < 64; u += 15.5) k.cyl(at(u, 0)[0], at(u, 0)[1], 0, 13, 1.1, IRON).ball(...at(u, 13.6), 1.4, 1.4, 1.3, STEEL);
  for (const z of [4.6, 8.4]) k.rod(at(0, z), at(64, z), 0.45, '#6a7090');
  k.rod(at(0, 12), at(64, 12), 0.8, STEEL);
};
/** Casco abierto, a lo largo de y: media naranja estirada con la cubierta adentro. */
const hull = (k: Kit, x: number, y: number, rx: number, ry: number, c: string, band: string, deck: string) => {
  k.ball(x, y, 7, rx, ry, 9, c, (_a, _b, z) => (z > 0.1 || z < -0.75 ? null : z > -0.12 ? band : undefined));
  k.ball(x, y, 7.4, rx - 1, ry - 1.6, 0.9, deck, (_a, b) => (Math.floor((b + 1) * ry) % 4 === 0 ? dk(deck, 0.85) : undefined));
};

export const COAST: M = {
  barandaX: { w: 64, h: 18, draw: (k) => rail(k, true) }, barandaY: { w: 16, d: 64, h: 18, draw: (k) => rail(k, false) },
  // Andén techado de la terminal: 12 × 2 baldosas
  anden: { w: 192, d: 32, h: 44, draw: (k) => {
    k.box(0, 2, 0, 192, 28, 1.6, '#c9cbd6', { t: (u, v) => (v > 25.4 ? '#f5bf45' : u % 12 < 0.4 || v % 12 < 0.4 ? '#aeb1c0' : null) });
    for (let i = 0; i < 6; i++) for (const y of [6, 23]) k.box(5 + i * 35.6, y, 1.6, 2, 2, 32, IRON);
    for (let i = 0; i < 5; i++) {
      const x = 7 + i * 35.6; if (i % 2) k.box(x + 3, 6.4, 7, 28, 0.7, 20, '#a5d6ea', { s: art(28, 20, '#a5d6ea', (a) => a.p(4, 3, 20, 12, i === 1 ? '#f1e6d2' : '#ffd76a').r(6, 5, 16, 1.4, BLUE).r(6, 8, 12, 0.7, '#8b90a8').r(6, 10, 14, 0.7, '#8b90a8')) });
      else { for (let j = 0; j < 3; j++) k.box(x + 4, 7 + j * 2.1, 8, 26, 1.8, 1.2, OAK, wood(OAK)); k.box(x + 4, 6.4, 9.4, 26, 0.9, 6, OAK, wood(OAK, 2)); for (const a of [7, 26]) k.box(x + a, 8, 1.6, 1.5, 4, 6.4, IRON); }
    }
    k.soft(0, 1, 33.6, 192, 30, 3, BLUE, 1.2, { t: (_u, v) => (Math.abs(v - 15) < 0.5 ? '#8fb6e6' : v % 5 < 0.4 ? dk(BLUE, 0.85) : null), s: (_u, v) => (v > 1.1 && v < 1.8 ? C.gold : null) });
    for (const [i, t] of ['A', 'B', 'C'].entries()) k.box(26 + i * 62, 30.6, 24, 12, 0.9, 8, '#24304f', { s: art(12, 8, '#24304f', (a) => a.text(t, 6, 0.6, '!#ffd76a')) });
  } },
  subeybaja: { w: 48, h: 22, draw: (k) => {
    k.box(20, 4, 0, 8, 8, 1.4, '#6a7090').rod([24, 4.6, 1], [24, 8, 9], 1.2, '#4b9fdc').rod([24, 11.4, 1], [24, 8, 9], 1.2, '#4b9fdc');
    k.join(() => { for (let i = 0; i < 22; i++) k.box(2 + i * 2, 6, 14.4 - i * 0.5, 2.1, 4, 1.4, '#e8685a'); });
    for (const x of [5, 40]) { const z = 15.6 - ((x - 2) / 2) * 0.5; k.soft(x - 2, 5, z, 6, 6, 1.6, C.gold, 0.7).rod([x + (x < 20 ? 5 : -4), 8, z], [x + (x < 20 ? 5 : -4), 8, z + 5], 0.5, STEEL).rod([x + (x < 20 ? 5 : -4), 5.6, z + 5], [x + (x < 20 ? 5 : -4), 10.4, z + 5], 0.5, IRON); }
  } },
  calesita: { w: 48, d: 48, h: 54, frames: 4, draw: (k, f) => {
    const turn = (f / 4) * (TAU / 6), stripe = (a: number) => Math.floor(((a + turn * 1 + TAU * 2) / TAU) * 12) % 2;
    k.cyl(24, 24, 0, 3, 21, '#b0604c', 1, (a, z, top, q) => (top ? (q > 0.9 ? C.gold : q > 0.5 ? '#e6a56c' : OAK) : z > 1.8 ? C.gold : stripe(a) ? C.cream : null)).cyl(24, 24, 3, 32, 3.4, C.cream, 1, (a, z) => (Math.floor((z + a * 4) / 4) % 2 ? '#e8685a' : null));
    ['#f6ead0', '#8fb6e6', '#ee93b8', '#e6a56c', '#a27bd0', '#8cc95c'].forEach((c, i) => {
      // Los colores giran con la rueda, así el cuarto cuadro empalma con el primero
      const a = (i / 6) * TAU + turn, x = 24 + Math.cos(a) * 15, y = 24 + Math.sin(a) * 15, z = 13 + Math.sin(a * 2 + f) * 0.8, tx = -Math.sin(a), ty = Math.cos(a), hue = i % 2 ? '#8fb6e6' : '#f6ead0';
      k.rod([x, y, 3], [x, y, 35], 0.45, C.gold); void c;
      k.join(() => { k.rod([x - tx * 3, y - ty * 3, z], [x + tx * 3, y + ty * 3, z], 2.1, hue).rod([x + tx * 3, y + ty * 3, z + 1], [x + tx * 4.6, y + ty * 4.6, z + 5], 1.4, hue).ball(x + tx * 5.6, y + ty * 5.6, z + 5.4, 1.7, 1.7, 1.3, hue); for (const s of [-2.6, 2.6]) k.rod([x + tx * s, y + ty * s, z - 1], [x + tx * (s * 1.3), y + ty * (s * 1.3), z - 6], 0.7, hue); });
      k.ball(x, y, z + 2, 1.9, 1.9, 1, '#d9504f');
    });
    k.cyl(24, 24, 34, 4, 22, '#e8685a', 1, (a, z) => (z < 1 ? C.gold : stripe(a) ? C.cream : '#e8685a')).cyl(24, 24, 38, 12, 22, '#e8685a', 0.08, (a) => (stripe(a) ? C.cream : '#e8685a')).ball(24, 24, 51, 1.8, 1.8, 1.8, C.gold);
  } },
  // Amarrados al muelle
  lancha: { w: 32, d: 80, h: 34, draw: (k) => {
    hull(k, 16, 40, 13, 38, C.white, BLUE, '#e6a56c');
    k.soft(7, 20, 7.6, 18, 26, 11, C.white, 2, { s: art(18, 11, null, (a) => a.p(2, 2, 14, 4.6, '#33405c').line(4, 6, 7, 2.6, '#6f86ad', 1)), e: art(26, 11, null, (a) => { a.p(2, 2, 9, 4.6, '#33405c').p(14, 2, 9, 4.6, '#33405c').line(4, 6, 7, 2.6, '#6f86ad', 1); }) }).soft(8.4, 24, 18.4, 15.2, 18, 2, '#dfe3ec', 1).rod([16, 30, 20], [16, 30, 30], 0.5, STEEL).ball(16, 30, 30.4, 1, 1, 1, '!#ff8a7a');
    for (const x of [8.6, 18]) k.soft(x, 54, 8, 5.6, 6, 4, '#e8685a', 1); k.soft(12.6, 74, 5, 7, 4, 9, IRON, 1);
  } },
  bote: { w: 16, d: 48, h: 14, draw: (k) => { hull(k, 8, 24, 7, 22, '#c98a55', '#e8685a', WALNUT); for (const y of [15, 28]) k.box(2.4, y, 8, 11.4, 3.4, 1, '#e6a56c'); k.rod([4, 12, 9.4], [6, 38, 9.4], 0.5, '#f1d9b0').rod([12, 10, 9.4], [10, 36, 9.4], 0.5, '#f1d9b0'); } },
};
