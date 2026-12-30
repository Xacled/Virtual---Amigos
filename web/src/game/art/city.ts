import { CITY, PIER } from '@la-ofi/core';
import { T, iso, shift, siteOf } from '../iso';
import { own } from './furniture';
import { Iso, lay } from './isopx';
import { Px } from './pixels';
import { K, fill, planks } from './texturas';

const G = siteOf(3).ground;
/** Algo pintado sobre el suelo, a K píxeles por cada uno del mapa. */
export interface Flat { canvas: HTMLCanvasElement; x: number; y: number }

/** El muelle. Alrededor de la ciudad no hay nada: es un cuadrado con su canto. */
export function paintCity(): { /** Completa una franja del suelo visto de lejos: `y` es dónde empieza. */ dress: (p: Px, y: number) => void; flats: Flat[] } {
  const flats: Flat[] = [], o0 = shift(3);
  /** Punto del dibujo donde cae uno del plano. */
  const spot = (x: number, y: number) => { const o = iso(CITY + x, y); return { x: Math.round(o.x) - o0 - G.x, y: Math.round(o.y) - G.y }; };
  // Muelle
  const pier = new Px(2 * T, 9 * T, K), wood = '#a8784f'; fill(pier, (f, w, h) => { const t = new Px(h, w); planks(wood, 18, 96)(t, h, w); f.ctx.setTransform(0, 1, 1, 0, 0, 0); f.ctx.drawImage(t.canvas, 0, 0); f.ctx.setTransform(1, 0, 0, 1, 0, 0); }, 0, 0, 32, 144);
  for (const x of [0, 30]) pier.r(x, 0, 2, 144, '#7a5238').r(x, 0, 0.4, 144, '#9a6c4a'); for (let y = 6; y < 144; y += 24) for (const x of [0.7, 30.7]) pier.r(x, y, 0.7, 0.7, '#4a3024');
  const g = new Iso(2 * T, 9 * T, 8, 12, K); g.south(0, 144, -10, 32, 10, '#5a3b2c').east(32, 0, -10, 144, 10, '#6a4632').south(0, 144, -3, 32, 0.4, '#3f281e').east(32, 0, -3, 144, 0.4, '#4a3024'); for (let y = 12; y < 144; y += 24) g.east(32, y, -10, 3, 10, '#553726'); g.px.img(lay(pier.canvas), g.ox - 144 * K, g.oy);
  const dock = own(g, 0, 0), at = spot(PIER.x, PIER.y); flats.push({ canvas: dock.canvas, x: at.x - dock.ox, y: at.y - dock.oy });
  // De lejos, los pisos van achicados sobre el mismo suelo.
  const dress = (p: Px, y: number) => { p.ctx.imageSmoothingEnabled = true; p.ctx.imageSmoothingQuality = 'high'; for (const f of flats) p.ctx.drawImage(f.canvas, f.x, f.y - y, f.canvas.width / K, f.canvas.height / K); p.ctx.imageSmoothingEnabled = false; };
  return { dress, flats };
}
