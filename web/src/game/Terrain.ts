import Phaser from 'phaser';
import type { FloorId } from '@la-ofi/core';
import { type Plant, shadeCanvas } from './art/world';
import { K } from './art/texturas';
import { Px } from './art/pixels';
import { type Site, paintLand } from './art/suelo';
import type { LandJob } from './art/suelo.worker';
import { T, shift, siteOf } from './iso';

/** Lado de un pedazo, en píxeles del mapa, y cuántos se guardan de más. */
const SIZE = 160, SPARE = 8, AHEAD = 72;
/** Alto de cada franja del suelo visto de lejos. */
const BAND = 320;
/** Si un pedazo toca el cuadrado de la ciudad o su canto: los de afuera están vacíos y no se piden. */
const onTown = (x: number, y: number) => { const { x2, y2 } = siteOf(3).edge, X = [x, x + SIZE].map((v) => v / T), Y = [y, y + SIZE].map((v) => (v * 2) / T); return X[1] + Y[1] > 0 && Y[1] - X[0] > 0 && (X[0] + Y[0]) / 2 < x2 + 2 && (Y[0] - X[1]) / 2 < y2 + 2; };
interface Piece { key: string; img: Phaser.GameObjects.Image | null; x: number; y: number }

/**
 * El suelo visto de cerca. Entero, con todo el detalle, no entra en la memoria de un celular: se pinta de a pedazos,
 * solo los que están en pantalla y en segundo plano. Hasta que llegan se ve el suelo de lejos, que está debajo.
 */
export class Terrain {
  private worker: Worker | null = null; private pieces = new Map<string, Piece>(); private floor: FloorId = 1; private next = 0;
  private busy = new Map<number, string>(); private trees = new Map<Site, Plant[]>(); private shadow = shadeCanvas(K);
  constructor(private scene: Phaser.Scene) {
    try { this.worker = new Worker(new URL('./art/suelo.worker.ts', import.meta.url), { type: 'module' }); } catch { return; }
    this.worker.onmessage = ({ data }: MessageEvent<{ id: number; data: ArrayBuffer }>) => { const band = this.bands.get(data.id); if (band) { this.bands.delete(data.id); band(data.data); } else this.arrive(data.id, data.data); };
    this.worker.onerror = () => { this.worker?.terminate(); this.worker = null; for (const late of this.lost.splice(0)) late(); };
    scene.events.once(Phaser.Scenes.Events.DESTROY, () => this.worker?.terminate());
  }
  private bands = new Map<number, (data: ArrayBuffer) => void>(); private lost: (() => void)[] = [];
  /** El suelo entero visto de lejos: también en segundo plano y por franjas, así entrar a la ciudad no congela el juego. */
  whole(site: Site, floor: FloorId, dress: (p: Px, y: number) => void) {
    const { ground: g } = siteOf(floor);
    for (let y = 0; y < g.h; y += BAND) {
      const h = Math.min(BAND, g.h - y), id = ++this.next, key = `lejos-${site}-${y}`; let done = false;
      const put = (data: ArrayBuffer) => { if (done) return; done = true; const p = new Px(g.w, h); p.ctx.putImageData(new ImageData(new Uint8ClampedArray(data), g.w, h), 0, 0); dress(p, y); this.scene.textures.addCanvas(key, p.canvas)!.setFilter(this.soft ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST); this.scene.add.image(g.x + shift(floor), g.y + y, key).setOrigin(0).setDepth(-20); }, here = () => { if (!done) put(paintLand(site, 1, 0, y, g.w, h).buffer); };
      if (!this.worker) { here(); continue; }
      this.bands.set(id, put); this.lost.push(here); this.worker.postMessage({ id, site, k: 1, x: 0, y, w: g.w, h } satisfies LandJob);
    }
  }
  /** Ya se ve el suelo entero. */
  get done() { return !this.bands.size; }
  /** Dónde hay árboles: su sombra va pintada en el suelo. */
  shade(site: Site, plants: Plant[]) { this.trees.set(site, plants.filter((p) => p[2] !== 'bush')); }

  update(floor: FloorId, zoom: number, view: Phaser.Geom.Rectangle) {
    if (floor !== this.floor) { this.clear(); this.floor = floor; }
    const site: Site | null = floor < 3 ? 'office' : floor === 3 ? 'city' : null, near = zoom > 1.05 && !!site && !!this.worker;
    for (const p of this.pieces.values()) p.img?.setVisible(near);
    if (!near) return;
    const { ground: g } = siteOf(floor), x0 = g.x + shift(floor), inside = (v: number, max: number) => Math.max(0, Math.min(Math.ceil(max / SIZE) - 1, Math.floor(v / SIZE)));
    const [a, b, c, d] = [inside(view.x - AHEAD - x0, g.w), inside(view.right + AHEAD - x0, g.w), inside(view.y - AHEAD - g.y, g.h), inside(view.bottom + AHEAD - g.y, g.h)];
    const mx = (view.centerX - x0) / SIZE - 0.5, my = (view.centerY - g.y) / SIZE - 0.5, far = (p: { x: number; y: number }) => Math.hypot(p.x - mx, p.y - my), want: { x: number; y: number }[] = [];
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (!this.pieces.has(`${x},${y}`) && (site !== 'city' || onTown(x * SIZE + g.x, y * SIZE + g.y))) want.push({ x, y });
    want.sort((p, q) => far(p) - far(q));
    // De a dos, así los que se piden siguen a la cámara.
    for (const p of want) { if (this.busy.size >= 2) break; const at = `${p.x},${p.y}`, id = ++this.next; this.busy.set(id, at); this.pieces.set(at, { key: `suelo-${id}`, img: null, ...p }); this.worker!.postMessage({ id, site: site!, k: K, x: p.x * SIZE, y: p.y * SIZE, w: SIZE, h: SIZE } satisfies LandJob); }
    const keep = (b - a + 1) * (d - c + 1) + SPARE; if (this.pieces.size > keep) for (const [at, p] of [...this.pieces].filter(([, p]) => p.img).sort((p, q) => far(q[1]) - far(p[1])).slice(0, this.pieces.size - keep)) this.drop(at, p);
  }
  private arrive(id: number, data: ArrayBuffer) {
    const at = this.busy.get(id); this.busy.delete(id); const p = at && this.pieces.get(at); if (!p || p.key !== `suelo-${id}`) return;
    const n = SIZE * K, canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true })!, { ground } = siteOf(this.floor); canvas.width = canvas.height = n;
    g.putImageData(new ImageData(new Uint8ClampedArray(data), n, n), 0, 0);
    for (const [x, y] of this.trees.get(this.floor < 3 ? 'office' : 'city') ?? []) { const a = (x - p.x * SIZE) * K - this.shadow.width / 2, b = (y - p.y * SIZE) * K - this.shadow.height / 2; if (a < n && b < n && a > -this.shadow.width && b > -this.shadow.height) g.drawImage(this.shadow, a, b); }
    this.scene.textures.addCanvas(p.key, canvas)!.setFilter(this.smooth ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST);
    p.img = this.scene.add.image(ground.x + shift(this.floor) + p.x * SIZE, ground.y + p.y * SIZE, p.key).setOrigin(0).setScale(1 / K).setDepth(-19.9);
  }
  /** Como el resto de los dibujos finos: suavizado salvo en los acercamientos justos. */
  smooth = true; soft = true;
  private drop(at: string, p: Piece) { this.pieces.delete(at); if (p.img) { p.img.destroy(); this.scene.textures.remove(p.key); } }
  private clear() { for (const [at, p] of [...this.pieces]) this.drop(at, p); }
}
