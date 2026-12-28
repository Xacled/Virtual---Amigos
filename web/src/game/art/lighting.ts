import { ALL_ROOMS, CITY_H, CITY_ROOMS, CITY_W, CORRIDOR, DESKS, ENTRANCE, type Floor, MAP_H, MAP_W, PROPS, floorAt, roomAt } from '@la-ofi/core';
import { EDGE, type Rect, T, WALL, RISE, iso, pick, shift, siteOf } from '../iso';

/** Luz por celdas de 4 px con tramado, para que también se vea pixelada. */
export const CELL = 4;
const C = T / CELL, sizeOf = (f: Floor) => (f.id === 3 ? [CITY_W * C, CITY_H * C] : [MAP_W * C, MAP_H * C]);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
type RGB = [number, number, number];
const WARM: RGB = [1, 0.78, 0.48], COOL: RGB = [0.45, 0.72, 1], GREEN: RGB = [0.5, 1, 0.6], VIOLET: RGB = [0.8, 0.6, 1];

/** Lámparas de un piso, calculadas sobre el plano. */
function lampsOf(floor: Floor): Float32Array {
  const [W, H] = sizeOf(floor), lamps = new Float32Array(W * H * 3);
  // En la ciudad la luz se apaga de a poco contra el borde del mapa, que no tiene pared.
  const edge = (x: number, y: number) => (floor.id === 3 ? Math.min(1, Math.max(0, W - 3 - x) / 14, Math.max(0, H - 5 - y) / 14, Math.max(0, x - 3) / 8) : 1);
  const light = (tx: number, ty: number, r: number, color: RGB, power: number, area: number[]) => {
    const cx = tx * C, cy = ty * C, rr = r * C;
    for (let y = Math.max(area[1] * C, Math.floor(cy - rr)); y < Math.min((area[1] + area[3]) * C, cy + rr); y++)
      for (let x = Math.max(area[0] * C, Math.floor(cx - rr)); x < Math.min((area[0] + area[2]) * C, cx + rr); x++) {
        const v = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rr;
        if (v > 0) for (let k = 0; k < 3; k++) lamps[(y * W + x) * 3 + k] += color[k] * power * Math.min(1, v * 1.3) * edge(x, y);
      }
  };
  for (const r of ALL_ROOMS) {
    if (floorAt(r.floor.x) !== floor) continue;
    const f = r.floor, fx = f.x - floor.x, clip = [fx - 0.5, f.y - 0.5, f.w + 1, f.h + 1], has = (o: { x: number; y: number }) => o.x >= f.x && o.x < f.x + f.w && o.y >= f.y && o.y < f.y + f.h;
    for (const d of DESKS) if (has(d)) light(d.x - floor.x + 1.5, d.y + 0.5, 3.6, d.facing === 'up' ? COOL : WARM, 0.75, clip);
    for (const p of PROPS) if (has(p)) {
      const at = (dx: number, dy: number, rad: number, c: RGB, power: number) => light(p.x - floor.x + dx, p.y + dy, rad, c, power, clip);
      switch (p.kind) {
        case 'lamp': at(0.5, 0.5, 6, WARM, 1); break;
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
  if (floor.id === 3) {
    const all = [0, 0, CITY_W, CITY_H];
    for (const { id, floor: f } of CITY_ROOMS) for (let x = 2.5; x < f.w; x += 5) for (const y of [2.5, 7]) light(f.x - floor.x + x, f.y + y, 5.5, id === 'disco' ? VIOLET : WARM, id === 'cine' ? 0.35 : 0.75, [f.x - floor.x - 0.5, f.y - 0.5, f.w + 1, f.h + 1]);
    for (const p of PROPS) if (floorAt(p.x) === floor) {
      const x = p.x - floor.x;
      if (p.kind === 'farol') light(x + 0.5, p.y + 0.5, 7, WARM, 1, all);
      if (p.kind === 'fountain') light(x + 2, p.y + 2, 6, COOL, 0.8, all);
      if (/^(casa|local|municipal|terminal|galpon|fabrica)/.test(p.kind)) light(x + p.w / 2, p.y + p.h + 0.8, 4.5, WARM, 0.75, all);
      if (p.kind === 'faro') light(x + 1.5, p.y + 1.5, 11, WARM, 1, all);
      if (p.kind === 'noria') light(x + 3, p.y + 2, 8, VIOLET, 0.9, all);
      if (p.kind === 'obelisco') light(x + 1.5, p.y + 1.5, 6, COOL, 0.9, all);
      if (p.kind === 'kiosk' || p.kind === 'iceCream' || p.kind === 'score' || p.kind === 'busStop') light(x + p.w / 2, p.y + 1, 4.5, WARM, 0.8, all);
    }
    for (const r of CITY_ROOMS) light(r.door.x - floor.x + 1, r.door.y + 1.5, 5, WARM, 0.8, all);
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
  private last = -1;
  /** Color de la luz exterior, para teñir lo que rodea al mapa. */
  outdoor = 0xffffff;

  constructor(private floor: Floor) {
    const GROUND = (this.ground = siteOf(floor.id).ground), GW = GROUND.w / CELL, GH = GROUND.h / CELL, [W] = sizeOf(floor);
    this.size = [GW, GH]; this.source = new Int32Array(GW * GH).fill(-1); this.open = new Uint8Array(GW * GH); this.glow = new Float32Array(GW * GH);
    this.lamps = lampsOf(floor);
    this.canvas.width = GW; this.canvas.height = GH;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const px = GROUND.x + shift(floor.id) + (i + 0.5) * CELL, py = GROUND.y + (j + 0.5) * CELL, at = (floor.id === 3 && this.shopWall(px, py)) || (pick(px, py) ?? this.wallAt(px, py));
      if (!at) continue;
      const x = at.x - floor.x;
      this.source[j * GW + i] = Math.floor(at.y * C) * W + Math.floor(x * C);
      this.open[j * GW + i] = floor.id === 3 ? (roomAt(at.x, at.y) ? 0 : 1) : floor.id === 2 && x > 25.5 && at.y > 18.5 ? 1 : 0;
    }
    if (floor.id === 3) return;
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
    if (f.id === 3) return null;
    const x = u + 7, y = 5 - u;
    if (x >= 5 && x < EDGE.x2 && py > base(x + 7) - WALL - 6 && py <= base(x + 7) + 4) return { x: f.x + x, y: 7.1 };
    if (y >= 6.8 && y < EDGE.y2 && py > base(5 + y) - WALL - 6 && py <= base(5 + y) + 4) return { x: f.x + 5.1, y };
    return null;
  }
  /** Lo mismo para los locales de la ciudad, que están en distintas manzanas. */
  private shopWall(px: number, py: number) {
    const o = iso(this.floor.x, 0);
    for (const { floor: r } of CITY_ROOMS) { const x = (px - o.x) / T + r.y, foot = o.y + ((x + r.y) * T) / 2; if (x >= r.x - this.floor.x && x < r.x - this.floor.x + r.w && py > foot - WALL - 6 && py <= foot + 4) return { x: this.floor.x + x, y: r.y + 0.1 }; }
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
    const lamp = 0.62 * (1 - day), STEP = 26;
    const ctx = this.canvas.getContext('2d')!, im = ctx.createImageData(GW, GH), a = im.data;
    for (let i = 0; i < GW * GH; i++) {
      const src = this.source[i], b = src >= 0 && !this.open[i] ? ins : out, d = BAYER[(i % GW) % 4 + (Math.floor(i / GW) % 4) * 4] * 0.9;
      for (let k = 0; k < 3; k++) {
        const v = b[k] + (src >= 0 ? this.lamps[src * 3 + k] : this.glow[i] * WARM[k]) * lamp;
        a[i * 4 + k] = (Math.round(v * STEP + d) / STEP) * 255;
      }
      a[i * 4 + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
    return true;
  }
}
