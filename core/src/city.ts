import { NEW_NPCS } from './nueva';
import type { AvatarLook, CityRoomId, Facing, HomeId } from './types';
import type { Prop, Seat, Thing, ThingKind } from './office';

/**
 * La ciudad, un cuadrado de 90 por 90 con nueve manzanas y la costa abajo. Va en la misma grilla que la oficina, corrida CITY tiles.
 * Todo lo de acá está escrito en tiles propios y se corre al exportar. Las cosas pueden ir a medio cuadro.
 */
export const CITY = 400, CITY_W = 90, CITY_H = 92;
const at = <T extends { x: number }>(o: T): T => ({ ...o, x: o.x + CITY });
const p = (kind: string, x: number, y: number, w = 1, h = 1): Prop => at({ kind, x, y, w, h, solid: true });
/** La misma cosa en varios lugares. */
const many = (kind: string, spots: number[][], w = 1, h = 1): Prop[] => spots.map(([x, y]) => p(kind, x, y, w, h));

/** Las calles, en tiles. Las avenidas van de lado a lado; las calles bajan hasta la segunda avenida. */
export const ROAD_W = 5;
export const AVENUES = [20, 47], STREETS = [{ x: 25, end: 52 }, { x: 58, end: 52 }];
/** Rotonda, en un cruce: centro, borde de afuera e isla. */
export const RING = { x: 27.5, y: 49.5, r: 6.2, island: 2.2 };
export const onRoad = (x: number, y: number) => {
  const d = Math.hypot(x - RING.x, y - RING.y); if (d < RING.r) return d > RING.island;
  return AVENUES.some((a) => y >= a && y < a + ROAD_W) || STREETS.some((s) => x >= s.x && x < s.x + ROAD_W && y < s.end);
};
/** Sendas peatonales. Cruzan la calle a lo largo de y cuando `down`. */
export interface Zebra { x: number; y: number; w: number; h: number; down: boolean }
const over = (y: number, ...xs: number[]): Zebra[] => xs.map((x) => ({ x, y, w: 2, h: ROAD_W, down: true }));
const across = (x: number, ...ys: number[]): Zebra[] => ys.map((y) => ({ x, y, w: ROAD_W, h: 2, down: false }));
export const ZEBRAS: Zebra[] = [...over(20, 22, 31, 43, 55, 64), ...over(47, 18, 35, 43, 55, 64, 77), ...across(25, 17, 26, 41), ...across(58, 17, 26, 35, 44)];
/** Lo que cuesta de más pisar cada lugar: por eso quien camina solo busca la senda. */
export const roadCost = (x: number, y: number) => { x += 0.5 - CITY; y += 0.5; return onRoad(x, y) && !ZEBRAS.some((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) ? 1.5 : 0; };

/** Los locales donde se entra, vistos de afuera: un edificio cerrado. Adentro cada uno es su propio mapa, en locales.ts. door = dónde empieza la puerta, que ocupa dos cuadros. */
export const FRONTS: { id: CityRoomId; name: string; /** Para «Entrar …». */ to: string; x: number; y: number; w: number; h: number; door: number }[] = [
  { id: 'resto', name: 'Restaurante El Buen Sabor', to: 'al restaurante', x: 32, y: 55, w: 11, h: 6, door: 4.5 },
  { id: 'cine', name: 'Cine Pixel', to: 'al cine', x: 65, y: 33, w: 11, h: 6, door: 4.5 },
  { id: 'disco', name: 'Discoteca Bit', to: 'a la discoteca', x: 78.5, y: 33, w: 11, h: 6, door: 4.5 },
  { id: 'libros', name: 'Biblioteca Popular', to: 'a la biblioteca', x: 32, y: 2, w: 11, h: 6, door: 4.5 },
];
/** Las manzanas, de a tres por fila. */
export const STATION = { x: 0, y: 0, w: 25, h: 20 }, CIVIC = { x: 30, y: 0, w: 28, h: 20 }, YARD = { x: 63, y: 0, w: 27, h: 20 };
export const HOMES = { x: 0, y: 25, w: 25, h: 22 }, PLAZA = { x: 30, y: 25, w: 28, h: 22 }, NIGHT = { x: 63, y: 25, w: 27, h: 22 };
export const FIELD = { x: 0, y: 52, w: 25, h: 20 }, PASEO = { x: 30, y: 52, w: 28, h: 20 }, MALL = { x: 63, y: 52, w: 27, h: 20 };
/** Detrás del cine y la discoteca. */
export const PARKING = { x: 66, y: 27, w: 23, h: 6 };
/** Abajo de todo: la costanera, donde empieza la arena y donde empieza el agua. */
export const COAST = { y: 72, sand: 74, shore: 82 };
export const PIER = { x: 43, y: 81, w: 2, h: 9 };
/** Cancha, y arcos en los extremos: ancho de la boca, desde y. */
export const PITCH = { x: CITY + 3, y: 58, w: 18, h: 12, goalY: 62, goalH: 4 };
/** La parada del taxi que va y viene de la oficina: dársena sobre la vereda. */
export const TAXI = { x: 16, y: 18, w: 6, h: 2 };
/** Baldosas donde se sube y se baja, al lado del auto. */
export const CITY_GATE = { x: CITY + 20, y: 17, w: 3 };
/** Dónde para el autobús a la ciudad nueva, delante de los andenes. */
export const CITY_BUS = { x: CITY + 8, y: 16 };

/** Mesas con sillas de madera: esquina de cada una. Las del restaurante y las del patio de comidas. */
const DINING = [[32, 64], [35, 64], [39, 64], [42, 64], [35, 67], [39, 67], [42, 67], [69, 65], [74, 65], [79, 65], [84, 65], [69, 68], [74, 68], [79, 68], [84, 68]];
/** Las casas del barrio: dónde van, cuánto ocupan y a qué altura del frente está la puerta. */
export const HOUSES: { kind: HomeId; x: number; y: number; w: number; h: number; door: number }[] = [
  { kind: 'kCasaa', x: 2, y: 28, w: 5, h: 4, door: 2 }, { kind: 'kCasae', x: 9, y: 28, w: 5, h: 4, door: 2 }, { kind: 'kCasab', x: 15, y: 28, w: 7, h: 4, door: 2 },
  { kind: 'kCasah', x: 2, y: 38, w: 5, h: 4, door: 3 }, { kind: 'kCasat', x: 9, y: 37, w: 5, h: 5, door: 2.3 }, { kind: 'kCasas', x: 16, y: 38, w: 5, h: 4, door: 2 },
];
export const LOCALS = [67, 72, 77, 82] as const;
export const CITY_PROPS: Prop[] = [
  ...FRONTS.map((f) => p(`frente-${f.id}`, f.x, f.y, f.w, f.h)), ...HOUSES.map((c) => p(c.kind, c.x, c.y, c.w, c.h)), ...LOCALS.map((x, i) => p(`local${i + 1}`, x, 55, 5, 6)), ...many('mesa', DINING, 2),
  // Llegada: la terminal con sus andenes, el correo y la parada del taxi
  p('terminal', 2, 1, 8, 6), p('correo', 14, 2, 8, 6), p('anden', 2, 14, 12, 2), p('car-4-01', 2, 11, 5, 2), p('car-7-01', 9, 11, 5, 2), p('mailbox', 21, 9), p('bikes', 15, 14, 3), p('banco', 18, 16, 2), p('parada', 22, 18), p('trash', 15, 16), p('treeC', 13, 0), p('hydrant', 7, 19),
  ...many('treeA', [[17, 0], [11, 1]]),
  ...many('treeB', [[21, 0], [11, 4]]),
  ...many('farol', [[24, 9], [12, 19], [24, 19]]),
  // Centro cívico: biblioteca, municipalidad y los jardines con cerco
  p('municipal', 46, 1, 10, 7), p('statue', 37, 13), p('busStop', 50.5, 18.5, 4), p('treeC', 34, 0),
  ...many('flag', [[48, 8], [53, 8]]),
  ...many('treeA', [[38, 0], [30, 1]]),
  ...many('treeB', [[42, 0], [30, 5]]),
  ...many('farol', [[30, 9], [57, 9], [30, 19], [57, 19]]),
  ...many('bush', [[32.5, 11], [33.5, 11], [34.5, 11], [35, 11], [39, 11], [40, 11], [41, 11], [46, 11], [47, 11], [48, 11], [48.5, 11], [52.5, 11], [53.5, 11], [54.5, 11], [55, 11], [35, 11.5], [39, 11.5], [46, 11.5], [52.5, 11.5], [32.5, 12], [41, 12], [48.5, 12], [55, 12], [35, 12.5], [39, 12.5], [46, 12.5], [52.5, 12.5], [55, 12.5], [32.5, 13], [41, 13], [48.5, 13], [35, 13.5], [39, 13.5], [46, 13.5], [52.5, 13.5], [55, 13.5], [32.5, 14], [41, 14], [48.5, 14], [35, 14.5], [39, 14.5], [46, 14.5], [52.5, 14.5], [55, 14.5], [32.5, 15], [41, 15], [48.5, 15], [32.5, 15.5], [33, 15.5], [34, 15.5], [35, 15.5], [39, 15.5], [40, 15.5], [41, 15.5], [46, 15.5], [47, 15.5], [48, 15.5], [48.5, 15.5], [52.5, 15.5], [53.5, 15.5], [54.5, 15.5], [55, 15.5]]),
  // Zona industrial
  p('galpon', 66, 1, 9, 6), p('fabrica', 76, 1, 8, 6), p('chimenea', 85, 1, 2, 2), p('tanque', 86, 4, 3, 3), p('camion', 71, 9, 4, 2), p('grua', 77, 9, 8, 3),
  ...many('conteA', [[66, 9], [85, 11]], 4, 2),
  ...many('conteB', [[85, 9], [66, 12]], 4, 2),
  ...many('boxes', [[76, 13], [77, 13]]),
  ...many('treeD', [[64, 16], [78, 16], [84, 16]]),
  ...many('treeA', [[67, 16], [81, 16], [87, 16]]),
  ...many('farol', [[63, 9], [63, 19], [77, 19]]),
  // Barrio
  p('tender', 0, 35, 3), p('pileta', 18.5, 36, 2, 2), p('obelisco', 26, 48, 3, 3),
  ...many('mailbox', [[6, 32], [13, 32], [18, 32], [6, 44], [12, 44], [16, 44]]),
  ...many('flowers', [[2, 32], [9, 32], [2, 42], [9, 42]], 2),
  ...many('treeA', [[0, 27], [22, 27]]),
  ...many('treeB', [[7, 27], [0, 39]]),
  ...many('treeC', [[13, 27], [0, 43]]),
  ...many('farol', [[12, 25], [24, 25], [8, 31], [24, 35], [12, 46]]),
  // Plaza
  p('fountain', 42, 34, 4, 4), p('iceCream', 34, 32.5, 2, 2), p('kiosk', 52, 32, 3, 2), p('trash', 55, 38.5), p('hydrant', 53, 46),
  ...many('banco', [[49.5, 33], [36.5, 33.5]], 2),
  ...many('bancoUp', [[36.5, 38], [50, 38]], 2),
  ...many('flowers', [[37, 42], [49, 42]], 2),
  ...many('treeC', [[32, 27], [54.5, 27], [32, 44]]),
  ...many('treeA', [[36, 27], [51, 27], [55, 44]]),
  ...many('farol', [[30, 25], [57, 25], [41, 27], [46, 27], [32, 33.5], [32, 37.5], [55, 37.5], [41, 44], [46, 44], [57, 46]]),
  // Cine, discoteca y estacionamiento
  p('autoB', 72.5, 27, 2, 3), p('autoC', 81.5, 27, 2, 3), p('bikes', 65, 43, 3), p('trash', 70, 44),
  ...many('autoA', [[66.5, 27], [84.5, 27]], 2, 3),
  ...many('planter', [[65, 39], [75, 39], [78.5, 39], [88.5, 39]]),
  ...many('farol', [[63, 25], [74, 25], [63, 35], [63, 46], [77, 46]]),
  // Cancha
  p('goalW', 2, 62, 1, 4), p('goalE', 21, 62, 1, 4), p('score', 10, 55, 3),
  ...many('grada', [[4, 55], [14, 55]], 5, 2),
  ...many('flag', [[2, 57], [21, 57], [2, 70], [21, 70]]),
  ...many('treeD', [[0, 57], [0, 65]]),
  ...many('treeA', [[0, 61], [0, 69]]),
  ...many('treeB', [[24.5, 59], [24.5, 64], [24.5, 69]]),
  ...many('farol', [[12, 52], [29.5, 60], [29.5, 66]]),
  // Restaurante y juegos
  p('board', 35, 61), p('choripan', 31, 69, 2, 2), p('treeA', 32, 54), p('treeC', 40, 54), p('bancoUp', 54, 64, 2), p('slide', 47, 55, 3), p('swing', 52, 55, 3), p('calesita', 47, 59, 3, 3), p('subeybaja', 52, 60, 3), p('grill', 50, 65, 3),
  ...many('planter', [[32, 61], [42, 61]]),
  ...many('trash', [[62, 56], [49, 69], [40, 70]]),
  ...many('treeB', [[36, 54], [57.5, 56], [57.5, 60.5], [57.5, 65.5]]),
  ...many('picnic', [[46, 66], [54, 66]], 3),
  ...many('farol', [[34, 52], [46, 52], [57, 52], [62.5, 57], [45.5, 62], [62.5, 63], [62.5, 69]]),
  // Centro comercial
  p('atm', 88, 62), p('treeC', 79, 54),
  ...many('treeA', [[69, 54], [84, 54]]),
  ...many('treeB', [[74, 54], [88, 57]]),
  ...many('farol', [[63, 52], [77, 52]]),
  // Costanera, playa y muelle
  p('telescope', 41, 73), p('lifeguard', 25, 78), p('sandcastle', 28, 80), p('lonaA', 8, 78, 1, 2), p('lonaB', 15, 78, 1, 2), p('beachBar', 48, 75, 4, 2), p('surf', 53, 75, 2), p('voley', 58, 77, 5), p('fireworks', 39, 80), p('noria', 74, 75, 6, 2), p('faro', 85, 76, 3, 3), p('lancha', 40, 84, 2, 5), p('bote', 46, 85, 1, 3), p('cana', 45, 88.5),
  ...many('farol', [[3, 72], [13, 72], [23, 72], [30, 72], [44, 72], [57, 72], [67, 72], [77, 72], [87, 72]]),
  ...many('banco', [[7, 72], [17, 72], [36, 72], [63, 72]], 2),
  ...many('reposeraA', [[4, 78], [11, 78], [18, 78], [31, 78]]),
  ...many('shade', [[5, 78], [12, 78], [19, 78], [32, 78]]),
  ...many('reposeraB', [[6, 78], [13, 78], [20, 78], [33, 78]]),
  ...many('stool', [[48, 77], [50, 77]]),
  ...many('palm', [[1, 76], [22, 76], [37, 76], [55, 76], [68, 76]]),

];
const wood = (x: number, y: number, facing: 'up' | 'down'): Seat => ({ tile: { x: CITY + x, y }, facing, chair: 'wood' });
export const CITY_SEATS: Seat[] = DINING.flatMap(([x, y]) => [0, 1].flatMap((i) => [wood(x + i, y - 1, 'down'), wood(x + i, y + 1, 'up')]));

/** Personajes del lugar. */
/** Los que venden van en la fila de atrás de su puesto, con el mostrador adelante. */
export interface Npc { id: string; name: string; look: AvatarLook; x: number; y: number; facing: Facing; /** Lo que ofrece al acercarte. Sin esto, se lo saluda. */ does?: string; /** Lo que cuenta al hablarle, una frase por vez. */ says?: string[] }
export const npcLabel = (n: Npc) => n.does ?? `${n.says ? 'Hablar con' : 'Saludar a'} ${n.name}`;
const npc = (id: string, name: string, x: number, y: number, facing: Facing, look: number[], does?: string): Npc => at({ id: `npc-${id}`, name, x, y, facing, ...(does && { does }), look: { skin: look[0], hair: look[1], style: look[2], outfit: look[3], color: look[4], pants: look[5] ?? 1, extra: look[6] ?? 0 } });
/** Los de la calle. Los que atienden adentro de un local están en locales.ts, que arma la lista completa. */
export const CITY_NPCS: Npc[] = [
  npc('puerta', 'Mole', 81, 39, 'down', [4, 0, 9, 0, 6, 1, 2]),
  npc('helado', 'Chiche', 34, 32.5, 'down', [1, 3, 0, 3, 5, 6, 4], 'Comprar un helado'),
  npc('kiosco', 'Pocha', 53, 32, 'down', [0, 2, 3, 11, 8, 1, 9], 'Comprar en el kiosco'),
  npc('chori', 'Toni', 31, 69, 'down', [1, 1, 0, 8, 1, 0, 4], 'Pedidos y comida'),
  npc('barra', 'Marea', 49, 75, 'down', [3, 7, 11, 5, 8, 3, 7], 'Pedir un licuado'),
  npc('pesca', 'Don Anchoa', 44, 88, 'right', [2, 4, 0, 8, 3, 2, 6], 'Vender la pesca'),
  npc('muni', 'Doña Trámite', 51, 9, 'down', [1, 5, 5, 4, 4, 1, 1], 'Pedir un puesto en la oficina'),
  npc('terminal', 'Quique', 6, 8, 'down', [2, 1, 2, 9, 3, 1, 6], 'Ver el mapa'),
  npc('barrio', 'Doña Elsa', 21, 43, 'down', [0, 4, 6, 5, 8, 3, 9]),
  npc('fabrica', 'Beto', 72, 12, 'down', [2, 2, 1, 8, 0, 2, 6]),
  npc('noria', 'Lola', 76, 77, 'down', [3, 3, 7, 3, 7, 0, 7]),
  ...NEW_NPCS,
];

const t = (kind: ThingKind, x: number, y: number, label: string): Thing => at({ kind, x, y, label });
const stall = (id: string, x: number, y: number, label: string): Thing => ({ ...t('stall', x, y, label), stall: id });
export const CITY_THINGS: Thing[] = [
  t('ride', 20.5, 18, 'Volver a la oficina'), t('trip', 8, 16, 'Viajar a la Ciudad Nueva'),
  stall('kiosco', 53, 33, 'Comprar en el kiosco'), stall('helado', 35, 33.5, 'Comprar un helado'), stall('chori', 31.5, 70, 'Pedidos y comida'), stall('playa', 49, 76, 'Pedir un licuado'),
  t('score', 11, 55, 'Poner el marcador en cero'), t('fireworks', 39, 80, 'Lanzar fuegos artificiales'), t('fish', 43, 90, 'Pescar'),
  // Centro comercial
  stall('pan', 69, 60, 'Comprar pan dulce'), stall('flores', 74, 60, 'Comprar flores'), stall('juegos', 79, 60, 'Jugar una ficha'), t('shop', 84, 60, 'Comprar ropa'), t('atm', 88, 62, 'Ver mis monedas'),
];

/** Lo que se pisa en la ciudad, antes de poner los muebles. */
export function walkCity(fill: (x: number, y: number, w: number, h: number, v: boolean) => void) {
  fill(CITY + 1, 2, CITY_W - 2, COAST.shore - 3, true);
  fill(CITY + PIER.x, PIER.y, PIER.w, PIER.h, true);
  // Lo que queda detrás de un edificio no se ve: no se pisa.
  for (const f of FRONTS) fill(CITY + f.x, f.y - 1, f.w, 1, false);
  fill(CITY + PARKING.x, PARKING.y + 3, PARKING.w, 3, false); fill(CITY + LOCALS[0], 54, 20, 1, false);
  fill(CITY + TAXI.x, TAXI.y, TAXI.w, TAXI.h, false);
  for (const n of CITY_NPCS) fill(n.x, n.y, 1, 1, false);
}
