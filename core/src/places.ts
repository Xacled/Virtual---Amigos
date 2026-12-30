import { BEACH, CITY, FRONTS, CIVIC, HOMES, JETTY, MALL, PASEO, PIER, PITCH, PLAZA, STATION, TAXI, YARD } from './city';
import { ANCHOA } from './life';
import { NPCS, venueAt } from './locales';
import { ENTRANCE, THINGS, floorAt, roomAt } from './office';
import type { Tile } from './types';

/** Un lugar de la ciudad: su cartel en el mapa y a dónde se puede ir caminando. */
export interface CityPlace {
  id: string; name: string; about: string;
  /** Dónde va el cartel y qué terreno ocupa, en tiles propios de la ciudad. */
  sign: Tile; area: { x: number; y: number; w: number; h: number };
  stops: { name: string; at: Tile }[];
}
const thing = (f: (t: (typeof THINGS)[number]) => boolean): Tile => { const { x, y } = THINGS.find(f)!; return { x, y }; };
const to = (x: number, y: number) => [{ name: 'Ir caminando', at: { x: CITY + x, y } }], near = (at: Tile) => [{ name: 'Ir caminando', at }];
const room = (id: string) => { const { name, x, y, w, h } = FRONTS.find((r) => r.id === id)!; return { name, area: { x, y, w, h: h + 1 } }; };
const NORMA = NPCS.find((n) => n.id === 'npc-libros')!;
const stall = (id: string) => thing((t) => t.stall === id);

/** Los más chicos van primero: si dos se pisan, gana el de adelante. */
export const PLACES: CityPlace[] = [
  { id: 'remis', name: 'Taxi a La Ofi', about: 'Te lleva a los escritorios', sign: { x: 16, y: 16 }, area: { x: TAXI.x, y: 13, w: TAXI.w, h: 3 }, stops: [{ name: 'Entrada', at: { x: ENTRANCE.x - 4, y: 16 } }, { name: 'Salón de Fiestas', at: thing((t) => t.kind === 'music' && t.x < CITY - 50) }] },
  { id: 'rotonda', name: 'Rotonda', about: 'El obelisco', sign: { x: 29, y: 49 }, area: { x: 23, y: 43, w: 9, h: 9 }, stops: to(33, 52) },
  { id: 'muelle', name: 'El Muelle', about: 'Pesca de Don Anchoa', sign: { x: 69, y: 68 }, area: PIER, stops: near({ x: ANCHOA.x, y: ANCHOA.y }) },
  { id: 'libros', ...room('libros'), name: 'Biblioteca', about: 'Mesas para conversar tranquilos', sign: { x: 73, y: 34 }, area: { x: MALL.x, y: MALL.y, w: 18, h: MALL.h }, stops: near({ x: venueAt(NORMA.x)!.inside.x, y: NORMA.y }) },
  { id: 'terminal', name: 'Terminal de Autobuses', about: 'Andenes y autobuses', sign: { x: 12, y: 7 }, area: STATION, stops: to(6, 12) },
  { id: 'muni', name: 'Municipalidad', about: 'La oficina de Doña Trámite', sign: { x: 43, y: 8 }, area: CIVIC, stops: to(39, 12) },
  { id: 'resto', ...room('resto'), about: 'Restaurante y cafetería', sign: { x: 73, y: 8 }, stops: near(stall('resto')) },
  { id: 'cine', ...room('cine'), about: 'Películas para ver juntos', sign: { x: 90, y: 8 }, stops: near(thing((t) => t.kind === 'film')) },
  { id: 'disco', ...room('disco'), about: 'Música y pista de baile', sign: { x: 108, y: 8 }, stops: near(stall('disco')) },
  { id: 'barrio', name: 'Barrio Los Pinos', about: 'Casas para visitar y comprar', sign: { x: 12, y: 33 }, area: HOMES, stops: to(18, 42) },
  { id: 'plaza', name: 'Plaza Central', about: 'Kiosco de Pocha y helados de Chiche', sign: { x: 43, y: 33 }, area: PLAZA, stops: to(43, 41) },
  { id: 'centro', name: 'Centro Comercial', about: 'Ropa, juegos, flores y pan dulce', sign: { x: 93, y: 33 }, area: { x: MALL.x + 18, y: MALL.y, w: MALL.w - 18, h: MALL.h }, stops: [{ name: 'La Moda', at: thing((t) => t.kind === 'shop') }, { name: 'Juegos', at: stall('juegos') }, { name: 'Flores', at: stall('flores') }, { name: 'Panadería', at: stall('pan') }] },
  { id: 'fabrica', name: 'Zona Industrial', about: 'Depósitos y fábrica', sign: { x: -12, y: 33 }, area: YARD, stops: to(-16, 33) },
  { id: 'paseo', name: 'Paseo Costero', about: 'Juegos infantiles y el puesto de Toni', sign: { x: 44, y: 60 }, area: PASEO, stops: [{ name: 'Juegos', at: { x: CITY + 43, y: 60 } }, { name: 'Puesto de Toni', at: stall('chori') }] },
  { id: 'cancha', name: 'La Cancha', about: 'Fútbol entre todos', sign: { x: 44, y: 78 }, area: JETTY, stops: near({ x: PITCH.x + 9, y: PITCH.y + 9 }) },
  { id: 'playa', name: 'Playa', about: 'Bar de Marea y noria', sign: { x: 82, y: 58 }, area: { x: BEACH.x, y: BEACH.y, w: 63, h: 12 }, stops: near(stall('playa')) },
];

/** El lugar de la ciudad donde está ese punto, o el más cercano; null en la oficina. */
export function cityAt(x: number, y: number): CityPlace | null {
  const v = venueAt(x); if (v) return PLACES.find((p) => p.id === v.id)!;
  if (floorAt(x).id !== 3) return null;
  const lx = x - CITY, far = ({ area: a }: CityPlace) => Math.hypot(Math.max(a.x - lx, 0, lx - a.x - a.w), Math.max(a.y - y, 0, y - a.y - a.h));
  return PLACES.reduce((best, p) => (far(p) < far(best) ? p : best));
}
/** Cómo se llama donde está parado alguien. */
export const placeName = (x: number, y: number) => cityAt(x, y)?.name ?? roomAt(x, y)?.name ?? (floorAt(x).id > 3 ? floorAt(x).name : `La Ofi, ${floorAt(x).name.toLowerCase()}`);
