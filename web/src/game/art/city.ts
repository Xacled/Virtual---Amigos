import { BEACH, CITY, CITY_ROOMS, PITCH, PLAZA, type Place, ROAD } from '@la-ofi/core';
import { LOW, T, WALL, iso, shift, siteOf } from '../iso';
import { type Sprite, boxSprite } from './furniture';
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
  const P = PITCH.x - CITY, px0 = P * 16, py0 = PITCH.y * 16, pw = PITCH.w * 16, ph = PITCH.h * 16, cx = (PLAZA.x + PLAZA.w / 2) * 16, cy = 32 * 16, r0 = ROAD.y * 16, r1 = (ROAD.y + ROAD.h) * 16, shore = BEACH.shore * 16;
  return (u: number, v: number) => {
    const n = (Math.imul(u, 73856093) ^ Math.imul(v, 19349663)) >>> 0, speck = n % 97;
    if (v >= r0 && v < r1) {
      if (v < r0 + 2 || v >= r1 - 2) return curb;
      for (const s of SHOPS) if (u >= s.door * 16 - 6 && u < s.door * 16 + 38) return (v - r0 - 2) % 12 < 7 ? zebra : road;
      if (Math.abs(v - (r0 + r1) / 2) <= 1 && ((u % 48) + 48) % 48 < 28) return line;
      return speck < 5 ? road2 : road;
    }
    if ((v >= 12.5 * 16 && v < r0) || (v >= r1 && v < r1 + 32)) return u % 16 === 0 || v % 16 === 0 ? joint : ((u >> 4) + (v >> 4)) & 1 ? walk : walk2;
    if (v < 41 || (u > 72 * 16 && v < r0)) return n % 211 < 3 ? [flowerA, flowerB, white][n % 3] : speck < 5 ? grassA : speck < 10 ? grassB : grass;
    if (v < r0 || (u < 0 && u > -11 * 16 && v < 48 * 16)) return speck < 6 ? yard2 : yard;
    if (u >= BEACH.x * 16 - 8) {
      const nx = u - 62 * 16, ny = v - 24 * 16; if (nx >= 0 && ny >= 0 && nx < 112 && ny < 112 && (nx < 2 || ny < 2 || nx > 109 || ny > 109)) return white;
      const w = shore + Math.round(4 * Math.sin(u / 23) + 3 * Math.sin(u / 9));
      if (u < BEACH.x * 16 && v > shore - 10) return rock;
      if (v < w - 7) return speck < 9 ? sand2 : sand;
      if (v < w) return wet;
      if (v < w + 3) return foam;
      return v > w + 90 && (u + v * 3) % 61 < 2 ? sea2 : (u * 2 + v * 5) % 83 < 3 ? sea2 : v > w + 150 ? sea3 : sea;
    }
    if (u >= PLAZA.x * 16 && u < (PLAZA.x + PLAZA.w) * 16 && v < (PLAZA.y + PLAZA.h) * 16) {
      const du = u - cx, dv = v - cy, d = Math.hypot(du, dv), edge = Math.min(u - PLAZA.x * 16, (PLAZA.x + PLAZA.w) * 16 - u, v - PLAZA.y * 16, (PLAZA.y + PLAZA.h) * 16 - v);
      if (d < 92 || Math.abs(du) < 26 || Math.abs(dv) < 26 || edge < 20) return d > 80 && d < 86 ? ring : d < 80 ? (Math.floor(d / 9) + Math.floor((Math.atan2(dv, du) + 4) * 5)) & 1 ? tileA : tileB : u % 8 === 0 || v % 8 === 0 ? tileC : ((u >> 3) + (v >> 3)) & 1 ? tileA : tileB;
      return n % 211 < 7 ? [flowerA, flowerB, white][n % 3] : speck < 12 ? lawn2 : lawn;
    }
    if (u >= px0 - 2 && u < px0 + pw + 2 && v >= py0 - 2 && v < py0 + ph + 2) {
      const x = u - px0, y = v - py0, side = Math.min(x, pw - 1 - x), c = Math.hypot(x - pw / 2, y - ph / 2), box = Math.abs(y - ph / 2);
      if (x < 1 || y < 1 || x >= pw - 1 || y >= ph - 1 || Math.abs(x - pw / 2) < 1 || Math.abs(c - 34) < 1 || c < 2.5 || (Math.abs(side - 46) < 1 && box < 56) || (Math.abs(box - 56) < 1 && side < 46)) return white;
      return (x >> 5) & 1 ? pitchA : pitchB;
    }
    return speck < 5 ? grassA : speck < 10 ? grassB : grass;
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
  for (const [y, lo, hi] of [[-15, 150, 270], [-8.5, 80, 190]] as const) for (let x = -14; x < 84;) { const w = 4 + Math.floor(rnd() * 3); out.push({ x, y: y + Math.floor(rnd() * 2), w, d: 4, h: Math.round(lo + rnd() * (hi - lo)), c: cs[Math.floor(rnd() * cs.length)] }); x += w + 0.5; }
  for (let y = 23; y < 46;) { const d = 4 + Math.floor(rnd() * 2); out.push({ x: -9 + Math.floor(rnd() * 2), y, w: 5, d, h: Math.round(70 + rnd() * 110), c: cs[Math.floor(rnd() * cs.length)] }); y += d + 0.5; }
  return out.sort((a, b) => a.y + a.d + a.x - (b.y + b.d + b.x));
}

/** Edificios de este lado de la avenida: van aparte, para que los autos pasen por detrás. */
export const FRONT = { x: -970, y: -140, w: 570, h: 640 };
/** El suelo con los locales y los edificios de atrás, y aparte las luces que se ven de noche. */
export function paintCity(): { ground: HTMLCanvasElement; glow: HTMLCanvasElement; front: HTMLCanvasElement } {
  const p = new Px(G.w, G.h), im = p.ctx.createImageData(G.w, G.h), buf = new Uint32Array(im.data.buffer), color = painter();
  for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) { const a = i + G.x + 0.5, b = (j + G.y + 0.5) * 2; buf[j * G.w + i] = color(Math.floor((a + b) / 2), Math.floor((b - a) / 2)); }
  p.ctx.putImageData(im, 0, 0);
  const glowH = 1100, glow = new Px(G.w, glowH), front = new Px(FRONT.w, FRONT.h), o0 = shift(3);
  const put = (to: Px, s: Sprite, x: number, y: number, z = 0) => { const o = iso(CITY + x, y, z); to.img(s.canvas, Math.round(o.x) - o0 - G.x - s.ox, Math.round(o.y) - G.y - s.oy); };
  towers().forEach((t, i) => {
    const w = t.w * T, d = t.d * T, s = boxSprite(w, d, t.h, { top: shade(t.c, 0.6), south: facade(w, t.h, t.c, i + 3, false), east: facade(d, t.h, shade(t.c, 0.78).startsWith('rgb') ? shade(t.c, 0.78) : t.c, i + 90, false) });
    put(p, s, t.x, t.y); if (t.y > 20) { const o = iso(CITY + t.x, t.y); front.img(s.canvas, Math.round(o.x) - o0 - FRONT.x - s.ox, Math.round(o.y) - FRONT.y - s.oy); }
    glow.ctx.globalCompositeOperation = 'destination-out'; put(glow, s, t.x, t.y); glow.ctx.globalCompositeOperation = 'source-over';
    put(glow, boxSprite(w, d, t.h, { south: facade(w, t.h, t.c, i + 3, true), east: facade(d, t.h, t.c, i + 90, true) }), t.x, t.y);
  });
  // Arboleda detrás de los locales
  const wild = seeded(11); for (let x = -2; x < 88; x += 1.6) for (const y of x > 73 ? [-3, -0.5, 2, 5, 8] : [-3, -0.5]) { const o = iso(CITY + x + wild(), y + wild() * 1.4); tree(p, Math.round(o.x) - o0 - G.x, Math.round(o.y) - G.y, Math.floor(wild() * 9)); }
  // La Ofi, con la puerta por donde se vuelve
  const oh = 150, od = 6 * T, brick = (w: number) => { const q = new Px(w, oh); q.r(0, 0, w, oh, '#b0604c'); for (let y = 0; y < oh; y += 4) { q.r(0, y + 3, w, 1, '#8c4640'); for (let x = (y % 8) * 1.5; x < w; x += 12) q.r(x, y, 1, 3, '#8c4640'); } q.r(0, 0, w, 4, C.night); for (let y = 34; y < 90; y += 28) for (let x = 8; x < w - 26; x += 34) windowOn(q, x, y, 22); return q; };
  const face = brick(od), y0 = 10, door = 8;
  face.r(door - 3, oh - 40, 46, 40, C.ink).r(door - 2, oh - 39, 44, 39, C.gold).r(door + 1, oh - 36, 38, 36, C.bark).r(door + 3, oh - 34, 16, 32, C.sky).r(door + 21, oh - 34, 16, 32, C.sky).r(door + 3, oh - 34, 16, 4, C.ice).r(door + 21, oh - 34, 16, 4, C.ice).r(door - 6, oh - 45, 52, 6, C.red).r(20, 10, 72, 16, C.ink).r(21, 11, 70, 14, C.night); drawText(face, 'LA OFI', 38, 15, C.gold);
  const ofi = boxSprite(6 * T, od, oh, { top: '#584470', south: brick(6 * T).canvas, east: face.canvas }); put(p, ofi, -5.1, y0);
  glow.ctx.globalCompositeOperation = 'destination-out'; put(glow, ofi, -5.1, y0); glow.ctx.globalCompositeOperation = 'source-over';
  // Locales
  for (const s of SHOPS) {
    const w = (s.w + 1) * T, h = 10 * T, f = new Px(w, h); THEMES[s.id].floor(f, 0, 0, w, h);
    if (s.id === 'cine') f.r(6 * T + 8, 0, 32, h, C.wine).r(6 * T + 10, 0, 1, h, C.gold).r(6 * T + 37, 0, 1, h, C.gold);
    if (s.id === 'libros') f.r(8, 5.5 * T, w - 60, 72, C.pine).r(11, 5.5 * T + 3, w - 66, 66, C.green).r(14, 5.5 * T + 6, w - 72, 1, C.lime);
    if (s.id === 'disco') f.r(4.5 * T - 3, 3.5 * T - 3, 166, 70, C.gold);
    const dx = (s.door - s.x + 0.5) * T; f.r(dx, 9.5 * T - 4, 32, 12, THEMES[s.id].wallDark).r(dx + 3, 9.5 * T - 2, 26, 8, THEMES[s.id].color);
    for (const [n, a] of [[8, 0.16], [4, 0.18]] as const) f.r(0, 8, w, n, `rgba(26,20,35,${a})`);
    const l = lay(f.canvas), o = iso(CITY + s.x - 0.5, 2.5);
    p.img(l, Math.round(o.x) - o0 - G.x - h, Math.round(o.y) - G.y);
    put(p, boxSprite(w, 6, WALL, { top: '#584470', south: shopWall(s.id, w), east: '#2c2140' }), s.x - 0.5, 2.625);
  }
  // Muelle
  const pier = new Px(2 * T, 9 * T); pier.r(0, 0, 32, 144, '#a8784f'); for (let y = 0; y < 144; y += 6) pier.r(0, y, 32, 1, '#7a5238').r((y * 5) % 28, y + 2, 4, 1, '#c29468'); pier.r(0, 0, 2, 144, '#7a5238').r(30, 0, 2, 144, '#7a5238');
  const g = new Iso(2 * T, 9 * T, 8, 12); g.south(0, 144, -10, 32, 10, '#5a3b2c').east(32, 0, -10, 144, 10, '#6a4632'); g.px.img(lay(pier.canvas), g.ox - 144, g.oy);
  put(p, { canvas: g.canvas, ox: g.ox, oy: g.oy, w: 0, d: 0 }, 58, 33);
  // Árboles de los alrededores: solo donde no tapan nada
  const rnd = seeded(5), trees: [number, number][] = [];
  for (let k = 0; k < 420; k++) { const x = -40 + rnd() * 86, y = 24 + rnd() * 62; if ((y > 47 && x < 46) || (x < -13 && y > 24)) { const o = iso(CITY + x, y); trees.push([Math.round(o.x) - o0 - G.x, Math.round(o.y) - G.y]); } }
  trees.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => tree(p, x, y, i));
  return { ground: p.canvas, glow: glow.canvas, front: front.canvas };
}

/** Frentes y medianeras recortadas: sueltos, para que la gente pase por detrás y por delante. */
export function cityWalls(): Part[] {
  const out: Part[] = [], th = 0.375, px = (n: number) => Math.round(n * T);
  const add = (x: number, y: number, w: number, d: number, south: string, east: string, top = '#584470', h = LOW) => out.push({ sprite: boxSprite(px(w), px(d), h, { top, south, east }), x: CITY + x, y });
  for (const s of SHOPS) {
    const t = THEMES[s.id], y = 12.5 - th / 2, a = s.x - 0.5, b = s.x + s.w + 0.5;
    add(a, y, s.door - a, th, t.wall, t.wallDark); add(s.door + 2, y, b - s.door - 2, th, t.wall, t.wallDark);
    for (const x of [a, b - th]) add(x, 3, th, y - 3, t.wallDark, t.wall);
    for (const dx of [-0.375, 2]) out.push({ sprite: boxSprite(6, 6, 34, { top: C.cream, south: t.color, east: shade(t.color, 0.75) }), x: CITY + s.door + dx, y: 12.5 - 0.1875 });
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
/** Autos y colectivo. ahead = va hacia la derecha: se le ven los faros; si no, las luces de atrás. */
export function carSprite(color: string, ahead: boolean, bus = false): Sprite {
  const w = bus ? 76 : 42, h = bus ? 26 : 9, g = new Iso(w, 20, bus ? 32 : 20), dark = shade(color, 0.72), side = new Px(w, h), front = new Px(18, h);
  side.r(0, 0, w, h, color).r(0, h - 3, w, 3, dark); front.r(0, 0, 18, h, dark).r(1, h - 5, 4, 3, ahead ? C.cream : C.red).r(13, h - 5, 4, 3, ahead ? C.cream : C.red);
  if (bus) { for (let x = 4; x < w - 8; x += 11) side.r(x, 4, 8, 8, C.ice).r(x, 4, 8, 2, C.white); side.r(0, 15, w, 2, C.gold); front.r(2, 3, 14, 10, C.ice).r(2, 3, 14, 2, C.white); }
  for (const x of [6, w - 14]) g.box(x, 2, 0, 8, 17, 4, C.ink);
  g.box(0, 1, 3, w, 18, h, { top: shade(color, 1.12), south: side.canvas, east: front.canvas });
  if (!bus) { const c = new Px(24, 7); c.r(0, 0, 24, 7, C.ink).r(2, 1, 9, 5, C.ice).r(13, 1, 9, 5, C.ice); const f = new Px(14, 7); f.r(0, 0, 14, 7, C.ink).r(1, 1, 12, 5, C.sky); g.box(9, 3, 12, 24, 14, 7, { top: color, south: c.canvas, east: f.canvas }); }
  g.outline();
  return { canvas: g.canvas, ox: g.ox, oy: g.oy, w, d: 20 };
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
