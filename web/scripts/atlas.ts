/**
 * Dibuja todos los muebles de `src/game/art/hd` y los junta en una sola imagen, con los dibujos de `arte/gemini`.
 * Correr con `npm run atlas` cada vez que se cambia un mueble. Deja `src/assets/atlas.png` y `atlas.json`.
 */
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { type Item, type Pic, readPng, saveSheet, trim } from './hoja';
import { INDOOR } from '../src/game/art/hd/indoor';
import { HOME } from '../src/game/art/hd/home';
import { OUTDOOR } from '../src/game/art/hd/outdoor';
import { CLUB } from '../src/game/art/hd/club';
import { COAST } from '../src/game/art/hd/coast';
import { HOGAR } from '../src/game/art/hd/hogar';
import { WALLED } from '../src/game/art/hd/wall';
import { PIECES } from '@la-ofi/core';
import { MOVING } from '../src/game/art/hd/moving';
import { HD, paintModel } from '../src/game/art/hd/kit';
import { type V3, contour } from '../src/game/art/solid';

const here = (p: string) => new URL(p, import.meta.url);

// Cada ayudante dibuja uno de cada tantos modelos; el orden se arma al final.
const BASE = { ...INDOOR, ...HOME, ...HOGAR, ...WALLED, ...CLUB, ...OUTDOOR, ...COAST, ...MOVING };
/** Los muebles de las casas se dibujan también girados: «nombre~giro». Los asientos van en capas, así que se espejan. */
const TURNED = Object.entries(PIECES).filter(([, p]) => !p.sit && p.on !== 'rug').flatMap(([kind, p]) => p.turns.filter((t) => t).map((turn) => [`${kind}~${turn}`, { ...BASE[kind], turn }] as const));
const FAMILIES = ['sofaRosa', 'sofaGris', 'sillonMiel', 'sillonMenta'];
const LAYERS = [['3', ['sofaRed', 'sofaRedFront', 'sofaTeal', 'sofaTealFront', 'sofaPista', 'sofaPistaFront', 'sofaNoche', 'sofaNocheFront', 'bench', 'benchFront', ...FAMILIES.flatMap((n) => [n, `${n}Front`]), 'woodNorth', 'backNorth']], ['1', ['sofaRedUp', 'sofaRedUpBack', 'sofaTealUp', 'sofaTealUpBack', 'sofaPistaUp', 'sofaPistaUpBack', 'sofaNocheUp', 'sofaNocheUpBack', 'benchUp', 'benchUpBack', ...FAMILIES.flatMap((n) => [`${n}Up`, `${n}UpBack`]), 'woodSouth', 'backSouth']]] as const;
const MODELS = [...Object.entries(BASE), ...TURNED, ...LAYERS.flatMap(([t, kinds]) => kinds.map((kind) => [`${kind}~${t}`, { ...BASE[kind], swap: true }] as const))];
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
  ['fitito', 'autoA', 32, 48, 3], ['camioneta', 'autoB', 32, 48, 3], ['taxi', 'autoC', 32, 48, 3],
];
for (const [file, name, w, d, k] of LOOSE) {
  const p = flatten(readPng(here(`../../arte/gemini/${file}.png`)), k === 2 ? 34 : 18), W = Math.ceil(p.W / k) * k, H = Math.ceil(p.H / k) * k, px = new Uint8Array(W * H * 4); for (let y = 0; y < p.H; y++) px.set(p.px.subarray(y * p.W * 4, (y + 1) * p.W * 4), y * W * 4);
  // El punto más bajo del dibujo es la esquina de adelante; el resto se centra en la huella.
  const wide = W / k, high = p.H / k;
  items.push({ W, H, px, name: `${name}-0`, k, w, d, ox: Math.round(wide / 2 - (w - d) / 2), oy: Math.round(w ? high - wide / 4 - (w + d) / 4 : high) });
}

saveSheet('atlas', items);
