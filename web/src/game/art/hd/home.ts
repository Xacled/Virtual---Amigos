import { C } from '../palette';
import { BEDDING } from '../camas';
import { type M, book, mug } from './indoor';
import { type Kit, type Model, art, dk, wood } from './kit';

/** Muebles de las casas del barrio. */
const OAK = '#c98a55', WALNUT = '#8a5238', DARK = '#5e3a30', STEEL = '#aeb4c2', WHITE = '#eceef4', STONE = '#9a8f98';

/** Cama de dos plazas con la cabecera contra la pared del fondo. */
const bed = (c: string, stripe: string): Model => ({ w: 32, d: 32, h: 20, draw: (k) => {
  k.legs(2.6, 1, 26.8, 29.6, 2.6, DARK, 2.2).box(2.2, 0.6, 2.2, 27.6, 30.6, 2.8, WALNUT, wood(WALNUT)).soft(1.8, 0.2, 2, 28.4, 2.2, 13.4, OAK, 0.8, wood(OAK, 5));
  k.soft(2.8, 2.4, 4.6, 26.4, 28.4, 3.6, '#f4efe6', 1.2);
  for (const x of [3.7, 16.3]) k.soft(x, 3, 7.6, 12, 6.6, 2.8, C.white, 1.3);
  k.soft(2.4, 11.8, 4.4, 27.2, 19.6, 4.8, c, 1.3, { t: (_u, v) => (v < 3 ? '#f4efe6' : v > 13.4 && v < 16.6 ? stripe : null), s: (_u, v) => (v > 3.8 ? dk(c, 0.8) : null), e: (u, v) => (v > 3.8 ? dk(c, 0.8) : u > 3 && u < 6.2 ? stripe : null) });
} });
const door = (k: Kit, x: number, w: number, h: number, c: string, knob: number) => k.box(x, 12.6, 2, w, 0.8, h, c, { s: art(w, h, c, (a) => a.p(1.2, 1.4, w - 2.4, h - 2.8, dk(c, 1.08)).o(knob, h / 2, 0.8, 0.8, C.gold)) });
const cupboard = art(32, 11, '#d9e2dc', (a) => { for (const x of [1, 11.4, 21.8]) a.p(x, 1, 9.2, 9, '#eef3ee').r(x + 3.4, 2.2, 2.4, 0.6, '#8a90a8'); });

export const HOME: M = {
  escalera: { w: 48, h: 62, draw: (k) => {
    for (let i = 0; i < 8; i++) { const x = 42 - i * 6, h = (i + 1) * 6; k.box(x, 1, 0, 6, 14, h - 1, '#efe3cf', { e: (_u, v) => (v > 4.4 && v < 4.8 ? '#cdbda3' : null), s: () => dk(WALNUT, 1.05) }).box(x - 0.2, 0.6, h - 1, 6.8, 14.8, 1, OAK, wood(OAK)); }
    for (let i = 0; i < 8; i += 1) k.box(44.4 - i * 6, 14, (i + 1) * 6, 0.9, 0.9, 10, '#efe3cf');
    k.rod([46.6, 14.5, 15], [2.6, 14.5, 59], 1, WALNUT).box(45.6, 13.6, 0, 2.2, 2.2, 17, WALNUT).ball(46.7, 14.7, 18, 1.6, 1.6, 1.6, OAK);
  } },
  hueco: { w: 48, h: 16, draw: (k) => {
    k.box(0, 0, 0, 48, 16, 0.5, DARK, { t: (u, v) => { if (v < 1.2 || v > 14.8 || u > 46.8) return OAK; const n = Math.floor(u / 6), f = 1 - n * 0.115; return u % 6 < 1 ? dk('#efe3cf', f * 0.8) : dk(WALNUT, f); } });
    for (let x = 1; x < 48; x += 6.4) k.box(x, 14.4, 0.5, 1, 1, 11, '#efe3cf'); for (const y of [1, 7.4]) k.box(46.2, y, 0.5, 1, 1, 11, '#efe3cf');
    k.box(0, 14, 11, 48, 1.8, 1.4, WALNUT).box(45.8, 0.4, 11, 1.8, 14, 1.4, WALNUT).box(0, 13.8, 0.4, 2, 2, 13, WALNUT);
  } },
  camaA: bed(BEDDING.camaA.c, '#f2c45a'), camaB: bed(BEDDING.camaB.c, '#f6dcb8'), camaC: bed(BEDDING.camaC.c, '#f1e6d2'),
  ropero: { w: 32, h: 42, draw: (k) => { k.legs(1.4, 1.4, 29, 11.4, 2, DARK).box(0.8, 1, 2, 30.4, 11.6, 36, OAK, wood(OAK)); door(k, 1.4, 14.4, 35, OAK, 12.6); door(k, 16.2, 14.4, 35, OAK, 1.8); k.soft(0, 0.4, 38, 32, 13.4, 1.8, WALNUT, 0.6).box(5, 3, 39.8, 13, 8, 4.4, '#d9a35e', { s: (_u, v) => (v > 1 && v < 1.6 ? '#a8743c' : null) }); } },
  velador: { w: 16, h: 28, draw: (k) => { k.legs(2.4, 2.4, 11.2, 10, 3, DARK).box(2, 2, 3, 12, 11, 8, WALNUT, { s: art(12, 8, WALNUT, (a) => { for (const y of [0.8, 4.4]) a.p(1, y, 10, 2.9, dk(WALNUT, 1.14)).o(6, y + 1.4, 0.6, 0.6, C.gold); }) }).soft(1.4, 1.4, 11, 13.2, 12.2, 1.2, OAK, 0.5); k.cyl(6.6, 7, 12.2, 1, 2.4, DARK).cyl(6.6, 7, 13, 5, 0.6, C.gold).cyl(6.6, 7, 17, 7, 4.4, '#ffe08a', 0.62, (_a, _z, top) => (top ? '!#fff3c4' : null)); book(k, 9.4, 8, 12.2, C.coral, 4, 4.6); } },
  heladera: { w: 16, h: 42, draw: (k) => { k.box(1.6, 2, 0, 12.8, 11, 1.4, '#4b4d63').soft(1, 1.4, 1.4, 14, 12.4, 38, WHITE, 1.4, { s: art(14, 38, null, (a) => { a.r(0.4, 13, 13.2, 0.7, '#a9afc0').r(1.8, 5, 0.9, 6.4, '#8a90a8').r(1.8, 15.4, 0.9, 8, '#8a90a8').r(6, 17, 3.4, 3.4, C.gold).r(9.4, 21.6, 2.6, 3.2, C.sky).o(5.6, 23.6, 1, 1, C.coral).r(7, 5, 4, 2.6, '#a9dcb0'); }) }); } },
  mesada: { w: 32, h: 34, draw: (k) => { k.box(1, 2.4, 0, 30, 10.6, 1.6, '#4b4d63').box(0, 1.6, 1.6, 32, 12, 11, '#d9e2dc', { s: cupboard }).soft(-0.2, 1, 12.6, 32.4, 13.8, 1.6, '#6d6470', 0.4, { t: (u, v) => (u > 17 && u < 28 && v > 3.4 && v < 10.6 ? (v < 4.4 || u < 18 ? '#7f869a' : '#c9d2de') : null) }); k.rod([22.6, 3, 14], [22.6, 3, 20], 0.7, STEEL).rod([22.6, 3, 20], [22.6, 6.6, 20], 0.7, STEEL); k.soft(2.4, 3.4, 14.2, 7.6, 7, 9, '#c4443f', 1, { s: (u, v) => (u > 1.6 && u < 6 && v > 3.6 && v < 8 ? '#2b2b3e' : null) }); mug(k, 13.4, 9, 14.2, C.white); /* El salpicadero sostiene el estante: suelto en medio de la cocina, nada queda en el aire. */ k.box(0, 0.6, 14, 32, 0.9, 12, '#e6eeea', { s: (u, v) => (u % 4 < 0.34 || v % 4 < 0.34 ? '#b4cbc6' : null), n: (u, v) => (u % 8 < 0.34 || v < 0.34 ? '#b4cbc6' : null) }).box(0, 0.6, 26, 32, 4.4, 1.2, OAK, wood(OAK)); for (const [x, c] of [[4, C.gold], [9, C.leaf], [14, C.coral], [20, C.sky]] as const) k.cyl(x, 2.8, 27.2, 4, 1.7, c); } },
  horno: { w: 16, h: 24, draw: (k) => { k.box(1, 2.4, 0, 14, 10.6, 1.6, '#2b2b3e').box(0.4, 1.4, 1.6, 15.2, 12.4, 12, WHITE, { s: art(15.2, 12, WHITE, (a) => { a.r(0, 0, 15.2, 2.6, '#c3c7d4'); for (let i = 0; i < 4; i++) a.o(2.6 + i * 3.3, 1.3, 0.8, 0.8, '#4b4d63'); a.p(1.6, 3.6, 12, 7.4, '#3a3d52').r(3, 5.4, 9.2, 4, '!#d9803c').r(3, 4.3, 9.2, 0.5, STEEL); }) }).box(0.2, 1, 13.6, 15.6, 13, 0.9, '#4b4d63'); for (const [x, y] of [[4.4, 5], [11.4, 5], [4.4, 10.4], [11.4, 10.4]]) k.cyl(x, y, 14.5, 0.5, 2, '#22222f'); k.cyl(4.6, 5.4, 15, 4.4, 2.9, '#4f86c8', 1.05, (_a, _z, top) => (top ? '#8a4b34' : null)).rod([7.4, 5.4, 18.4], [10.4, 5.4, 18.4], 0.5, DARK); } },
  tele: { w: 32, h: 34, frames: 2, draw: (k, f) => {
    k.legs(1.4, 2.4, 29, 10, 2, DARK).box(0.6, 2, 2, 30.8, 11, 9, WALNUT, { ...wood(WALNUT), s: art(30.8, 9, WALNUT, (a) => a.p(1.2, 1.2, 8.4, 6.4, dk(WALNUT, 1.14)).r(11, 1.4, 8.6, 6, '#3a2a30').r(12, 5, 6.4, 2, '#6a7090').p(21, 1.2, 8.4, 6.4, dk(WALNUT, 1.14))) }).soft(0.2, 1.6, 11, 31.6, 12, 1.2, OAK, 0.4);
    const pic = art(24, 14, '!#3f9fd8', (a) => { a.r(0, 9, 24, 5, '!#6cbf62').o(18, 4, 2, 2, '!#ffe08a').o(6 + f * 2, 3.6, 3, 1.1, '!#f4fbff').r(9 + f * 2, 7.4, 2, 4, '!#d9504f').o(10 + f * 2, 6.4, 1.2, 1.2, '!#f7c9a0'); });
    k.box(12, 6, 12.2, 8, 3, 1.6, '#2b2b3e').soft(2.6, 6, 13.4, 26.8, 2.4, 17, '#2b2b3e', 0.6, { s: (u, v) => (u > 1.4 && u < 25.4 && v > 1.4 && v < 15.4 ? pic(u - 1.4, v - 1.4) : null) });
  } },
  ratona: { w: 32, h: 18, draw: (k) => { k.legs(2.6, 2.6, 26.8, 10.8, 6, DARK, 1.8).soft(1, 1, 6, 30, 14, 1.8, OAK, 0.7, wood(OAK)); book(k, 5, 6, 7.8, C.sky, 6, 4.4); book(k, 5.6, 6.4, 9.1, C.coral, 5, 4); mug(k, 24, 9, 7.8, C.white); k.cyl(16.4, 7.6, 7.8, 3, 1.4, '#4778b8').ball(16.4, 7.6, 12.4, 2.4, 2.4, 2, C.pink); } },
  consola: { w: 16, h: 30, draw: (k) => { k.legs(2, 3, 12, 9, 11, WALNUT, 1.6).box(1.6, 2.4, 9, 12.8, 10, 3.4, WALNUT, { s: art(12.8, 3.4, WALNUT, (a) => a.p(1, 0.6, 10.8, 2.2, dk(WALNUT, 1.14)).o(6.4, 1.7, 0.6, 0.6, C.gold)) }).soft(1, 2, 12.4, 14, 11, 1.2, OAK, 0.4); k.cyl(5, 7.6, 13.6, 1.6, 2.8, '#4778b8', 1.2, (_a, _z, top, q) => (top && q < 0.8 ? '#2a4a80' : null)).rod([4, 8, 15.4], [6.4, 7.4, 15.6], 0.6, C.gold).cyl(11, 7, 13.6, 5, 1.4, C.cream, 0.8); for (const [x, y, c] of [[9.4, 6, C.coral], [12, 7.4, C.gold], [11, 5.4, C.pink]] as const) k.rod([11, 7, 18], [x, y, 22], 0.4, C.leaf).ball(x, y, 22.6, 1.5, 1.5, 1.4, c); } },
  hogar: { w: 32, h: 52, frames: 2, draw: (k, f) => {
    const stone = (u: number, v: number) => { const r = Math.floor(v / 3.4), o = (r % 2) * 3; return v % 3.4 < 0.5 || (u + o) % 6 < 0.5 ? '#6f6570' : (Math.floor((u + o) / 6) + r) % 3 ? null : '#b0a5ac'; };
    const fire = art(18, 14, '#241a24', (a) => { a.r(2, 11.4, 14, 1.6, '#6b4030').r(4, 10, 10, 1.6, '#8a5238'); for (let i = 0; i < 5; i++) { const x = 4 + i * 2.5, h = 4 + ((i * 3 + f * 2) % 4) * 1.4; a.o(x, 10 - h / 2, 1.7, h / 2 + 0.6, '!#e8602c').o(x, 10.6 - h / 3, 1, h / 3, '!#ffc34a'); } });
    k.box(-0.4, 0.6, 0, 32.8, 15, 2, '#7d727c').box(1, 1, 2, 30, 11.4, 23, STONE, { s: (u, v) => (u > 6 && u < 24 && v > 8 && v < 22 ? fire(u - 6, v - 8) : u > 5 && u < 25 && v > 7 ? '#5a505c' : stone(u, v)), e: stone }).soft(-0.2, 0.4, 25, 32.4, 13.6, 2.2, OAK, 0.6, wood(OAK)).box(6, 1, 27.2, 20, 7, 24, STONE, { s: stone, e: stone });
    k.cyl(4, 9, 27.2, 5, 0.9, C.cream).ball(4, 9, 32.8, 0.6, 0.6, 1, '!#ffd76a').cyl(28.4, 8, 27.2, 4, 1.8, '#4778b8');
  } },
};
