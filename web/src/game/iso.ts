import { BUILDING, F2, FLOORS, type Floor, LIFT, floorAt } from '@la-ofi/core';

/**
 * Vista isométrica 2:1. La simulación sigue en tiles vistos desde arriba; acá se pasa a píxeles del mundo.
 * x crece hacia abajo a la derecha, y hacia abajo a la izquierda, z hacia arriba (en píxeles).
 */
export const T = 16;
/** Se ve un piso por vez: cada uno está en su propia copia del terreno, tan lejos que nunca entran juntos en pantalla. */
export const FAR = 8192;
export const shift = (floor: 1 | 2) => (floor === 2 ? FAR : 0);
/** Lo que el piso 2 está levantado del suelo. */
export const RISE = 56;
/** Alto de las paredes del fondo y de los tabiques recortados, en píxeles. */
export const WALL = 48, LOW = 13;
/** El borde del edificio, en tiles de cada piso: las paredes son más finas que un tile. */
export const EDGE = { x1: BUILDING.x + 0.625, y1: BUILDING.y + 0.625, x2: BUILDING.x + BUILDING.w - 0.625, y2: BUILDING.y + BUILDING.h - 0.625 };

export interface Point { x: number; y: number }
/** Pasa de la grilla (con el piso 2 corrido) a píxeles del mundo. */
export function iso(gx: number, gy: number, z = 0): Point {
  const f = floorAt(gx), x = gx - f.x, up = f.id === 2;
  return { x: (x - gy) * T + shift(f.id), y: ((x + gy) * T) / 2 - z - (up ? RISE : 0) };
}
/** Tile del piso que está bajo un punto del mundo, o null si es afuera. */
export function pick(px: number, py: number): Point | null {
  const f: Floor = FLOORS[px > FAR / 2 ? 1 : 0], a = (px - shift(f.id)) / T, b = ((py + (f.id === 2 ? RISE : 0)) * 2) / T;
  const x = (a + b) / 2, y = (b - a) / 2;
  return x >= EDGE.x1 && x < EDGE.x2 && y >= EDGE.y1 && y < EDGE.y2 ? { x: x + f.x, y } : null;
}
/** Orden de dibujo de algo apoyado en ese punto. */
export const depthAt = (gx: number, gy: number) => (((gx % F2) + gy) * T) / 2;

/** Dónde se dibujan los pies. En la cabina del ascensor todos se acomodan contra la puerta, para que no los tape la pared. */
export function feet(gx: number, gy: number): Point & { depth: number } {
  const f = floorAt(gx), lx = gx - f.x, door = LIFT.x + 1.6;
  if (lx < door + 0.9 && Math.abs(gy - LIFT.y - 1) < 1.2) {
    const k = Math.max(0, (lx - door) / 0.9), y = LIFT.y + 0.6 + (gy - LIFT.y - 0.6) * k;
    gx = f.x + Math.max(lx, door); gy = y;
  }
  return { ...iso(gx, gy), depth: depthAt(gx, gy) };
}

/** Lo que ocupa un piso, y el terreno que lo rodea (sin el corrimiento del piso 2). */
export const VIEW = { x: -350, y: -36, w: 956, h: 600 };
export const GROUND = { x: -1104, y: -726, w: 2816, h: 1792 };
