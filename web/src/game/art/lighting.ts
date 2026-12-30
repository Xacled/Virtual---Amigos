import { CITY, FRONTS, HOME_X, HOME_Y, NEW_H, NEW_W, ALL_ROOMS, CITY_H, CITY_W, CORRIDOR, DESKS, ENTRANCE, type Floor, MAP_H, MAP_W, PROPS, type Prop, floorAt, roomAt } from '@la-ofi/core';
import { deskFrames, pieceFrames } from './furniture';
import { EDGE, type Rect, T, WALL, RISE, indoors, insideOf, venueIn, iso, pick, shift, siteOf } from '../iso';

/** Luz y sombra se calculan en celdas de 4 px y se muestran suavizadas: así los bordes salen parejos, sin escalones. */
export const CELL = 4;
const C = T / CELL, home = (f: Floor) => insideOf(f.id).floor, sizeOf = (f: Floor) => (indoors(f.id) ? [(HOME_X + home(f).w + 2) * C, (HOME_Y + home(f).h + 2) * C] : f.id === 3 ? [(CITY_W) * C, CITY_H * C] : f.id === 4 ? [NEW_W * C, NEW_H * C] : [MAP_W * C, MAP_H * C]);
/** Difumina `n` valores por celda, primero a lo ancho y después a lo alto. */
function blur(v: Float32Array, W: number, H: number, n: number, times: number) {
  const pass = (step: number, count: number, line: number, lines: number) => {
    for (let l = 0; l < lines; l++) for (let c = 0; c < n; c++) {
      let i = l * line + c, before = v[i];
      for (let k = 0; k < count; k++, i += step) { const now = v[i], after = k < count - 1 ? v[i + step] : now; v[i] = (before + now * 2 + after) / 4; before = now; }
    }
  };
  for (let t = 0; t < times; t++) { pass(n, W, W * n, H); pass(W * n, H, n, W); }
}
/** Dónde empieza el plano de cada mapa: el de la ciudad arranca antes del cero. */
const startOf = (f: Floor) => f.x;
type RGB = [number, number, number];
const WARM: RGB = [1, 0.78, 0.48], COOL: RGB = [0.45, 0.72, 1], GREEN: RGB = [0.5, 1, 0.6], VIOLET: RGB = [0.8, 0.6, 1];

/** Una lámpara, para saber hacia dónde tira la sombra cada uno. */
export interface Lamp { x: number; y: number; r: number }
/** Lo que tapa la luz: huella en celdas y alto en píxeles. */
interface Block { x: number; y: number; w: number; h: number; tall: number }
/** Se apoyan planos en el piso, o son solo un caño. */
/** turn = hacia dónde mira, si se puede girar. */
type Solid = Prop & { turn?: number };
const FLAT = /^(hueco|silla|lona|manta|flowers|sandcastle|farol|sign|flag|lamp$|pictograma|k_nenufar|k_canoa|k_piedras)/, CANOPY = /^(tree|palm|shade|parasol|k_pino|k_cipres)/;
const sizes = new Map<string, number>();
const tallOf = (key: string, make: () => { H: number; w: number; d: number }) => { let t = sizes.get(key); if (t === undefined) { const s = make(); sizes.set(key, (t = s.H - (s.w + s.d) / 2 - 4)); } return t; };
function blocksOf(floor: Floor, props: Solid[]): Block[] {
  const out: Block[] = [], x0 = startOf(floor);
  for (const p of props) if (floorAt(p.x) === floor && !FLAT.test(p.kind)) {
    const tall = tallOf(p.kind, () => pieceFrames(p.kind)[0]), fat = CANOPY.test(p.kind) ? 2 : 0;
    if (tall > 6) out.push({ x: (p.x - x0) * C + 0.5 - fat, y: p.y * C + 0.5 - fat, w: p.w * C - 1 + fat * 2, h: p.h * C - 1 + fat * 2, tall });
  }
  for (const d of DESKS) if (floorAt(d.x) === floor) out.push({ x: (d.x - x0) * C, y: d.y * C, w: 3 * C, h: C, tall: tallOf('desk', () => deskFrames(d.screen, d.facing)[0]) });
  return out;
}

/** Lámparas de un piso, calculadas sobre el plano. Se sigue cada rayo de luz: lo que hay en el medio hace sombra. */
function lampsOf(floor: Floor, blocks: Block[], found: Lamp[], props: Solid[]): Float32Array {
  const x0 = startOf(floor), [GW, GH] = sizeOf(floor), solid = new Uint16Array(GW * GH);
  blocks.forEach((b, i) => { if (b.tall > 14) for (let y = Math.max(0, Math.floor(b.y)); y < Math.min(GH, b.y + b.h); y++) for (let x = Math.max(0, Math.floor(b.x)); x < Math.min(GW, b.x + b.w); x++) solid[y * GW + x] = i + 1; });
  /** Cuánta luz llega de (cx, cy) a (x, y). El mueble que la da y el que la recibe no cuentan. */
  const reach = (cx: number, cy: number, x: number, y: number) => {
    const n = Math.ceil(Math.hypot(x - cx, y - cy)), own = solid[Math.floor(cy) * GW + Math.floor(cx)], end = solid[y * GW + x]; let shut = 0;
    for (let i = 3; i < n; i++) { const s = solid[Math.floor(cy + ((y - cy) * i) / n) * GW + Math.floor(cx + ((x - cx) * i) / n)]; if (s && s !== own && s !== end) shut++; }
    return shut ? Math.max(0.22, 1 - shut * 0.3) : 1;
  };
  const [W, H] = sizeOf(floor), lamps = new Float32Array(W * H * 3);
  // En la ciudad nueva la luz se apaga de a poco contra el borde del mapa, que no tiene pared.
  const edge = (x: number, y: number) => (floor.id === 4 ? Math.min(1, Math.max(0, W - 3 - x) / 14, Math.max(0, H - 5 - y) / 14, Math.max(0, x - 3) / 8) : 1);
  let through = 1;
  const light = (tx: number, ty: number, r: number, color: RGB, power: number, area: number[]) => {
    const cx = tx * C, cy = ty * C, rr = r * C;
    found.push({ x: x0 + tx, y: ty, r });
    for (let y = Math.max(area[1] * C, Math.floor(cy - rr)); y < Math.min((area[1] + area[3]) * C, cy + rr); y++)
      for (let x = Math.max(area[0] * C, Math.floor(cx - rr)); x < Math.min((area[0] + area[2]) * C, cx + rr); x++) {
        const v = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rr;
        if (v > 0) for (let k = 0; k < 3; k++) lamps[(y * W + x) * 3 + k] += color[k] * power * Math.min(1, v * 1.3) * edge(x, y) * (k ? through : (through = reach(cx, cy, x, y)));
      }
  };
  for (const r of indoors(floor.id) ? [{ floor: home(floor) }] : ALL_ROOMS) {
    if (floorAt(r.floor.x) !== floor) continue;
    const f = r.floor, fx = f.x - x0, clip = [fx - 0.5, f.y - 0.5, f.w + 1, f.h + 1], has = (o: { x: number; y: number }) => o.x >= f.x && o.x < f.x + f.w && o.y >= f.y && o.y < f.y + f.h;
    for (const d of DESKS) if (has(d)) light(d.x - x0 + 1.5, d.y + 0.5, 3.6, d.facing === 'up' ? COOL : WARM, 0.75, clip);
    for (const p of props) if (has(p)) {
      // Las medidas son mirando al sur; si está girado, la luz sale para donde mira.
      const at = (dx: number, dy: number, rad: number, c: RGB, power: number) => { const [a, b] = p.turn === 1 ? [p.w - dy, dx] : p.turn === 2 ? [p.w - dx, p.h - dy] : p.turn === 3 ? [dy, p.h - dx] : [dx, dy]; light(p.x - x0 + a, p.y + b, rad, c, power, clip); };
      switch (p.kind) {
        case 'lamp': at(0.5, 0.5, 6, WARM, 1); break;
        case 'lamparaPapel': at(0.5, 0.5, 5, WARM, 0.9); break;
        case 'lamparaLava': at(0.5, 0.5, 3.4, VIOLET, 0.8); break;
        case 'escritorioGamer': at(1, 1.2, 3.4, VIOLET, 0.8); break;
        case 'hogar': at(1, 1.4, 5.5, WARM, 1); break;
        case 'tuboLuz': case 'cuboRosa': case 'cuboCeleste': at(0.5, 0.5, 3.4, p.kind === 'cuboCeleste' ? COOL : VIOLET, 0.8); break;
        case 'mesaLuz': at(1, 0.5, 2.8, COOL, 0.6); break;
        case 'barraLuz': for (const q of [1, 4]) at(q, 1.2, 3.6, VIOLET, 0.8); break;
        case 'mesaVip': case 'champanera': at(0.5, 1, 2.6, WARM, 0.6); break;
        case 'neonPalm': at(0.5, 0.8, 3, VIOLET, 0.7); break;
        case 'stove': at(1.5, 1.2, 3.4, WARM, 0.6); break;
        case 'aquarium': at(1, 1, 3, COOL, 0.6); break;
        case 'velador': at(0.5, 0.6, 3.4, WARM, 0.7); break;
        case 'tele': at(1, 1.4, 3.6, COOL, 0.6); break;
        case 'core': at(1, 0.5, 5.5, GREEN, 0.9); break;
        case 'arcade': at(0.5, 1, 3.2, VIOLET, 0.8); break;
        case 'bar': at(2.5, 1, 5, WARM, 0.9); break;
        case 'jukebox': at(0.5, 1, 4, WARM, 0.8); break;
        case 'djBooth': at(2, 1, 6, VIOLET, 0.9); break;
        case 'grill': at(1.3, 1, 4.5, WARM, 1); break;
        case 'parasol': at(1.5, 0.5, 4, WARM, 0.7); break;
        case 'lunch': case 'workbench': at(2, 0.5, 4, WARM, 0.7); break;
        case 'counter': at(2, 1, 4, WARM, 0.7); break;
        case 'bigTable': for (const k of [2, 5, 8]) at(k, 1, 5, WARM, 0.75); break;
        case 'rack': at(0.5, 1, 2.4, GREEN, 0.3); break;
      }
    }
  }
  const v = venueIn(floor.id);
  if (v) {
    const f = v.floor, clip = [f.x - x0 - 0.5, f.y - 0.5, f.w + 1, f.h + 2];
    for (let x = 2.5; x < f.w; x += 4.75) for (let y = 2.5; y < f.h; y += 4.5) { const hall = v.id === 'cine' && y > 12; light(f.x - x0 + x, f.y + y, 6.5, v.id === 'disco' ? VIOLET : WARM, v.id === 'cine' ? (hall ? 0.75 : 0.22) : v.id === 'disco' ? 0.5 : 0.7, clip); }
    if (v.id === 'cine') { light(f.x - x0 + 10, f.y + 14.5, 8, WARM, 0.6, clip); light(f.x - x0 + 10, f.y + 1, 9, COOL, 0.35, clip); }
    return lamps;
  }
  if (indoors(floor.id)) { const f = home(floor), clip = [f.x - x0 - 0.5, f.y - 0.5, f.w + 1, f.h + 2]; for (let x = 3; x < f.w; x += 5) light(f.x - x0 + x, f.y + f.h / 2, 6.5, WARM, 0.62, clip); return lamps; }
  if (floor.id === 4) {
    const all = [0, 0, NEW_W, NEW_H];
    for (const p of PROPS) if (floorAt(p.x) === floor) {
      const x = p.x - x0;
      if (p.kind === 'farol') light(x + 0.5, p.y + 0.5, 7, WARM, 1, all);
      if (p.kind === 'k_piedras') light(x + 1, p.y + 1, 6, WARM, 1, all);
      if (/^(kLocal|negocio|kCasa|busStop)/.test(p.kind)) for (let k = 2; k < p.w; k += 5) light(x + k, p.y + p.h + 0.8, 4.5, WARM, 0.75, all);
    }
    return lamps;
  }
  if (floor.id === 3) {
    const all = [0, 0, CITY_W, CITY_H];
    for (const p of PROPS) if (floorAt(p.x) === floor) {
      const x = p.x - x0;
      if (p.kind === 'farol') light(x + 0.5, p.y + 0.5, 7, WARM, 1, all);
      if (p.kind === 'fountain') light(x + 2, p.y + 2, 6, COOL, 0.8, all);
      if (/^(frente|kCasa|local|municipal|terminal|correo|anden|galpon|fabrica)/.test(p.kind)) light(x + p.w / 2, p.y + p.h + 0.8, 4.5, WARM, 0.75, all);
      if (p.kind === 'goalW') for (const k of [5, 14]) light(x + k, p.y + 2, 9, WARM, 0.7, all);
      if (p.kind === 'faro') light(x + 1.5, p.y + 1.5, 11, WARM, 1, all);
      if (p.kind === 'noria') light(x + 3, p.y + 2, 8, VIOLET, 0.9, all);
      if (p.kind === 'obelisco') light(x + 1.5, p.y + 1.5, 6, COOL, 0.9, all);
      if (p.kind === 'kiosk' || p.kind === 'iceCream' || p.kind === 'score' || p.kind === 'busStop' || p.kind === 'calesita') light(x + p.w / 2, p.y + 1, 4.5, WARM, 0.8, all);
    }
    for (const f of FRONTS) { const x = CITY + f.x - x0, tint = f.id === 'disco' ? VIOLET : WARM; for (const k of [2, f.w / 2, f.w - 2]) light(x + k, f.y + f.h + 1.2, 5.5, tint, 0.8, all); }
    return lamps;
  }
  const k = [CORRIDOR.x, CORRIDOR.y - 0.5, CORRIDOR.w + 0.5, CORRIDOR.h + 1];
  for (let x = CORRIDOR.x + 2; x < CORRIDOR.x + CORRIDOR.w; x += 8) light(x, CORRIDOR.y + 1, 6, WARM, 0.75, k);
  if (floor.id === 1) { light(22, CORRIDOR.y + 1, 3, COOL, 0.8, k); light(ENTRANCE.x, ENTRANCE.y + 1.5, 5, WARM, 0.6, k); }
  return lamps;
}

/** Sombra y luz de un piso y su terreno, en la perspectiva del mapa. */
export class Lighting {
  readonly canvas = document.createElement('canvas');
  /** Qué celda del plano ilumina cada celda de la vista, o -1 si es afuera. */
  private source: Int32Array;
  private open: Uint8Array;
  private glow: Float32Array;
  private ground: Rect;
  private size: [number, number];
  /** Cuán de noche es, de 0 a 1. */
  night = 0;
  private lamps: Float32Array;
  /** Sombras apoyadas en el piso: van debajo de los muebles y de la gente. */
  readonly ground2 = document.createElement('canvas');
  sources: Lamp[] = [];
  private blocks: Block[];
  private flat: Uint8Array;
  /** Largo de las sombras del sol respecto de lo alto que es cada cosa. */
  sun = 0.5;
  private last = -1;
  /** Color de la luz exterior, para teñir lo que rodea al mapa. */
  outdoor = 0xffffff;

  /** Cambiaron los muebles: la próxima vez se calcula todo de nuevo. */
  relight(props: Solid[]) { this.sources = []; this.blocks = blocksOf(this.floor, props); this.lamps = lampsOf(this.floor, this.blocks, this.sources, props); this.last = -1; }
  constructor(private floor: Floor, props: Solid[] = PROPS) {
    const GROUND = (this.ground = siteOf(floor.id).ground), GW = GROUND.w / CELL, GH = GROUND.h / CELL, [W] = sizeOf(floor);
    this.size = [GW, GH]; this.source = new Int32Array(GW * GH).fill(-1); this.open = new Uint8Array(GW * GH); this.glow = new Float32Array(GW * GH);
    this.blocks = blocksOf(floor, props); this.lamps = lampsOf(floor, this.blocks, this.sources, props); this.flat = new Uint8Array(GW * GH);
    this.canvas.width = this.ground2.width = GW; this.canvas.height = this.ground2.height = GH;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const px = GROUND.x + shift(floor.id) + (i + 0.5) * CELL, py = GROUND.y + (j + 0.5) * CELL, ground = pick(px, py), at = ground ?? this.wallAt(px, py);
      if (!at) continue;
      this.flat[j * GW + i] = ground ? 1 : 0;
      const x = at.x - startOf(floor);
      this.source[j * GW + i] = Math.floor(at.y * C) * W + Math.floor(x * C);
      this.open[j * GW + i] = indoors(floor.id) ? 0 : floor.id >= 3 ? (roomAt(at.x, at.y) ? 0 : 1) : floor.id === 2 && x > 25.5 && at.y > 18.5 ? 1 : 0;
    }
    if (floor.id >= 3) return;
    // Ventanas encendidas de la fachada y farol de la entrada
    if (floor.id === 2) {
      for (let x = 6.4; x < 42; x += 3.5) this.halo(iso(floor.x + x, EDGE.y2, -24), 34, 0.8);
      for (let y = 8; y < 25; y += 3.5) this.halo(iso(floor.x + EDGE.x2, y, -24), 34, 0.8);
    }
    this.halo(iso(floor.x + EDGE.x2 + 1.5, ENTRANCE.y + 1.5, floor.id === 2 ? -RISE : 0), 80, 0.9);
  }
  /** Las paredes del fondo toman la luz del piso que tienen al pie. */
  private wallAt(px: number, py: number) {
    const f = this.floor, o = iso(f.x, 0), u = (px - o.x) / T, base = (s: number) => o.y + (s * T) / 2;
    if (indoors(f.id)) {
      const { floor: r, wall: WALL } = insideOf(f.id), x = u + HOME_Y, y = HOME_X - u;
      if (x >= HOME_X && x < HOME_X + r.w && py > base(x + HOME_Y) - WALL - 6 && py <= base(x + HOME_Y) + 4) return { x: f.x + x, y: HOME_Y + 0.1 };
      if (y >= HOME_Y && y < HOME_Y + r.h && py > base(HOME_X + y) - WALL - 6 && py <= base(HOME_X + y) + 4) return { x: r.x + 0.1, y };
      // Los frentes recortados y lo que se ve más abajo.
      const X = HOME_X + r.w, Y = HOME_Y + r.h, foot = o.y + ((u + Y < X ? u + Y + Y : X + X - u) * T) / 2;
      return u > HOME_X - Y - 1 && u < X - HOME_Y + 1 && py > foot - 20 && py < foot + 56 ? { x: f.x + Math.max(HOME_X, Math.min(X - 0.1, u + Y)), y: Math.max(HOME_Y, Math.min(Y - 0.1, X - u)) } : null;
    }
    if (f.id >= 3) return null;
    const x = u + 7, y = 5 - u;
    if (x >= 5 && x < EDGE.x2 && py > base(x + 7) - WALL - 6 && py <= base(x + 7) + 4) return { x: f.x + x, y: 7.1 };
    if (y >= 6.8 && y < EDGE.y2 && py > base(5 + y) - WALL - 6 && py <= base(5 + y) + 4) return { x: f.x + 5.1, y };
    return null;
  }
  private halo(p: { x: number; y: number }, r: number, power: number) {
    const { ground: GROUND, size: [GW] } = this, cx = (p.x - shift(this.floor.id) - GROUND.x) / CELL, cy = (p.y - GROUND.y) / CELL, n = r / CELL;
    for (let y = Math.floor(cy - n); y < cy + n; y++) for (let x = Math.floor(cx - n); x < cx + n; x++) {
      const v = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / n, i = y * GW + x;
      if (v > 0 && this.source[i] < 0) this.glow[i] += v * power;
    }
  }

  /** Devuelve true si hubo que redibujar. minutes: 0..1439 */
  update(minutes: number): boolean {
    const slot = Math.floor(minutes / 10);
    if (slot === this.last) return false;
    this.last = slot;
    const [GW, GH] = this.size;
    const h = minutes / 60;
    const ramp = (a: number, b: number) => Math.max(0, Math.min(1, (h - a) / (b - a)));
    const day = ramp(5.5, 8) * (1 - ramp(18, 20.5));
    this.night = 1 - day;
    const dusk = Math.max(0, 1 - Math.abs(h - 18.8) / 1.6) + Math.max(0, 1 - Math.abs(h - 6.6) / 1.2) * 0.6;
    const mix = (n: number, d: number) => n + (d - n) * day;
    const out: RGB = [mix(0.27, 1) + dusk * 0.14, mix(0.32, 1) - dusk * 0.03, mix(0.58, 0.97) - dusk * 0.12];
    this.outdoor = out.reduce((n, v) => n * 256 + Math.round(Math.max(0, Math.min(1, v)) * 255), 0);
    const ins: RGB = [mix(0.4, 0.95) + dusk * 0.07, mix(0.4, 0.94) - dusk * 0.01, mix(0.62, 0.94) - dusk * 0.06];
    const lamp = 0.62 * (1 - day), tone = new Float32Array(GW * GH * 3);
    const ctx = this.canvas.getContext('2d')!, im = ctx.createImageData(GW, GH), a = im.data;
    for (let i = 0; i < GW * GH; i++) {
      const src = this.source[i], b: RGB = src >= 0 ? (this.open[i] ? out : ins) : indoors(this.floor.id) ? [1, 1, 1] : out;
      for (let k = 0; k < 3; k++) tone[i * 3 + k] = Math.min(1, b[k] + (src >= 0 ? this.lamps[src * 3 + k] : this.glow[i] * WARM[k]) * lamp);
    }
    blur(tone, GW, GH, 3, 2);
    for (let i = 0; i < GW * GH; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = tone[i * 3 + k] * 255; a[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0);
    this.shade(h, day);
    return true;
  }
  /** Sombras del sol (o de la luna) y el oscuro del pie de cada cosa. El sol entra por la izquierda, como en los dibujos. */
  private shade(h: number, day: number) {
    const [W, H] = sizeOf(this.floor), cast = new Float32Array(W * H), foot = new Float32Array(W * H), [GW, GH] = this.size;
    this.sun = day > 0.05 ? 0.34 + Math.min(1, Math.abs(h - 13) / 6) ** 2 * 0.75 : 0.5;
    for (const b of this.blocks) {
      const n = Math.min(40, (b.tall / CELL) * this.sun), x0 = Math.floor(b.x), y0 = Math.floor(b.y), x1 = Math.ceil(b.x + b.w), y1 = Math.ceil(b.y + b.h);
      for (let k = 0; k <= n; k++) { const dx = Math.round(k * 0.8), dy = Math.round(-k * 0.5), v = 1 - (k / (n + 1)) * 0.35; for (let y = Math.max(0, y0 + dy); y < Math.min(H, y1 + dy); y++) for (let x = Math.max(0, x0 + dx); x < Math.min(W, x1 + dx); x++) { const i = y * W + x; if (cast[i] < v) cast[i] = v; } }
      const R = 3; for (let y = Math.max(0, y0 - R); y < Math.min(H, y1 + R); y++) for (let x = Math.max(0, x0 - R); x < Math.min(W, x1 + R); x++) { const d = Math.hypot(Math.max(x0 - x, 0, x - x1 + 1), Math.max(y0 - y, 0, y - y1 + 1)), v = 1 - d / (R + 0.5); if (v > foot[y * W + x]) foot[y * W + x] = v; }
    }
    const ctx = this.ground2.getContext('2d')!, im = ctx.createImageData(GW, GH), a = im.data, dark = new Float32Array(GW * GH);
    for (let i = 0; i < GW * GH; i++) {
      if (!this.flat[i]) continue; const s = this.source[i], out = this.open[i], v = Math.max(foot[s] * 0.3, out ? cast[s] * (0.13 + day * 0.24) : 0);
      dark[i] = v;
    }
    blur(dark, GW, GH, 1, 2);
    for (let i = 0; i < GW * GH; i++) { a[i * 4] = 30; a[i * 4 + 1] = 20; a[i * 4 + 2] = 62; a[i * 4 + 3] = dark[i] * 255; }
    ctx.putImageData(im, 0, 0);
  }
}
