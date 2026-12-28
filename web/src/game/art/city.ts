import { AVENUES, BEACH, CITY, CITY_H, CITY_ROOMS, CITY_W, CIVIC, HOMES, HOUSES, MALL, PARKING, PIER, PITCH, PLAZA, type Place, RING, ROAD_W, STREETS, TAXI, YARD, ZEBRAS, onRoad } from '@la-ofi/core';
import { LOW, T, WALL, iso, shift, siteOf } from '../iso';
import { type Sprite, boxSprite } from './furniture';
import { BUS, CAR, drawCar } from './vehicles';
import { Iso, lay, lean, shade } from './isopx';
import { C } from './palette';
import { Px, seeded } from './pixels';
import { drawText, textWidth } from './font';
import { type Part, THEMES, tree, wallFace, windowOn } from './world';

const G = siteOf(3).ground, local = (r: Place) => ({ ...r.floor, x: r.floor.x - CITY, door: r.door.x - CITY });
const SHOPS = CITY_ROOMS.map((r) => ({ id: r.id, ...local(r) }));
const rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16); };

/** Color del suelo en un punto del plano, en píxeles de piso (16 por tile). */
function painter() {
  const [road, road2, curb, line, zebra, walk, walk2, joint, yard, yard2, grass, grassA, grassB, lawn, lawn2, tileA, tileB, tileC, ring, pitchA, pitchB, white, sand, sand2, foam, wet, sea, sea2, sea3, rock, flowerA, flowerB] =
    ['#4b4a5e', '#535267', '#cfc6b4', '#f5bf45', '#e6ddcb', '#b9b0b4', '#c6bdbf', '#9f96a0', '#6a6678', '#726e81', '#6fae55', '#80c060', '#5b9a4c', '#74b85a', '#84c668', '#e3cfa8', '#d6bf97', '#c4a987', '#a4654f', '#5da552', '#69b35c', '#f6ead0', '#f0d79a', '#e4c784', '#f6fbff', '#d3b375', '#3f8fc4', '#4a9bd0', '#3580b5', '#7f7a86', '#ee8fb0', '#f5bf45'].map(rgb);
  const P = PITCH.x - CITY, px0 = P * 16, py0 = PITCH.y * 16, pw = PITCH.w * 16, ph = PITCH.h * 16, cx = (PLAZA.x + PLAZA.w / 2) * 16, cy = 32 * 16, shore = BEACH.shore * 16;
  const [asphalt, stripe, brickA, brickB, brickJ, slab, slab2, dirt] = ['#5d5b6c', '#e6ddcb', '#c98f74', '#bd8268', '#a97059', '#8b8794', '#94909c', '#c9a878'].map(rgb);
  const inside = (r: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  const mid = ROAD_W / 2, houses = HOUSES.map(([x, y]) => ({ x: x + 2.6, y }));
  /** Vereda: dos tiles a cada lado de las calles, y una explanada delante de los locales de la primera avenida. */
  const paved = (x: number, y: number) => (y >= 12.5 && y < 16 && x > 0) || AVENUES.some((a) => y >= a - 2 && y < a + ROAD_W + 2) || STREETS.some((s) => x >= s.x - 2 && x < s.x + ROAD_W + 2 && y < s.end) || Math.hypot(x - RING.x, y - RING.y) < RING.r + 2;
  // Qué baldosas tienen calle o vereda cerca: afuera de ellas no hace falta ni preguntar, y son la mayoría.
  const FAR = 160, N = 440, near = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - FAR, y = j - FAR; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { if (onRoad(x + a * 0.99, y + b * 0.99)) near[j * N + i] |= 1; if (paved(x + a * 0.99, y + b * 0.99) || (y === 12 && x >= 0)) near[j * N + i] |= 2; } }
  return (u: number, v: number) => {
    const close = near[((v >> 4) + FAR) * N + (u >> 4) + FAR];
    const n = (Math.imul(u, 73856093) ^ Math.imul(v, 19349663)) >>> 0, speck = n % 97, x = (u + 0.5) / 16, y = (v + 0.5) / 16;
    const green = () => (speck < 5 ? grassA : speck < 10 ? grassB : grass), garden = () => (n % 211 < 7 ? [flowerA, flowerB, white][n % 3] : speck < 12 ? lawn2 : lawn);
    if (close & 1 && onRoad(x, y)) {
      const e = 0.13; if (!onRoad(x - e, y) || !onRoad(x + e, y) || !onRoad(x, y - e) || !onRoad(x, y + e)) return curb;
      for (const z of ZEBRAS) if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return ((z.down ? v - z.y * 16 : u - z.x * 16) + 2) % 11 < 6 ? zebra : road;
      const d = Math.hypot(x - RING.x, y - RING.y); if (d < RING.r) return Math.abs(d - RING.island - 0.35) < 0.07 ? stripe : speck < 5 ? road2 : road;
      // La línea del medio se corta en los cruces
      const a = AVENUES.find((q) => y >= q && y < q + ROAD_W), s = STREETS.find((q) => x >= q.x && x < q.x + ROAD_W && y < q.end);
      if (a !== undefined && !s && Math.abs(y - a - mid) < 0.07 && ((u % 48) + 48) % 48 < 28) return line;
      if (s && a === undefined && Math.abs(x - s.x - mid) < 0.07 && ((v % 48) + 48) % 48 < 28) return line;
      if ((a !== undefined) !== !!s) { const k = a !== undefined ? x : y, stop = ZEBRAS.some((z) => (z.down ? a !== undefined && y >= z.y - 1 && y < z.y + z.h : !!s && x >= z.x && x < z.x + z.w) && Math.abs(k - (z.down ? (y > z.y + mid ? z.x - 0.35 : z.x + 2.35) : x < z.x + mid ? z.y - 0.35 : z.y + 2.35)) < 0.09); if (stop) return stripe; }
      return speck < 5 ? road2 : n % 1301 < 2 ? joint : road;
    }
    if (close && Math.hypot(x - RING.x, y - RING.y) < RING.island) return garden();
    if (x > TAXI.x && x < TAXI.x + TAXI.w && y > 14.55 && y < 16) return y < 14.68 || x < TAXI.x + 0.13 || x > TAXI.x + TAXI.w - 0.13 ? curb : y < 14.85 || Math.abs(x - TAXI.x - 0.6) < 0.06 || Math.abs(x - TAXI.x - TAXI.w + 0.6) < 0.06 ? line : speck < 5 ? road2 : road;
    if (close & 2 && paved(x, y)) return u % 16 === 0 || v % 16 === 0 ? joint : ((u >> 4) + (v >> 4)) & 1 ? walk : walk2;
    if (inside(CIVIC, x, y)) return u % 8 === 0 || v % 8 === 0 ? tileC : ((u >> 3) + (v >> 3)) & 1 ? tileA : tileB;
    if (v < 41 || (x > CITY_W && y < 45)) return n % 211 < 3 ? [flowerA, flowerB, white][n % 3] : green();
    if (x < 1.4 && y < 16) return green();
    if (y < 16 || (x < 0 && x > -11 && y < CITY_H)) return speck < 6 ? yard2 : yard;
    if (inside(HOMES, x, y)) {
      // Senderito de baldosas entre las casas, y de cada puerta a la calle
      const way = (y > 31 && y < 32.6) || (x > 7 && x < 8.4 && y > 30) || (x > 14 && x < 15.4 && y > 30) || houses.some((h) => Math.abs(x - h.x - 0.3) < 0.7 && y > h.y + 4 && y < (h.y > 30 ? 43 : 32));
      if (way) return u % 12 === 0 || v % 12 === 0 ? tileC : speck < 8 ? tileB : tileA;
      return ((u >> 4) + (v >> 4)) & 1 && speck < 30 ? lawn2 : garden();
    }
    if (inside(YARD, x, y)) { if (y < 60.6 && y > 60.2) return (u + v) % 16 < 8 ? line : road; return u % 48 === 0 || v % 48 === 0 ? yard : speck < 4 ? yard2 : ((u / 48) ^ (v / 48)) & 1 ? slab : slab2; }
    if (inside(MALL, x, y)) {
      if (inside(PARKING, x, y)) { const k = u - PARKING.x * 16; return v < PARKING.y * 16 + 2 ? curb : (k % 32 < 2 && v > PARKING.y * 16 + 6) ? stripe : speck < 5 ? road2 : asphalt; }
      if (y < 28.5 || (x < 82 && (y > 41.6 || x < 65.4))) return garden();
      return v % 8 === 0 || (u + ((v >> 3) & 1) * 8) % 16 === 0 ? brickJ : ((u >> 4) + (v >> 3)) % 3 ? brickA : brickB;
    }
    if (u >= BEACH.x * 16 - 8 || (x > PLAZA.x - 2 && y > 74.5)) {
      const nx = u - 72 * 16, ny = v - 53 * 16; if (nx >= 0 && ny >= 0 && nx < 112 && ny < 112 && (nx < 2 || ny < 2 || nx > 109 || ny > 109)) return white;
      const w = shore + Math.round(4 * Math.sin(u / 23) + 3 * Math.sin(u / 9));
      if (u < BEACH.x * 16 ? (u >= BEACH.x * 16 - 8 ? v > shore - 10 && y < 75.2 : y < 75.2) : false) return speck < 12 ? joint : rock;
      if (v < w - 7 && u >= BEACH.x * 16 - 8) return n % 1400 < 2 ? flowerA : speck < 9 ? sand2 : sand;
      if (v < w && x >= BEACH.x) return wet;
      if (v < w + 3 && x >= BEACH.x) return foam;
      return v > w + 90 && (u + v * 3) % 61 < 2 ? sea2 : (u * 2 + v * 5) % 83 < 3 ? sea2 : v > w + 150 ? sea3 : sea;
    }
    if (inside(PLAZA, x, y)) {
      const du = u - cx, dv = v - cy, d = Math.hypot(du, dv), edge = Math.min(u - PLAZA.x * 16, (PLAZA.x + PLAZA.w) * 16 - u, v - PLAZA.y * 16, (PLAZA.y + PLAZA.h) * 16 - v);
      if (d < 92 || Math.abs(du) < 26 || Math.abs(dv) < 26 || edge < 20) return d > 80 && d < 86 ? ring : d < 80 ? (Math.floor(d / 9) + Math.floor((Math.atan2(dv, du) + 4) * 5)) & 1 ? tileA : tileB : u % 8 === 0 || v % 8 === 0 ? tileC : ((u >> 3) + (v >> 3)) & 1 ? tileA : tileB;
      return garden();
    }
    if (u >= px0 - 2 && u < px0 + pw + 2 && v >= py0 - 2 && v < py0 + ph + 2) {
      const a = u - px0, b = v - py0, side = Math.min(a, pw - 1 - a), c = Math.hypot(a - pw / 2, b - ph / 2), box = Math.abs(b - ph / 2);
      if (a < 1 || b < 1 || a >= pw - 1 || b >= ph - 1 || Math.abs(a - pw / 2) < 1 || Math.abs(c - 34) < 1 || c < 2.5 || (Math.abs(side - 46) < 1 && box < 56) || (Math.abs(box - 56) < 1 && side < 46)) return white;
      return (a >> 5) & 1 ? pitchA : pitchB;
    }
    if (x > 32 && x < 54 && y > 67.7 && y < 68.7) return speck < 20 ? tileB : dirt;
    return green();
  };
}

/** Pared del fondo de cada local. */
function shopWall(id: string, w: number): HTMLCanvasElement {
  const p = new Px(w, WALL), t = THEMES[id as keyof typeof THEMES]; wallFace(p, 0, w, t);
  if (id === 'resto') { windowOn(p, 96, 6, 28); p.r(134, 5, 1, 24, C.ink); for (let i = 0; i < 26; i++) p.r(i * 11, 3 + (i % 2), 8, 4, i % 2 ? C.bone : C.red); }
  if (id === 'libros') for (let i = 0; i < 3; i++) windowOn(p, 24 + i * 72, 3, 26);
  if (id === 'cine') for (let i = 0; i < 14; i++) p.r(i * 18 + 3, 3, 9, 38, i % 2 ? C.wine : '#93304a').r(i * 18 + 5, 3, 2, 38, C.coral);
  if (id === 'disco') for (let i = 0; i < w; i += 14) p.r(i, 6 + ((i / 14) % 3) * 9, 8, 3, [C.pink, C.sky, C.gold, C.lime][(i / 14) % 4]).r(i + 6, 20 - ((i / 14) % 2) * 8, 3, 8, C.violet);
  return p.canvas;
}
/** Al fondo de todo va pintada en el suelo; en medio de la ciudad es una pared suelta, para que se pueda pasar por detrás. */
const backWall = (s: (typeof SHOPS)[number]) => boxSprite((s.w + 1) * T, 6, WALL, { top: '#584470', south: shopWall(s.id, (s.w + 1) * T), east: '#2c2140' });
interface Tower { x: number; y: number; w: number; d: number; h: number; c: string }
/** Ventanas de un edificio: todas para el día, y solo las prendidas para la noche. */
function facade(w: number, h: number, c: string, seed: number, lit: boolean): HTMLCanvasElement {
  const p = new Px(w, h), rnd = seeded(seed);
  if (!lit) p.r(0, 0, w, h, c).r(0, 0, w, 3, shade(c, 1.2)).r(0, 3, w, 1, shade(c, 0.7));
  for (let y = 9; y < h - 8; y += 11) for (let x = 5; x < w - 6; x += 10) { const on = rnd() < 0.45, k = rnd(); if (lit) { if (on && y < h - 52) p.r(x, y, 5, 6, k < 0.7 ? C.cream : k < 0.85 ? C.ice : C.peach); } else p.r(x, y, 5, 6, on ? '#a9cbd8' : '#56708c').r(x, y, 5, 1, C.night); }
  return p.canvas;
}
function towers(): Tower[] {
  const rnd = seeded(29), out: Tower[] = [], cs = ['#8d6f86', '#6c7f9c', '#a77463', '#7c8f86', '#9a8a6e', '#6b6390', '#b08a70'];
  const open = (x: number, w: number) => STREETS.some((s) => x + w > s.x - 2.5 && x < s.x + ROAD_W + 2.5);
  for (const [y, lo, hi] of [[-15, 150, 270], [-8.5, 80, 190]] as const) for (let x = -14; x < CITY_W + 12;) { const w = 4 + Math.floor(rnd() * 3), t = { x, y: y + Math.floor(rnd() * 2), w, d: 4, h: Math.round(lo + rnd() * (hi - lo)), c: cs[Math.floor(rnd() * cs.length)] }; if (!open(x, w)) out.push(t); x += w + 0.5; }
  for (let y = 23; y < CITY_H;) { const d = 4 + Math.floor(rnd() * 2), t = { x: -9 + Math.floor(rnd() * 2), y, w: 5, d, h: Math.round(70 + rnd() * 110), c: cs[Math.floor(rnd() * cs.length)] }; if (y + d < 42.8 || y > 52.2) out.push(t); y += d + 0.5; }
  return out.sort((a, b) => a.y + a.d + a.x - (b.y + b.d + b.x));
}

/** Edificios de este lado de la avenida: van aparte, para que los autos pasen por detrás. */
export const FRONT = { x: -1410, y: -140, w: 1010, h: 740 };
/** El suelo con los locales y los edificios de atrás, y aparte las luces que se ven de noche. */
export function paintCity(): { ground: HTMLCanvasElement; glow: HTMLCanvasElement; front: HTMLCanvasElement } {
  const p = new Px(G.w, G.h), im = p.ctx.createImageData(G.w, G.h), buf = new Uint32Array(im.data.buffer), color = painter();
  for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) { const a = i + G.x + 0.5, b = (j + G.y + 0.5) * 2; buf[j * G.w + i] = color(Math.floor((a + b) / 2), Math.floor((b - a) / 2)); }
  p.ctx.putImageData(im, 0, 0);
  const glowH = 1216, glow = new Px(G.w, glowH), front = new Px(FRONT.w, FRONT.h), o0 = shift(3);
  const put = (to: Px, s: Sprite, x: number, y: number, z = 0) => { const o = iso(CITY + x, y, z); to.img(s.canvas, Math.round(o.x) - o0 - G.x - s.ox, Math.round(o.y) - G.y - s.oy); };
  towers().forEach((t, i) => {
    const w = t.w * T, d = t.d * T, s = boxSprite(w, d, t.h, { top: shade(t.c, 0.6), south: facade(w, t.h, t.c, i + 3, false), east: facade(d, t.h, shade(t.c, 0.78).startsWith('rgb') ? shade(t.c, 0.78) : t.c, i + 90, false) });
    put(p, s, t.x, t.y); if (t.y > 20) { const o = iso(CITY + t.x, t.y); front.img(s.canvas, Math.round(o.x) - o0 - FRONT.x - s.ox, Math.round(o.y) - FRONT.y - s.oy); }
    glow.ctx.globalCompositeOperation = 'destination-out'; put(glow, s, t.x, t.y); glow.ctx.globalCompositeOperation = 'source-over';
    put(glow, boxSprite(w, d, t.h, { south: facade(w, t.h, t.c, i + 3, true), east: facade(d, t.h, t.c, i + 90, true) }), t.x, t.y);
  });
  // Arboleda detrás de los locales
  const wild = seeded(11); for (let x = -2; x < CITY_W + 16; x += 1.6) if (!STREETS.some((s) => x > s.x - 4 && x < s.x + ROAD_W + 3)) for (const y of x > CITY_W ? [-3, -0.5, 2, 5, 8] : [-3, -0.5]) { const o = iso(CITY + x + wild(), y + wild() * 1.4); tree(p, Math.round(o.x) - o0 - G.x, Math.round(o.y) - G.y, Math.floor(wild() * 9)); }
  for (const [x, y] of [[-6, 3], [-3.5, 4], [-1, 5], [-7, 7], [-2.5, 8], [-5, 10], [-0.8, 10.5], [-8, 11]]) { const o = iso(CITY + x, y); tree(p, Math.round(o.x) - o0 - G.x, Math.round(o.y) - G.y, Math.abs(Math.round(x * 3 + y))); }
  // Locales
  for (const s of SHOPS) {
    const w = (s.w + 1) * T, h = 10 * T, f = new Px(w, h); THEMES[s.id].floor(f, 0, 0, w, h);
    if (s.id === 'cine') f.r(6 * T + 8, 0, 32, h, C.wine).r(6 * T + 10, 0, 1, h, C.gold).r(6 * T + 37, 0, 1, h, C.gold);
    if (s.id === 'libros') f.r(8, 5.5 * T, w - 60, 72, C.pine).r(11, 5.5 * T + 3, w - 66, 66, C.green).r(14, 5.5 * T + 6, w - 72, 1, C.lime);
    if (s.id === 'disco') f.r(4.5 * T - 3, 3.5 * T - 3, 166, 70, C.gold);
    const dx = (s.door - s.x + 0.5) * T; f.r(dx, 9.5 * T - 4, 32, 12, THEMES[s.id].wallDark).r(dx + 3, 9.5 * T - 2, 26, 8, THEMES[s.id].color);
    for (const [n, a] of [[8, 0.16], [4, 0.18]] as const) f.r(0, 8, w, n, `rgba(26,20,35,${a})`);
    const l = lay(f.canvas), o = iso(CITY + s.x - 0.5, s.y - 0.5);
    p.img(l, Math.round(o.x) - o0 - G.x - h, Math.round(o.y) - G.y);
    if (s.y < 13) put(p, backWall(s), s.x - 0.5, s.y - 0.375);
  }
  // Muelle
  const pier = new Px(2 * T, 9 * T); pier.r(0, 0, 32, 144, '#a8784f'); for (let y = 0; y < 144; y += 6) pier.r(0, y, 32, 1, '#7a5238').r((y * 5) % 28, y + 2, 4, 1, '#c29468'); pier.r(0, 0, 2, 144, '#7a5238').r(30, 0, 2, 144, '#7a5238');
  const g = new Iso(2 * T, 9 * T, 8, 12); g.south(0, 144, -10, 32, 10, '#5a3b2c').east(32, 0, -10, 144, 10, '#6a4632'); g.px.img(lay(pier.canvas), g.ox - 144, g.oy);
  put(p, { canvas: g.canvas, ox: g.ox, oy: g.oy, w: 0, d: 0 }, PIER.x, PIER.y);
  // Árboles de los alrededores: solo donde no tapan nada
  const rnd = seeded(5), trees: [number, number][] = [];
  for (let k = 0; k < 900; k++) {
    const x = -44 + rnd() * 170, y = 21 + rnd() * 95, far = x < -12 || (y > CITY_H + 1 && x < PLAZA.x - 3) || (x > CITY_W + 3 && y > 24 && y < 49);
    if (far && ![-3.5, -1, 0, 2.5].some((m) => onRoad(x + m, y) || onRoad(x, y + m) || onRoad(x + m, y + m))) { const o = iso(CITY + x, y); trees.push([Math.round(o.x) - o0 - G.x, Math.round(o.y) - G.y]); }
  }
  trees.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => tree(p, x, y, i));
  return { ground: p.canvas, glow: glow.canvas, front: front.canvas };
}

/** Frentes y medianeras recortadas: sueltos, para que la gente pase por detrás y por delante. */
export function cityWalls(): Part[] {
  const out: Part[] = [], th = 0.375, px = (n: number) => Math.round(n * T);
  const add = (x: number, y: number, w: number, d: number, south: string, east: string, top = '#584470', h = LOW) => out.push({ sprite: boxSprite(px(w), px(d), h, { top, south, east }), x: CITY + x, y });
  for (const s of SHOPS) {
    const t = THEMES[s.id], y = s.y + 9.5 - th / 2, a = s.x - 0.5, b = s.x + s.w + 0.5;
    add(a, y, s.door - a, th, t.wall, t.wallDark); add(s.door + 2, y, b - s.door - 2, th, t.wall, t.wallDark);
    for (const x of [a, b - th]) add(x, s.y, th, y - s.y, t.wallDark, t.wall);
    if (s.y > 13) out.push({ sprite: backWall(s), x: CITY + a, y: s.y - 0.375 });
    for (const dx of [-0.375, 2]) out.push({ sprite: boxSprite(6, 6, 34, { top: C.cream, south: t.color, east: shade(t.color, 0.75) }), x: CITY + s.door + dx, y: s.y + 9.5 - 0.1875 });
  }
  return out;
}

/** Cartel luminoso de un local. */
export function neonSign(name: string, color: string): HTMLCanvasElement {
  const w = textWidth(name), t = new Px(w, 9), p = new Px(w * 2 + 20, 30); drawText(t, name, 0, 1, color);
  p.r(0, 0, p.w, 30, C.ink).r(1, 1, p.w - 2, 28, color).r(3, 3, p.w - 6, 24, C.night).r(4, 4, p.w - 8, 1, C.mauve);
  for (let x = 8; x < p.w - 6; x += 8) p.d(C.white, x, 1, x, 28);
  p.ctx.drawImage(t.canvas, 0, 0, w, 9, 10, 7, w * 2, 18);
  return lean(p.canvas);
}
/** Un auto o colectivo suelto, con su punto de apoyo en el medio. */
export function carSprite(color: string, ahead: boolean, turned: boolean, bus = false): Sprite {
  const { long, wide } = bus ? BUS : CAR, w = turned ? wide : long, d = turned ? long : wide, g = new Iso(w, d, bus ? 34 : 22);
  drawCar(g, 0, 0, color, ahead, turned, bus); g.outline();
  return { canvas: g.canvas, ox: g.ox + (w - d) / 2, oy: g.oy + (w + d) / 4, w, d };
}
/** Cartelito con el nombre de una zona. */
export function zoneSign(name: string): HTMLCanvasElement {
  const w = textWidth(name) + 12, p = new Px(w + 2, 17); p.r(0, 0, w + 2, 17, C.ink).r(1, 1, w, 15, C.night).r(1, 1, w, 1, C.gold).r(1, 15, w, 1, C.gold); drawText(p, name, 7, 5, C.cream); return p.canvas;
}
export function ballFrames(): HTMLCanvasElement[] { return [0, 1, 2].map((f) => { const p = new Px(11, 11); p.ox = p.oy = 1; p.blob(0, 0, 9, 9, C.white).r(1, 7, 7, 1, C.silver); const s = [[3, 3, 7, 1, 1, 7], [5, 4, 1, 2, 7, 7], [2, 5, 6, 2, 5, 7]][f]; for (let i = 0; i < 6; i += 2) p.r(s[i], s[i + 1], 2, 2, C.ink); return p.outline().canvas; }); }
/** Paloma: 0 y 1 picotea, 2 y 3 vuela. */
export function pigeonFrames(): HTMLCanvasElement[] {
  return [0, 1, 2, 3].map((f) => { const p = new Px(13, 12); p.ox = p.oy = 1; const head = f === 1 ? 5 : 2;
    p.r(2, 4, 6, 4, C.grey).r(1, 5, 2, 2, C.slate).r(7, head, 3, 3, C.slate).d(C.leaf, 7, head + 2).d(C.gold, 10, head + 1).d(C.ink, 9, head);
    if (f < 2) p.d(C.coral, 4, 8, 6, 8); else if (f === 2) p.r(3, 0, 4, 4, C.silver); else p.r(3, 7, 4, 3, C.silver);
    return p.outline().canvas; });
}
export function boatCanvas(): HTMLCanvasElement { const p = new Px(42, 48); p.ox = p.oy = 1; for (let i = 0; i < 26; i++) p.r(20 - Math.floor(i * 0.6), 6 + i, Math.floor(i * 0.6), 1, C.white).r(23, 10 + i, Math.floor(i * 0.5), 1, C.coral); p.r(21, 2, 2, 34, C.brown).r(3, 36, 35, 3, C.bone).r(5, 39, 31, 3, C.red).r(8, 42, 25, 2, C.wine); return p.outline().canvas; }
/** Los números van inclinados, como el cartel. */
export function scoreCanvas([a, b]: [number, number]): HTMLCanvasElement {
  const s = `${a}-${b}`, tw = textWidth(s), k = tw * 2 > 42 ? 1 : 2, w = tw * k, t = new Px(tw, 9), p = new Px(46, 48), x0 = Math.round((46 - w) / 2);
  drawText(t, s, 0, 1, C.lime);
  for (let i = 0; i < w; i++) p.ctx.drawImage(t.canvas, Math.floor(i / k), 0, 1, 9, x0 + i, Math.floor((x0 + i) / 2) + (k === 2 ? 4 : 8), 1, 9 * k);
  return p.canvas;
}
