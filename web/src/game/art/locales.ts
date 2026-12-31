import { type CityRoomId, DISCO_FLOOR, type Venue } from '@la-ofi/core';
import { type Part, THEMES, lowFace, mat, wallPaper } from './world';
import { Iso, lay } from './isopx';
import { boxSprite } from './furniture';
import { C } from './palette';
import { Px } from './pixels';
import { type Fill, K, TILE, carpet, checker, dark, fill, glass, lite, mix, planks, tiled } from './texturas';
import { T } from '../iso';

/** Los locales por dentro: el piso con sus sectores, las dos paredes del fondo y los tabiques. Se dibujan recién al entrar. */
const TH = 6;
/** Lo propio de cada uno. Las medidas van en píxeles del mapa, contadas desde la esquina del fondo. */
interface Look {
  /** Sectores con otro piso, en tiles. */
  zones: [x: number, y: number, w: number, h: number, floor: Fill, edge: string][];
  /** El canto de las paredes y el borde del piso. */
  cap: string; rim: string;
  /** Pared del fondo y del costado, vistas de frente: w × h. En la del costado, `u(y)` pasa de un tile del plano a su lugar en la pared. */
  north: (p: Px, w: number, h: number) => void; west: (p: Px, w: number, h: number, u: (y: number) => number) => void;
}
/** Cortina de teatro, con sus pliegues. */
function drape(p: Px, x: number, y: number, w: number, h: number, c: string) {
  for (let i = 0; i < w; i += 9) { const n = Math.min(9, w - i), a = (i / 9) % 2 ? c : lite(c, 0.06); p.r(x + i, y, n, h, a).r(x + i + 1.6, y, 1.4, h, lite(a, 0.2)).r(x + i + 3, y, 0.7, h, lite(a, 0.1)).r(x + i + 6, y, 1.6, h, dark(a, 0.28)).r(x + i + 7.6, y, 0.7, h, dark(a, 0.5)); }
  p.r(x, y + h - 3, w, 1.6, C.gold).r(x, y + h - 3, w, 0.4, C.cream);
}
/** Ventanal alto, con arco. */
function arch(p: Px, x: number, y: number, w: number, h: number) {
  const r = w / 2, bow = (n: number, c: string) => { for (let j = -n; j < r; j += 1 / K) { const half = Math.sqrt(Math.max(0, (r + n) ** 2 - (r - j) ** 2)); p.r(x + r - half, y + j, half * 2, 0.4, c); } };
  bow(2.2, C.ink); bow(1.6, C.wood); bow(0, '#a9d3e6');
  glass(p, x, y + r, w, h - r, C.wood); p.r(x + r - 0.7, y, 1.4, r, C.wood).r(x - 2, y + h, w + 4, 2.4, lite(C.wood, 0.2)).r(x - 2, y + h + 2.4, w + 4, 0.7, dark(C.wood, 0.4));
}
/** Aplique de pared, con su luz. */
const sconce = (p: Px, x: number, y: number, c: string = C.gold) => p.r(x - 7, y - 9, 14, 20, 'rgba(255,214,130,.10)').r(x - 5, y - 6, 10, 14, 'rgba(255,214,130,.14)').r(x - 2, y - 3, 4, 6, C.cream).r(x - 3, y + 3, 6, 1.4, c).r(x - 1, y + 4.4, 2, 3, dark(c, 0.3));
/** El dibujo de un afiche, de 21 × 23: dorado = el espacio, coral = el monstruo, celeste = la de amor. */
function film(p: Px, x: number, y: number, c: string) {
  const ball = (a: number, b: number, r: number, d: string, ry = r) => { for (let j = -ry; j < ry; j += 1 / K) { const w = r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)); p.r(x + a - w, y + b + j, w * 2, 0.4, d); } };
  if (c === C.gold) { for (let i = 0; i < 16; i++) p.r(x + 1.5 + ((i * 7.3) % 18), y + 1.5 + ((i * 4.7) % 19), 0.7, 0.7, C.cream); ball(10.5, 11, 6, C.amber); ball(9.5, 9.8, 4.2, C.gold); p.r(x + 1.5, y + 11, 18, 1.2, C.cream).r(x + 3, y + 12.2, 15, 0.8, C.coral); }
  else if (c === C.coral) { ball(10.5, 15, 8, '#6cba5e', 10); ball(10.5, 10.5, 3.6, C.cream); ball(10.5, 11, 1.8, C.ink); p.r(x + 5, y + 17, 11, 3, C.ink); for (let i = 0; i < 4; i++) p.r(x + 5.6 + i * 2.7, y + 17, 1.4, 1.4, C.cream); p.r(x + 4, y + 3.4, 1.4, 4, '#6cba5e').r(x + 15.6, y + 3.4, 1.4, 4, '#6cba5e'); }
  else { p.r(x, y + 12, 21, 11, C.pink); ball(10.5, 13, 6.4, C.gold); p.r(x, y + 14, 21, 9, '#4b6fb8'); for (let i = 0; i < 4; i++) p.r(x + 6 + i, y + 15.6 + i * 1.8, 9 - i * 2, 0.7, C.cream); ball(8, 7, 2.8, C.coral); ball(13, 7, 2.8, C.coral); for (let j = 0; j < 5.4; j += 0.4) p.r(x + 5.3 + j, y + 8 + j, 10.4 - j * 2, 0.5, C.coral); }
}
/** Tubo de luz de colores. */
const tube = (p: Px, x: number, y: number, w: number, h: number, c: string) => p.r(x - 2, y - 2, w + 4, h + 4, `${c}22`).r(x - 1, y - 1, w + 2, h + 2, `${c}44`).r(x, y, w, h, c).r(x + 0.4, y + 0.4, Math.max(0.4, w - 0.8), Math.max(0.4, h - 0.8), lite(c, 0.45));

const LOOKS: Record<CityRoomId, Look> = {
  resto: {
    cap: '#8c4640', rim: '#a8764c',
    zones: [[0, 0, 10, 4, checker('#efe6d6', '#cfd8d2', TILE / 2, '#b9b3a6'), C.wood], [11, 0, 11, 5, planks('#a8703f'), C.brown], [0, 5, 4, 12, planks('#8f5a3c'), C.brown]],
    north: (p, w, h) => {
      // Azulejos en la cocina, con la campana sobre las hornallas, y un toldo a rayas arriba.
      fill(p, tiled, 0, h - 44, 10.5 * T, 44); p.r(0, h - 45.4, 10.5 * T, 1.4, C.coral).r(3 * T, h - 58, 48, 6, C.silver).r(3 * T + 5, h - 60, 38, 2, C.grey).r(3 * T - 2, h - 52, 52, 3, C.slate).r(3 * T, h - 58, 48, 0.7, C.white);
      for (let i = 0; i < 5; i++) p.r(8 + i * 7, h - 40, 0.7, 4, C.slate).blob(6 + i * 7, h - 36.4, 4.6, 5, i % 2 ? C.gold : C.grey);
      for (let x = 11 * T, i = 0; x < w; x += 8, i++) p.r(x, 3, 8, 7, i % 2 ? C.bone : C.red).r(x + 0.7, 10, 6.6, 1.4, i % 2 ? C.bone : C.red).r(x, 3, 8, 0.7, i % 2 ? C.white : lite(C.red, 0.3));
      for (const x of [17.4, 19.6]) glass(p, x * T, 16, 26, 20, C.bone);
    },
    west: (p, _w, _h, u) => { for (const y of [6, 10.2, 14.4]) glass(p, u(y + 2), 16, 30, 20, C.bone); },
  },
  cine: {
    cap: '#3a1524', rim: '#5a2438',
    zones: [[0, 13, 20, 5, checker('#e7d3ac', '#7d2a3c', TILE, '#b08a68'), C.gold], [9, 0, 2, 13, carpet('#8f2a40'), C.gold]],
    north: (p, w, h) => { drape(p, 0, 9, 4 * T - 4, h - 22, C.wine); drape(p, 16 * T + 4, 9, w - 16 * T - 4, h - 22, C.wine); for (let x = 0; x < w; x += 24) p.r(x, 5, 24, 5, '#93304a').r(x, 10, 24, 1, C.gold).blob(x + 2, 6, 20, 9, '#93304a').r(x + 5, 14.4, 14, 0.7, C.gold); },
    west: (p, w, h, u) => {
      const from = u(12.5); drape(p, from, 9, w - from, h - 22, C.wine);
      for (let x = from; x < w; x += 24) p.r(x, 5, 24, 5, '#93304a').r(x, 10, 24, 1, C.gold).blob(x + 2, 6, 20, 9, '#93304a');
      // El hall: pared clara con molduras, afiches y apliques.
      p.r(0, 0, from, h, '#c98a5a').r(0, 0, from, 9, '#93304a').r(0, 9, from, 1.4, C.gold); dots2(p, from, h); p.r(0, h - 24, from, 24, '#6a2439').r(0, h - 25, from, 1.4, C.gold).r(from - 2, 0, 2, h, C.gold);
      for (const [y, c, d] of [[17.3, C.navy, C.gold], [15, C.pine, C.coral], [12.9 + 0.3, C.plum, C.sky]] as const) { const x = u(y); if (x < 2 || x > from - 26) continue; p.r(x - 1, 30, 26, 38, C.ink).r(x, 31, 24, 36, C.gold).r(x + 1.4, 32.4, 21, 33, c); film(p, x + 1.4, 32.4, d); p.r(x + 4, 57, 16, 2, C.cream).r(x + 6, 61, 12, 1, C.bone); }
    },
  },
  disco: {
    cap: '#1c1033', rim: '#4a2f7c',
    zones: [[17, 12, 7, 6, carpet('#4a2358'), C.gold], [0, 3, 3, 7, planks('#4f3666'), C.pink]],
    north: (p, w, h) => {
      // Un ecualizador de tubos a cada lado de la pantalla.
      const cs = [C.pink, C.lilac, C.sky, C.lime, C.gold, C.coral];
      for (const [from, to] of [[4, 7.4 * T], [16.6 * T, w - 4]]) for (let x = from, i = 0; x < to - 5; x += 9, i++) { const n = 3 + ((i * 5) % 7); for (let j = 0; j < n; j++) tube(p, x, h - 22 - j * 8, 5, 4, cs[(j + (i >> 2)) % 6]); }
      tube(p, 0, 8, w, 1.4, C.pink); tube(p, 0, 12, w, 0.7, C.sky);
    },
    west: (p, w, h, u) => {
      tube(p, 0, 8, w, 1.4, C.pink); tube(p, 0, 12, w, 0.7, C.sky);
      // Botellas iluminadas detrás de la barra, y formas de luz sobre los sillones.
      const a = u(9.4), b = u(3.6); for (const y of [26, 42]) { p.r(a, y - 12, b - a, 13, '#1d1236').r(a, y, b - a, 1.4, C.gold); for (let x = a + 3, i = 0; x < b - 4; x += 6, i++) { const c = [C.lime, C.coral, C.sky, C.gold, C.pink][(i * 3 + y) % 5], t = 7 + (i % 3); p.r(x, y - t, 3, t, dark(c, 0.15)).r(x + 1, y - t - 2.4, 1.2, 2.4, c).r(x + 0.4, y - t + 1, 0.7, t - 2, lite(c, 0.5)); } }
      for (const [y, c] of [[16.6, C.lime], [14.4, C.gold], [12.4, C.coral]] as const) { const x = u(y), z = 34; tube(p, x, z, 18, 1.4, c); tube(p, x, z + 18, 18, 1.4, c); tube(p, x, z, 1.4, 19, c); tube(p, x + 17, z, 1.4, 19, c); }
    },
  },
  libros: {
    cap: '#5a3b2c', rim: '#7a5238',
    zones: [[14, 13, 8, 4, carpet('#d9964a'), C.wood], [15, 3, 7, 9, carpet('#3f6e58'), C.gold]],
    north: (p, _w, h) => { paneling(p, h); for (const x of [2.4, 6.2, 14.4, 18.4]) arch(p, x * T, 7, 22, 24); for (const x of [8.8, 13.4]) sconce(p, x * T, 30); p.r(10 * T + 2, 6, 30, 20, C.ink).r(10 * T + 3, 7, 28, 18, C.gold).r(10 * T + 5, 9, 24, 14, '#8fc3d8').r(10 * T + 5, 17, 24, 6, C.leaf).blob(10 * T + 20, 10, 6, 6, C.cream); },
    west: (p, _w, h, u) => { paneling(p, h); for (const y of [2.6, 7.6, 11.2, 15.6]) arch(p, u(y + 1.4), 7, 22, 24); for (const y of [5, 13.4]) sconce(p, u(y), 30); },
  },
};
/** Revestimiento de madera hasta la mitad de la pared. */
function paneling(p: Px, h: number) { const c = '#8a5c3c', z = h - 30; p.r(0, z, p.w, 30, c).r(0, z - 1.4, p.w, 1.4, lite(c, 0.3)).r(0, z, p.w, 0.7, dark(c, 0.4)); for (let x = 4; x < p.w; x += 20) p.r(x, z + 5, 16, 18, dark(c, 0.16)).r(x, z + 5, 16, 0.7, dark(c, 0.4)).r(x, z + 22.4, 16, 0.7, lite(c, 0.25)).r(x + 2, z + 7, 12, 14, lite(c, 0.05)); p.r(0, h - 4, p.w, 4, dark(c, 0.3)).r(0, h - 4, p.w, 0.7, lite(c, 0.12)); }
/** Dibujito dorado del empapelado del hall. */
function dots2(p: Px, w: number, h: number) { const c = lite('#c98a5a', 0.2); for (let y = 16, i = 0; y < h - 28; y += 10, i++) for (let x = 5 + (i % 2) * 7; x < w - 3; x += 14) p.r(x, y - 1, 0.7, 2.7, c).r(x - 1, y, 2.7, 0.7, c); }

/** El local entero: mide K veces lo que ocupa en el mapa. `ox`, `oy` = dónde cae la esquina del fondo del piso. */
export function paintVenue(v: Venue): { canvas: HTMLCanvasElement; ox: number; oy: number } {
  const look = LOOKS[v.id], theme = THEMES[v.id], W = v.floor.w * T, D = v.floor.h * T, H = v.wall, M = 8, deep = 9, g = new Iso(W + M * 2, D + M * 2 + T, H + 2, deep + 3, K);
  const x1 = M + W + TH, y1 = M + D + TH, side = (n: number, k: number) => { const c = dark(look.rim, k), p = new Px(n, deep, K); return p.r(0, 0, n, deep, c).r(0, 0, n, 0.7, lite(c, 0.3)).r(0, deep - 2, n, 2, dark(c, 0.35)).canvas; };
  g.south(M - TH, y1, -deep, W + TH * 2, deep, side(W + TH * 2, 0.1)).east(x1, M - TH, -deep, D + TH * 2, deep, side(D + TH * 2, 0.3));
  // Adelante no hay pared, para no tapar nada: solo el borde del piso.
  g.top(M - TH, M - TH, 0, W + TH * 2, D + TH * 2, lite(look.rim, 0.25)).top(M - TH, M - TH, 0, W + TH * 2 - 0.7, D + TH * 2 - 0.7, look.rim).top(M - 0.7, M - 0.7, 0, W + 1.4, D + 1.4, dark(look.rim, 0.4));
  const f = new Px(W, D, K); fill(f, theme.floor, 0, 0, W, D);
  for (const [x, y, w, h, floor, edge] of look.zones) { fill(f, floor, x * T, y * T, w * T, h * T); f.r(x * T, y * T, w * T, 1, edge).r(x * T, (y + h) * T - 1, w * T, 1, dark(edge, 0.2)).r(x * T, y * T, 1, h * T, edge).r((x + w) * T - 1, y * T, 1, h * T, dark(edge, 0.2)); }
  if (v.id === 'disco') { const d = DISCO_FLOOR, x = (d.x - v.floor.x) * T, y = (d.y - v.floor.y) * T, w = d.w * T, h = d.h * T; f.r(x - 5, y - 5, w + 10, h + 10, dark(C.violet, 0.35)).r(x - 3, y - 3, w + 6, h + 6, dark(C.gold, 0.4)).r(x - 2.6, y - 2.6, w + 5.2, h + 5.2, C.gold).r(x - 2.6, y - 2.6, w + 5.2, 0.7, C.cream); }
  for (const [n, a] of [[9, 0.07], [6, 0.09], [4, 0.1], [1.7, 0.12]] as const) f.r(0, 0, W, n, `rgba(26,20,35,${a})`).r(0, 0, n, D, `rgba(26,20,35,${a})`);
  for (const d of v.dividers) f.r((d.x - v.floor.x) * T + (d.w > d.h ? 0 : 3), (d.y - v.floor.y) * T + (d.w > d.h ? 5 : 0), d.w * T - (d.w > d.h ? 0 : 6), d.h * T - (d.w > d.h ? 6 : 0), 'rgba(26,20,35,.16)');
  g.px.img(lay(f.canvas), g.ox - D * K, g.oy + M * K);
  const wall = (n: number, paint: (p: Px) => void) => { const p = new Px(n, H, K); fill(p, wallPaper(theme), 0, 0, n, H); paint(p); return p.r(0, 0, n, 2.4, dark(theme.wallDark, 0.2)).r(0, 2.4, n, 0.7, dark(theme.wallDark, 0.5)).canvas; };
  g.south(M, M, 0, W + TH, H, wall(W + TH, (p) => look.north(p, W + TH, H))).east(M, M, 0, D + TH, H, wall(D + TH, (p) => look.west(p, D + TH, H, (y) => TH + D - y * T)));
  g.south(M - TH, y1, 0, TH, H, dark(theme.wall, 0.1)).east(x1, M - TH, 0, TH, H, dark(theme.wall, 0.3));
  const lip = lite(look.cap, 0.25); g.top(M - TH, M - TH, H, W + TH * 2, TH, dark(look.cap, 0.3)).top(M - TH, M - TH, H, TH, D + TH * 2, dark(look.cap, 0.3)).top(M - TH, M - TH, H, W + TH * 2, TH - 0.7, look.cap).top(M - TH, M - TH, H, TH - 0.7, D + TH * 2, look.cap).top(M - TH, M - TH, H, W + TH * 2, 1, lip).top(M - TH, M - TH, H, 1, D + TH * 2, lip);
  // El umbral, con su felpudo de lado a lado.
  const x = M + (v.inside.x - v.floor.x) * T, m = new Px(34, 12, K); mat(m, 0, 0, 34, 12, theme.color); g.box(x - 1, y1, -deep, 34, 12, deep - 2, { top: '#b9aeb4', south: '#8f848c', east: '#766b74' }); g.px.img(lay(m.canvas), g.ox + Math.round((x - 1 - y1 - 12) * K), g.oy + Math.floor(((x - 1 + y1) * K) / 2) + 2 * K);
  g.outline().outline(); return { canvas: g.canvas, ox: g.ox / K, oy: g.oy / K + M };
}

/** Los tabiques: sueltos, para que la gente pase por detrás y por delante. En la disco son una baranda dorada. */
export function venueWalls(v: Venue): Part[] {
  const theme = THEMES[v.id], th = 0.375, disco = v.id === 'disco', high = disco ? 15 : v.id === 'cine' ? 20 : 14, out: Part[] = [];
  const face = (n: number, k: number) => {
    if (!disco) { const c = lowFace(dark(theme.wall, k), n, high); if (v.id !== 'cine') return c; const p = new Px(n, high, K); p.img(c, 0, 0).r(0, 0, n, 1.4, C.gold); return p.canvas; }
    const p = new Px(n, high, K); p.r(0, 0, n, high, mix('#3b2566', '#c9a4ff', 0.18)).r(0, 0, n, 1.7, C.gold).r(0, 0, n, 0.4, C.cream).r(0, high - 2, n, 2, dark(C.gold, 0.3)); for (let i = 0; i < n; i += 16) p.r(i, 0, 1.4, high, C.gold).r(i + 4, 3, 0.7, high - 7, 'rgba(255,255,255,.35)').r(i + 6, 3, 0.4, high - 7, 'rgba(255,255,255,.25)'); return p.canvas;
  };
  for (const d of v.dividers) {
    const wide = d.w > d.h, w = wide ? d.w : th, h = wide ? th : d.h, x = d.x + (wide ? 0 : 0.5 - th / 2), y = d.y + (wide ? 0.5 - th / 2 : 0);
    out.push({ sprite: boxSprite(Math.round(w * T), Math.round(h * T), high, { top: disco ? C.gold : lite(LOOKS[v.id].cap, 0.12), south: face(Math.round(w * T), 0.04), east: face(Math.round(h * T), 0.24) }), x, y });
  }
  // Las dos columnas del paso a la sala del cine.
  if (v.id === 'cine') for (const x of [9 - th, 11]) out.push({ sprite: boxSprite(6, 6, 46, { top: C.cream, south: C.gold, east: dark(C.gold, 0.25) }), x: v.floor.x + x, y: v.floor.y + 12.5 - th / 2 });
  return out;
}
