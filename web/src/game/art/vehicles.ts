import { Iso, shade } from './isopx';
import { C } from './palette';
import { Px } from './pixels';

/** Largo y ancho de cada vehículo, en píxeles de piso. */
export const CAR = { long: 42, wide: 20 }, BUS = { long: 76, wide: 20 };

/**
 * Auto o colectivo, desde (x0, y0). ahead = se le ve el frente: va hacia abajo en la pantalla.
 * turned = va por una calle que cruza (a lo largo de y) en vez de por una avenida.
 */
export function drawCar(g: Iso, x0: number, y0: number, color: string, ahead: boolean, turned = false, bus = false) {
  const w = bus ? BUS.long : CAR.long, h = bus ? 26 : 9, lit = turned ? shade(color, 0.74) : color, dim = turned ? color : shade(color, 0.72);
  const side = new Px(w, h), nose = new Px(18, h);
  side.r(0, 0, w, h, lit).r(0, h - 3, w, 3, turned ? shade(color, 0.6) : shade(color, 0.72)); nose.r(0, 0, 18, h, dim).r(1, h - 5, 4, 3, ahead ? C.cream : C.red).r(13, h - 5, 4, 3, ahead ? C.cream : C.red);
  if (bus) { for (let x = 4; x < w - 8; x += 11) side.r(x, 4, 8, 8, C.ice).r(x, 4, 8, 2, C.white); side.r(0, 15, w, 2, C.gold); nose.r(2, 3, 14, 10, C.ice).r(2, 3, 14, 2, C.white); }
  else { side.r(14, 1, 1, 6, dim).r(26, 1, 1, 6, dim).r(17, 3, 3, 1, C.silver); if (ahead) nose.r(6, h - 5, 6, 2, C.silver); }
  // Todo se escribe como si fuera por la avenida; al cruzar se cambian el largo y el ancho.
  const box = (x: number, y: number, z: number, bw: number, bd: number, bh: number, f: string | { top: string; side: HTMLCanvasElement; nose: HTMLCanvasElement }) => {
    const c = typeof f === 'string' ? f : turned ? { top: f.top, south: f.nose, east: f.side } : { top: f.top, south: f.side, east: f.nose };
    if (turned) g.box(x0 + y, y0 + x, z, bd, bw, bh, c); else g.box(x0 + x, y0 + y, z, bw, bd, bh, c);
  };
  for (const x of [6, w - 14]) box(x, 2, 0, 8, 17, 4, C.ink);
  box(0, 1, 3, w, 18, h, { top: shade(color, 1.12), side: side.canvas, nose: nose.canvas });
  if (bus) { box(18, 5, 29, 14, 10, 2, shade(color, 1.2)); box(44, 5, 29, 14, 10, 2, shade(color, 1.2)); return; }
  const c = new Px(24, 7), f = new Px(14, 7); c.r(0, 0, 24, 7, C.ink).r(2, 1, 9, 5, C.ice).r(13, 1, 9, 5, C.ice).d(C.white, 3, 2, 4, 2, 14, 2, 15, 2); f.r(0, 0, 14, 7, C.ink).r(1, 1, 12, 5, C.sky).r(2, 1, 5, 2, C.ice);
  box(9, 3, 12, 24, 14, 7, { top: shade(color, 1.05), side: c.canvas, nose: f.canvas });
}
