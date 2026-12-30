import { Px } from './pixels';

export function shade(c: string, k: number): string {
  if (c[0] !== '#') return c;
  const n = parseInt(c.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
type Paint = string | HTMLCanvasElement;
export interface Faces { top?: string; south?: Paint; east?: Paint }

export function cut(src: HTMLCanvasElement, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const p = new Px(w, h); p.ctx.drawImage(src, x, y, w, h, 0, 0, w, h); return p.canvas;
}

/** Lápiz isométrico: cajas y caras medidas en píxeles de piso (16 por tile). El origen es la esquina del fondo de la huella. */
export class Iso {
  readonly px: Px;
  /** Dónde cae el origen dentro del lienzo. */
  readonly ox: number; readonly oy: number;
  /** k = definición: con 3 dibuja el triple de fino, pero las medidas que recibe siguen siendo las del mapa. `ox` y `oy` van en píxeles del lienzo. */
  constructor(readonly w: number, readonly d: number, h: number, below = 1, readonly k = 1) {
    this.px = k === 1 ? new Px(w + d + 4, Math.ceil((w + d) / 2) + h + below + 3) : new Px(Math.ceil(w + d + 2) * k, (Math.ceil((w + d) / 2) + Math.ceil(h) + below + 3) * k);
    this.ox = k === 1 ? d + 2 : Math.ceil(d + 1) * k; this.oy = k === 1 ? h + 1 : Math.ceil(h + 1) * k;
  }
  private n(v: number) { return this.k === 1 ? v : Math.round(v * this.k); }
  get canvas() { return this.px.canvas; }
  private sy(sum: number, z: number) { return this.oy + Math.floor(sum / 2) - z; }
  /** Cara de arriba. */
  top(x: number, y: number, z: number, w: number, d: number, c: string) {
    w = this.n(x + w) - (x = this.n(x)); d = this.n(y + d) - (y = this.n(y)); z = this.n(z);
    for (let s = x - y - d; s < x + w - y; s++) {
      const a = this.sy(x + y + Math.abs(s - (x - y)), z), b = this.sy(x + w + y + d - Math.abs(s - (x + w - y - d)), z);
      if (b >= a) this.px.r(this.ox + s, a, 1, b - a + 1, c);
    }
    return this;
  }
  /** Cara que mira al sur (abajo a la izquierda). Acepta un color o un dibujo de frente, que se inclina. */
  south(x: number, y: number, z: number, w: number, h: number, c: Paint) {
    w = this.n(x + w) - (x = this.n(x)); y = this.n(y); h = this.n(z + h) - (z = this.n(z));
    for (let i = 0; i < w; i++) this.column(this.ox + x + i - y, this.sy(x + i + y, z) - h, h, c, i);
    return this;
  }
  /** Cara que mira al este (abajo a la derecha). */
  east(x: number, y: number, z: number, d: number, h: number, c: Paint) {
    d = this.n(y + d) - (y = this.n(y)); x = this.n(x); h = this.n(z + h) - (z = this.n(z));
    for (let i = 0; i < d; i++) this.column(this.ox + x - y - d + i, this.sy(x + y + d - i - 1, z) - h, h, c, i);
    return this;
  }
  private column(sx: number, sy: number, h: number, c: Paint, i: number) {
    if (typeof c === 'string') this.px.r(sx, sy + 1, 1, h, c); else this.px.ctx.drawImage(c, i, 0, 1, h, sx, sy + 1, 1, h);
  }
  box(x: number, y: number, z: number, w: number, d: number, h: number, f: string | Faces) {
    const c = typeof f === 'string' ? { top: shade(f, 1.14), south: f, east: shade(f, 0.74) } : f;
    if (c.top) this.top(x, y, z + h, w, d, c.top);
    if (c.south) this.south(x, y + d, z, w, h, c.south);
    if (c.east) this.east(x + w, y, z, d, h, c.east);
    return this;
  }
  /** Objeto de frente, parado en un punto: sirve para lo redondo. */
  stand(src: HTMLCanvasElement, x: number, y: number, z = 0) {
    this.px.img(src, Math.round(this.ox + this.n(x - y) - src.width / 2), this.sy(this.n(x + y), this.n(z)) - src.height + 1); return this;
  }
  outline() { this.px.outline(); return this; }
}

/** Acuesta un dibujo visto desde arriba sobre el piso. */
export function lay(flat: HTMLCanvasElement): HTMLCanvasElement {
  const w = flat.width, d = flat.height, out = new Px(w + d, (w + d) / 2);
  const src = new Uint32Array(flat.getContext('2d')!.getImageData(0, 0, w, d).data.buffer), im = out.ctx.createImageData(out.w, out.h), dst = new Uint32Array(im.data.buffer);
  for (let j = 0; j < out.h; j++) for (let i = 0; i < out.w; i++) {
    const x = Math.floor(j + (i - d) / 2 + 0.75), y = Math.floor(j - (i - d) / 2 + 0.25);
    if (x >= 0 && y >= 0 && x < w && y < d) dst[j * out.w + i] = src[y * w + x];
  }
  out.ctx.putImageData(im, 0, 0);
  return out.canvas;
}
/** Inclina un dibujo de frente sobre una pared que mira al sur. */
export function lean(flat: HTMLCanvasElement): HTMLCanvasElement {
  const p = new Px(flat.width, flat.height + Math.ceil(flat.width / 2));
  for (let i = 0; i < flat.width; i++) p.ctx.drawImage(flat, i, 0, 1, flat.height, i, Math.floor(i / 2), 1, flat.height);
  return p.canvas;
}
