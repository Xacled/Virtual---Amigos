import { VENUES, HOME_LEVELS, HOME_X, HOME_Y, NEW_H, NEW_W, BUILDING, CITY_H, CITY_W, F2, FLOORS, type Floor, type FloorId, LIFT, floorAt } from '@la-ofi/core';

/**
 * Vista isométrica 2:1. La simulación sigue en tiles vistos desde arriba; acá se pasa a píxeles del mundo.
 * x crece hacia abajo a la derecha, y hacia abajo a la izquierda, z hacia arriba (en píxeles).
 */
export const T = 16;
/** Se ve un piso por vez: cada uno está en su propia copia del terreno, tan lejos que nunca entran juntos en pantalla. */
export const FAR = 8192;
export const shift = (floor: FloorId) => (floor - 1) * FAR;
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
  const f: Floor = FLOORS[Math.max(0, Math.min(FLOORS.length - 1, Math.round(px / FAR)))], { edge } = siteOf(f.id), a = (px - shift(f.id)) / T, b = ((py + (f.id === 2 ? RISE : 0)) * 2) / T;
  const x = (a + b) / 2, y = (b - a) / 2;
  return x >= edge.x1 && x < edge.x2 && y >= edge.y1 && y < edge.y2 ? { x: x + f.x, y } : null;
}
/** Orden de dibujo de algo apoyado en ese punto. */
export const depthAt = (gx: number, gy: number) => (((gx % F2) + gy) * T) / 2;

/** Dónde se dibujan los pies. En la cabina del ascensor todos se acomodan contra la puerta, para que no los tape la pared. */
export function feet(gx: number, gy: number): Point & { depth: number } {
  const f = floorAt(gx), lx = gx - f.x, door = LIFT.x + 1.6;
  if (f.id < 3 && lx < door + 0.9 && Math.abs(gy - LIFT.y - 1) < 1.2) {
    const k = Math.max(0, (lx - door) / 0.9), y = LIFT.y + 0.6 + (gy - LIFT.y - 0.6) * k;
    gx = f.x + Math.max(lx, door); gy = y;
  }
  return { ...iso(gx, gy), depth: depthAt(gx, gy) };
}

/** Lo que se ve de un piso de la oficina, y hasta dónde llega su luz. Alrededor no hay nada. */
export const VIEW = { x: -350, y: -36, w: 956, h: 600 };
const GROUND = { x: -384, y: -160, w: 1024, h: 784 };
export interface Rect { x: number; y: number; w: number; h: number }
/** Medidas propias de cada mapa: la oficina y la ciudad. */
const OFFICE = { edge: EDGE, view: VIEW as Rect, ground: GROUND as Rect }, TOWN: typeof OFFICE = { edge: { x1: 0, y1: 0, x2: CITY_W, y2: CITY_H }, view: { x: -1490, y: -110, w: 2950, h: 1610 }, ground: { x: -1600, y: -160, w: 3200, h: 1760 } };
const NEW_TOWN: typeof OFFICE = { edge: { x1: 1, y1: 2, x2: NEW_W - 1, y2: NEW_H - 2 }, view: { x: -720, y: -40, w: 1660, h: 900 }, ground: { x: -1424, y: -560, w: 3072, h: 1920 } };
/** Cada planta de una casa: solo ella, sin nada alrededor. */
const boxed = (w: number, h: number, wall: number, step: number): typeof OFFICE => {
  const left = -h * T, top = (HOME_X + HOME_Y) * 8 - wall;
  return { edge: { x1: HOME_X, y1: HOME_Y, x2: HOME_X + w, y2: HOME_Y + h + step }, view: { x: left, y: top, w: (w + h) * T, h: (w + h) * 8 + wall + 16 }, ground: { x: left - 48, y: top - 48, w: (w + h) * T + 96, h: Math.ceil(((w + h) * 8 + wall + 160) / 4) * 4 } };
};
const ROOMS = [...HOME_LEVELS.map(({ level, floor: { w, h } }) => boxed(w, h, WALL, level === 1 ? 1 : 0)), ...VENUES.map(({ floor: { w, h }, wall }) => boxed(w, h, wall, 1))];
/** Las casas por dentro van después de los cuatro mapas grandes. */
export const isHome = (id: FloorId) => id > 4 && id <= 4 + HOME_LEVELS.length;
/** Y al final los locales de la ciudad: el restaurante, el cine, la discoteca y la biblioteca. */
export const venueIn = (id: FloorId) => VENUES[id - 5 - HOME_LEVELS.length] ?? null;
/** Es un interior, sin nada alrededor. */
export const indoors = (id: FloorId) => id > 4;
/** No tiene nada alrededor: la oficina y los interiores. */
export const enclosed = (id: FloorId) => id < 3 || indoors(id);
/** El piso y el alto de las paredes de un interior. */
export const insideOf = (id: FloorId) => { const v = venueIn(id); return v ? { floor: v.floor, wall: v.wall } : { floor: HOME_LEVELS[id - 5].floor, wall: WALL }; };
export function siteOf(id: FloorId) { return indoors(id) ? ROOMS[id - 5] : id === 4 ? NEW_TOWN : id === 3 ? TOWN : OFFICE; }
