import { C } from '../palette';
import { type M, leaves } from './indoor';
import { type Art, type Kit, type Model, art, dk, wood } from './kit';

/** Lo que se cuelga en las paredes de una casa: está pegado al fondo de su lugar. */
const OAK = '#c98a55', WALNUT = '#8a5238', GOLD = '#e8b34e';
const Z = 17;
/** Un cuadro con marco: el dibujo se pinta en su propio lienzo. */
const picture = (w: number, h: number, frame: string, draw: (a: Art, w: number, h: number) => void, z = Z): Model => ({ w: Math.ceil(w / 16) * 16, h: 44, draw: (k) => {
  const W = Math.ceil(w / 16) * 16, x = (W - w) / 2, pic = art(w - 3, h - 3, '#fff', (a) => draw(a, w - 3, h - 3));
  k.box(x, 0, z, w, 1.6, h, frame, { s: (u, v) => (u > 1.5 && u < w - 1.5 && v > 1.5 && v < h - 1.5 ? pic(u - 1.5, v - 1.5) : null) });
} });
export const WALLED: M = {
  cuadroMar: picture(13, 13, OAK, (a, w, h) => { a.r(0, 0, w, h, '#a9dcf2').o(w - 2.6, 2.6, 1.4, 1.4, '#ffe08a').r(0, h * 0.5, w, h, '#3f8fc4').r(0, h * 0.62, 3, 0.4, '#a9dcf2').r(5, h * 0.72, 3, 0.4, '#a9dcf2').r(0, h - 1.8, w, 2, C.sand).r(4, 2.2, 0.4, 3.6, WALNUT); for (let i = 0; i < 6; i++) a.r(4.5, 2.4 + i * 0.5, 0.5 + i * 0.5, 0.5, '#fff8ea'); a.r(2.8, 5.8, 4.4, 1, '#d9504f'); }),
  cuadroFlor: picture(11, 14, WALNUT, (a, w, h) => { a.r(0, 0, w, h, '#f6ecd6').r(3, h - 4, 2.6, 4, '#4778b8'); for (const [x, y, c] of [[2.2, 4, C.coral], [4.4, 2.4, C.gold], [6.2, 4.4, C.pink]] as const) a.line(4.3, h - 4, x, y, '#3f9a5c', 0.5).o(x, y, 1.5, 1.5, c).o(x, y, 0.5, 0.5, '#fff4e0'); }),
  cuadroLuna: picture(13, 13, '#3a3a4f', (a, w, h) => { a.r(0, 0, w, h, '#232a5c').o(6.6, 3.6, 2.4, 2.4, '#fff3c4').o(7.6, 3, 2, 2, '#232a5c'); for (const [x, y] of [[1.6, 1.6], [3, 4], [9, 6.4], [1.4, 6]]) a.r(x, y, 0.4, 0.4, '#fff4e0'); a.o(3, h + 1, 5, 3.4, '#37517a').o(8.4, h + 1.4, 4.4, 3, '#2c4166'); }),
  cuadroGrande: picture(28, 16, GOLD, (a, w, h) => { a.r(0, 0, w, h, '#f5b98a').r(0, 0, w, 3, '#e98a7a').o(18, 6, 2.4, 2.4, '#fff0b8').o(5, h, 9, 7, '#7a5a9c').o(15, h + 1, 9, 6, '#5a4a8c').o(24, h + 1, 7, 6, '#7a5a9c').r(0, h - 2.6, w, 3, '#3f6f8c').r(16.4, h - 2, 3.4, 0.4, '#fff0b8').r(17, h - 1.2, 2.2, 0.4, '#fff0b8'); }),
  espejo: { w: 16, h: 46, draw: (k) => { const g = art(11, 21, null, (a) => a.r(0, 0, 11, 21, GOLD).r(1.2, 1.2, 8.6, 18.6, '#a9dcea').line(2.4, 9, 7, 2.4, '#eefaff', 0.8).line(2.4, 11.4, 5, 7.6, '#eefaff', 0.4).r(1.2, 14, 8.6, 5.8, '#8fc4da')); k.box(2.5, 0, 13, 11, 1.4, 21, GOLD, { s: g }); } },
  reloj: { w: 16, h: 42, draw: (k) => { const g = art(12, 12, null, (a) => { a.r(0, 0, 12, 12, null).o(6, 6, 6, 6, WALNUT).o(6, 6, 4.8, 4.8, '#fff8ea').line(6, 6, 6, 2.6, '#2b2b3e', 0.6).line(6, 6, 8.4, 7, '#2b2b3e', 0.6).o(6.2, 6.2, 0.7, 0.7, C.red); for (const [x, y] of [[5.8, 1.6], [5.8, 9.8], [1.6, 5.8], [9.8, 5.8]]) a.r(x, y, 0.5, 0.5, '#2b2b3e'); }); k.box(2, 0, 20, 12, 1, 12, '#8a5238', { s: (u, v) => g(u, v) ?? '', t: () => '', e: () => '' }); } },
  estante: { w: 32, h: 46, draw: (k) => { for (const x of [4, 26]) k.box(x, 0, 18.6, 1.4, 3.4, 2.6, WALNUT); k.box(1, 0, 21, 30, 5, 1.4, OAK, wood(OAK)); const pot = (x: number, c: string, n: number) => { k.cyl(x, 2.6, 22.4, 3.4, 1.8, c, 1.15); leaves(k, x, 2.6, 25.4, n, 3.6, '#4a9a5c', 1); }; pot(6, C.coral, 6); pot(26, '#4778b8', 7); for (const [x, c, h] of [[12, C.gold, 6], [14, C.sky, 5], [16, C.red, 6.6], [18, C.leaf, 5.4]] as const) k.box(x, 0.6, 22.4, 1.7, 3.4, h, c); } },
  banderines: { w: 48, h: 48, draw: (k) => { const cs = [C.coral, C.gold, C.sky, C.pink, C.leaf]; const g = art(46, 14, null, (a) => { for (let i = 0; i < 46; i += 0.33) a.r(i, 1 + Math.sin((i / 46) * Math.PI) * 5, 0.4, 0.5, WALNUT); for (let i = 0; i < 9; i++) { const x = 1.4 + i * 5, y = 1.4 + Math.sin(((x + 2) / 46) * Math.PI) * 5; for (let r = 0; r < 12; r++) a.r(x + r * 0.17, y + r * 0.5, 4 - r * 0.34, 0.5, cs[i % 5]); } }); flat(k, 46, 14, 26, g); } },
  luces: { w: 48, h: 48, draw: (k) => { const cs = ['!#ffd76a', '!#ff8a7a', '!#a9ec7c', '!#7fd0ff', '!#ffb3e0']; const g = art(46, 12, null, (a) => { const y = (x: number) => 1 + Math.abs(Math.sin((x / 23) * Math.PI)) * 5; for (let x = 0; x < 46; x += 0.33) a.r(x, y(x), 0.4, 0.4, '#3a3a4f'); for (let i = 0; i < 12; i++) { const x = 1.6 + i * 3.8; a.r(x - 0.3, y(x), 0.8, 0.7, '#3a3a4f').o(x + 0.1, y(x) + 1.6, 1, 1.2, cs[i % 5]); } }); flat(k, 46, 12, 28, g); } },
};
/** Algo sin grosor, recortado en la forma del dibujo. */
function flat(k: Kit, w: number, h: number, z: number, g: (u: number, v: number) => string | null | undefined) { k.box((48 - w) / 2, 0, z, w, 0.4, h, dk(OAK, 1), { s: (u, v) => g(u, v) ?? '', t: () => '', e: () => '' }); }
