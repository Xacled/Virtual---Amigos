import { C } from './palette';

/** Lápiz mínimo para dibujar por píxeles sobre un canvas. */
export class Px {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  ox = 0; oy = 0;
  /** k = cuántos píxeles dibuja por cada uno de los que se le piden. Las medidas siguen siendo las del mapa. */
  constructor(readonly w: number, readonly h: number, readonly k = 1) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k);
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.ctx.imageSmoothingEnabled = false;
  }
  r(x: number, y: number, w: number, h: number, c: string) {
    this.ctx.fillStyle = c; const { k } = this; if (k === 1) { this.ctx.fillRect(this.ox + x, this.oy + y, w, h); return this; }
    const a = Math.round((this.ox + x) * k), b = Math.round((this.oy + y) * k); this.ctx.fillRect(a, b, Math.round((this.ox + x + w) * k) - a, Math.round((this.oy + y + h) * k) - b); return this;
  }
  /** Puntos sueltos: [x, y, x, y, ...] */
  d(c: string, ...xy: number[]) { this.ctx.fillStyle = c; const { k } = this; for (let i = 0; i < xy.length; i += 2) this.ctx.fillRect((this.ox + xy[i]) * k, (this.oy + xy[i + 1]) * k, k, k); return this; }
  clear(x: number, y: number, w: number, h: number) { this.ctx.clearRect((this.ox + x) * this.k, (this.oy + y) * this.k, w * this.k, h * this.k); return this; }
  /** Rectángulo con las cuatro esquinas recortadas; con más definición, redondeadas de a poco. */
  blob(x: number, y: number, w: number, h: number, c: string) { const e = 1 / this.k; this.r(x + 1, y, w - 2, h, c).r(x, y + 1, w, h - 2, c); return this.k === 1 ? this : this.r(x + e, y + e, w - e * 2, h - e * 2, c); }
  img(src: HTMLCanvasElement, x: number, y: number) { this.ctx.drawImage(src, Math.round((this.ox + x) * this.k), Math.round((this.oy + y) * this.k)); return this; }

  /** Contorno oscuro de 1 px alrededor de todo lo opaco: da unidad a los sprites. */
  outline(color: string = C.ink) {
    const { width: w, height: h } = this.canvas, im = this.ctx.getImageData(0, 0, w, h), a = im.data;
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
