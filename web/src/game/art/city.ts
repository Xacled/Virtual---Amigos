import { CITY, CITY_W, PIER, ROAD_W, STREETS, onRoad } from '@la-ofi/core';
import { T, iso, shift, siteOf } from '../iso';
import { boxSprite, own } from './furniture';
import { Iso, lay } from './isopx';
import { C } from './palette';
import { Px, seeded } from './pixels';
import { K, dark, fill, lite, planks } from './texturas';
import { type Plant, shade1, treeAt } from './world';

const G = siteOf(3).ground;
/** Ventanas de un edificio: todas para el día, y solo las prendidas para la noche, que alcanzan con un píxel por cada uno del mapa. */
function facade(w: number, h: number, c: string, seed: number, lit: boolean): HTMLCanvasElement {
  const p = new Px(w, h, lit ? 1 : K), rnd = seeded(seed), low = dark(c, 0.16), hi = lite(c, 0.1);
  if (!lit) {
    p.r(0, 0, w, h, c).r(0, 0, w, 3, lite(c, 0.22)).r(0, 0, w, 0.7, lite(c, 0.45)).r(0, 3, w, 0.7, dark(c, 0.4));
    // Una faja entre piso y piso, y los paños entre columnas.
    for (let y = 9; y < h - 8; y += 11) p.r(0, y + 8, w, 0.7, low).r(0, y + 8.7, w, 0.4, hi); for (let x = 3; x < w; x += 10) p.r(x, 4, 0.4, h - 4, low).r(x + 0.4, 4, 0.4, h - 4, hi);
  }
  for (let y = 9; y < h - 8; y += 11) for (let x = 5; x < w - 6; x += 10) {
    const on = rnd() < 0.45, k = rnd(); if (lit) { if (on && y < h - 52) p.r(x, y, 5, 6, k < 0.7 ? C.cream : k < 0.85 ? C.ice : C.peach); continue; }
    const g = on ? '#a9cbd8' : '#56708c'; p.r(x - 0.7, y - 0.7, 6.4, 7.4, dark(c, 0.45)).r(x, y, 5, 6, g).r(x, y, 5, 1, dark(g, 0.45)).r(x + 0.7, y + 1.4, 1.4, 2.6, lite(g, 0.35)).r(x + 2.4, y, 0.4, 6, dark(g, 0.35)).r(x - 1, y + 6.4, 7, 0.7, hi); if (k > 0.8) p.r(x, y + 1, 5, 2.4, lite(c, 0.4));
  }
  return p.canvas;
}
/** Un modelo de torre: se repiten, así cada dibujo se guarda una sola vez. */
interface Model { w: number; h: number; c: string; seed: number }
interface Tower { x: number; y: number; m: number }
const DEEP = 4;
function towers(): { models: Model[]; all: Tower[] } {
  const rnd = seeded(29), models: Model[] = [], all: Tower[] = [], cs = ['#8d6f86', '#6c7f9c', '#a77463', '#7c8f86', '#9a8a6e', '#6b6390', '#b08a70'];
  const open = (x: number, w: number) => STREETS.some((s) => x + w > s.x - 2.5 && x < s.x + ROAD_W + 2.5);
  for (const [y, lo, hi] of [[-21.5, 170, 260], [-15, 150, 270], [-8.5, 80, 190]] as const) {
    const from = models.length; for (let i = 0; i < 5; i++) models.push({ w: 4 + (i % 3), h: Math.round(lo + (((i * 3) % 5) / 4) * (hi - lo)), c: cs[(from + i * 2) % cs.length], seed: from + i + 3 });
    let last = -1; for (let x = 3; x < CITY_W + 4;) { let i = Math.floor(rnd() * 5); if (i === last) i = (i + 1) % 5; last = i; const m = from + i, { w } = models[m]; if (!open(x, w)) all.push({ x, y: y + Math.floor(rnd() * 2), m }); x += w + 0.5; }
  }
  return { models, all: all.sort((a, b) => a.y + a.x - b.y - b.x) };
}
/** Algo pintado sobre el suelo, a K píxeles por cada uno del mapa. */
export interface Flat { canvas: HTMLCanvasElement; x: number; y: number }

/** El muelle, los edificios de atrás (tapan a los autos que pasan por el fondo) y las luces que se ven de noche. */
export function paintCity(): { /** Completa una franja del suelo visto de lejos: `y` es dónde empieza. */ dress: (p: Px, y: number) => void; glow: HTMLCanvasElement; towers: { models: HTMLCanvasElement[]; all: Tower[] }; flats: Flat[]; plants: Plant[] } {
  const plants: Plant[] = [], flats: Flat[] = [], glow = new Px(G.w, 1216), o0 = shift(3);
  /** Punto del dibujo donde cae uno del plano. */
  const spot = (x: number, y: number) => { const o = iso(CITY + x, y); return { x: Math.round(o.x) - o0 - G.x, y: Math.round(o.y) - G.y }; };
  const { models, all } = towers(), d = DEEP * T;
  const bodies = models.map((m) => { const w = m.w * T, side = dark(m.c, 0.24), s = boxSprite(w, d, m.h, { south: facade(w, m.h, m.c, m.seed, false), east: facade(d, m.h, side, m.seed + 90, false) }), g = new Iso(w, d, m.h, 1, K), top = dark(m.c, 0.4);
    g.px.ctx.drawImage(s.canvas, 0, 0); g.top(0, 0, m.h, w, d, lite(m.c, 0.25)).top(0.7, 0.7, m.h, w - 1.4, d - 1.4, dark(m.c, 0.55)).top(2.4, 2.4, m.h, w - 4.8, d - 4.8, top).top(2.4, 2.4, m.h, w - 4.8, 2, dark(m.c, 0.52)).top(2.4, 2.4, m.h, 2, d - 4.8, dark(m.c, 0.52)); return own(g, w, d); });
  const shapes = models.map((m) => { const w = m.w * T, body = new Iso(w, d, m.h), lit = new Iso(w, d, m.h); body.box(0, 0, 0, w, d, m.h, '#000000'); lit.south(0, d, 0, w, m.h, facade(w, m.h, m.c, m.seed, true)).east(w, 0, 0, d, m.h, facade(d, m.h, m.c, m.seed + 90, true)); return { body, lit }; });
  const placed = all.map((t) => {
    const at = spot(t.x, t.y), { body, lit } = shapes[t.m], s = bodies[t.m];
    glow.ctx.globalCompositeOperation = 'destination-out'; glow.img(body.canvas, at.x - body.ox, at.y - body.oy); glow.ctx.globalCompositeOperation = 'source-over'; glow.img(lit.canvas, at.x - lit.ox, at.y - lit.oy);
    return { x: at.x - s.ox, y: at.y - s.oy, m: t.m };
  });
  // Arboleda detrás de los edificios
  const wild = seeded(11); for (let x = -2; x < CITY_W + 16; x += 1.6) if (!STREETS.some((s) => x > s.x - 4 && x < s.x + ROAD_W + 3)) for (const y of x > CITY_W ? [-3, -0.5, 2, 5, 8] : [-3, -0.5]) { const o = spot(x + wild(), y + wild() * 1.4); plants.push(treeAt(o.x, o.y, Math.floor(wild() * 9))); }
  // Muelle
  const pier = new Px(2 * T, 9 * T, K), wood = '#a8784f'; fill(pier, (f, w, h) => { const t = new Px(h, w); planks(wood, 18, 96)(t, h, w); f.ctx.setTransform(0, 1, 1, 0, 0, 0); f.ctx.drawImage(t.canvas, 0, 0); f.ctx.setTransform(1, 0, 0, 1, 0, 0); }, 0, 0, 32, 144);
  for (const x of [0, 30]) pier.r(x, 0, 2, 144, '#7a5238').r(x, 0, 0.4, 144, '#9a6c4a'); for (let y = 6; y < 144; y += 24) for (const x of [0.7, 30.7]) pier.r(x, y, 0.7, 0.7, '#4a3024');
  const g = new Iso(2 * T, 9 * T, 8, 12, K); g.south(0, 144, -10, 32, 10, '#5a3b2c').east(32, 0, -10, 144, 10, '#6a4632').south(0, 144, -3, 32, 0.4, '#3f281e').east(32, 0, -3, 144, 0.4, '#4a3024'); for (let y = 12; y < 144; y += 24) g.east(32, y, -10, 3, 10, '#553726'); g.px.img(lay(pier.canvas), g.ox - 144 * K, g.oy);
  const dock = own(g, 0, 0), at = spot(PIER.x, PIER.y); flats.push({ canvas: dock.canvas, x: at.x - dock.ox, y: at.y - dock.oy });
  // Árboles de los alrededores: solo donde no tapan nada
  const rnd = seeded(5), trees: [number, number][] = [];
  for (let k = 0; k < 3600; k++) {
    const x = -62 + rnd() * 196, y = -14 + rnd() * 134, far = (x < -25.5 && y > 1) || (x < -0.5 && y < 11) || (y > 54.5 && x < 21.5) || (x > CITY_W + 3 && y > 24 && y < 49);
    if (far && ![-3.5, -1, 0, 2.5].some((m) => onRoad(x + m, y) || onRoad(x, y + m) || onRoad(x + m, y + m))) { const o = spot(x, y); trees.push([o.x, o.y]); }
  }
  trees.filter(([x, y], i) => !trees.some(([a, b], j) => j < i && Math.hypot(a - x, (b - y) * 2) < 25)).forEach(([x, y], i) => plants.push(treeAt(x, y, i)));
  // De lejos, los pisos van achicados sobre el mismo suelo.
  const dress = (p: Px, y: number) => { for (const [a, b] of plants) if (b > y - 8 && b < y + p.h + 8) shade1(p, a, b - y); p.ctx.imageSmoothingEnabled = true; p.ctx.imageSmoothingQuality = 'high'; for (const f of flats) p.ctx.drawImage(f.canvas, f.x, f.y - y, f.canvas.width / K, f.canvas.height / K); p.ctx.imageSmoothingEnabled = false; };
  return { dress, glow: glow.canvas, towers: { models: bodies.map((b) => b.canvas), all: placed }, flats, plants };
}
