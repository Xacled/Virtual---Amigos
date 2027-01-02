import { type Paint, type Part, type V3, ball, box, column, limb, turn } from './solid';
import { TAU, mix } from './pasos';

/** Lo que se compra o se sirve, dibujado en la mano de quien lo tiene, y cómo lo agarra y lo consume. */
export type Way = 'drink' | 'bite' | 'pick' | 'hold';
interface Thing { way: Way; /** Color del bocado que va a la boca, si se come de a poco con la otra mano. */ bit?: string; /** m = hacia afuera del cuerpo; left = cuánto queda, de 1 a 0,4. */ draw: (d: Pen, m: number, left: number) => void }
const WHITE = '#fff8ee', ICE = '#d6eef6', RED = '#d9404a', GOLD = '#f0b83c', BROWN = '#6b3f2a', CRUST = '#d99a4e', LEAF = '#5fae4c', PINK = '#f48fb1', CARAMEL = '#c9843c', GLASS = '#cfeaf4';

/** Un poco más grande que en la realidad, para que se reconozca de lejos. */
const BIG = 1.18, big = (r: V3): V3 => [r[0] * BIG, r[1] * BIG, r[2] * BIG];
/** Piezas medidas desde la palma: x al costado, y adelante, z arriba. */
class Pen {
  readonly parts: Part[] = []; private g = 100;
  constructor(private o: V3) {}
  private at = ([x, y, z]: V3): V3 => [this.o[0] + x * BIG, this.o[1] + y * BIG, this.o[2] + z * BIG];
  private put(p: Part) { this.parts.push(p); return this; }
  ball(c: V3, r: V3, paint: Paint, g = this.g++) { return this.put(ball(this.at(c), big(r), paint, g)); }
  box(c: V3, r: V3, paint: Paint, g = this.g++) { return this.put(box(this.at(c), big(r), paint, g)); }
  /** Vaso, balde o tallo parado; k = cuánto se abre arriba. */
  tube(x: number, y: number, z0: number, z1: number, r: number, paint: Paint, k = 1, g = this.g++) { const [a, b, c] = this.at([x, y, z0]); return this.put(column(a, b, c, c + (z1 - z0) * BIG, r * BIG, r * BIG, paint, g, { taper: k })); }
  rod(a: V3, b: V3, r: number, paint: Paint, k = 1, g = this.g++) { return this.put(limb(this.at(a), this.at(b), r * BIG, paint, g, k)); }
  /** Inclina todo lo dibujado, como al dar un sorbo. */
  tip(pitch: number) { return this.parts.map((p) => turn(p, this.o, 0, pitch)); }
}
const spots = (base: string, dot: string, k = 5, much = 0.55): Paint => (x, y, z) => (Math.sin(x * k + 1) + Math.sin(y * k * 1.1 + 2) + Math.sin(z * k * 0.9) > 3 * much ? dot : base);
const stripes = (a: string, b: string, n = 10): Paint => (x, y) => (Math.floor(((Math.atan2(x, y) + TAU) / TAU) * n) % 2 ? a : b);
const straw = (d: Pen, z: number, c: string, m: number) => d.rod([0, 1.6, z - 1], [0.9 * m, 1.3, z + 2.2], 0.34, c);
/** Vaso de vidrio: se ve hasta dónde está lleno. */
const tall = (d: Pen, c: string, left: number) => d.tube(0, 1.6, -1.6, 3.4, 1.6, (_x, _y, z) => (z > 0.9 ? WHITE : z < left * 1.5 - 0.75 ? c : GLASS), 1.15);
const cone = (cream: string, dot: string) => (d: Pen, _m: number, left: number) => { d.tube(0, 1.4, -2.2, 1.7, 0.6, (x, y, z) => ((Math.floor(Math.atan2(x, y) * 3 + z * 3) + Math.floor(Math.atan2(x, y) * 3 - z * 3)) % 2 ? CRUST : '#b9763a'), 3); if (left > 0.5) d.ball([0, 1.4, 2.6], [2.2, 2.1, 1.8], spots(cream, dot)); if (left > 0.8) d.ball([0, 1.4, 4.7], [1.6, 1.5, 1.5], spots(cream, dot)); else if (left < 0.5) d.ball([0, 1.4, 1.9], [1.7, 1.7, 0.7], cream); };
/** Plato apoyado en la palma, con lo que lleve arriba. */
const plate = (food: (d: Pen, m: number, left: number) => void) => (d: Pen, m: number, left: number) => { d.tube(0, 1.6, 0.7, 1.4, 2.6, WHITE, 1.35); food(d, m, left); };
const bowl = (d: Pen, c: string, soup: string) => d.tube(0, 1.6, 0.4, 3, 1.7, (x, y, z) => (z > 0.999 ? (Math.hypot(x, y) < 0.84 ? soup : c) : Math.abs(z - 0.4) < 0.16 ? WHITE : c), 1.7);
const jag = (left: number, up = 0.95): number => (left > 0.8 ? 2 : left > 0.5 ? up * 0.35 : -up * 0.25);
/** Le falta lo mordido, desde arriba. */
const bitten = (paint: Paint, left: number): Paint => (x, y, z) => (z > jag(left) + Math.sin(x * 9) * 0.09 ? null : typeof paint === 'string' ? paint : paint(x, y, z));

export const THINGS_HELD: Record<string, Thing> = {
  cafe: { way: 'drink', draw: (d, m) => { d.tube(0, 1.6, -1.4, 2.4, 1.6, (x, y, z) => (z > 0.999 ? (Math.hypot(x, y) < 0.8 ? BROWN : WHITE) : z > -0.35 && z < 0.4 ? CARAMEL : WHITE), 1.15).tube(0, 1.6, 2.4, 2.9, 1.9, '#5a4038'); void m; } },
  te: { way: 'drink', draw: (d) => { d.tube(0, 1.6, -0.6, 2.2, 1.6, (x, y, z) => (z > 0.999 ? (Math.hypot(x, y) < 0.8 ? '#a9cf6a' : '#3f7f6a') : Math.abs(z) < 0.2 ? '#cfe6c8' : '#3f7f6a'), 1.3); } },
  agua: { way: 'drink', draw: (d, _m, left) => { d.tube(0, 1.5, -1.8, 2.6, 1.35, (_x, _y, z) => (z > -0.2 && z < 0.35 ? '#3f8fd8' : z < left * 2 - 1 ? '#9fdcf4' : GLASS)).tube(0, 1.5, 2.6, 3.5, 1.2, GLASS, 0.5).tube(0, 1.5, 3.5, 4.3, 0.7, '#3f8fd8'); } },
  gaseosa: { way: 'drink', draw: (d, m) => { d.tube(0, 1.6, -1.8, 2.8, 1.4, (_x, _y, z) => (Math.abs(z - 0.05) < 0.3 ? WHITE : RED), 1.25).tube(0, 1.6, 2.8, 3.4, 2, WHITE); straw(d, 3.6, RED, m); } },
  licuado: { way: 'drink', draw: (d, m, left) => { tall(d, PINK, left); d.ball([0.9 * m, 2, 3.7], [0.9, 0.8, 1], (_x, _y, z) => (z > 0.5 ? LEAF : RED)); straw(d, 3.6, WHITE, -m); } },
  jugo: { way: 'drink', draw: (d, m) => { d.box([0, 1.6, 0.6], [1.5, 1.1, 2.4], (x, y, z) => (Math.hypot(x, z + 0.1) < 0.5 && y > 0 ? '#ff9a3c' : z > 0.6 ? LEAF : '#ffd76a')); straw(d, 3, WHITE, m); } },
  trago: { way: 'drink', draw: (d, m, left) => { d.tube(0, 1.5, -1.8, 0.8, 0.4, GLASS).tube(0, 1.5, 0.8, 3.4, 0.7, (x, y, z) => (z > 0.999 ? (Math.hypot(x, y) < 0.86 ? '#ff8f5a' : WHITE) : z < left * 2 - 1 ? '#ff8f5a' : GLASS), 3.2).rod([-0.4 * m, 1.6, 2], [0.9 * m, 1.6, 5.2], 0.22, CRUST).tube(0.9 * m, 1.6, 4.8, 6, 2, stripes('#f06aa8', '#ffd76a', 8), 0.12); } },
  cerveza: { way: 'drink', draw: (d, m, left) => { d.tube(0, 1.6, -1.8, 2.6, 1.7, (_x, _y, z) => (z < left * 2 - 1 ? GOLD : GLASS)); if (left > 0.5) d.ball([0, 1.6, 2.9], [2, 1.9, 0.9], WHITE); d.rod([2 * m, 1.6, 1.8], [3.1 * m, 1.6, 1.4], 0.42, ICE).rod([3.1 * m, 1.6, 1.4], [3.1 * m, 1.6, -0.6], 0.42, ICE).rod([3.1 * m, 1.6, -0.6], [2 * m, 1.6, -1], 0.42, ICE); } },
  vino: { way: 'drink', draw: (d, _m, left) => { d.tube(0, 1.5, -2, -1.6, 1.4, GLASS).tube(0, 1.5, -1.6, 1, 0.4, GLASS).tube(0, 1.5, 1, 4.4, 1.3, (_x, _y, z) => (z < left * 1.6 - 1 ? '#9c2440' : GLASS), 1.45); } },
  martini: { way: 'drink', draw: (d, m, left) => { d.tube(0, 1.5, -2, -1.6, 1.4, GLASS).tube(0, 1.5, -1.6, 1.2, 0.4, GLASS).tube(0, 1.5, 1.2, 3.8, 0.5, (_x, _y, z) => (z < left * 2 - 1 ? '#c8e6a0' : GLASS), 5).rod([-0.6 * m, 1.9, 2.4], [2 * m, 1.9, 5.4], 0.22, CRUST).ball([0.9 * m, 1.9, 4.2], [0.8, 0.8, 0.8], LEAF); } },
  whisky: { way: 'drink', draw: (d, m, left) => { d.tube(0, 1.6, -1.2, 2.2, 1.7, (_x, _y, z) => (z < left * 1.5 - 0.9 ? '#d98a2c' : GLASS), 1.1).box([0.4 * m, 1.9, 2], [0.8, 0.8, 0.8], WHITE); } },
  champan: { way: 'drink', draw: (d, _m, left) => { d.tube(0, 1.5, -2, -1.6, 1.3, GLASS).tube(0, 1.5, -1.6, 0.4, 0.4, GLASS).tube(0, 1.5, 0.4, 5, 0.9, (x, y, z) => (z > 0.9 ? WHITE : z < left * 1.9 - 1 ? (Math.sin(x * 9 + z * 14) + Math.sin(y * 8 - z * 11) > 1.5 ? WHITE : '#ffe08a') : GLASS), 1.3); } },
  coco: { way: 'drink', draw: (d, m) => { d.ball([0, 1.6, 1], [2.5, 2.4, 2.3], (x, y, z) => (z > 0.72 ? (Math.hypot(x, y) < 0.5 ? ICE : WHITE) : Math.sin(x * 14 + z * 5) > 0.8 ? '#5a3422' : '#7d4c30')); straw(d, 3.4, PINK, m); } },
  helado: { way: 'bite', draw: cone('#e8b468', CARAMEL) }, granizado: { way: 'bite', draw: cone(PINK, '#e2557e') },
  paleta: { way: 'bite', draw: (d, _m, left) => { d.rod([0, 1.2, -1.6], [0, 1.2, 2.4], 0.34, WHITE); const r = 2.6 * (0.55 + left * 0.45); d.ball([0, 1.2, 2 + r], [r, 0.7, r], (x, _y, z) => (Math.floor((Math.atan2(x, z) / TAU) * 4 + Math.hypot(x, z) * 2.4 + 8) % 2 ? '#f06aa8' : '#fff0b8')); } },
  chori: { way: 'bite', draw: (d, m, left) => { const w = 3.4 * left, x = (3.4 - w) * m; d.rod([x - w, 1.7, 1.2], [x + w, 1.7, 1.2], 1.45, CRUST).rod([x - w - 0.3, 1.9, 2.1], [x + w + 0.3, 1.9, 2.1], 0.9, (_x, y, z) => (y > 0.2 && Math.sin(z * 16) > 0.3 ? '#ffd23c' : '#b8402e')); } },
  medialuna: { way: 'bite', draw: (d, m, left) => { const p = (a: number): V3 => [Math.cos(a) * 2.2 * m, 1.6, 1 + Math.sin(a) * 1.7], n = left > 0.8 ? 5 : left > 0.5 ? 4 : 2; for (let i = 0; i < n; i++) { const a = -0.3 + (i / 4) * 3.7; d.ball(p(a), [1.25 - Math.abs(i - 2) * 0.22, 1.2 - Math.abs(i - 2) * 0.2, 1.25 - Math.abs(i - 2) * 0.2], i % 2 ? CRUST : '#e8b062'); } } },
  dona: { way: 'bite', draw: (d, _m, left) => { d.ball([0, 1.5, 1.8], [2.7, 1.1, 2.6], bitten((x, y, z) => { const q = Math.hypot(x, z); return q < 0.3 ? null : y > 0 && q < 0.86 ? (Math.sin(x * 11) + Math.sin(z * 13) > 1.2 ? (x > 0 ? '#ffe28a' : ICE) : PINK) : CRUST; }, left)); } },
  manzana: { way: 'bite', draw: (d, m, left) => { d.ball([0, 1.5, 1.4], [2 * (0.5 + left / 2), 1.9, 2], (x, _y, z) => (left < 0.8 && Math.abs(z) < 0.55 && x * m > (left > 0.5 ? 0.35 : -0.35) ? '#fff0c8' : x < -0.3 && z > 0.3 ? '#f0686a' : RED)).rod([0, 1.5, 3.2], [0.3, 1.5, 4.4], 0.28, BROWN).ball([0.9, 1.5, 4], [0.9, 0.4, 0.5], LEAF); } },
  sandwich: { way: 'bite', draw: (d, m, left) => { const w = 2.5 * left; d.box([(2.5 - w) * m, 1.6, 1.6], [w, 1.4, 1.7], (_x, _y, z) => (z > 0.5 || z < -0.5 ? '#f0cf94' : z > 0.16 ? LEAF : z > -0.16 ? RED : '#ffd76a')); } },
  burger: { way: 'bite', draw: (d, m, left) => { const w = 2.6 * (0.4 + left * 0.6), x = (2.6 - w) * 0.8 * m; d.tube(x, 1.7, 0, 0.9, w, CRUST).tube(x, 1.7, 0.9, 1.7, w * 1.04, '#6b3a26').tube(x, 1.7, 1.7, 2.3, w * 1.1, (a, b) => (Math.sin(Math.atan2(a, b) * 9) > 0 ? LEAF : '#ffd23c')).ball([x, 1.7, 2.2], [w, w, 1.9], (a, b, c) => (c < 0 ? null : Math.sin(a * 13) + Math.sin(b * 12 + 1) > 1.4 ? '#fff0c8' : '#e0a050')); } },
  muzza: { way: 'bite', draw: (d, _m, left) => { const h = 3 * (0.35 + left * 0.65); d.box([0, 1.5, h - 0.2], [2.4, 0.5, h], (x, _y, z) => (Math.abs(x) > 1.04 - (z + 1) * 0.5 * (left > 0.8 ? 1 : 0.5) ? null : z < -0.72 ? CRUST : Math.hypot(x * 1.6 - 0.5, z * 1.5 + 0.2) < 0.4 || Math.hypot(x * 1.6 + 0.6, z * 1.5 + 0.7) < 0.36 ? RED : '#ffd45e')); } },
  alfajor: { way: 'bite', draw: (d, _m, left) => { const h = 2.5 * (0.35 + left * 0.65); d.box([0, 1.4, h - 0.4], [1.5, 0.5, h], (x, _y, z) => { const u = Math.abs(((x + 1) * 1) % 1 - 0.02), v = ((z + 1) * h * 0.6) % 1; return u < 0.12 || v < 0.16 ? '#4a2a1c' : '#7a4630'; }).box([0, 1.4, -0.9], [1.7, 0.7, 1.3], (_x, _y, z) => (z > 0.6 ? ICE : RED)); } },
  pastel: { way: 'pick', bit: '#f6c8d8', draw: plate((d, m, left) => { const w = 1.8 * left; d.box([(1.8 - w) * m, 1.6, 2.9], [w, 1.4, 1.5], (_x, _y, z) => (z > 0.5 ? PINK : Math.abs(z) < 0.2 ? WHITE : '#e8b468')); if (left > 0.8) d.ball([0, 1.6, 4.8], [0.7, 0.7, 0.7], RED); }) },
  mila: { way: 'pick', bit: '#d9974a', draw: plate((d, m, left) => { d.ball([-0.9 * m, 1.7, 1.7], [2.1 * left, 1.8, 0.9], spots('#d9974a', '#b8742e')); for (let i = 0; i < Math.round(5 * left); i++) d.rod([1.3 * m + (i % 2) * 0.7, 0.4 + i * 0.5, 1.6], [1.6 * m, 0.8 + i * 0.5, 3 + (i % 3) * 0.3], 0.36, '#ffd45e'); }) },
  bife: { way: 'pick', bit: '#7a3a2c', draw: plate((d, m, left) => { d.ball([-0.6 * m, 1.7, 1.8], [2.3 * left, 1.8, 1], (x, _y, z) => (Math.abs(((x * 3 + z) % 1) - 0.1) < 0.16 ? '#4a2018' : '#8f4634')).ball([1.9 * m, 1.6, 1.9], [0.8, 0.8, 0.8], LEAF); }) },
  noquis: { way: 'pick', bit: '#ffe2a0', draw: plate((d, _m, left) => { for (let i = 0; i < Math.round(8 * left); i++) { const a = i * 2.4, r = i < 5 ? 1.4 : 0.5; d.ball([Math.cos(a) * r, 1.6 + Math.sin(a) * r, i < 5 ? 1.9 : 2.8], [0.85, 0.85, 0.75], i % 3 === 0 ? '#d9503c' : '#ffe2a0'); } }) },
  flan: { way: 'pick', bit: '#f0b45a', draw: plate((d, _m, left) => { d.tube(0, 1.6, 1.4, 1.4 + 2.6 * left, 1.9, (_x, _y, z) => (z > 0.5 ? '#8f4a24' : '#f0b45a'), 0.75); if (left > 0.5) d.ball([0, 1.6, 1.6 + 2.6 * left], [0.9, 0.9, 0.8], WHITE); }) },
  ramen: { way: 'pick', bit: '#ffe08a', draw: (d, m, left) => { bowl(d, RED, '#e8b45e'); if (left > 0.5) d.ball([0.9 * m, 2, 3.1], [0.9, 0.9, 0.5], (x, y) => (Math.hypot(x, y) < 0.5 ? '#ff9a3c' : WHITE)); d.ball([-0.9 * m, 1.4, 3], [1, 0.9, 0.5], '#ffe08a').rod([-0.6, 0.6, 3], [1.6, -0.4, 5.4], 0.24, BROWN).rod([0, 0.4, 3], [2.3, -0.4, 5.3], 0.24, BROWN); } },
  sushi: { way: 'pick', bit: '#ff9a7a', draw: (d, _m, left) => { d.box([0, 1.7, 0.8], [3, 1.9, 0.4], '#3a2a30'); for (let i = 0; i < Math.round(4 * left); i++) { const x = -1.9 + (i % 2) * 2.6, y = 0.8 + Math.floor(i / 2) * 1.8; d.box([x + 0.6, y, 1.8], [0.95, 0.65, 0.6], (_x, _y, z) => (z > 0.1 ? (i % 2 ? '#ff9a7a' : RED) : WHITE)); } } },
  pochoclos: { way: 'pick', bit: '#fff0b8', draw: (d, _m, left) => { d.tube(0, 1.6, -1.6, 2.6, 1.6, stripes(RED, WHITE, 12), 1.45); for (let i = 0; i < Math.round(9 * left); i++) { const a = i * 2.4, r = i < 6 ? 1.35 : 0.5; d.ball([Math.cos(a) * r, 1.6 + Math.sin(a) * r, i < 6 ? 2.9 : 3.9], [0.85, 0.85, 0.8], i % 3 ? '#fff4d0' : '#ffdc7a', 180 + (i % 3)); } } },
  papas: { way: 'pick', bit: '#ffd45e', draw: (d, _m, left) => { for (let i = 0; i < Math.round(7 * left); i++) d.rod([-1.4 + (i % 4) * 0.9, 1.2 + (i > 3 ? 0.9 : 0), 1], [-1.8 + (i % 4) * 1.2, 1.2 + (i > 3 ? 0.9 : 0), 4 + ((i * 7) % 4) * 0.45], 0.42, i % 2 ? '#ffd45e' : '#f2ba3c'); d.box([0, 1.6, 0.4], [1.9, 1.2, 2], (x, _y, z) => (Math.hypot(x, z) < 0.4 ? GOLD : RED)); } },
  caramelos: { way: 'pick', bit: '#f06aa8', draw: (d) => { d.ball([0, 1.6, 0.8], [1.9, 1.6, 2], (x, _y, z) => { const n = Math.floor((x + 1) * 3.4) + Math.floor((z + 1) * 3.4) * 2; return ['#f06aa8', '#ffd76a', '#6cc8f2', '#8fd06a', WHITE][n % 5]; }).tube(0, 1.6, 2.6, 3.6, 0.6, '#f7dbe8', 2.4).tube(0, 1.6, 2.5, 2.9, 0.85, GOLD); } },
  globo: { way: 'hold', draw: (d, m) => { d.rod([0, 0.4, 0.5], [3.4 * m, -1, 13.6], 0.17, WHITE).ball([3.6 * m, -1, 17.6], [3.5, 3.3, 4], (x, _y, z) => (Math.hypot(x + 0.35, z - 0.4) < 0.2 ? WHITE : RED)).ball([3.4 * m, -1, 13.5], [0.6, 0.6, 0.5], '#b02c3a'); } },
  cometa: { way: 'hold', draw: (d, m) => { d.rod([0.4 * m, 1.6, 1.6], [2.4 * m, 0.8, -4.4], 0.3, GOLD).ball([2.2 * m, 0.9, -3], [0.9, 0.4, 0.5], '#6cc8f2').box([0, 1.7, 3], [3.1, 0.35, 3.9], (x, _y, z) => (Math.abs(x) + Math.abs(z) > 1 ? null : Math.abs(x) < 0.07 || Math.abs(z) < 0.06 ? WHITE : x * z > 0 ? RED : '#4b9fdc')); } },
  peluche: { way: 'hold', draw: (d) => { const f = '#c98a55'; d.ball([0, 1.9, 0.2], [1.9, 1.5, 2], (x, y, z) => (y > 0.2 && Math.hypot(x, z) < 0.55 ? '#f0cf9e' : f)); for (const s of [-1, 1]) d.ball([s * 1.4, 1.9, 5], [0.8, 0.6, 0.8], f).ball([s * 1.7, 2.4, -1.4], [0.9, 1, 0.8], f).ball([s * 2, 2.2, 0.8], [0.7, 0.8, 0.9], f); d.ball([0, 2, 3.4], [2, 1.7, 1.8], (x, y, z) => (y > 0.3 && Math.abs(Math.abs(x) - 0.42) < 0.13 && Math.abs(z - 0.2) < 0.15 ? '#2a2036' : y > 0.5 && Math.hypot(x, z + 0.3) < 0.34 ? (Math.hypot(x, z + 0.15) < 0.14 ? '#2a2036' : '#f0cf9e') : f)); } },
  rosa: { way: 'hold', draw: (d, m) => { d.rod([0, 1.2, -2.6], [0.4 * m, 1.4, 3.6], 0.36, '#3f8a3c').ball([1 * m, 1.4, 1.8], [1, 0.4, 0.6], LEAF).ball([0.4 * m, 1.4, 4.8], [1.7, 1.6, 1.6], (x, _y, z) => (Math.sin(Math.hypot(x, z - 0.3) * 10 + Math.atan2(x, z)) > 0.5 ? '#a82434' : '#e2404e')); } },
  ramo: { way: 'hold', draw: (d) => { d.tube(0, 1.6, -2.4, 2.4, 0.7, (x, y, z) => (z > -0.5 && z < -0.2 ? RED : Math.sin(Math.atan2(x, y) * 6) > 0.6 ? '#f7dbe8' : WHITE), 3.4); [['#e2404e', -1.5, 1], ['#ffd76a', 1.5, 1], [PINK, 0, 2.4], ['#b98aff', -1, 2.5], [WHITE, 1.1, 2.6]].forEach(([c, x, y], i) => d.ball([x as number, y as number, 3.2 + (i > 1 ? 0.9 : 0)], [1.25, 1.2, 1.15], (a, _b, e) => (Math.hypot(a, e - 0.2) < 0.32 ? GOLD : (c as string)))); d.ball([0, 0.6, 4.4], [1.1, 1, 0.9], LEAF); } },
  cactus: { way: 'hold', draw: (d, m) => { d.tube(0, 1.6, -0.8, 1.6, 1.4, (_x, _y, z) => (z > 0.5 ? '#e08a5a' : '#c96f42'), 1.3).ball([0, 1.6, 3.8], [1.5, 1.4, 2.6], (x, y, z) => (Math.sin(Math.atan2(x, y) * 7) > 0.8 && Math.sin(z * 12) > 0 ? WHITE : '#4f9e58')).ball([1.9 * m, 1.6, 4], [0.8, 0.8, 1.2], '#4f9e58').ball([0, 1.6, 6.5], [0.8, 0.8, 0.6], PINK); } },
};
const HOLD: V3 = [-0.6, 4.8, -2.8], TRAY: V3 = [-2.9, 4.9, -3], AWAY: V3 = [1.2, 7.2, -0.4], MOUTH: Record<Way, V3> = { drink: [-4.2, 4.5, 1.6], bite: [-4.2, 4.8, 1.4], pick: TRAY, hold: HOLD };
/** Metas de la otra mano al sacar un bocado. */
const DIP: V3 = [4.4, 5.6, -0.6], LIPS: V3 = [4, 5.6, 2.2], DOWN: V3 = [-1, 0.4, -7.85];
/** Los brazos de quien tiene algo: quieto, agarrándolo o consumiéndolo. */
export type Arm = 'hold' | 'grab' | 'eat';
export const ARM = { grab: { n: 9, s: 0.95 }, eat: { n: 12, s: 2 } } as const;
const ease = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** Dónde van las manos (la que lo tiene y la otra) y qué hace la cabeza. p de 0 a 1. */
export function armAt(id: string, arm: Arm, p: number): { hand: V3; other?: V3; show: boolean; bit: boolean; tip: number; nod: number; mouth?: 'open' | 'smile' | 'o' } {
  const way = THINGS_HELD[id].way, rest = way === 'pick' ? TRAY : HOLD, still = { hand: rest, show: true, bit: false, tip: 0, nod: 0 };
  if (arm === 'grab') { const go = ease(p / 0.38), back = ease((p - 0.55) / 0.4); return { ...still, hand: p < 0.55 ? mix(DOWN, AWAY, go) : mix(AWAY, rest, back), show: p > 0.42, nod: 0.12 * go * (1 - back), mouth: p > 0.7 ? 'smile' : undefined }; }
  if (arm === 'hold' || way === 'hold') return still;
  const up = way === 'pick' ? ease((p - 0.28) / 0.22) - ease((p - 0.6) / 0.22) : ease(p / 0.28) - ease((p - 0.58) / 0.26), chew = p > 0.6 ? (Math.floor(p * 12) % 2 ? 'o' : 'smile') : undefined, mouth = up > 0.5 ? 'open' : way === 'drink' ? undefined : chew;
  if (way === 'pick') { const near = ease(p / 0.2) - ease((p - 0.8) / 0.2), other = mix(DOWN, mix(DIP, LIPS, up), near); return { ...still, other, bit: p > 0.2 && p < 0.55, nod: 0.08 * near * (1 - up), mouth }; }
  return { ...still, hand: mix(rest, MOUTH[way], up), tip: way === 'drink' ? -0.6 * up : -0.12 * up, nod: way === 'drink' ? -0.16 * up : 0, mouth };
}
/** Las piezas de lo que hay en la mano. side: 1 = la derecha del dibujo. */
export function inHand(id: string, palm: V3, side: number, left: number, tip: number): Part[] { const d = new Pen(palm); THINGS_HELD[id].draw(d, side, left); return tip ? d.tip(tip) : d.parts; }
export const morsel = (id: string, palm: V3): Part => ball([palm[0], palm[1] + 1.3, palm[2] + 0.8], [0.9, 0.9, 0.8], THINGS_HELD[id].bit ?? GOLD, 199);
