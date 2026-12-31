import { C } from '../palette';
import { BEDDING } from '../camas';
import { type Cloth, type M, book, couch, couchBack, couchFront, glass, leaves, monitor, mug, plate, pot, table } from './indoor';
import { type Art, type Kit, type Model, art, dk, wood } from './kit';

/** Más muebles para las casas del barrio: living, comedor, dormitorio, cocina, baño y adornos. */
const TAU = Math.PI * 2, OAK = '#c98a55', PINE = '#e0b27c', WALNUT = '#8a5238', DARK = '#5e3a30', STEEL = '#aeb4c2', WHITE = '#eceef4', TILE = '#dfe8ee', WATER = '#8fd3ea';
const ROSE: Cloth = ['#e58aa8', '#a24a72'], GREY: Cloth = ['#8b90a6', '#555a72'], HONEY: Cloth = ['#e8b34e', '#a86f2a'], MINT: Cloth = ['#6fb9a6', '#37796c'];

/** Las capas de un asiento con respaldo: la persona queda entre el almohadón y lo de adelante. */
const seats = (name: string, w: number, c: Cloth, cushions: string[] = []): M => ({
  [name]: { w, h: 20, draw: (k) => couch(k, w, c, false, cushions) }, [`${name}Front`]: { w, h: 20, draw: (k) => couchFront(k, w, c) },
  [`${name}Up`]: { w, h: 20, draw: (k) => couch(k, w, c, true) }, [`${name}UpBack`]: { w, h: 20, draw: (k) => couchBack(k, w, c) },
});
/** Cama de una plaza. `print` pinta la colcha. */
const single = (c: string, print: (a: Art) => void): Model => ({ w: 16, d: 32, h: 20, draw: (k) => {
  const quilt = art(13.2, 18, c, print);
  k.legs(1.8, 1, 12.4, 29.6, 2.6, DARK, 1.8).box(1.4, 0.6, 2.2, 13.2, 30.4, 2.8, PINE, wood(PINE)).soft(0.9, 0.2, 2, 14.2, 2.2, 12.4, PINE, 0.8, wood(PINE, 4.4)).soft(1.1, 29.6, 2, 13.8, 1.8, 6.6, PINE, 0.7, wood(PINE, 4.4));
  k.soft(1.8, 2.4, 4.6, 12.4, 27.4, 3.6, '#f4efe6', 1.2).soft(2.6, 3, 7.6, 10.8, 6.6, 2.8, C.white, 1.3);
  k.soft(1.4, 11.8, 4.4, 13.2, 18, 4.8, c, 1.3, { t: (u, v) => (v < 3 ? '#f4efe6' : quilt(u, v)), s: (_u, v) => (v > 3.8 ? dk(c, 0.8) : null), e: (_u, v) => (v > 3.8 ? dk(c, 0.8) : null) });
} });
const picture = (w: number, h: number, frame: string, z: number, draw: (a: Art, w: number, h: number) => void): Model => ({ w: Math.ceil(w / 16) * 16, h: 46, draw: (k) => {
  const x = (Math.ceil(w / 16) * 16 - w) / 2, pic = art(w - 3, h - 3, '#fff', (a) => draw(a, w - 3, h - 3));
  k.box(x, 0, z, w, 1.6, h, frame, { s: (u, v) => (u > 1.5 && u < w - 1.5 && v > 1.5 && v < h - 1.5 ? pic(u - 1.5, v - 1.5) : null) });
} });
/** Un tirador, o dos, sobre un frente de cajones. */
const drawers = (a: Art, x: number, y: number, w: number, h: number, c: string, n = 1) => { for (let i = 0; i < n; i++) a.p(x, y + (i * h) / n, w, h / n - 0.9, c).o(x + w / 2, y + (i * h) / n + h / n / 2 - 0.4, 0.7, 0.7, C.gold); };
/** Gatito sentado, mirando hacia adelante. */
const cat = (k: Kit, x: number, y: number, z: number, c: string) => { const eye = '#2b2b3e';
  k.join(() => k.ball(x, y, z + 2.8, 2.9, 2.7, 3.2, c, (_u, _v, w) => (Math.abs((w * 2.4 + 9) % 1) < 0.24 ? dk(c, 0.8) : undefined)).rod([x - 2.4, y + 1.4, z + 0.8], [x - 3.6, y + 3, z + 3.6], 0.7, dk(c, 0.8), 0.7)).ball(x + 1.6, y + 1.6, z + 2.2, 1.2, 1.2, 2, '#fff0dc');
  k.join(() => k.ball(x + 0.8, y + 0.8, z + 7.4, 2.9, 2.9, 2.5, c).rod([x - 0.8, y + 2.4, z + 9], [x - 1.2, y + 2.8, z + 11.6], 1.1, c, 0.2).rod([x + 2.4, y - 0.8, z + 9], [x + 2.8, y - 1.2, z + 11.6], 1.1, c, 0.2)).ball(x + 2.7, y + 2.7, z + 6.6, 0.9, 0.9, 0.8, '#fff0dc').ball(x + 3.3, y + 3.3, z + 7, 0.4, 0.4, 0.35, '#d9607a').ball(x + 1.8, y + 3.4, z + 8, 0.45, 0.45, 0.6, eye).ball(x + 3.4, y + 1.8, z + 8, 0.45, 0.45, 0.6, eye); };

/** Pared del baño recortada casi al ras, para ver lo que hay del otro lado: azulejos adentro, revoque afuera y el corte de madera. Son dos tramos, por quien pasa entre uno y otro, que se ven como uno solo. */
const partition = (long: number, side: boolean): Model => {
  const thin = 4, deep = 40, tiled = (u: number) => (u >= long - thin ? null : u % 4 < 0.34 ? '#8db6c8' : Math.floor(u / 4) % 2 ? '#cfe6ef' : '#e6f2f6');
  const wall = (k: Kit, x: number, y: number, w: number, d: number, s?: (u: number) => string | null) => { k.box(x, y, 0, w, d, 3.4, '#efe6d6', { s }).box(x, y, 3.4, w, d, 1.2, OAK, wood(OAK)); };
  return side ? { w: thin, d: deep, h: 6, draw: (k) => { k.beside(() => wall(k, thin - long, -thin, long, thin)); wall(k, 0, 0, thin, deep); } } : { w: long, d: thin, h: 6, draw: (k) => { wall(k, 0, 0, long, thin, tiled); k.beside(() => wall(k, long - thin, thin, thin, deep)); } };
};

export const HOGAR: M = {
  tabique2: partition(36, false), tabique3: partition(52, false), tabiqueLado: partition(52, true),

  /* Asientos */
  ...seats('sofaRosa', 48, ROSE, ['#fbe3ea', C.gold]), ...seats('sofaGris', 48, GREY, [C.gold, '#6fb9a6']),
  ...seats('sillonMiel', 16, HONEY), ...seats('sillonMenta', 16, MINT),

  /* Mesas */
  mesaRedonda: { w: 16, h: 26, draw: (k) => { k.cyl(8, 8, 0, 1.4, 4.4, DARK, 0.8).cyl(8, 8, 1.2, 9, 1.3, WALNUT).cyl(8, 8, 10, 1.6, 7.4, OAK, 1, (_a, _z, top, q) => (top && q > 0.84 && q < 0.9 ? dk(OAK, 0.84) : null)); k.cyl(8, 7, 11.6, 4, 1.5, '#4778b8', 0.8); for (const [x, y, c] of [[6, 6.4, C.coral], [9.6, 8, C.gold], [8.4, 5, C.pink]] as const) k.rod([8, 7, 15], [x, y, 19], 0.35, C.leaf).ball(x, y, 19.8, 1.6, 1.6, 1.5, c); mug(k, 11.4, 11, 11.6, C.white); } },
  mesaGrande: { w: 48, d: 32, h: 22, draw: (k) => {
    table(k, 48, 32, 13, OAK); k.box(5, 12, 13, 38, 8, 0.3, '#f6ecd6', { t: (u, v) => (v < 0.8 || v > 7.2 || u < 0.8 || u > 37.2 ? '#c4554f' : null) });
    for (const [x, y, c] of [[9, 6, C.leaf], [24, 6, C.coral], [39, 6, C.gold], [9, 26, C.gold], [24, 26, C.leaf], [39, 26, C.coral]] as const) plate(k, x, y, 13, c);
    k.cyl(24, 16, 13.3, 2, 4, '#4778b8', 1.3); for (const [x, y, c] of [[22.4, 15, C.red], [25.6, 15.4, C.gold], [24, 17.8, C.leaf]] as const) k.ball(x, y, 16.2, 1.8, 1.8, 1.7, c);
    for (const x of [13, 35]) k.cyl(x, 16, 13.3, 1, 1.6, C.gold).cyl(x, 16, 14.3, 4.4, 0.7, C.cream).ball(x, 16, 19.4, 0.5, 0.5, 0.9, '!#ffd76a'); glass(k, 16, 24, 13, C.wine); glass(k, 32, 7, 13, C.wine);
  } },
  escritorio: { w: 32, h: 34, draw: (k) => {
    k.legs(1.6, 2, 14, 11, 11, DARK, 1.6).box(19.6, 1.8, 0, 11, 11.4, 11, PINE, { ...wood(PINE), s: art(11, 11, PINE, (a) => drawers(a, 1, 0.8, 9, 10, dk(PINE, 1.06), 3)) }).soft(0.4, 1, 11, 31.2, 13.4, 1.8, PINE, 0.5, wood(PINE));
    monitor(k, 6, 3, 12.8, 14, 10, 'text'); k.soft(7, 9, 12.8, 11, 3.6, 0.8, '#dfe1ea', 0.4, { t: (u, v) => (u % 1.34 < 0.4 || v % 1.1 < 0.34 ? '#b2b5c6' : null) });
    book(k, 23, 8, 12.8, C.coral, 6, 4.4); book(k, 23.4, 8.2, 14.1, C.sky, 5, 4); k.cyl(27, 4.4, 12.8, 0.9, 2, '#37917a').rod([27, 4.4, 13.6], [25, 4.4, 20], 0.5, '#37917a').rod([25, 4.4, 20], [27, 6.4, 24], 0.5, '#37917a').cyl(27.4, 7, 21.4, 3, 2.4, '#37917a', 0.5);
  } },
  escritorioGamer: { w: 32, h: 36, frames: 2, draw: (k, f) => {
    const neon = ['!#ff5fb0', '!#5fd8ff'], black = '#2b2b3e';
    for (const x of [1.6, 27.6]) k.box(x, 2.4, 0, 2.8, 10.8, 11, black, { s: (_u, v) => (v > 3 && v < 9 ? neon[f] : null), e: (u, v) => (v > 9.4 ? null : u > 4.6 && u < 5.6 ? neon[1 - f] : null) });
    k.soft(0.4, 1, 11, 31.2, 13.4, 1.6, '#3a3a4f', 0.5, { s: (_u, v) => (v > 0.6 && v < 1.1 ? neon[f] : null) }); monitor(k, 2.4, 3, 12.6, 14, 10, 'ui', false, f); monitor(k, 17, 3, 12.6, 9.4, 10, 'code', false, f);
    k.soft(5, 9.4, 12.6, 12, 3.8, 0.9, '#1f2036', 0.4, { t: (u, v) => (u > 0.6 && u < 11.4 && v > 0.5 && v < 3.3 && u % 1.34 > 0.4 && v % 1 > 0.34 ? ['!#ff8a7a', '!#ffd76a', '!#a9ec7c', '!#7fd0ff', '!#c9a4ff'][(Math.floor(u / 2.4) + f) % 5] : null) });
    k.ball(20, 11.4, 13.2, 1, 1.5, 0.9, C.white).box(27, 3, 12.6, 4, 9, 12, '#23243a', { s: art(4, 12, '#23243a', (a) => { for (const y of [3, 7, 10.4]) a.o(2, y, 1.4, 1.4, neon[f]).o(2, y, 0.7, 0.7, '#23243a'); }), e: (u, v) => (u > 1.4 && u < 7.6 && v > 1.6 && v < 10 ? (Math.floor(v) % 3 ? '#3f4566' : neon[1 - f]) : null) });
  } },

  /* Dormitorio */
  camaEstrellas: single(BEDDING.camaEstrellas.c, (a) => { for (let i = 0; i < 9; i++) { const x = 1.2 + ((i * 5.3) % 10.4), y = 4 + i * 1.5; a.r(x, y + 0.5, 1.5, 0.5, '#ffe08a').r(x + 0.5, y, 0.5, 1.5, '#ffe08a'); } a.o(8.8, 10.4, 2.2, 2.2, '#fff3c4').o(9.8, 9.7, 1.8, 1.8, '#3f4f94'); }),
  camaFlores: single(BEDDING.camaFlores.c, (a) => { for (let i = 0; i < 6; i++) { const x = 2.4 + ((i * 4.7) % 8.8), y = 5 + i * 2.2; for (const [u, v] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) a.o(x + u, y + v, 0.8, 0.8, '#fff4f0'); a.o(x, y, 0.7, 0.7, C.gold); } }),
  tocador: { w: 32, h: 42, draw: (k) => {
    k.legs(2, 2.6, 28, 10, 5, '#d8c2c8', 1.8).box(1.4, 2, 4.6, 29.2, 11, 8, '#f3e6ea', { s: art(29.2, 8, '#f3e6ea', (a) => { for (const x of [1, 10.2, 19.4]) drawers(a, x, 1, 8.6, 6.8, '#fff6f8'); }) }).soft(0.8, 1.4, 12.6, 30.4, 12.4, 1.4, '#e9d3da', 0.5);
    k.box(8, 2, 14, 16, 1.6, 21, C.gold, { s: art(16, 21, C.gold, (a) => a.r(1.4, 1.4, 13.2, 18.2, '#a9dcea').line(3, 12, 9, 3, '#eefaff', 0.9).line(3, 15, 6.4, 9.8, '#eefaff', 0.5).r(1.4, 14.6, 13.2, 5, '#8fc4da')) }).soft(12, 1.8, 34.4, 8, 2, 2.4, C.gold, 0.9);
    k.cyl(4.6, 7, 14, 3.4, 1.2, '#e58aa8').cyl(4.6, 7, 17.4, 1.6, 0.6, C.gold).cyl(7.6, 10, 14, 1.6, 1.5, C.lilac).box(24.4, 7.6, 14, 5, 4, 2.6, '#6a4a9c', { t: (u, v) => (Math.hypot(u - 2.5, v - 2) < 0.8 ? C.gold : null) }).rod([14, 11, 14.4], [18, 10, 14.4], 0.5, C.coral);
  } },
  perchero: { w: 16, h: 42, draw: (k) => {
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.8; k.rod([8, 8, 4], [8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5, 0.6], 0.8, WALNUT); } k.cyl(8, 8, 2, 34, 0.9, WALNUT).ball(8, 8, 37, 1.5, 1.5, 1.5, OAK);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.2; k.rod([8, 8, 30], [8 + Math.cos(a) * 4.4, 8 + Math.sin(a) * 4.4, 34], 0.6, WALNUT); }
    // Un abrigo abierto, con cuello, mangas y botones; una bufanda a rayas del otro lado y el sombrero arriba.
    const coat = '#c4554f', scarf = (_u: number, v: number) => (v > 12.4 ? (_u % 0.9 < 0.4 ? '#fbe28a' : '#e8b34e') : v % 3.2 < 1.2 ? '#fff4e0' : null);
    k.join(() => k.cyl(9.4, 9.4, 12.6, 15.4, 3.5, coat, 0.68, (a, z) => (Math.abs(a) < 0.07 ? dk(coat, 0.6) : Math.abs(a - 0.3) < 0.09 && z % 4.4 > 1.6 && z % 4.4 < 2.5 && z < 13 ? C.gold : z < 0.8 ? dk(coat, 0.72) : null)).ball(9.4, 9.4, 28, 2.6, 2.6, 1.6, coat)).rod([12, 7.6, 27.4], [12.9, 7, 18.4], 1.2, dk(coat, 0.94), 0.9).rod([7.6, 12, 27.4], [7, 12.9, 18.4], 1.2, dk(coat, 0.94), 0.9).ball(12.9, 7, 17.8, 0.9, 0.9, 0.7, dk(coat, 0.7)).ball(7, 12.9, 17.8, 0.9, 0.9, 0.7, dk(coat, 0.7));
    k.join(() => k.rod([8.4, 11.4, 29], [11.4, 8.4, 29], 0.9, dk(coat, 0.72))).box(3.6, 8.6, 17, 1.2, 3, 14.4, '#4a9a72', { s: scarf, e: scarf, n: scarf }); k.cyl(8, 8, 38, 0.8, 4.4, '#4778b8').cyl(8, 8, 38.8, 2.8, 2.6, '#4778b8', 0.86, (_a, z) => (z < 0.9 ? C.gold : null));
  } },
  comoda: { w: 32, h: 34, draw: (k) => {
    k.legs(1.4, 1.4, 29, 11, 2.4, DARK).box(1, 1.2, 2.4, 30, 11.6, 16, PINE, { ...wood(PINE), s: art(30, 16, PINE, (a) => { for (let y = 0; y < 3; y++) for (const x of [1, 15.4]) drawers(a, x, 0.9 + y * 5, 13.6, 4.9, y % 2 ? '#a9cfc6' : dk(PINE, 1.08)); }) }).soft(0.4, 0.6, 18.4, 31.2, 12.8, 1.4, OAK, 0.5, wood(OAK));
    k.box(4, 3.4, 19.8, 9, 6, 2.6, '#8a62b8', { t: (u, v) => (u > 0.8 && u < 8.2 && v > 0.8 && v < 5.2 ? '#a27bd0' : null), s: (u, v) => (Math.hypot(u - 4.5, v - 1.2) < 0.7 ? C.gold : null) }).cyl(27, 5, 19.8, 3.4, 1.5, '#4778b8', 1.1); leaves(k, 27, 5, 23.2, 6, 3.4, '#4a9a5c', 1); k.box(15, 4.6, 19.8, 5.4, 0.9, 6.4, C.gold, { s: (u, v) => (u > 0.8 && u < 4.6 && v > 0.8 && v < 5.6 ? (v > 3.6 ? '#6cba5e' : '#a9dcf2') : null) });
  } },

  /* Cocina */
  isla: { w: 32, h: 24, draw: (k) => {
    k.box(1.6, 2.6, 0, 28.8, 10.8, 1.4, '#4b4d63').box(1, 2, 1.4, 30, 12, 11, '#4f7f8c', { s: art(30, 11, '#4f7f8c', (a) => { for (const x of [1, 10.4, 19.8]) drawers(a, x, 1, 9, 9.8, '#5f94a2'); }) }).soft(-0.2, 1, 12.4, 32.4, 14, 1.7, '#efe3cf', 0.5, wood('#efe3cf'));
    k.soft(4, 5, 14.1, 9, 6, 0.9, OAK, 0.4).ball(7, 8, 15.8, 1.6, 1.6, 1.2, C.red).cyl(10.4, 8.6, 15, 0.7, 1.2, C.red).cyl(21, 7.6, 14.1, 2.2, 3.4, C.white, 1.3); for (const [x, y, c] of [[19.6, 7, C.amber], [22.4, 7, C.leaf], [21, 9.2, C.red], [21, 6, C.gold]] as const) k.ball(x, y, 17, 1.6, 1.6, 1.5, c); k.cyl(28, 5.6, 14.1, 4, 1.5, '#c4554f', 1.1).rod([28, 5.6, 18], [27, 5, 22], 0.4, OAK).rod([28, 5.6, 18], [29, 6, 21.4], 0.4, STEEL);
  } },
  alacena: { w: 32, h: 42, draw: (k) => {
    const low = art(30, 13, PINE, (a) => { for (const x of [1, 15.4]) a.p(x, 1, 13.6, 11, dk(PINE, 1.06)).o(x === 1 ? 13 : 17, 6.4, 0.7, 0.7, C.gold); });
    const top = art(30, 22, '#8a5a3c', (a) => { for (const y of [0.8, 7.8, 14.8]) { a.r(1.4, y, 27.2, 6, '#5e3a30').r(1.4, y + 6, 27.2, 0.8, PINE); for (let i = 0; i < 5; i++) { const x = 4.2 + i * 5.4, c = ['#eef3ee', '#8fd3ea', C.coral, C.gold, '#eef3ee'][(i + Math.floor(y)) % 5]; if (y < 5) a.o(x, y + 3.6, 2, 2.2, c).o(x, y + 3.6, 1.1, 1.3, dk(c, 0.84)); else if (y < 10) a.r(x - 1.4, y + 2.6, 2.8, 3.4, c).r(x + 1.4, y + 3.4, 0.8, 1.6, c); else a.r(x - 1.5, y + 1.8, 3, 4.2, c).r(x - 1.1, y + 0.8, 2.2, 1, WALNUT); } } });
    k.legs(1.4, 1.4, 29, 11, 2, DARK).box(1, 1.4, 2, 30, 12, 13, PINE, { ...wood(PINE), s: low }).soft(0.4, 0.8, 15, 31.2, 13.4, 1.4, dk(PINE, 1.05), 0.5, wood(PINE)).box(1, 1, 16.4, 30, 7, 22, PINE, { ...wood(PINE), s: top }).soft(0.2, 0.4, 38.4, 31.6, 8.4, 1.6, dk(PINE, 1.05), 0.6);
  } },
  lavadora: { w: 16, h: 24, draw: (k) => { k.box(1.4, 2, 0, 13.2, 11, 1, '#4b4d63').soft(0.8, 1.4, 1, 14.4, 12.4, 16, WHITE, 1, { s: art(14.4, 16, null, (a) => a.r(0.6, 0.8, 13.2, 3, '#c3c7d4').r(1.4, 1.4, 4, 1.6, '#4b4d63').r(1.9, 1.9, 1.6, 0.6, '!#a9ec7c').o(11.6, 2.3, 1, 1, '#7f869a').o(7.2, 9.6, 4.8, 4.8, '#8a90a8').o(7.2, 9.6, 3.7, 3.7, '#4f9fd6').o(6, 10.6, 1.7, 1.4, C.coral).o(8.8, 9.4, 1.4, 1.2, C.gold).o(5.8, 8, 0.9, 0.7, '#dff5ff')) }); k.soft(3, 3.6, 17, 9, 7, 2.2, '#8fd3ea', 0.9).soft(3.6, 4, 19.2, 8, 6, 2, '#fbe28a', 0.9); } },
  microondas: { w: 16, h: 26, draw: (k) => { k.legs(1.6, 2, 12.8, 11, 2, DARK).box(1.2, 1.8, 2, 13.6, 11.4, 9, '#d9e2dc', { s: art(13.6, 9, '#d9e2dc', (a) => a.p(1, 1, 5.4, 7, '#eef3ee').p(7.2, 1, 5.4, 7, '#eef3ee').o(5.4, 4.4, 0.5, 0.5, '#8a90a8').o(8.2, 4.4, 0.5, 0.5, '#8a90a8')) }).soft(0.6, 1.2, 11, 14.8, 12.8, 1.3, '#6d6470', 0.4); k.soft(1.8, 3, 12.4, 12.4, 8, 7.6, WHITE, 0.7, { s: art(12.4, 7.6, null, (a) => a.r(0.9, 1, 7.4, 5.4, '#2b2b3e').r(1.7, 1.8, 5.8, 3.8, '!#e8a84a').o(4.6, 4.6, 1.7, 0.9, '!#fff3c4').r(9.2, 1.1, 2.3, 1.2, '!#a9ec7c').o(9.8, 3.6, 0.4, 0.4, '#7f869a').o(11, 3.6, 0.4, 0.4, '#7f869a').o(9.8, 4.8, 0.4, 0.4, '#7f869a').o(11, 4.8, 0.4, 0.4, '#7f869a')) }); mug(k, 6, 6.4, 20, C.coral); mug(k, 10, 7.4, 20, C.sky); } },

  /* Baño */
  banera: { w: 32, h: 26, draw: (k) => {
    for (const [x, y] of [[4, 3.4], [26, 3.4], [4, 12], [26, 12]]) k.ball(x, y, 1.2, 1.4, 1.4, 1.4, C.gold);
    k.soft(0.8, 1.2, 1.6, 30.4, 13.4, 10.4, WHITE, 3, { t: (u, v) => (u > 2.4 && u < 28 && v > 2.4 && v < 11 ? WATER : null) });
    for (const [x, y, r] of [[6, 5, 2.2], [9, 8, 2.6], [12.4, 5.4, 2], [15, 8.6, 1.8], [6, 9.6, 1.8], [18.4, 6, 1.4]] as const) k.ball(x, y, 12, r, r, r * 0.8, '#f7fbff'); k.ball(22, 8, 13, 1.7, 1.5, 1.2, C.gold).ball(23, 8.6, 14.6, 1, 1, 1, C.gold).ball(24, 9.2, 14.4, 0.5, 0.5, 0.3, C.coral);
    k.rod([28.6, 3, 11], [28.6, 3, 17], 0.7, STEEL).rod([28.6, 3, 17], [25.6, 4.6, 16.4], 0.7, STEEL).ball(28.6, 5.4, 12.6, 0.8, 0.8, 0.8, '#d9504f').ball(28.6, 7.4, 12.6, 0.8, 0.8, 0.8, '#4f86c8');
  } },
  inodoro: { w: 16, h: 26, draw: (k) => { k.cyl(8, 9.4, 0, 6, 3.2, WHITE, 1.15).soft(3.4, 1, 6, 9.2, 4, 12, WHITE, 0.9).soft(3, 0.8, 18, 10, 4.6, 1.4, dk(WHITE, 1.02), 0.5).soft(3.4, 4.4, 5.4, 9.2, 10, 3, WHITE, 1.4).soft(3.2, 4.8, 8.4, 9.6, 10, 1.3, TILE, 0.6, { t: (u, v) => (Math.hypot((u - 4.8) / 3.2, (v - 5.4) / 3.4) < 1 ? '#b9cbd6' : null) }).rod([11, 5.2, 16], [12.4, 5.2, 15.6], 0.5, STEEL).cyl(6, 3, 19.4, 2.2, 1.3, C.white, 1, (_a, _z, top, q) => (top && q < 0.4 ? OAK : null)); } },
  lavabo: { w: 16, h: 44, draw: (k) => {
    k.box(1.6, 2, 0, 12.8, 10.6, 11, '#8fb8b0', { s: art(12.8, 11, '#8fb8b0', (a) => a.p(1, 1, 5, 9, '#a4cac2').p(6.8, 1, 5, 9, '#a4cac2').o(5, 5.4, 0.6, 0.6, C.gold).o(7.8, 5.4, 0.6, 0.6, C.gold)) }).soft(0.6, 1.2, 11, 14.8, 12.6, 2.4, WHITE, 0.8, { t: (u, v) => { const q = Math.hypot((u - 7.4) / 4.8, (v - 7.4) / 3.6); return q < 0.2 ? '#7f869a' : q < 1 ? WATER : null; } });
    k.rod([8, 3, 13], [8, 3, 17], 0.6, STEEL).rod([8, 3, 17], [8, 6, 16.4], 0.6, STEEL).cyl(13, 4, 13.4, 3, 0.9, C.pink).cyl(3, 4, 13.4, 2.6, 1, C.sky).rod([3, 4, 15], [3.6, 4.4, 18.6], 0.3, C.coral);
    k.box(3, 0.5, 13, 10, 1, 7.4, '#8fb8b0').box(2, 0.4, 20, 12, 1.2, 17, '#a4cac2', { s: art(12, 17, '#a4cac2', (a) => a.r(1.1, 1.1, 9.8, 14.8, '#a9dcea').line(2.4, 9, 7, 2.4, '#eefaff', 0.9).line(2.6, 12, 5, 8.4, '#eefaff', 0.5)) });
  } },

  /* Luces */
  lamparaLava: { w: 16, h: 34, frames: 4, draw: (k, f) => {
    k.legs(2.6, 2.6, 10.8, 10.8, 8, WALNUT, 1.5).cyl(8, 8, 8, 1.4, 6.6, OAK); k.cyl(8, 8, 9.4, 4, 3, STEEL, 0.72);
    k.cyl(8, 8, 13.4, 12.6, 2.4, '#7a3fa8', 0.62, (a, z, top) => { if (top) return null; const blob = (h: number, r: number, s: number) => Math.hypot((a - s) * 2.2, z - h) < r; return blob(2 + f, 1.9, 0.1) || blob(8 - f, 1.5, -0.3) || blob(5.4 + ((f + 2) % 4), 1.1, 0.4) || z < 1.6 ? '!#ff8fd0' : '!#8a4fd0'; }).cyl(8, 8, 26, 2.6, 1.6, STEEL, 0.6);
  } },
  lamparaPapel: { w: 16, h: 34, draw: (k) => { for (const [x, y] of [[3, 3], [13, 3], [3, 13], [13, 13]]) k.box(x - 0.7, y - 0.7, 0, 1.4, 1.4, 29, DARK); const pane = (u: number, v: number) => (u < 0.5 || u > 9.1 || v % 7.6 < 0.7 || Math.abs(u - 4.8) < 0.3 ? DARK : v > 14 ? '!#ffdc8f' : '!#ffedbf'); k.box(3.2, 3.2, 4, 9.6, 9.6, 23, '#ffedbf', { s: pane, e: pane, n: pane, t: () => DARK }).soft(1.6, 1.6, 28, 12.8, 12.8, 1.4, DARK, 0.4); } },

  /* Adornos */
  piano: { w: 32, h: 36, draw: (k) => {
    const c = '#4a2f3a', keys = art(28, 4.4, C.white, (a) => { for (let i = 0; i < 20; i++) { a.r(i * 1.4, 0, 0.34, 4.4, '#a9adbf'); if (i % 7 !== 2 && i % 7 !== 6) a.r(i * 1.4 + 1, 0, 0.8, 2.6, '#23243a'); } });
    k.box(1, 1, 0, 30, 6.4, 27, c, { s: art(30, 27, c, (a) => a.p(1.4, 1.4, 27.2, 9.4, dk(c, 1.14)).p(1.4, 17, 27.2, 8.6, dk(c, 1.14)).r(14, 24, 0.8, 1.4, C.gold).r(16, 24, 0.8, 1.4, C.gold)) }).soft(0.4, 0.6, 27, 31.2, 7.4, 1.4, dk(c, 1.12), 0.5);
    for (const x of [1.4, 28.6]) k.box(x, 7, 0, 2, 5.4, 12, dk(c, 0.9)); k.box(1, 7, 12, 30, 6, 2.4, c, { t: (u, v) => (u > 1 && u < 29 && v > 0.8 && v < 5.2 ? keys(u - 1, v - 0.8) : null) });
    k.box(11, 6.8, 18, 10, 0.5, 7, C.white, { s: (u, v) => (v % 1.8 < 0.34 && u > 0.8 && u < 9.2 ? '#8e93ab' : (Math.floor(u * 1.1) * 7 + Math.floor(v / 1.8)) % 5 === 0 && v % 1.8 > 0.7 && u > 1 && u < 9 ? '#23243a' : null) }); k.cyl(5, 4, 28.4, 4, 1.4, C.coral, 1.1); leaves(k, 5, 4, 31.6, 5, 3, C.leaf, 1); k.cyl(26, 4, 28.4, 1, 1.8, C.gold).cyl(26, 4, 29.4, 4, 0.7, C.cream);
  } },
  guitarra: { w: 16, h: 38, draw: (k) => {
    k.rod([4, 11, 0.6], [8, 7, 13], 0.6, DARK).rod([12, 11, 0.6], [8, 7, 13], 0.6, DARK).rod([8, 3, 0.6], [8, 7, 13], 0.6, DARK).box(4.4, 9.6, 2.6, 7.2, 3, 0.9, DARK);
    const g = art(12, 32, null, (a) => { a.o(6, 26.4, 5.2, 4.8, '#c4752f').o(6, 26.4, 4.4, 4, '#e59a45').o(6, 18.8, 4, 3.6, '#c4752f').o(6, 18.8, 3.2, 2.9, '#e59a45').r(3.4, 20, 5.2, 4, '#e59a45').o(6, 22, 1.9, 1.9, '#5e3a30').r(4.2, 27.2, 3.6, 1, DARK).r(5.1, 4, 1.8, 15.4, DARK).r(4.3, 0.4, 3.4, 4, WALNUT); for (const y of [1.2, 2.8]) a.r(3.5, y, 0.8, 0.7, C.gold).r(7.7, y, 0.8, 0.7, C.gold); for (const x of [5.4, 6, 6.5]) a.r(x, 4, 0.2, 23.6, '#f6ecd6'); for (let i = 0; i < 6; i++) a.r(5.1, 6 + i * 2, 1.8, 0.25, C.gold); });
    k.box(2, 8.6, 3.4, 12, 2, 32, '#c4752f', { s: (u, v) => g(u, v) ?? '', n: (u, v) => g(u, v) && '#a85f28' || '', t: () => '', e: () => '' });
  } },
  cactus: { w: 16, h: 34, draw: (k) => { const c = '#4f9f68', ribs = (a: number) => (Math.abs(((a + 9) % 0.7) - 0.35) < 0.07 ? dk(c, 0.78) : null); pot(k, 8, 8, 4.6, 8, '#e8b34e'); k.join(() => k.cyl(8, 8, 7, 17, 2.9, c, 0.94, ribs).ball(8, 8, 24, 2.8, 2.8, 2.6, c)); k.join(() => k.rod([8, 8, 13], [13, 5, 14], 1.7, c).rod([13, 5, 14], [13, 5, 20], 1.7, c)).join(() => k.rod([8, 8, 16], [3.4, 11, 17], 1.5, c).rod([3.4, 11, 17], [3.4, 11, 22], 1.5, c)); k.ball(8, 8, 27, 1.5, 1.5, 1.2, C.pink).ball(13, 5, 22, 1, 1, 0.9, C.coral); } },
  palmera: { w: 16, h: 42, draw: (k) => { pot(k, 8, 8, 4.8, 9, '#4778b8'); k.rod([8, 8, 8], [8.6, 7.4, 26], 1.1, WALNUT, 0.7); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3, l = 6.6 - (i % 2) * 1.2, c = i % 2 ? '#5fb56a' : '#3d9160'; k.join(() => k.rod([8.6, 7.4, 26], [8.6 + Math.cos(a) * l * 0.6, 7.4 + Math.sin(a) * l * 0.6, 31 + (i % 2) * 3], 0.9, c, 1.7).rod([8.6 + Math.cos(a) * l * 0.6, 7.4 + Math.sin(a) * l * 0.6, 31 + (i % 2) * 3], [8.6 + Math.cos(a) * l, 7.4 + Math.sin(a) * l, 24 + (i % 2) * 4], 1.4, c, 0.1)); } } },
  rascador: { w: 16, h: 44, draw: (k) => {
    const rope = (_a: number, z: number) => (z % 1.6 < 0.5 ? '#c9a878' : null), c = '#b7a3d0'; k.soft(0.8, 0.8, 0, 14.4, 14.4, 2.2, c, 0.9).cyl(4.4, 4.6, 2.2, 26, 1.6, '#e8cfa0', 1, rope).cyl(11.6, 11, 2.2, 11, 1.6, '#e8cfa0', 1, rope);
    k.soft(6.4, 6, 13, 9.2, 9.4, 2, c, 0.8).soft(0.6, 0.8, 27.6, 10.6, 10.4, 2.2, c, 0.8); cat(k, 5.6, 5.4, 29.8, '#e98a4e'); k.rod([13.4, 14.4, 13], [13.6, 14.6, 8], 0.25, WALNUT).ball(13.6, 14.6, 7, 1.2, 1.2, 1.2, C.coral);
  } },
  camaPerro: { w: 16, h: 20, draw: (k) => { k.join(() => k.cyl(8, 8, 0, 4, 7.4, '#c4554f', 0.95, (_a, _z, top, q) => (top && q < 0.72 ? '#f6dcb8' : null))); // Perro echado, con la cabeza en alto.
    const c = '#e0a866', eye = '#2b2b3e'; k.join(() => k.ball(6.4, 6.4, 5.2, 4.2, 3.8, 3.2, c, (x, y, z) => (z > 0.1 && Math.hypot(x + 0.4, y - 0.2) < 0.5 ? '#c4824a' : undefined)).rod([3.4, 7.6, 5], [4.6, 11, 4.6], 0.9, c, 0.6)).rod([7.4, 11, 4], [9, 13, 3.8], 1.1, '#f6e2c0').rod([11, 7.4, 4], [13, 9, 3.8], 1.1, '#f6e2c0'); k.join(() => k.ball(8.8, 8.8, 10, 3, 3, 2.8, c)).ball(10.9, 10.9, 9, 1.5, 1.5, 1.2, '#f6e2c0').ball(12, 12, 9.6, 0.6, 0.6, 0.5, eye).ball(9.4, 11.4, 10.8, 0.5, 0.5, 0.6, eye).ball(11.4, 9.4, 10.8, 0.5, 0.5, 0.6, eye).soft(6, 10.2, 7.6, 1.5, 1.7, 4.4, WALNUT, 0.7).soft(10.2, 6, 7.6, 1.7, 1.5, 4.4, WALNUT, 0.7).rod([7.2, 10.4, 7], [10.4, 7.2, 7], 0.5, '#d9504f'); } },
  oso: { w: 16, h: 28, draw: (k) => { const c = '#c08a5a', l = '#ecd0a4'; k.join(() => k.ball(8, 7.6, 7, 5, 4.6, 6.4, c)).join(() => k.ball(4.2, 11.6, 2.6, 2.3, 3, 2.5, c)).join(() => k.ball(11.8, 11.6, 2.6, 2.3, 3, 2.5, c)).ball(4.2, 14.2, 2.8, 1.4, 0.7, 1.5, l).ball(11.8, 14.2, 2.8, 1.4, 0.7, 1.5, l).ball(3, 8.8, 9, 1.9, 2.3, 3.4, c).ball(13, 8.8, 9, 1.9, 2.3, 3.4, c); k.join(() => k.ball(8, 7.8, 17.4, 4.6, 4.2, 4.2, c).ball(4.4, 7, 21.4, 1.6, 1.2, 1.6, c).ball(11.6, 7, 21.4, 1.6, 1.2, 1.6, c)).ball(8, 11.2, 16.2, 2, 1.3, 1.5, l).ball(8, 12.4, 16.9, 0.7, 0.5, 0.5, '#2b2b3e').ball(6, 11.2, 18.6, 0.5, 0.5, 0.6, '#2b2b3e').ball(10, 11.2, 18.6, 0.5, 0.5, 0.6, '#2b2b3e').soft(5.4, 10.6, 11.4, 2.4, 1.6, 2.2, C.coral, 0.7).soft(8.2, 10.6, 11.4, 2.4, 1.6, 2.2, C.coral, 0.7); } },
  globos: { w: 16, h: 44, draw: (k) => { k.soft(6, 6, 0, 4, 4, 3, C.gold, 0.8); for (const [x, y, z, c] of [[4, 6, 27, '#d9504f'], [11.4, 4.4, 30, '#4f9fd6'], [7, 11.6, 32, '#f5bf45'], [12, 10.4, 25.4, '#5fae5c'], [7.6, 7, 37, '#ee8fb0']] as const) k.rod([8, 8, 3], [x, y, z - 4], 0.2, '#fff4e0').ball(x, y, z, 3.4, 3.4, 4, c, (u, v, w) => (u - v < -0.1 && u - v > -0.75 && w > 0.3 && w < 0.68 ? dk(c, 1.4) : undefined)).ball(x, y, z - 4, 0.6, 0.6, 0.5, dk(c, 0.8)); } },
  pecera: { w: 16, h: 26, frames: 2, draw: (k, f) => { k.legs(2.4, 2.4, 11.2, 11.2, 9, WALNUT, 1.6).soft(1.4, 1.4, 9, 13.2, 13.2, 1.6, OAK, 0.5, wood(OAK)); k.ball(8, 8, 16, 5.6, 5.6, 5.2, '#7cc8e6', (x, y, z) => { const u = (x - y) * 0.707, a = u - (f ? 0.18 : -0.12), b = z - 0.02; return z > 0.72 ? '#dff5ff' : z > 0.6 ? '#bfe9f7' : z < -0.55 ? C.sand : Math.hypot(a / 0.3, b / 0.17) < 1 || (a > 0.24 && a < 0.46 && Math.abs(b) < (a - 0.2) * 0.8) ? '!#ff8a3c' : Math.abs(u + 0.55 + Math.sin(z * 9) * 0.05) < 0.06 && z < 0.2 ? '#3f9a5c' : u < -0.5 && z > 0.25 ? '#c4eefb' : undefined; }); } },

  /* Para la pared */
  cuadroGato: picture(13, 14, C.gold, 17, (a, w, h) => { a.r(0, 0, w, h, '#a4cac2').o(5, h, 3.8, 4.6, '#4b4d63').o(5, 5.4, 2.9, 2.6, '#4b4d63'); for (const x of [2.4, 6]) for (let i = 0; i < 4; i++) a.r(x + i * 0.22, 3.6 - i * 0.55, 1.7 - i * 0.44, 0.6, '#4b4d63'); a.o(3.9, 5.2, 0.6, 0.7, C.gold).o(6.1, 5.2, 0.6, 0.7, C.gold).r(4.7, 6.3, 0.6, 0.4, C.pink); }),
  cuadroMontana: picture(28, 16, WALNUT, 17, (a, w, h) => { a.r(0, 0, w, h, '#bfe3ef').o(20, 3.4, 1.7, 1.7, '#fff3c4'); const peak = (x: number, t: number, s: number, c: string) => { for (let y = t; y < h; y += 0.33) { const q = (y - t) * s; a.r(x - q, y, q * 2, 0.4, y - t < 2.2 ? '#f7fbff' : c); } }; peak(8, 1.6, 0.9, '#6f86a8'); peak(17, 3.6, 1, '#5a7094'); a.r(0, h - 3, w, 3, '#4f9f68').r(0, h - 1.4, w, 1.4, '#3f8f8a'); for (const x of [3, 5.4, 21, 23]) for (let i = 0; i < 4; i++) a.r(x - i * 0.3, h - 5 + i * 0.7, 0.4 + i * 0.6, 0.7, '#2f7a5b'); }),
  repisaLibros: { w: 32, h: 46, draw: (k) => { for (const [z, n] of [[18, 1], [29, 3]] as const) { k.box(1, 0, z, 30, 5, 1.4, WALNUT, wood(WALNUT)); let x = 2.4; for (let i = 0; i < 8; i++) { const w = 1.7 + ((i * n) % 3) * 0.5; k.box(x, 0.6, z + 1.4, w, 3.6, 5 + ((i * 5 + n) % 4) * 0.8, [C.coral, C.gold, C.sky, C.leaf, C.lilac, C.bone, C.red, C.blue][(i * n) % 8]); x += w + 0.15; } if (n === 1) { k.cyl(25, 2.6, z + 1.4, 3, 1.7, '#e8b34e', 1.15); leaves(k, 25, 2.6, z + 4, 6, 3.2, '#4a9a5c', 1); } else k.ball(25.4, 2.6, z + 4, 2.4, 2.2, 2.4, '#4f9fd6', (p, q, r) => (Math.sin(p * 5) + Math.sin(r * 5 + q) > 0.6 ? '#6cba5e' : undefined)); } } },
  mapa: { w: 32, h: 44, draw: (k) => { const g = art(30, 18, '#f0dcb0', (a) => { a.r(1, 1, 28, 16, '#9fd0e0'); for (const [x, y, u, v] of [[6, 5.4, 3.4, 2.4], [8.6, 11.4, 1.8, 3], [15.4, 4.6, 2.2, 1.7], [16, 9.6, 2.5, 3.2], [22, 5.4, 4.4, 2.6], [25, 12.6, 2, 1.4]]) a.o(x, y, u, v, '#7fb86a'); a.o(6, 4.6, 1.3, 0.8, '#a4cf88').o(22.4, 4.8, 1.8, 0.9, '#a4cf88'); for (let i = 0; i < 6; i++) a.r(9.4 + i * 2.3, 10.6 - Math.sin(i * 0.6) * 2, 1, 0.4, '#d9504f'); a.line(22.4, 8.4, 24, 10, '#d9504f', 0.7).line(24, 8.4, 22.4, 10, '#d9504f', 0.7); }); k.box(1, 0, 17, 30, 0.7, 18, '#f0dcb0', { s: g }); for (const z of [16.4, 34.4]) k.box(0.4, 0, z, 31.2, 1.6, 1.4, WALNUT); } },
  neonCorazon: { w: 16, h: 42, draw: (k) => { const on = (u: number, v: number) => { const x = (u - 7) / 5.4, y = -(v - 6.8) / 5.4, q = (x * x + y * y - 0.72) ** 3 - x * x * y ** 3 * 1.1; return q; }, near = (u: number, v: number) => on(u, v) < 0 && [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].some(([a, b]) => on(u + a, v + b) >= 0); k.box(1, 0, 18, 14, 0.8, 14, '#ff5f9a', { s: (u, v) => (near(u, v) ? '!#ff7fb4' : on(u, v) < 0 ? '!#a8346e' : ''), t: () => '', e: () => '' }); } },
};
