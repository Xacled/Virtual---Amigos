/* Los números de la letra del juego. En Jersey, a tamaño chico, el 6 y el 8 no se distinguen; estos tienen la misma altura y el mismo grosor, con el 6 y el 9 bien abiertos.
   npm run numeros  →  src/assets/numeros.ttf */
import { writeFileSync } from 'node:fs';

const CELL = 64, EM = 1024, PAD = 32, ROWS = 9;
const ART = [
  '.####. ##..## ##..## ##..## ##..## ##..## ##..## ##..## .####.',
  '..## .### #### ..## ..## ..## ..## ..## ..##',
  '.####. ##..## ....## ....## ...##. ..##.. .##... ##.... ######',
  '.####. ##..## ....## ....## ..###. ....## ....## ##..## .####.',
  '...### ..#### .##.## ##..## ##..## ###### ....## ....## ....##',
  '###### ##.... ##.... #####. ....## ....## ....## ##..## .####.',
  '..###. .##... ##.... ##.... #####. ##..## ##..## ##..## .####.',
  '###### ....## ....## ...##. ...##. ..##.. ..##.. ..##.. ..##..',
  '.####. ##..## ##..## ##..## .####. ##..## ##..## ##..## .####.',
  '.####. ##..## ##..## ##..## .##### ....## ....## ...##. .###..',
].map((s) => s.split(' '));

const u16 = (...v: number[]) => { const b = Buffer.alloc(v.length * 2); v.forEach((n, i) => b.writeUInt16BE(n & 0xffff, i * 2)); return b; };
const u32 = (...v: number[]) => { const b = Buffer.alloc(v.length * 4); v.forEach((n, i) => b.writeUInt32BE(n >>> 0, i * 4)); return b; };
const pad = (b: Buffer, n = 4) => Buffer.concat([b, Buffer.alloc((n - (b.length % n)) % n)]);

/** Un rectángulo por cada tramo; los tramos iguales de renglones seguidos van en uno solo. */
function rects(rows: string[]) {
  const out: { x: number; w: number; y: number; h: number }[] = [];
  rows.forEach((row, y) => { for (const m of row.matchAll(/#+/g)) { const up = out.find((r) => r.x === m.index && r.w === m[0].length && r.y + r.h === y); if (up) up.h++; else out.push({ x: m.index, w: m[0].length, y, h: 1 }); } });
  return out;
}
function glyph(rows: string[]) {
  const all = rects(rows), pts = all.flatMap((r) => { const l = PAD + r.x * CELL, t = (ROWS - r.y) * CELL, right = l + r.w * CELL, b = t - r.h * CELL; return [[l, b], [l, t], [right, t], [right, b]]; });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), steps = (v: number[]) => u16(...v.map((n, i) => n - (v[i - 1] ?? 0)));
  return pad(Buffer.concat([u16(all.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), ...all.map((_, i) => i * 4 + 3), 0), Buffer.alloc(pts.length, 1), steps(xs), steps(ys)]));
}
const wide = (rows: string[]) => rows[0].length * CELL + PAD * 2, glyphs = [Buffer.alloc(0), ...ART.map(glyph)], n = glyphs.length, most = Math.max(...ART.map((r) => rects(r).length)), up = 797, down = 227, name = 'La Ofi Numeros';
let at = 0; const loca = [0, ...glyphs.map((g) => (at += g.length))], utf = (s: string) => Buffer.from(s, 'utf16le').swap16();
const names = [[1, name], [2, 'Regular'], [4, name], [6, 'LaOfiNumeros']] as const; let off = 0;
const head = Buffer.concat([u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(3, EM), Buffer.alloc(16), u16(0, 0, PAD + 6 * CELL, ROWS * CELL, 0, 8, 2, 1, 0)]);
const tables: Record<string, Buffer> = {
  'OS/2': Buffer.concat([u16(4, 448, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 250, 0), Buffer.alloc(10), u32(1, 0, 0, 0), Buffer.from('OFI '), u16(0x40, 0x30, 0x39, up, -down, 0, up, down), u32(1, 0), u16(384, 576, 0, 0x20, 0)]),
  cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), u16(4, 32, 0, 4, 4, 1, 0, 0x39, 0xffff, 0, 0x30, 0xffff, 1 - 0x30, 1, 0, 0)]),
  glyf: Buffer.concat(glyphs), head,
  hhea: Buffer.concat([u32(0x10000), u16(up, -down, 0, 448, 0, 0, PAD + 6 * CELL, 1, 0, 0, 0, 0, 0, 0, 0, n)]),
  hmtx: u16(448, 0, ...ART.flatMap((r) => [wide(r), PAD])), loca: u32(...loca),
  maxp: Buffer.concat([u32(0x10000), u16(n, most * 4, most, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)]),
  name: Buffer.concat([u16(0, names.length, 6 + names.length * 12), ...names.map(([id, s]) => { const b = u16(3, 1, 0x409, id, s.length * 2, off); off += s.length * 2; return b; }), ...names.map(([, s]) => utf(s))]),
  post: Buffer.concat([u32(0x30000, 0), u16(-100, 50), u32(0, 0, 0, 0, 0)]),
};
const sum = (b: Buffer) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + b.readUInt32BE(i)) >>> 0; return s; };
const tags = Object.keys(tables), pow = 2 ** Math.floor(Math.log2(tags.length)); let start = 12 + tags.length * 16;
const file = () => { let o = start; return Buffer.concat([u32(0x10000), u16(tags.length, pow * 16, Math.log2(pow), (tags.length - pow) * 16), ...tags.map((t) => { const b = pad(tables[t]), r = Buffer.concat([Buffer.from(t), u32(sum(b), o, tables[t].length)]); o += b.length; return r; }), ...tags.map((t) => pad(tables[t]))]); };
const first = file(); // La suma de control del archivo va adentro de head, calculada con ese lugar en cero.
let o = start; for (const t of tags) { if (t === 'head') first.writeUInt32BE((0xb1b0afba - sum(first)) >>> 0, o + 8); o += pad(tables[t]).length; }
const out = new URL('../src/assets/numeros.ttf', import.meta.url); writeFileSync(out, first); console.log(`Números: ${first.length} bytes`);
