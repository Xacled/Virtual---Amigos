import { apart } from './casas';
import { floorAt, roomAt } from './office';
import type { Tile } from './types';

/** Hasta dónde llega la voz, en tiles. De cerca se escucha entera. */
export const VOICE = { near: 2.5, far: 10 };
/** Salas de las que no sale la voz. */
const closed = (p: Tile) => { const r = roomAt(p.x, p.y)?.id; return r === 'reuniones' || r === 'cine' ? r : null; };
/** Cuánto se escuchan dos personas, de 0 a 1. Lo que se habla en Reuniones o en el cine no sale de ahí. */
export function hearing(a: Tile & { home?: string | null }, b: Tile & { home?: string | null }): number {
  if (floorAt(a.x) !== floorAt(b.x) || closed(a) !== closed(b) || apart(a, b)) return 0;
  const k = 1 - (Math.hypot(a.x - b.x, a.y - b.y) - VOICE.near) / (VOICE.far - VOICE.near);
  return Math.max(0, Math.min(1, k)) ** 2;
}
