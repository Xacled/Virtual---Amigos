import { C } from './palette';

/** Lápiz mínimo para dibujar por píxeles sobre un canvas. */
export class Px {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  ox = 0; oy = 0;
  constructor(readonly w: number, readonly h: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.ctx.imageSmoothingEnabled = false;
  }
  r(x: number, y: number, w: number, h: number, c: string) { this.ctx.fillStyle = c; this.ctx.fillRect(this.ox + x, this.oy + y, w, h); return this; }
  /** Puntos sueltos: [x, y, x, y, ...] */
  d(c: string, ...xy: number[]) { this.ctx.fillStyle = c; for (let i = 0; i < xy.length; i += 2) this.ctx.fillRect(this.ox + xy[i], this.oy + xy[i + 1], 1, 1); return this; }
  clear(x: number, y: number, w: number, h: number) { this.ctx.clearRect(this.ox + x, this.oy + y, w, h); return this; }
  /** Rectángulo con las cuatro esquinas recortadas. */
  blob(x: number, y: number, w: number, h: number, c: string) { return this.r(x + 1, y, w - 2, h, c).r(x, y + 1, w, h - 2, c); }
  img(src: HTMLCanvasElement, x: number, y: number) { this.ctx.drawImage(src, this.ox + x, this.oy + y); return this; }

  /** Contorno oscuro de 1 px alrededor de todo lo opaco: da unidad a los sprites. */
  outline(color: string = C.ink) {
    const { w, h } = this, im = this.ctx.getImageData(0, 0, w, h), a = im.data;
    const n = parseInt(color.slice(1), 16), solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = a[i * 4 + 3] > 200 ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (a[i * 4 + 3]) continue;
      if ((x && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y && solid[i - w]) || (y < h - 1 && solid[i + w])) {
        a[i * 4] = n >> 16; a[i * 4 + 1] = (n >> 8) & 255; a[i * 4 + 2] = n & 255; a[i * 4 + 3] = 255;
      }
    }
    this.ctx.putImageData(im, 0, 0);
    return this;
  }
}

/** Azar estable: el mundo se ve igual en cada visita. */
export const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
