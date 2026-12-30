/** Lo que comparten los programas que arman imágenes: leer y escribir PNG, recortar y juntar todo en una hoja. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';

export interface Pic { W: number; H: number; px: Uint8Array | Uint8ClampedArray }
/** ox, oy, w, d en píxeles del mapa; k = píxeles del dibujo por píxel del mapa. */
export interface Item extends Pic { name: string; ox: number; oy: number; w: number; d: number; k: number }

/** PNG de 8 bits sin entrelazar, con transparencia o con paleta: lo que guarda cualquier programa de dibujo. */
export function readPng(file: URL): Pic {
  const b = readFileSync(file), parts: Buffer[] = []; let W = 0, H = 0, pal: Buffer | null = null;
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); if (d[8] !== 8 || (d[9] !== 6 && d[9] !== 3) || d[12]) throw new Error(`${file}: tiene que ser PNG de 8 bits, RGBA o con paleta`); if (d[9] === 3) pal = Buffer.alloc(0); } if (t === 'PLTE' && pal) pal = d; if (t === 'IDAT') parts.push(d); i += n + 12; }
  const raw = inflateSync(Buffer.concat(parts)), B = pal ? 1 : 4, L = W * B, px = new Uint8Array(L * H);
  for (let y = 0; y < H; y++) { const f = raw[y * (L + 1)]; for (let x = 0; x < L; x++) {
    const a = x >= B ? px[y * L + x - B] : 0, u = y ? px[(y - 1) * L + x] : 0, c = x >= B && y ? px[(y - 1) * L + x - B] : 0, p = a + u - c, pa = Math.abs(p - a), pu = Math.abs(p - u), pc = Math.abs(p - c);
    px[y * L + x] = raw[y * (L + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pu && pa <= pc ? a : pu <= pc ? u : c][f];
  } }
  if (pal) { const out = new Uint8Array(W * H * 4); px.forEach((c, k) => { out.set(pal!.subarray(c * 3, c * 3 + 3), k * 4); out[k * 4 + 3] = 255; }); return { W, H, px: out }; }
  return { W, H, px };
}
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function png({ W, H, px }: Pic): Buffer {
  const chunk = (t: string, d: Buffer) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4, 'latin1'); d.copy(o, 8); let c = ~0; for (let i = 4; i < d.length + 8; i++) c = TABLE[(c ^ o[i]) & 255] ^ (c >>> 8); o.writeUInt32BE(~c >>> 0, d.length + 8); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
  const raw = Buffer.alloc(H * (W * 4 + 1)); for (let y = 0; y < H; y++) raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Recorta lo vacío, igual en todos los cuadros, sin perder el calce con los píxeles del mapa. */
export function trim(all: Item[]): Item[] {
  const { W, H, k } = all[0]; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const { px } of all) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  x0 -= x0 % k; y0 -= y0 % k; const w = Math.min(W - x0, Math.ceil((x1 - x0) / k) * k), h = Math.min(H - y0, Math.ceil((y1 - y0) / k) * k);
  return all.map((a) => { const px = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) px.set(a.px.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4), y * w * 4); return { ...a, W: w, H: h, px, ox: a.ox - x0 / k, oy: a.oy - y0 / k }; });
}

/** Junta los dibujos en `src/assets/<name>.png`, con la lista de dónde quedó cada uno en `<name>.json`. */
export function saveSheet(name: string, items: Item[], SIDE = 4096) {
  const GAP = 2;
  const same = new Map<string, Item>(), at = new Map<Item, [number, number]>(), key = (i: Item) => `${i.W}x${i.H}:${Buffer.from(i.px).toString('latin1')}`;
  for (const i of items) if (!same.has(key(i))) same.set(key(i), i);
  let x = 0, y = 0, row = 0;
  for (const i of [...same.values()].sort((a, b) => b.H - a.H || b.W - a.W)) { if (x + i.W > SIDE) { x = 0; y += row + GAP; row = 0; } at.set(i, [x, y]); x += i.W + GAP; row = Math.max(row, i.H); }
  const high = Math.ceil((y + row) / 64) * 64; if (high > SIDE) throw new Error(`No entra: ${y + row} de alto`);
  const sheet = new Uint8Array(SIDE * high * 4); for (const [i, [X, Y]] of at) for (let r = 0; r < i.H; r++) sheet.set(i.px.subarray(r * i.W * 4, (r + 1) * i.W * 4), ((Y + r) * SIDE + X) * 4);
  const file = png({ W: SIDE, H: high, px: sheet });
  mkdirSync(new URL('../src/assets/', import.meta.url), { recursive: true }); writeFileSync(new URL(`../src/assets/${name}.png`, import.meta.url), file);
  writeFileSync(new URL(`../src/assets/${name}.json`, import.meta.url), `{\n${items.map((i) => `  ${JSON.stringify(i.name)}: ${JSON.stringify([...at.get(same.get(key(i))!)!, i.W, i.H, i.ox, i.oy, i.w, i.d, i.k])}`).join(',\n')}\n}\n`);
  console.log(`${items.length} dibujos, ${SIDE}x${high} (usado ${y + row}), ${Math.round(file.length / 1024)} KB`);
}
