import { C } from '../palette';
import type { M } from './indoor';
import { type Face, type Kit, type Model, art, dk, rnd, wood } from './kit';

/** Lo propio del cine: terciopelo rojo, dorados y lamparitas de marquesina. */
const WINE = '#a8323f', DEEP = '#6e1f33', GOLD = '#f0b83c', BRASS = '#c98a2c', INK = '#26233a', METAL = '#59607e', CREAM = '#fff4e0', OAK = '#c98a55';
const TAU = Math.PI * 2;
/** Una fila de lamparitas: prenden salteadas, y en el otro cuadro se cambian. */
const bulbs = (a: { o: (x: number, y: number, rx: number, ry: number, c: string) => unknown }, w: number, y: number, f: number, gap = 3) => { const n = Math.floor((w - 1.6) / gap), x0 = (w - (n - 1) * gap) / 2; for (let i = 0; i < n; i++) a.o(x0 + i * gap, y, 0.75, 0.75, (i + f) % 2 ? '!#fff6c8' : '!#ffc94a'); };
/** Palomitas amontonadas en una cara. */
const corn = (w: number, h: number, top: number, seed: number): Face => art(w, h, '#d8f0f8', (a) => { a.r(0, top + 1, w, h, '#f6d98a'); for (let i = 0; i < w * (h - top) * 1.3; i++) a.o(rnd(i, seed) * w, top + rnd(i, seed + 3) * (h - top), 0.85, 0.75, rnd(i, 9) > 0.55 ? '#ffe28a' : rnd(i, 4) > 0.2 ? '#fff4d0' : '#e8b85a'); });
const bucket = (k: Kit, x: number, y: number, z: number, h = 5.2) => k.join(() => k.cyl(x, y, z, h, 1.7, CREAM, 1.3, (a) => (Math.floor(((a + TAU) / TAU) * 12) % 2 ? '#d9404a' : CREAM)).ball(x, y, z + h, 2.1, 2.1, 1.3, '#fff0b8', (p, q) => (rnd(Math.floor(p * 4), Math.floor(q * 4)) > 0.6 ? '#ffd76a' : undefined)));
const cup = (k: Kit, x: number, y: number, z: number, c: string) => k.join(() => k.cyl(x, y, z, 4, 1.15, c, 1.2, (_a, t) => (t > 1.4 && t < 2.6 ? C.white : null)).cyl(x, y, z + 4, 0.5, 1.5, C.white).rod([x, y, z + 4.4], [x + 0.7, y - 0.4, z + 7], 0.28, '#d9404a'));
/** Rollo de película visto de frente: aro, rayos y agujeros. */
const reel = (r: number): Face => (u, v) => { const x = u - r, y = v - r, q = Math.hypot(x, y); if (q > r) return ''; if (q < r * 0.16) return INK; for (let i = 0; i < 5; i++) if (Math.hypot(x - Math.cos((i / 5) * TAU) * r * 0.54, y - Math.sin((i / 5) * TAU) * r * 0.54) < r * 0.24) return INK; return q > r * 0.88 ? '#dfe3ee' : '#aeb4c8'; };
const disc = (k: Kit, x: number, y: number, z: number, r: number) => { const f = reel(r); k.box(x - r, y, z - r, r * 2, 1.4, r * 2, '#aeb4c8', { s: f, n: f, e: () => '', t: () => '' }); };

/** Butacas del cine, vistas de atrás: cada una con su asiento, y entre una y otra el apoyabrazos con posavasos. */
const N = 4;
const rest = (k: Kit, x: number) => k.soft(x, 1.6, 1, 2.6, 10.8, 9.2, INK, 0.8).soft(x - 0.2, 1.4, 9.8, 3, 10, 1.5, '#4a3550', 0.7).cyl(x + 1.3, 3.4, 11.2, 0.3, 1, GOLD, 1, (_a, _z, top, q) => (top && q < 0.7 ? '#1b1a2c' : null));
const seats = (k: Kit) => { for (let i = 0; i < N; i++) { const x = i * 16; k.box(x + 6.6, 5, 0, 2.8, 6, 3.4, INK).soft(x + 2.6, 1.2, 3, 10.8, 10.4, 4.6, WINE, 1.5, { t: (u, v) => (v < 0.9 || u < 0.8 || u > 10 ? dk(WINE, 0.8) : null) }); } for (let i = 0; i <= N; i++) rest(k, Math.min(N * 16 - 3, Math.max(0.4, i * 16 - 1.3))); };
const backs = (k: Kit) => { for (let i = 0; i < N; i++) { const x = i * 16; k.soft(x + 1.7, 10.6, 3, 12.6, 4, 13.6, WINE, 1.7, { s: (u, v) => (v < 1.1 ? dk(WINE, 1.25) : Math.abs(u - 6.3) < 1.7 && v > 2.6 && v < 4.8 ? (v < 3 || v > 4.4 || Math.abs(u - 6.3) > 1.3 ? BRASS : GOLD) : v > 11.6 ? DEEP : Math.abs(u - 6.3) > 4.6 ? dk(WINE, 0.84) : null) }); } rest(k, N * 16 - 3); };

const stand = (k: Kit) => { for (const x of [2.2, 12.2]) k.box(x, 2.4, 0, 1.6, 7, 1.2, INK); };
/** Pie de cordón: base pesada, caño y bocha. */
const post = (k: Kit, x: number) => k.cyl(x, 8, 0, 1.2, 2.9, BRASS, 0.86).cyl(x, 8, 1.2, 14.4, 0.75, GOLD).cyl(x, 8, 13.4, 1.2, 1.2, BRASS).ball(x, 8, 16.6, 1.4, 1.4, 1.4, GOLD);

export const CINE: M = {
  cineUp: { w: 64, h: 20, draw: seats }, cineUpBack: { w: 64, h: 20, draw: backs },
  // La boletería: quien atiende queda detrás, entre las columnas y por debajo de la marquesina.
  taquilla: { w: 48, h: 60, frames: 2, draw: (k, f) => {
    k.box(1, 2, 0, 46, 12, 1.6, INK).box(0.8, 1.6, 1.6, 46.4, 12.8, 11, WINE, { s: art(46.4, 11, WINE, (a) => { for (const x of [1.4, 32.4]) a.p(x + 0.4, 1.6, 11.8, 7.6, dk(WINE, 0.86)).r(x + 1.6, 2.8, 9.4, 5.2, dk(WINE, 1.1)); a.p(15.2, 1.4, 16, 8, INK).text('CINE', 23.2, 3.2, '!#ffd76a', 2 / 3); a.r(0, 0, 46.4, 0.7, GOLD).r(0, 10.2, 46.4, 0.8, GOLD); }), e: (_u, v) => (v < 0.7 || v > 10.2 ? GOLD : null) }).soft(0, 0.8, 12.6, 48, 14.4, 1.7, '#7a4030', 0.6, wood('#7a4030'));
    for (const x of [1.4, 44.6]) k.cyl(x + 1, 12.4, 14.3, 31.2, 0.95, GOLD, 1, (_a, z) => (z < 1.2 || z > 30 ? BRASS : null));
    const face = (w: number, text: string) => art(w, 11.4, WINE, (a) => { a.r(0, 0, w, 0.6, GOLD).r(0, 10.8, w, 0.6, GOLD); bulbs(a, w, 1.6, f); bulbs(a, w, 9.8, f + 1); if (text) a.r(4, 2.7, w - 8, 6, '!#fff4d8').text(text, w / 2, 3.4, '!#8f2c44', 2 / 3); });
    k.box(0, 9.8, 45.4, 48, 5, 11.4, WINE, { s: face(48, 'BOLETOS'), e: face(5, ''), t: () => DEEP });
    // Caja registradora, rollo de boletos y propinas.
    k.soft(6, 4, 14.3, 8.4, 6.4, 3.4, METAL, 0.7).box(6.8, 4, 17.7, 6.6, 1.6, 4.6, INK).cyl(35, 7, 14.3, 2.4, 2.3, '#ff9a6a', 1, (_a, z, top, q) => (top ? (q < 0.3 ? INK : (q * 6) % 1 < 0.4 ? '#e0764a' : null) : z % 0.8 < 0.26 ? '#e0764a' : null)).box(29.4, 6.6, 14.3, 4.4, 2, 0.35, '#ff9a6a');
  } },
  dulceria: { w: 48, h: 26, draw: (k) => {
    const shelf = (w: number, seed: number) => art(w, 9, '!#fff0c8', (a) => { const tones = ['#d9404a', '#f0b83c', '#4b9fdc', '#6cba5e', '#e87ab0', '#8a5ac0', '#ff9a5a']; for (const y of [0, 4.6]) { a.r(0, y + 3.9, w, 0.7, BRASS); for (let i = 0, x = 0.7; x < w - 1.6; i++) { const c = tones[Math.floor(rnd(i + y, seed) * 7)], b = 1.7 + rnd(i, seed + y) * 1.5, h = 2 + rnd(i, seed + 2 + y) * 1.5; a.r(x, y + 3.9 - h, b, h, c).r(x, y + 3.9 - h, b, 0.4, dk(c, 1.2)).r(x + 0.4, y + 3.9 - h * 0.62, b - 0.8, 0.7, CREAM); x += b + 0.4; } } });
    k.box(0.8, 2, 0, 46.4, 12, 1.4, INK).box(0.6, 1.6, 1.4, 46.8, 12.8, 2.4, WINE, { s: (_u, v) => (v < 0.6 ? GOLD : null), e: (_u, v) => (v < 0.6 ? GOLD : null) }).box(0.6, 1.6, 3.8, 46.8, 12.8, 9, '#ffe9b8', { s: (u, v) => (u < 0.6 || u > 46.2 || Math.abs(u - 15.6) < 0.35 || Math.abs(u - 31.2) < 0.35 ? GOLD : shelf(46.8, 1)(u, v)), e: (u, v) => (u < 0.6 || u > 12.2 ? GOLD : shelf(12.8, 7)(u, v)) }).soft(0, 1, 12.8, 48, 14, 1.6, '#f6efe6', 0.6);
    bucket(k, 6, 6, 14.4, 6.2); bucket(k, 11.4, 8.6, 14.4); bucket(k, 6.8, 11.4, 14.4, 4.2);
    cup(k, 19, 6, 14.4, '#4b9fdc'); cup(k, 22.4, 8.4, 14.4, '#d9404a'); cup(k, 18.8, 10.6, 14.4, '#6cba5e');
    // Bandeja de panchos y frascos de caramelos.
    k.soft(27, 5, 14.4, 9, 6.4, 0.8, METAL, 0.3); for (const y of [6.6, 9.4]) k.rod([28.6, y, 15.8], [34.6, y, 15.8], 1.2, '#e8b06a').rod([28, y, 16.7], [35.2, y, 16.7], 0.7, '#c4483c');
    for (const [x, c] of [[40, '#e87ab0'], [44.4, '#6cba5e']] as const) k.join(() => k.cyl(x, 7.4, 14.4, 4.4, 1.8, '#dff2fa', 1, (a, z) => (z < 3.4 && rnd(Math.floor(a * 4), Math.floor(z * 2)) > 0.35 ? c : null)).cyl(x, 7.4, 18.8, 0.9, 1.9, BRASS).ball(x, 7.4, 20, 0.6, 0.6, 0.6, GOLD));
  } },
  palomitera: { w: 16, h: 38, frames: 2, draw: (k, f) => {
    k.box(1.6, 2.6, 0, 12.8, 11, 1.2, INK).soft(1.2, 2.2, 1.2, 13.6, 11.8, 10.4, WINE, 0.7, { s: art(13.6, 10.4, null, (a) => a.p(2, 2, 9.6, 6.2, dk(WINE, 0.84)).r(2.8, 2.8, 8, 0.6, GOLD).r(2.8, 6.8, 8, 0.6, GOLD).o(10, 5, 0.6, 0.6, GOLD)) }).box(0.9, 1.9, 11.6, 14.2, 12.4, 1, GOLD);
    const pile = (w: number, s: number): Face => { const heap = corn(w, 13, 6.4 - f * 0.5, s); return (u, v) => (u < 0.6 || u > w - 0.6 ? GOLD : v < 1 ? BRASS : s === 1 && Math.abs(u - w / 2) < 2.2 && v < 4 ? '#8d93a8' : s === 1 && v < 6 && rnd(Math.floor(u * 1.4), Math.floor(v * 1.4) + f * 7) > 0.86 ? '#fff4d0' : v < 5.6 ? '!#ffeec0' : heap(u, v)); };
    k.box(1.6, 2.6, 12.6, 12.8, 11, 13, '#ffeec0', { s: pile(12.8, 1), e: pile(11, 5) });
    const sign = (w: number, t: string) => art(w, 5, WINE, (a) => { a.r(0, 0, w, 0.6, GOLD).r(0, 4.4, w, 0.6, GOLD); if (t) a.text(t, w / 2, 0.8, '!#ffd76a', 2 / 3); });
    k.box(0.8, 1.8, 25.6, 14.4, 12.6, 5, WINE, { s: sign(14.4, 'POP'), e: sign(12.6, '') }).soft(2.6, 3.6, 30.6, 10.8, 9, 1.6, DEEP, 0.7).ball(8, 8, 32.8, 1.1, 1.1, 1.1, GOLD);
  } },
  refrescos: { w: 16, h: 34, draw: (k) => {
    k.box(1.4, 2.4, 0, 13.2, 11.2, 1.2, INK).box(1, 2, 1.2, 14, 12, 10.8, '#e9e4ee', { s: art(14, 10.8, '#e9e4ee', (a) => a.p(1.2, 1.4, 5.4, 8, '#d6cfe0').p(7.4, 1.4, 5.4, 8, '#d6cfe0').r(5.4, 4.6, 0.6, 1.8, METAL).r(8, 4.6, 0.6, 1.8, METAL)) }).soft(0.7, 1.7, 12, 14.6, 12.6, 1.2, METAL, 0.4);
    k.soft(1.2, 2.2, 13.2, 13.6, 6.4, 15.6, '#d9404a', 0.9, { s: art(13.6, 15.6, null, (a) => { a.r(1, 1, 11.6, 6, '!#2a3a70').o(4, 4, 2, 2, '!#ffd76a').o(9, 4.4, 2.4, 1.8, '!#7fd0ff').o(9, 4.4, 1.2, 0.8, '!#fff4e0'); ['#8a4a34', '#f0a03c', '#6cba5e', '#8a5ac0'].forEach((c, i) => a.p(1.4 + i * 2.9, 8.2, 2.2, 2.6, c)); }) });
    for (let i = 0; i < 4; i++) k.rod([2.9 + i * 2.8, 9.4, 17.4], [2.9 + i * 2.8, 9.4, 15.6], 0.55, '#c9cfdc'); k.box(2, 9, 13.2, 12, 4, 0.6, '#c9cfdc', { t: (u) => (u % 1 < 0.36 ? METAL : null) }); cup(k, 5.8, 11, 13.8, '#d9404a'); cup(k, 11, 11, 13.8, '#4b9fdc');
  } },
  cordon: { w: 32, h: 20, draw: (k) => { const n = 9, dip = (t: number) => 13.4 - Math.sin(t * Math.PI) * 5; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; k.join(() => k.rod([4 + a * 24, 8, dip(a)], [4 + b * 24, 8, dip(b)], 0.95, i % (n - 1) ? '#c23a48' : GOLD)); } post(k, 3.6); post(k, 28.4); } },
  // Un telón para sacarse fotos: hay que pararse adelante.
  fondoFotos: { w: 48, h: 42, draw: (k) => {
    for (const x of [3, 43]) k.box(x, 1.4, 0, 2, 7.6, 1.2, INK);
    k.box(1.2, 2.6, 1.2, 45.6, 2, 36, '#2b2a5c', { s: art(45.6, 36, '#2b2a5c', (a) => { a.r(0, 0, 45.6, 1.2, GOLD).r(0, 34.8, 45.6, 1.2, GOLD).r(0, 0, 1.2, 36, GOLD).r(44.4, 0, 1.2, 36, GOLD);
      const star = (x: number, y: number, r: number, c: string) => { for (let j = -r; j <= r; j += 1 / 3) for (let i = -r; i <= r; i += 1 / 3) { const t = Math.atan2(j, i) + Math.PI / 2, q = Math.hypot(i, j), p = Math.abs((((t / TAU) * 5) % 1 + 1) % 1 - 0.5) * 2; if (q < r * (0.42 + 0.58 * p * p)) a.r(x + i, y + j, 1 / 3, 1 / 3, c); } };
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 6.6 + i * 11 + (j % 2 ? 4 : 0), y = 5.6 + j * 8.2; if (x > 42) continue; if ((i + j) % 2) star(x, y, 2.8, GOLD); else a.r(x - 3.4, y - 2, 6.8, 4, '#d9404a').r(x - 2.8, y - 1.4, 5.6, 2.8, CREAM).r(x - 3.4, y - 2, 0.6, 4, CREAM); } }) });
    k.box(4, 2, 34.6, 40, 3.2, 6.4, WINE, { s: art(40, 6.4, WINE, (a) => { a.r(0, 0, 40, 0.6, GOLD).r(0, 5.8, 40, 0.6, GOLD).text('CINE PIXEL', 20, 1.4, '!#ffd76a', 2 / 3); }) });
  } },
  cartelera: { w: 16, h: 38, frames: 2, draw: (k, f) => {
    stand(k); k.box(0.6, 3, 1.2, 14.8, 3, 33, GOLD, { s: art(14.8, 33, GOLD, (a) => {
      a.r(1.8, 2.2, 11.2, 23.6, '!#1f2a5c'); for (let i = 0; i < 22; i++) a.r(2.2 + rnd(i) * 10, 2.6 + rnd(i, 3) * 11, 0.4, 0.4, '!#fff4e0'); a.o(8.6, 8, 3.2, 3.2, '!#e8685a').o(7.8, 7.2, 1.8, 1.6, '!#ff9a6a').line(4.4, 9.8, 12.4, 6.4, '!#ffd76a', 0.6);
      a.r(1.8, 17, 11.2, 8.8, '!#46366c').o(7.4, 18.6, 4.8, 2.4, '!#46366c').r(6.4, 12.6, 2, 5, '!#fff4e0').o(7.4, 12.6, 1, 1.6, '!#d9404a').r(5.6, 16, 0.8, 2, '!#d9404a').r(8.4, 16, 0.8, 2, '!#d9404a').r(3.4, 20.8, 8, 1, '!#ffd76a').r(4.4, 22.6, 6, 0.7, '!#fff4e0');
      a.r(1.8, 26.6, 11.2, 4.4, WINE).text('HOY', 7.4, 27, '!#ffd76a', 2 / 3); for (let i = 0; i < 11; i++) { const c = (i + f) % 2 ? '!#fff6c8' : '!#ff9a3c'; a.o(0.9, 1.6 + i * 3, 0.6, 0.6, c).o(13.9, 1.6 + i * 3, 0.6, 0.6, c); } for (let i = 1; i < 5; i++) { const c = (i + f) % 2 ? '!#ff9a3c' : '!#fff6c8'; a.o(0.9 + i * 2.6, 1.1, 0.6, 0.6, c).o(0.9 + i * 2.6, 31.9, 0.6, 0.6, c); } }) });
  } },
  gafas: { w: 16, h: 32, draw: (k) => {
    k.soft(1.6, 2.4, 0, 12.8, 9, 1.6, INK, 0.6).box(2.4, 3.6, 1.6, 11.2, 3, 26, '#3f6fb0', { s: art(11.2, 26, '#3f6fb0', (a) => { a.r(0, 0, 11.2, 6, '#d9404a').text('3D', 5.6, 1.2, '!#fff4e0', 0.66).r(0, 6, 11.2, 0.5, GOLD); }) });
    for (let j = 0; j < 3; j++) { const z = 16 - j * 5.6; k.box(2.8, 6.4, z - 0.8, 10.4, 1.4, 0.7, '#c9cfdc').box(3.2, 6.6, z, 9.6, 0.9, 3.2, C.white, { s: art(9.6, 3.2, C.white, (a) => a.r(0.8, 0.8, 3.2, 1.6, '!#ff5a5a').r(5.6, 0.8, 3.2, 1.6, '!#4ab4ff').r(4.3, 2.2, 1, 1, '')) }); }
  } },
  // El robot de la película, recortado en cartón.
  robotCarton: { w: 16, h: 36, draw: (k) => {
    k.box(2.6, 2.2, 0, 10.8, 6, 1, '#b98a5a'); const cut = art(15, 33, '', (a) => {
      const o = CREAM, body = '#6fc3d8', dark = '#3a7f9c'; a.r(6.9, 0.4, 1.2, 4, o).o(7.5, 1.6, 1.6, 1.6, o).r(2.4, 3.6, 10.2, 8.8, o).r(1.8, 12, 11.4, 12.4, o).r(-0.1, 12.6, 3, 10.6, o).r(12.1, 6, 3, 9.6, o).r(2.8, 23.6, 4.2, 9.4, o).r(8, 23.6, 4.2, 9.4, o);
      a.r(7.2, 1.6, 0.6, 3, dark).o(7.5, 1.6, 1, 1, '#ff6a5a').p(3.2, 4.4, 8.6, 7.2, body).r(4, 5.8, 7, 2.6, INK).o(5.6, 7.1, 0.9, 0.9, '!#ffe28a').o(9.4, 7.1, 0.9, 0.9, '!#ffe28a').r(5.2, 9.7, 4.6, 0.7, INK);
      a.p(2.6, 13, 9.8, 10.4, body).p(4.4, 14.6, 6.2, 4, dark).o(5.8, 16.6, 0.8, 0.8, '#ff6a5a').o(7.5, 16.6, 0.8, 0.8, GOLD).o(9.2, 16.6, 0.8, 0.8, '#8fd06a').r(4.4, 20, 6.2, 0.6, dark).r(4.4, 21.4, 6.2, 0.6, dark); a.p(0.7, 13.4, 1.4, 7, dark).p(0.6, 20.4, 1.6, 2, METAL).p(12.9, 8, 1.4, 7, dark).p(12.8, 6.4, 1.6, 2, METAL);
      a.p(3.6, 24.2, 2.6, 6, dark).p(3.2, 30.2, 3.4, 2, METAL).p(8.8, 24.2, 2.6, 6, dark).p(8.4, 30.2, 3.4, 2, METAL); });
    k.box(0.6, 4.6, 0.8, 15, 0.9, 33, CREAM, { s: cut, n: (u, v) => (cut(15 - u, v) ? '#d8b088' : ''), e: () => '', t: () => '' });
  } },
  proyector: { w: 16, h: 38, frames: 2, draw: (k, f) => {
    for (const [x, y] of [[2.6, 4], [13.4, 4], [8, 13.6]] as const) k.rod([8, 7.6, 14], [x, y, 0.6], 0.8, '#7a4030'); k.cyl(8, 7.6, 13, 1.6, 2.4, BRASS);
    k.soft(3.4, 4.2, 14.6, 9.2, 7.4, 8, METAL, 0.8, { s: art(9.2, 8, null, (a) => a.o(6.6, 5.6, 0.7, 0.7, '!#ff8a7a').r(1.2, 1.2, 3.4, 0.5, INK).r(1.2, 2.2, 3.4, 0.5, INK).r(1.2, 3.2, 3.4, 0.5, INK)), e: art(7.4, 8, null, (a) => a.p(1.4, 1.6, 4.4, 4.6, dk(METAL, 0.8))) });
    k.rod([8, 11.4, 18.4], [8, 14.4, 18.4], 1.8, INK).rod([8, 14.2, 18.4], [8, 14.8, 18.4], 1.5, f ? '#fff6c8' : '#ffe28a');
    k.rod([6, 8, 22], [4.4, 8, 27], 0.7, BRASS).rod([10, 8, 22], [11.6, 8, 28], 0.7, BRASS); disc(k, 4.4, 8.4, 27.4, 4); disc(k, 11.8, 8.4, 30, 4);
  } },
  carretes: { w: 16, h: 22, draw: (k) => {
    const can = (x: number, y: number, z: number, r: number, c: string) => k.cyl(x, y, z, 2.6, r, c, 1, (a, h, top, q) => (top ? (q > 0.84 && q < 0.92 ? dk(c, 0.72) : q < 0.2 ? dk(c, 0.72) : null) : h > 1.6 && h < 2 ? dk(c, 0.7) : Math.abs(a - 0.1) < 0.5 && h < 1.5 ? CREAM : null));
    can(7.6, 7.2, 0, 5.8, '#aeb4c8'); can(8.2, 7.6, 2.6, 5.4, '#c9843c'); can(7.4, 7, 5.2, 5.6, '#8d93a8'); disc(k, 9.4, 11.4, 5.4, 5.2);
    k.rod([12, 13.4, 1.2], [14.2, 13.6, 0.4], 0.5, INK);
  } },
  claqueta: { w: 16, h: 26, draw: (k) => {
    const bar: Face = (u, v) => (Math.floor((u + v) / 2.4) % 2 ? INK : C.white);
    k.box(2.2, 3.4, 0, 1.6, 8, 1.2, OAK).box(12.2, 3.4, 0, 1.6, 8, 1.2, OAK).box(1, 6.4, 1.2, 14, 1.8, 13, INK, { s: art(14, 13, INK, (a) => { a.r(0, 0, 14, 0.4, METAL).r(0.8, 1.6, 12.4, 0.4, CREAM).r(0.8, 5.2, 12.4, 0.4, CREAM).r(0.8, 8.8, 12.4, 0.4, CREAM).r(5, 5.2, 0.4, 3.6, CREAM).r(9.2, 5.2, 0.4, 3.6, CREAM).r(1.4, 3, 7.4, 1, '#c9cfdc').text('7', 3, 5.9, CREAM, 0.4).text('2', 7.4, 5.9, CREAM, 0.4).text('4', 11.4, 5.9, CREAM, 0.4).r(1.4, 10.4, 5, 0.9, '#c9cfdc'); }) }).box(1, 6.2, 14.2, 14, 2.2, 2.4, C.white, { s: bar, e: () => INK });
    for (let i = 0; i < 6; i++) k.join(() => k.rod([1.8 + i * 2.1, 7.3, 17.8 + i * 1.05], [3.9 + i * 2.1, 7.3, 18.8 + i * 1.05], 1.15, i % 2 ? INK : C.white)); k.ball(1.9, 8.2, 16.8, 0.9, 0.9, 0.9, GOLD);
  } },
  estatuilla: { w: 16, h: 34, draw: (k) => {
    k.box(3, 3, 0, 10, 10, 1.6, INK).box(3.8, 3.8, 1.6, 8.4, 8.4, 10, '#7a2236', { s: art(8.4, 10, '#7a2236', (a) => a.p(1.4, 3, 5.6, 3.6, GOLD).r(2.2, 4.2, 4, 0.4, BRASS).r(2.2, 5.2, 4, 0.4, BRASS)) }).soft(3.2, 3.2, 11.6, 9.6, 9.6, 1.4, INK, 0.5);
    k.join(() => { k.cyl(8, 8, 13, 1.6, 2.8, BRASS, 0.8); for (const x of [-0.9, 0.9]) k.rod([8 + x, 8 - x, 14.4], [8 + x * 0.9, 8 - x * 0.9, 20], 0.95, GOLD, 1.2); k.cyl(8, 8, 19.4, 4.6, 1.5, GOLD, 1.4).ball(8, 8, 26.6, 1.6, 1.6, 1.8, GOLD); for (const s of [-1, 1]) k.rod([8 + s * 1.8, 8 - s * 1.8, 23.4], [8 + s * 2.2, 8 - s * 2.2, 27.4], 0.65, GOLD).rod([8 + s * 2.2, 8 - s * 2.2, 27.4], [8 + s * 0.7, 8 - s * 0.7, 30.2], 0.65, GOLD); });
    k.ball(8, 8, 31.4, 1.9, 1.9, 1.9, '#ffe28a');
  } },
  // Silla de director: tijera de madera y lona.
  asientoDirector: { w: 16, h: 24, draw: (k) => {
    for (const x of [2.6, 12.2]) k.box(x, 3, 0, 1.4, 1.4, 20.4, OAK).box(x, 11.6, 0, 1.4, 1.4, 10.6, OAK).box(x - 0.2, 3.4, 10.4, 1.8, 10, 1, dk(OAK, 1.1));
    k.rod([3.3, 12.2, 1], [12.9, 12.2, 6.4], 0.6, OAK).rod([12.9, 12.6, 1], [3.3, 12.6, 6.4], 0.6, OAK); k.soft(2.8, 3.6, 6.2, 10.6, 9, 1.2, INK, 0.5).box(2.4, 2.6, 13.6, 11.4, 1.4, 6, INK, { s: art(11.4, 6, INK, (a) => a.text('DIR', 5.8, 1.4, CREAM, 2 / 3)) });
  } },
} satisfies Record<string, Model>;
