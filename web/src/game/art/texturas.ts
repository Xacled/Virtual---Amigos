import { Px } from './pixels';

/** Pisos, paredes y alfombras de las casas. Se dibujan con la misma definición que los muebles: 3 píxeles por cada uno del mapa. */
export const K = 3;
/** Un cuadro del piso, en estos píxeles. */
export const TILE = 16 * K;

export const mix = (a: string, b: string, k: number) => { const f = (s: number) => Math.round(((parseInt(a.slice(1), 16) >> s) & 255) * (1 - k) + ((parseInt(b.slice(1), 16) >> s) & 255) * k); return `#${[16, 8, 0].map((s) => f(s).toString(16).padStart(2, '0')).join('')}`; };
export const dark = (c: string, k: number) => mix(c, '#241a34', k);
export const lite = (c: string, k: number) => mix(c, '#ffffff', k);

export type Fill = (p: Px, w: number, h: number) => void;
const known = new Map<string, number>();
/** El color como lo guarda un lienzo, para pintar punto por punto. */
export const num = (c: string) => { let n = known.get(c); if (n === undefined) { const v = parseInt(c.slice(1), 16); known.set(c, (n = (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0)); } return n; };
/** Pinta punto por punto. null = no toca ese punto. */
export function dots(p: Px, w: number, h: number, at: (x: number, y: number) => string | null) {
  const im = p.ctx.getImageData(0, 0, w, h), out = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = at(x, y); if (c) out[y * w + x] = num(c); }
  p.ctx.putImageData(im, 0, 0);
}
/** Azar estable entre 0 y 1. */
export const rnd = (a: number, b: number, s = 0) => { let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 2147483647)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32; };
/** Manchas suaves, para las vetas del mármol y la piedra. */
export const cloud = (x: number, y: number, size: number, s: number) => { const X = x / size, Y = y / size, a = Math.floor(X), b = Math.floor(Y), f = (t: number) => t * t * (3 - 2 * t), u = f(X - a), v = f(Y - b); return (rnd(a, b, s) * (1 - u) + rnd(a + 1, b, s) * u) * (1 - v) + (rnd(a, b + 1, s) * (1 - u) + rnd(a + 1, b + 1, s) * u) * v; };
export const mod = (a: number, n: number) => ((a % n) + n) % n;

/* ───────── Madera ───────── */
/** Una tabla: along = a lo largo, across = a lo ancho, wide = su ancho. Devuelve el tono de ese punto. */
function grain(tones: string[], vein: string, along: number, across: number, wide: number, id: number, row: number): string {
  const base = tones[Math.floor(rnd(id, row, 1) * tones.length)];
  // Un nudo de vez en cuando, y las vetas que lo rodean.
  const knot = rnd(id, row, 2) < 0.16 ? 24 + rnd(id, row, 3) * 50 : -99, kd = Math.hypot((along - knot) / 2.1, across - wide / 2);
  if (kd < 1.3) return dark(vein, 0.25); if (kd < 2.6) return vein; if (kd < 3.6) return base;
  for (let v = 0; v < 3; v++) {
    const y = 3 + Math.floor(rnd(id * 3 + v, row, 4) * (wide - 5)), from = rnd(id * 3 + v, row, 5) * 70, len = 14 + rnd(id * 3 + v, row, 6) * 46, bend = along > from + len * 0.55 ? 1 : 0;
    if (across === y + bend && along > from && along < from + len) return vein;
  }
  return base;
}
export const planks = (c: string, wide = 16, long = 120): Fill => {
  const tones = [c, lite(c, 0.06), dark(c, 0.05), lite(c, 0.03), dark(c, 0.09)], vein = dark(c, 0.15), seam = dark(c, 0.42), hi = lite(c, 0.17);
  return (p, w, h) => dots(p, w, h, (x, y) => {
    const row = Math.floor(y / wide), X = x + Math.floor(rnd(row, 7) * long), id = Math.floor(X / long), a = X % long, b = y % wide;
    if (b === 0 || a === 0) return seam; if (b === 1 || a === 1) return hi;
    if ((a === 5 || a === long - 4) && (b === 4 || b === wide - 4)) return seam;
    return grain(tones, vein, a, b, wide, id, row);
  });
};
export const chevron = (c: string): Fill => {
  const col = 36, wide = 12, tones = [c, lite(c, 0.04), dark(c, 0.04), lite(c, 0.02)], vein = dark(c, 0.1), seam = dark(c, 0.26), hi = lite(c, 0.1);
  return (p, w, h) => dots(p, w, h, (x, y) => {
    const n = Math.floor(x / col), q = x % col, t = y + (n % 2 ? col - q : q), b = mod(t, wide), id = Math.floor(t / wide);
    if (q === 0 || b === 0) return seam; if (b === 1) return hi;
    return grain(tones, vein, q, b, wide, id, n);
  });
};
/** Tablas verticales, para la pared. */
const boards = (c: string): Fill => {
  const wide = 27, tones = [c, lite(c, 0.05), dark(c, 0.07), lite(c, 0.02)], vein = dark(c, 0.17), seam = dark(c, 0.5), hi = lite(c, 0.16), foot = 16;
  return (p, w, h) => { dots(p, w, h, (x, y) => { const id = Math.floor(x / wide), b = x % wide; return b < 2 ? seam : b === 2 ? hi : b === wide - 1 ? vein : grain(tones, vein, y, b, wide, id, 3); }); skirt(p, w, h, dark(c, 0.3), foot); };
};

/* ───────── Paredes ───────── */
export function skirt(p: Px, w: number, h: number, c: string, tall: number) { p.r(0, h - tall, w, tall, c).r(0, h - tall - 1, w, 1, dark(c, 0.45)).r(0, h - tall, w, 2, lite(c, 0.28)).r(0, h - tall + 4, w, 1, dark(c, 0.16)).r(0, h - 3, w, 3, dark(c, 0.3)); }
/** Ladrillos o tablas, como en la fachada. */
export function siding(p: Px, w: number, h: number, c: string, brick: boolean) {
  if (brick) {
    const tones = [c, lite(c, 0.08), dark(c, 0.08), lite(c, 0.03), dark(c, 0.03), lite(c, 0.14)], joint = dark(c, 0.3), hi = lite(c, 0.24), low = dark(c, 0.17);
    dots(p, w, h, (x, y) => {
      const r = Math.floor(y / 12), X = x + (r % 2) * 13, n = Math.floor(X / 26), a = X % 26, b = y % 12;
      if (b < 2 || a < 2) return joint; const tone = tones[Math.floor(rnd(n, r, 8) * tones.length)];
      if ((a === 2 || a === 25) && (b === 2 || b === 11)) return joint;
      if (b === 2) return hi; if (b === 11 || a === 25) return low; if (rnd(x >> 1, y >> 1, 9) < 0.035) return low;
      return tone;
    });
    return;
  }
  const line = dark(c, 0.26), low = dark(c, 0.09), hi = lite(c, 0.32), vein = dark(c, 0.05);
  dots(p, w, h, (x, y) => {
    const r = Math.floor(y / 18), b = y % 18, long = 210, X = x + Math.floor(rnd(r, 11) * long);
    if (b === 17) return line; if (b === 16) return low; if (X % long === 0) return line; if (b === 0) return hi;
    const id = Math.floor(X / 46); return b === 4 + Math.floor(rnd(id, r, 12) * 10) && X % 46 < 14 + rnd(id, r, 13) * 26 ? vein : c;
  });
}
/** Empapelado con zócalo de paneles y una moldura. */
export const paper = (c: string, motif: (x: number, y: number) => string | null, trim = '#f3ecdd'): Fill => (p, w, h) => {
  p.r(0, 0, w, h, c); dots(p, w, h, motif);
  const top = h - 42, low = dark(trim, 0.2), mid = dark(trim, 0.09), hi = lite(trim, parseInt(trim.slice(1, 3), 16) < 192 ? 0.14 : 0.6);
  p.r(0, top, w, 42, trim).r(0, top - 2, w, 2, dark(c, 0.28)).r(0, top, w, 2, hi).r(0, top + 4, w, 1, low).r(0, top + 5, w, 1, mid);
  for (let x = 6; x < w; x += 42) p.r(x, top + 10, 34, 19, low).r(x + 1, top + 11, 33, 18, hi).r(x + 1, top + 11, 32, 17, mid).r(x + 4, top + 14, 27, 12, trim);
  p.r(0, h - 9, w, 9, mid).r(0, h - 9, w, 1, low).r(0, h - 8, w, 1, hi).r(0, h - 2, w, 2, low);
};
/** Una florcita del mismo tono, salteada. */
const sprig = (c: string) => { const a = dark(c, 0.09), b = lite(c, 0.3), F = ['..a..', '.aba.', 'abbba', '.aba.', '..a..', '..a..', 'a.a.a', '.aaa.', '..a..']; return (x: number, y: number) => { const r = Math.floor(y / 21), X = mod(x + (r % 2) * 15, 30) - 12, Y = (y % 21) - 6, k = F[Y]?.[X]; return k === 'a' ? a : k === 'b' ? b : null; }; };
const plain = (c: string) => paper(c, sprig(c));
export const PAPERS: Record<string, Fill> = {
  crema: plain('#f0dcb4'), celeste: plain('#a9d0e4'), menta: plain('#a9d8bd'), rosa: plain('#eebcc6'),
  rayas: paper('#ecdcb8', (x) => { const q = x % 36; return q < 16 ? (q === 0 || q === 15 ? '#a9625a' : q === 2 || q === 13 ? '#d79c8b' : '#c98a7a') : q === 25 || q === 26 ? '#d9bf93' : null; }),
  lunares: paper('#7f93c9', (x, y) => { const r = Math.floor(y / 18), d = Math.hypot(mod(x + (r % 2) * 18, 36) - 17.5, (y % 18) - 8.5); return d < 3.4 ? '#f7eed8' : d < 4.4 ? '#6d80b8' : null; }),
  ladrillo: (p, w, h) => { siding(p, w, h, '#b5604a', true); skirt(p, w, h, '#7d5744', 14); },
  madera: boards('#a8713f'),
  noche: paper('#2b3166', (x, y) => {
    const X = Math.floor(x / 26), Y = Math.floor(y / 22), a = Math.abs((x % 26) - 7 - Math.floor(rnd(X, Y, 14) * 12)), b = Math.abs((y % 22) - 6 - Math.floor(rnd(X, Y, 15) * 10)), k = rnd(X, Y, 16);
    if (k < 0.16) return a + b < 2 ? '#fffbe6' : (a === 0 && b < 6) || (b === 0 && a < 6) || (a < 3 && b < 3 && a + b < 4) ? '#f8d873' : null;
    if (k < 0.5) return a + b < 2 ? '#fff3c4' : null; if (k < 0.8) return a + b === 0 ? '#aab4e8' : null; return null;
  }, '#4a4f8c'),
};
export function tiled(p: Px, w: number, h: number) { dots(p, w, h, (x, y) => { const a = x % 18, b = y % 18; return a < 1 || b < 1 ? '#b9c4c6' : a === 1 || b === 1 ? '#ffffff' : a === 17 || b === 17 ? '#dcdfdb' : a > 3 && a < 8 && b === 4 ? '#ffffff' : '#f1efe8'; }); }

/* ───────── Pisos ───────── */
/** Damero de cerámica: junta, canto con luz y un brillo. */
export const checker = (a: string, b: string, n: number, joint: string, veins = false): Fill => {
  const set = (c: string) => ({ c, hi: lite(c, 0.4), low: dark(c, 0.12), vein: c === a ? dark(c, 0.1) : lite(c, 0.14) }), A = set(a), B = set(b);
  return (p, w, h) => dots(p, w, h, (x, y) => {
    const X = Math.floor(x / n), Y = Math.floor(y / n), u = x % n, v = y % n, q = (X + Y) % 2 ? B : A; if (u === 0 || v === 0) return joint;
    if (u === 1 || v === 1) return q.hi; if (u === n - 1 || v === n - 1) return q.low;
    if (veins) { const s = X * 7 + Y * 13, m = cloud(x + cloud(x, y, 13, s) * 16, y, 19, s + 1); if (Math.abs(m - 0.5) < 0.022) return q.vein; }
    else if (v === 4 && u > 3 && u < n * 0.4) return q.hi;
    return q.c;
  });
};
/** Moqueta con rombos apenas marcados. */
export const carpet = (c: string): Fill => { const t = [c, lite(c, 0.07), dark(c, 0.08), c], hi = lite(c, 0.2), low = dark(c, 0.2); return (p, w, h) => dots(p, w, h, (x, y) => { const X = x >> 1, Y = y >> 1, u = mod(x, 48) - 24, v = mod(y, 48) - 24, d = Math.abs(u) + Math.abs(v); if (d > 21 && d < 24) return (x + y) % 3 ? low : c; if (d < 4) return hi; return t[Math.floor(rnd(X, Y, 20) * 4)]; }); };
export const FLOORING: Record<string, Fill> = {
  claro: planks('#dfba88'), roble: planks('#c98a55'), nogal: planks('#7f4f3a'), espiga: chevron('#bd8754'),
  ajedrez: checker('#efeae0', '#474a60', TILE, '#7f7f8e', true),
  azulejo: (p, w, h) => {
    checker('#e9f1ee', '#e1ebe9', 24, '#a9c0c4')(p, w, h); const deep = '#3f76a3', blue = '#6ba3c8';
    // Una flor donde se juntan cuatro azulejos.
    dots(p, w, h, (x, y) => { const u = mod(x, 48) - 24, v = mod(y, 48) - 24, a = Math.abs(u), b = Math.abs(v), d = Math.hypot(a, b); if (!u || !v) return d < 3 ? '#f2c65a' : null; if (d < 3) return '#f2c65a'; const s = Math.min(Math.hypot(a - 6.5, b), Math.hypot(a, b - 6.5)); if (s < 3) return blue; if (s < 4.1) return deep; return Math.abs(a - b) < 1.2 && a > 5 && a < 11 ? deep : null; });
  },
  moqueta: carpet('#8a6fae'),
  piedra: (p, w, h) => {
    const joint = '#77737f', tones = ['#b0adb7', '#a7a4af', '#b9b6bf', '#a29eaa'], sets = tones.map((c) => ({ c, hi: lite(c, 0.28), low: dark(c, 0.14), spot: dark(c, 0.06) }));
    dots(p, w, h, (x, y) => {
      const r = Math.floor(y / 32), X = x + Math.floor(rnd(r, 21) * 90), pair = Math.floor(X / 110), cut = 42 + Math.floor(rnd(pair, r, 22) * 26), q = X % 110, right = q >= cut, a = right ? q - cut : q, wide = right ? 110 - cut : cut, b = y % 32, s = sets[Math.floor(rnd(pair * 2 + +right, r, 23) * 4)];
      const ea = Math.min(a, wide + 1 - a), eb = Math.min(b, 33 - b); if (a < 2 || b < 2 || ea + eb < 7) return joint;
      if (b === 2 || a === 2) return s.hi; if (b === 31 || a === wide - 1) return s.low;
      const m = cloud(x, y, 9, 24); return m > 0.72 ? s.spot : Math.abs(cloud(x, y, 26, 25) - 0.5) < 0.012 ? s.low : s.c;
    });
  },
};

/* ───────── Ventanas ───────── */
export function pane(p: Px, x: number, y: number, w: number, h: number, trim: string) {
  const edge = dark(trim, 0.6), low = dark(trim, 0.2), hi = lite(trim, 0.45), mx = x + (w >> 1), my = y + (h >> 1);
  p.r(x - 9, y - 9, w + 18, h + 18, edge).r(x - 7, y - 7, w + 14, h + 14, trim).r(x - 7, y - 7, w + 14, 2, hi).r(x - 7, y - 7, 2, h + 14, hi).r(x + w + 5, y - 7, 2, h + 14, low).r(x - 2, y - 2, w + 4, h + 4, edge);
  const im = new Px(w, h), sky = ['#6fb9e4', '#83c5ea', '#98d2ef', '#afdff4'];
  dots(im, w, h, (a, b) => { const g = mod(a + b, w + 14); const base = sky[Math.min(3, Math.floor((b + ((a + b) % 2) * 2) / (h / 4)))]; return b < h * 0.8 && ((g > 16 && g < 22) || g === 25) ? lite(base, 0.45) : base; });
  for (const [a, b, n] of [[0.56, 0.62, 18], [0.6, 0.54, 10], [0.08, 0.76, 14]]) im.r(Math.round(a * w), Math.round(b * h), n, 4, '#ffffff').r(Math.round(a * w) - 2, Math.round(b * h) + 2, n + 5, 3, '#eef9fd');
  p.img(im.canvas, x, y).r(x, y, w, 3, 'rgba(36,26,52,.22)').r(x, y, 3, h, 'rgba(36,26,52,.16)');
  p.r(mx - 3, y, 6, h, trim).r(mx + 2, y, 1, h, low).r(mx - 3, y, 1, h, hi).r(x, my - 3, w, 5, trim).r(x, my + 2, w, 1, low).r(x, my - 3, w, 1, hi);
  p.r(x - 13, y + h + 6, w + 26, 9, edge).r(x - 12, y + h + 6, w + 24, 6, trim).r(x - 12, y + h + 6, w + 24, 2, hi).r(x - 12, y + h + 11, w + 24, 1, low).r(x - 10, y + h + 15, w + 20, 3, 'rgba(36,26,52,.18)');
}

/** Una ventana sobre un dibujo medido en píxeles del mapa: x, y, w, h son los del vidrio. k oscurece las que dan al costado. */
export function glass(p: Px, x: number, y: number, w: number, h: number, trim: string, k = 0) {
  const c = new Px(w * K + 30, h * K + 33), g = c.ctx; pane(c, 15, 12, w * K, h * K, trim);
  if (k) { g.globalCompositeOperation = 'source-atop'; c.r(0, 0, c.w, c.h, `rgba(36,26,52,${k})`); g.globalCompositeOperation = 'source-over'; }
  p.img(c.canvas, x - 5, y - 4);
}
/** Rellena un rectángulo, en píxeles del mapa, con un dibujo a toda definición. */
export function fill(p: Px, f: Fill, x: number, y: number, w: number, h: number) { const c = new Px(Math.round(w * K), Math.round(h * K)); f(c, c.w, c.h); p.img(c.canvas, x, y); }

/* ───────── Alfombras ───────── */
/** Tejida, con guarda, rombos en el medio y flecos en las puntas. Vista desde arriba. */
export function rug(tw: number, th: number, c: string, e: string): Px {
  const W = tw * TILE, H = th * TILE, p = new Px(W, H), wide = W >= H, L = wide ? W : H, S = wide ? H : W, m = 9, n = L - m * 2, s = S - m * 2, step = n / Math.max(1, Math.round(n / 66));
  const line = dark(c, 0.42), c2 = dark(c, 0.09), e2 = dark(e, 0.12), deep = dark(c, 0.22), big = Math.min(17, s / 2 - 17);
  dots(p, W, H, (x, y) => {
    const u = (wide ? x : y) - m, v = (wide ? y : x) - m, end = u < 0 ? -u : u - n + 1;
    if (v < 0 || v >= s) return null; if (end > 0) return end <= 7 && v % 4 < 2 ? (end > 5 && v % 8 < 2 ? null : v % 8 < 4 ? e : e2) : null;
    const d = Math.min(u, v, n - 1 - u, s - 1 - v), alt = (x + y) % 2 === 0, A = alt ? c : c2, B = alt ? e : e2;
    if (d < 1) return line; if (d < 4) return A; if (d === 4) return deep;
    if (d < 11) { const side = Math.min(v, s - 1 - v) === d, q = mod(side ? u : v, 12); return Math.abs(q - 6) < d - 4 ? A : B; }
    if (d === 11) return deep; if (d < 14) return A; if (d === 14) return B; if (d === 15) return A;
    const a = Math.abs(mod(u, step) - step / 2), b = Math.abs(v - (s - 1) / 2), r = a * 0.75 + b, z = (step / 2 - a) + b;
    if (big > 3) { if (r < big * 0.22) return B; if (r < big * 0.5) return deep; if (r < big * 0.62) return A; if (r < big) return B; if (r < big + 1.5) return deep; if (z < 3.5) return B; }
    return A;
  });
  return p;
}
