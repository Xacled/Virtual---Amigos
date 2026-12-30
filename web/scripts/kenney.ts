/**
 * Dibuja los modelos 3D de Kenney (kenney.nl, dominio público) con el ángulo, la luz, el detalle y el contorno del juego.
 * Correr con `npm run kenney`. Lee `arte/kenney` y deja `src/assets/nueva.png` y `nueva.json`, para la ciudad nueva.
 */
import { readFileSync } from 'node:fs';
import { HD } from '../src/game/art/hd/kit';
import { type V3, contour, darken, inked, norm } from '../src/game/art/solid';
import { MODELS, type Kenney } from '../src/game/art/kenney';
import { type Item, type Pic, readPng, saveSheet, trim } from './hoja';

const here = (p: string) => new URL(`../../arte/kenney/${p}`, import.meta.url);
/** Un triángulo: puntas, dirección de cada punta y color por punto. */
interface Tri { p: [V3, V3, V3]; n: V3; uv?: [number, number][]; c: V3 }
type M = number[];
const mul = (a: M, b: M): M => Array.from({ length: 16 }, (_, i) => { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k]; return s; });
const local = (n: { matrix?: M; translation?: V3; rotation?: M; scale?: V3 }): M => {
  if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [a, b, c] = n.scale ?? [1, 1, 1], t = n.translation ?? [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, t[0], t[1], t[2], 1];
};
const at = (m: M, [x, y, z]: V3): V3 => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

/** Los triángulos de un archivo GLB, con y hacia arriba como los guarda Kenney. */
function readGlb(file: string): Tri[] {
  const b = readFileSync(here(file)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = b.subarray(28 + n), out: Tri[] = [];
  const read = (i: number): number[][] => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type as 'VEC3']!, step = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType as 5126]!, from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), row = v.byteStride ?? size * step;
    return Array.from({ length: a.count }, (_, r) => Array.from({ length: size }, (_, c) => { const o = from + r * row + c * step; return a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5125 ? bin.readUInt32LE(o) : a.componentType === 5123 ? bin.readUInt16LE(o) : bin[o]; }));
  };
  const walk = (i: number, m: M) => {
    const o = j.nodes[i], w = mul(m, local(o));
    if (o.mesh !== undefined) for (const q of j.meshes[o.mesh].primitives) {
      const pos = (read(q.attributes.POSITION) as V3[]).map((p) => at(w, p)), idx = q.indices === undefined ? pos.map((_, k) => k) : read(q.indices).map((v) => v[0]), mat = j.materials?.[q.material]?.pbrMetallicRoughness ?? {}, base = (mat.baseColorFactor ?? [1, 1, 1]).slice(0, 3).map((v: number) => v * 255) as V3;
      const move = mat.baseColorTexture?.extensions?.KHR_texture_transform, uv = mat.baseColorTexture && (read(q.attributes.TEXCOORD_0) as [number, number][]).map(([u, v]): [number, number] => [u * (move?.scale?.[0] ?? 1) + (move?.offset?.[0] ?? 0), v * (move?.scale?.[1] ?? 1) + (move?.offset?.[1] ?? 0)]);
      for (let k = 0; k < idx.length; k += 3) {
        const [a, c, d] = [idx[k], idx[k + 1], idx[k + 2]], [A, B, C] = [pos[a], pos[c], pos[d]], e = B.map((v, s) => v - A[s]), f = C.map((v, s) => v - A[s]);
        out.push({ p: [A, B, C], n: norm([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]), c: base, ...(uv && { uv: [uv[a], uv[c], uv[d]] }) });
      }
    }
    for (const c of o.children ?? []) walk(c, w);
  };
  for (const i of j.scenes[j.scene ?? 0].nodes) walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return out;
}
const maps = new Map<string, Pic>(), colormap = (dir: string) => { let m = maps.get(dir); if (!m) maps.set(dir, (m = readPng(here(`${dir}/colormap.png`)))); return m; };

/** Un píxel de piso a lo alto se ve un poco más largo que a lo ancho: así las cosas conservan sus proporciones. */
const UP = Math.sqrt(1.5), LIGHT = norm([0.06, 0.5, 0.86]), SUN = norm([-0.55, 0.62, 0.9]), PAD = 3;
/** Recorre los puntos de un triángulo ya puesto en pantalla: posición y profundidad. */
function fill(s: [number, number, number][], W: number, H: number, dot: (k: number, t: number, a: number, b: number, c: number) => void) {
  const [[x0, y0, t0], [x1, y1, t1], [x2, y2, t2]] = s, area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(area) < 1e-9) return;
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2) - 0.5)); y < Math.min(H, Math.max(y0, y1, y2) + 0.5); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1, x2) - 0.5)); x < Math.min(W, Math.max(x0, x1, x2) + 0.5); x++) {
    const X = x + 0.5, Y = y + 0.5, b = ((X - x0) * (y2 - y0) - (x2 - x0) * (Y - y0)) / area, c = ((x1 - x0) * (Y - y0) - (X - x0) * (y1 - y0)) / area, a = 1 - b - c;
    if (a >= -1e-6 && b >= -1e-6 && c >= -1e-6) dot(y * W + x, a * t0 + b * t1 + c * t2, a, b, c);
  }
}
type Look = NonNullable<Kenney['look']>;
const toRgb = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as V3, noise = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Kenney pinta con degradados; acá cada parte lleva un color liso, elegido por el tono del original, y su textura: ladrillo, tablas o tejas. */
function plain([r, g, b]: V3, p: ArrayLike<number>, n: V3, look: Look): V3 {
  const lum = r * 0.3 + g * 0.59 + b * 0.11, grey = Math.max(r, g, b) - Math.min(r, g, b) < 46, z = p[2] * UP, u = Math.abs(n[0]) > Math.abs(n[1]) ? p[1] : p[0], side = Math.abs(n[2]) < 0.4, shade = (c: string, k: number): V3 => darken(toRgb(c), k);
  if (isGlass([r, g, b])) return toRgb((((u + z) % 11) + 11) % 11 < 2.4 ? '#a9d6e8' : '#6fa9cf');
  if (g > r + 30 && g > b + 14) { if (z < 15) return shade('#5a9c48', noise(Math.floor(p[0]), Math.floor(p[1] + z)) < 0.2 ? 0.86 : 1); const row = (n[2] > 0.95 ? p[1] : z) / 3.2, line = row - Math.floor(row) < 0.13; return shade(look.roof, line ? 0.8 : noise(Math.floor(row), Math.floor(u / 4 + Math.floor(row) * 0.5)) < 0.12 ? 0.92 : 1); }
  if (!grey) return [r, g, b];
  if (lum > 150 || (lum < 78 && side)) {
    const c = lum > 150 ? look.wall : look.base; if (!side) return toRgb(c);
    if (look.brick) { const row = Math.floor(z / 2.7), k = u / 6 + (row % 2) * 0.5, joint = z / 2.7 - row < 0.14 || k - Math.floor(k) < 0.07; return shade(c, joint ? 0.86 : noise(row, Math.floor(k)) < 0.14 ? 0.93 : 1); }
    return shade(c, z / 4 - Math.floor(z / 4) < 0.1 ? 0.9 : 1);
  }
  return lum < 78 ? toRgb('#5b5468') : toRgb(look.trim);
}
/** Colores más vivos y un poco más cálidos, como los del juego. */
const vivid = ([r, g, b]: V3): V3 => { const m = r * 0.3 + g * 0.59 + b * 0.11, k = 1.18, f = (v: number, w: number) => Math.max(0, Math.min(255, (m + (v - m) * k) * w)); return [f(r, 1.02), f(g, 0.99), f(b, 0.96)]; };
const isGlass = ([r, g, b]: V3) => b > g + 14 && b > r + 36 && b > 140;

function draw(m: Kenney, night: boolean): Omit<Item, 'name'> | null {
  const dir = m.file.split('/')[0], tris = readGlb(`${m.file}.glb`), turn = ((m.turn ?? 0) * Math.PI) / 2, cos = Math.round(Math.cos(turn)), sin = Math.round(Math.sin(turn)), w = m.w * 16, d = m.d * 16;
  // De los ejes de Kenney (y arriba, z al frente) a los del juego (y al frente, z arriba), en píxeles y centrado en la huella.
  let world = tris.map((t) => ({ ...t, n: [t.n[0] * cos + t.n[2] * sin, t.n[2] * cos - t.n[0] * sin, t.n[1]] as V3, p: t.p.map(([x, y, z]): V3 => [(x * cos + z * sin) * m.scale, (z * cos - x * sin) * m.scale, y * m.scale]) as Tri['p'] }));
  const all = world.flatMap((t) => t.p), mid = [0, 1].map((k) => (Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2), low = Math.min(...all.map((p) => p[2]));
  world = world.map((t) => ({ ...t, p: t.p.map(([x, y, z]): V3 => [x - mid[0] + w / 2, y - mid[1] + d / 2, z - low]) as Tri['p'] }));
  const pts = world.flatMap((t) => t.p), X0 = Math.min(-d, ...pts.map((p) => p[0] - p[1])) - PAD, X1 = Math.max(w, ...pts.map((p) => p[0] - p[1])) + PAD, Y0 = Math.min(0, ...pts.map((p) => (p[0] + p[1]) / 2 - p[2] * UP)) - PAD, Y1 = Math.max((w + d) / 2, ...pts.map((p) => (p[0] + p[1]) / 2)) + PAD;
  const ox = Math.ceil(-X0), oy = Math.ceil(-Y0), W = (ox + Math.ceil(X1)) * HD, H = (oy + Math.ceil(Y1)) * HD, depth = new Float32Array(W * H).fill(-1e9), id = new Int32Array(W * H).fill(-1), color = new Float32Array(W * H * 3), where = new Float32Array(W * H * 3);
  const map = world.some((t) => t.uv) ? colormap(dir) : null;
  world.forEach((t, i) => {
    if (t.n[0] + t.n[1] + t.n[2] * 0.8 < -0.02) return;
    fill(t.p.map(([x, y, z]) => [(x - y + ox) * HD, ((x + y) / 2 - z * UP + oy) * HD, x + y + z / UP]), W, H, (k, near, a, b, c) => {
      if (near <= depth[k] + 1e-4) return; depth[k] = near; id[k] = i;
      let q = t.c; if (t.uv && map) { const u = a * t.uv[0][0] + b * t.uv[1][0] + c * t.uv[2][0], v = a * t.uv[0][1] + b * t.uv[1][1] + c * t.uv[2][1], o = (Math.min(map.H - 1, Math.floor((((v % 1) + 1) % 1) * map.H)) * map.W + Math.min(map.W - 1, Math.floor((((u % 1) + 1) % 1) * map.W))) * 4; q = [map.px[o], map.px[o + 1], map.px[o + 2]]; }
      color.set(q, k * 3); for (let s = 0; s < 3; s++) where[k * 3 + s] = a * t.p[0][s] + b * t.p[1][s] + c * t.p[2][s];
    });
  });
  // Sombra que hace una parte sobre otra: el mismo modelo, mirado desde el sol.
  const R = norm([SUN[1], -SUN[0], 0]), U: V3 = [-SUN[2] * R[1], SUN[2] * R[0], SUN[0] * R[1] - SUN[1] * R[0]], side = (p: ArrayLike<number>, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], K = 2, S = 1024, sun = new Float32Array(S * S).fill(-1e9), eye: V3 = [w / 2, d / 2, 0], cu = side(eye, R), cv = side(eye, U);
  const cast = (p: ArrayLike<number>): [number, number, number] => [(side(p, R) - cu) * K + S / 2, (side(p, U) - cv) * K + S / 2, side(p, SUN)];
  for (const t of world) fill(t.p.map(cast), S, S, (k, near) => { if (near > sun[k]) sun[k] = near; });
  const px = new Uint8Array(W * H * 4), put = (k: number, c: V3) => { px.set([c[0], c[1], c[2], 255], k * 4); }; let lit = false;
  const toneAt = (k: number): V3 => {
    const t = world[id[k]]; let c = [color[k * 3], color[k * 3 + 1], color[k * 3 + 2]] as V3;
    if (m.look) c = plain(c, where.subarray(k * 3, k * 3 + 3), t.n, m.look); else if (m.leaf && c[2] > c[0] + 20) { const p = where.subarray(k * 3, k * 3 + 3), q = noise(Math.floor(p[0] / 1.7) + Math.floor(p[2] / 1.7) * 9, Math.floor(p[1] / 1.7)); c = darken(toRgb(m.leaf), q < 0.2 ? 0.84 : q > 0.88 ? 1.1 : 1); } else if (m.leaf) c = toRgb('#7d5240'); else if (m.paint) { const [r, g, b] = c, top = Math.max(r, g, b); if (top - Math.min(r, g, b) > 70) c = darken(toRgb(m.paint), Math.min(1.1, 0.75 + (top / 255) * 0.3)); }
    // Naturaleza: musgo, madera y piedra con los tonos del juego.
    if (dir === 'nature' && !m.leaf) { const [r, g, b] = c; if (g > r + 30 && Math.max(r, g, b) - Math.min(r, g, b) > 80) c = toRgb('#5fa34c'); else if (r > b + 60 && g > b + 14) c = toRgb(g > 170 ? '#e0b98a' : '#a8703f'); else if (Math.abs(r - b) < 80 && r > 90) c = toRgb(r > 235 ? '#f6ead0' : '#c9bfb6'); }
    let l = side(t.n, LIGHT); const [a, b, near] = cast([0, 1, 2].map((s) => where[k * 3 + s] + t.n[s] * 0.7)), q = Math.floor(b) * S + Math.floor(a);
    if (l > 0.1 && q >= 0 && q < S * S && sun[q] > near + 0.9) l *= 0.6;
    return darken(vivid(c), l < 0.1 ? 0.7 : l < 0.3 ? 0.78 : l < 0.6 ? 0.9 : 1);
  };
  const seen = new Set<number>();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, near = [x ? k - 1 : k, x < W - 1 ? k + 1 : k, y ? k - W : k, y < H - 1 ? k + W : k];
    if (id[k] < 0) { const e = near.find((q) => id[q] >= 0); if (e !== undefined && !night) put(k, contour([color[e * 3], color[e * 3 + 1], color[e * 3 + 2]])); continue; }
    const raw: V3 = [color[k * 3], color[k * 3 + 1], color[k * 3 + 2]];
    if (night) { if (m.lit && isGlass(raw)) { const p = [0, 1, 2].map((s) => where[k * 3 + s]), cell = Math.floor((p[0] - p[1]) / 9) * 7 + Math.floor(p[2] / 13) * 13; if (((cell * 2654435761) >>> 0) % 100 < 58) { put(k, [255, 222, 140]); lit = true; } } continue; }
    // Línea oscura donde una parte pasa por delante de otra; una de luz en el canto de arriba.
    const c = toneAt(k); if (near.some((q) => id[q] >= 0 && depth[q] - depth[k] > 3.2 && (m.look || m.car || !near.some((e) => id[e] < 0)))) { put(k, inked(c)); continue; }
    const up = y ? k - W : k, edge = id[up] >= 0 && world[id[k]].n[2] < 0.3 && world[id[up]].n[2] > 0.7 && Math.abs(depth[up] - depth[k]) < 1.2; put(k, edge ? [Math.min(255, c[0] * 1.09 + 4), Math.min(255, c[1] * 1.09 + 4), Math.min(255, c[2] * 1.09)] : c); seen.add(id[k]);
  }
  return night && !lit ? null : { W, H, px, ox, oy, w, d, k: HD };
}

/** Las luces no necesitan detalle: un punto por píxel del mapa. */
const small = (i: Item): Item => { const W = Math.floor(i.W / i.k), H = Math.floor(i.H / i.k), px = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = ((y * i.k + 1) * i.W + x * i.k + 1) * 4; px.set(i.px.subarray(o, o + 4), (y * W + x) * 4); } return { ...i, W, H, px, k: 1 }; };
const items: Item[] = [], only = process.argv[2];
for (const [name, m] of Object.entries(MODELS)) {
  if (only && !name.includes(only)) continue;
  const views = m.car ? [0, 1, 2, 3].map((q): [string, Kenney] => [`${name}-${q}`, { ...m, turn: q, w: q % 2 ? m.d : m.w, d: q % 2 ? m.w : m.d }]) : [[name, m] as [string, Kenney]];
  for (const [n, v] of views) { const day = { ...draw(v, false)!, name: `${n}-0` }, lit = draw(v, true); const [a, b] = trim(lit ? [day, { ...lit, name: `${n}Luz-0` }] : [day]); items.push(a); if (b) items.push(small(b)); }
}
if (process.env.HOJA) saveSheet(process.env.HOJA, items);
else { const home = (i: Item) => i.name.startsWith('kCasa'); saveSheet('casas', items.filter(home), 2048); saveSheet('nueva', items.filter((i) => !home(i))); }
