/**
 * Dibuja todos los muebles de `src/game/art/hd` y los junta en una sola imagen, con los dibujos de `arte/gemini`.
 * Correr con `npm run atlas` cada vez que se cambia un mueble. Deja `src/assets/atlas.png` y `atlas.json`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { deflateSync, inflateSync } from 'node:zlib';
import { INDOOR } from '../src/game/art/hd/indoor';
import { OUTDOOR } from '../src/game/art/hd/outdoor';
import { COAST } from '../src/game/art/hd/coast';
import { MOVING } from '../src/game/art/hd/moving';
import { HD, paintModel } from '../src/game/art/hd/kit';
import { type V3, contour } from '../src/game/art/solid';

interface Pic { W: number; H: number; px: Uint8Array | Uint8ClampedArray }
/** ox, oy, w, d en píxeles del mapa; k = píxeles del dibujo por píxel del mapa. */
interface Item extends Pic { name: string; ox: number; oy: number; w: number; d: number; k: number }
const SIDE = 4096, GAP = 2, here = (p: string) => new URL(p, import.meta.url);

/** PNG de 8 bits con transparencia, sin entrelazar: lo que guarda cualquier programa de dibujo. */
function readPng(file: URL): Pic {
  const b = readFileSync(file), parts: Buffer[] = []; let W = 0, H = 0;
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6 || d[12]) throw new Error(`${file}: tiene que ser PNG RGBA de 8 bits`); } if (t === 'IDAT') parts.push(d); i += n + 12; }
  const raw = inflateSync(Buffer.concat(parts)), px = new Uint8Array(W * H * 4), L = W * 4;
  for (let y = 0; y < H; y++) { const f = raw[y * (L + 1)]; for (let x = 0; x < L; x++) {
    const a = x > 3 ? px[y * L + x - 4] : 0, u = y ? px[(y - 1) * L + x] : 0, c = x > 3 && y ? px[(y - 1) * L + x - 4] : 0, p = a + u - c, pa = Math.abs(p - a), pu = Math.abs(p - u), pc = Math.abs(p - c);
    px[y * L + x] = raw[y * (L + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pu && pa <= pc ? a : pu <= pc ? u : c][f];
  } }
  return { W, H, px };
}
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function png({ W, H, px }: Pic): Buffer {
  const chunk = (t: string, d: Buffer) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4, 'latin1'); d.copy(o, 8); let c = ~0; for (let i = 4; i < d.length + 8; i++) c = TABLE[(c ^ o[i]) & 255] ^ (c >>> 8); o.writeUInt32BE(~c >>> 0, d.length + 8); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
  const raw = Buffer.alloc(H * (W * 4 + 1)); for (let y = 0; y < H; y++) raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Recorta lo vacío, igual en todos los cuadros, sin perder el calce con los píxeles del mapa. */
function trim(all: Item[]): Item[] {
  const { W, H, k } = all[0]; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const { px } of all) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  x0 -= x0 % k; y0 -= y0 % k; const w = Math.min(W - x0, Math.ceil((x1 - x0) / k) * k), h = Math.min(H - y0, Math.ceil((y1 - y0) / k) * k);
  return all.map((a) => { const px = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) px.set(a.px.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4), y * w * 4); return { ...a, W: w, H: h, px, ox: a.ox - x0 / k, oy: a.oy - y0 / k }; });
}

// Cada ayudante dibuja uno de cada tantos modelos; el orden se arma al final.
const MODELS = Object.entries({ ...INDOOR, ...OUTDOOR, ...COAST, ...MOVING });
if (!isMainThread) {
  const { from, step } = workerData as { from: number; step: number }, done: [number, Item[]][] = [];
  for (let i = from; i < MODELS.length; i += step) { const [name, m] = MODELS[i]; done.push([i, trim(Array.from({ length: m.frames ?? 1 }, (_, f) => ({ ...paintModel(m, f), name: `${name}-${f}`, k: HD })))]); }
  parentPort!.postMessage(done); process.exit(0);
}
const HANDS = Math.max(1, Math.min(6, availableParallelism() - 2)), items: Item[] = (await Promise.all(Array.from({ length: HANDS }, (_, from) => new Promise<[number, Item[]][]>((ok, no) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { from, step: HANDS }, execArgv: ['--import', 'tsx'] }); w.once('message', ok); w.once('error', no);
})))).flat().sort((p, q) => p[0] - q[0]).flatMap(([, i]) => i);
/** Lleva una imagen suelta al estilo del juego: manchones lisos, pocos colores vivos y el mismo contorno casi negro. */
function flatten({ W, H, px }: Pic, colors: number): Pic {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 127, src = new Float32Array(W * H * 3), out = new Uint8Array(W * H * 4);
  // Cada punto toma el promedio del cuadrante de al lado más parejo: borra el grano y deja los bordes.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!on(x, y)) continue; let best = Infinity, c: V3 = [0, 0, 0];
    for (const [ax, ay] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const m: V3 = [0, 0, 0]; let n = 0, q = 0; for (let j = ay; j <= ay + 1; j++) for (let i = ax; i <= ax + 1; i++) if (on(x + i, y + j)) { n++; for (let b = 0; b < 3; b++) { const v = px[((y + j) * W + x + i) * 4 + b]; m[b] += v; q += v * v; } } const va = (q - (m[0] ** 2 + m[1] ** 2 + m[2] ** 2) / n) / n; if (va < best) { best = va; c = [m[0] / n, m[1] / n, m[2] / n]; } }
    const g = (c[0] + c[1] + c[2]) / 3; for (let b = 0; b < 3; b++) src[(y * W + x) * 3 + b] = Math.max(0, Math.min(255, g + (c[b] - g) * 1.22 + (g - 128) * 0.06));
  }
  const all: number[] = []; for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 127) all.push(i);
  // Paleta propia de la imagen: se arranca de colores bien separados entre sí y se ajusta.
  const at = (i: number): V3 => [src[i * 3], src[i * 3 + 1], src[i * 3 + 2]], far = (a: V3, b: V3) => (a[0] - b[0]) ** 2 * 0.8 + (a[1] - b[1]) ** 2 * 1.4 + (a[2] - b[2]) ** 2 * 0.6, some = all.filter((_, i) => i % 5 === 0).map(at), pal: V3[] = [some[0]], dist = some.map((c) => far(c, pal[0]));
  while (pal.length < colors) { let i = 0; for (let j = 1; j < some.length; j++) if (dist[j] > dist[i]) i = j; pal.push([...some[i]]); some.forEach((c, j) => { dist[j] = Math.min(dist[j], far(c, some[i])); }); }
  const near = (c: V3) => { let k = 0, d = Infinity; pal.forEach((p, i) => { const e = far(c, p); if (e < d) { d = e; k = i; } }); return k; };
  for (let n = 0; n < 12; n++) { const sum = pal.map(() => [0, 0, 0, 0]); for (const c of some) { const t = sum[near(c)]; t[0] += c[0]; t[1] += c[1]; t[2] += c[2]; t[3]++; } sum.forEach((t, i) => { if (t[3]) pal[i] = [t[0] / t[3], t[1] / t[3], t[2] / t[3]]; }); }
  const pick = new Int16Array(W * H).fill(-1); for (const i of all) pick[i] = near(at(i));
  // Un punto suelto se suma al color que más lo rodea.
  for (const i of all) { const x = i % W, y = (i - x) / W, votes = new Map<number, number>(); let edge = false; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!on(x + a, y + b)) { if (!a || !b) edge = true; continue; } if (a || b) { const v = pick[(y + b) * W + x + a]; votes.set(v, (votes.get(v) ?? 0) + 1); } } const [v, n] = [...votes].sort((p, q) => q[1] - p[1])[0] ?? [pick[i], 0], c = pal[(votes.get(pick[i]) ?? 0) < 2 && n > 3 ? v : pick[i]]; out.set([...(edge ? contour(c) : c), 255], i * 4); }
  return { W, H, px: out };
}
/** Dibujos sueltos: archivo, nombre en el juego, huella (0 = se apoya en un punto) y densidad. */
const LOOSE: [file: string, name: string, w: number, d: number, k: number][] = [
  ['fitito', 'autoA', 32, 48, 3], ['camioneta', 'autoB', 32, 48, 3], ['taxi', 'autoC', 32, 48, 3], ['casa', 'casa1', 80, 64, 2], ['esquina', 'casa3', 80, 64, 2], ['casa', 'casa5', 80, 64, 2],
];
for (const [file, name, w, d, k] of LOOSE) {
  const p = flatten(readPng(here(`../../arte/gemini/${file}.png`)), k === 2 ? 34 : 18), W = Math.ceil(p.W / k) * k, H = Math.ceil(p.H / k) * k, px = new Uint8Array(W * H * 4); for (let y = 0; y < p.H; y++) px.set(p.px.subarray(y * p.W * 4, (y + 1) * p.W * 4), y * W * 4);
  // El punto más bajo del dibujo es la esquina de adelante; el resto se centra en la huella.
  const wide = W / k, high = p.H / k;
  items.push({ W, H, px, name: `${name}-0`, k, w, d, ox: Math.round(wide / 2 - (w - d) / 2), oy: Math.round(w ? high - wide / 4 - (w + d) / 4 : high) });
}

const same = new Map<string, Item>(), at = new Map<Item, [number, number]>(), key = (i: Item) => `${i.W}x${i.H}:${Buffer.from(i.px).toString('latin1')}`;
for (const i of items) if (!same.has(key(i))) same.set(key(i), i);
let x = 0, y = 0, row = 0;
for (const i of [...same.values()].sort((a, b) => b.H - a.H || b.W - a.W)) { if (x + i.W > SIDE) { x = 0; y += row + GAP; row = 0; } at.set(i, [x, y]); x += i.W + GAP; row = Math.max(row, i.H); }
const high = Math.ceil((y + row) / 64) * 64; if (high > SIDE) throw new Error(`No entra: ${y + row} de alto`);
const sheet = new Uint8Array(SIDE * high * 4); for (const [i, [X, Y]] of at) for (let r = 0; r < i.H; r++) sheet.set(i.px.subarray(r * i.W * 4, (r + 1) * i.W * 4), ((Y + r) * SIDE + X) * 4);
const file = png({ W: SIDE, H: high, px: sheet });
mkdirSync(here('../src/assets/'), { recursive: true }); writeFileSync(here('../src/assets/atlas.png'), file);
writeFileSync(here('../src/assets/atlas.json'), `{\n${items.map((i) => `  ${JSON.stringify(i.name)}: ${JSON.stringify([...at.get(same.get(key(i))!)!, i.W, i.H, i.ox, i.oy, i.w, i.d, i.k])}`).join(',\n')}\n}\n`);
console.log(`${items.length} dibujos, ${SIDE}x${high} (usado ${y + row}), ${Math.round(file.length / 1024)} KB`);
