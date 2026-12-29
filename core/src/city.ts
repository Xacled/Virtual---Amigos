import type { AvatarLook, CityRoomId, Facing } from './types';
import type { Place, Prop, Seat, Thing, ThingKind } from './office';

/** La ciudad va en la misma grilla que la oficina, corrida CITY tiles. Todo lo de acá está escrito en tiles propios y se corre al exportar. */
export const CITY = 400, CITY_W = 120, CITY_H = 90;
/** El mapa empieza antes del cero: la zona industrial queda a la izquierda del barrio. */
export const CITY_X0 = -24;
const at = <T extends { x: number }>(o: T): T => ({ ...o, x: o.x + CITY });
const p = (kind: string, x: number, y: number, w = 1, h = 1): Prop => at({ kind, x, y, w, h, solid: true });
/** Un grupo de cosas escrito desde su propia esquina y puesto en otro lado: así una manzana se muda entera. */
const group = (dx: number, dy: number, ...props: Prop[]): Prop[] => props.map((q) => ({ ...q, x: q.x + dx, y: q.y + dy }));

/** Las calles, en tiles. Las avenidas van de lado a lado; Sarmiento cruza todo y Belgrano termina en la segunda avenida. */
export const ROAD_W = 5;
export const AVENUES = [16, 45], STREETS = [{ x: 25, end: 999 }, { x: 57, end: 47 }];
/** Rotonda, en el cruce del medio: centro, borde de afuera e isla. */
export const RING = { x: 27.5, y: 47.5, r: 6.5, island: 2.2 };
export const onRoad = (x: number, y: number) => {
  const d = Math.hypot(x - RING.x, y - RING.y); if (d < RING.r) return d > RING.island;
  return AVENUES.some((a) => y >= a && y < a + ROAD_W) || STREETS.some((s) => x >= s.x && x < s.x + ROAD_W && y < s.end);
};
/** Sendas peatonales. Cruzan la calle a lo largo de y cuando `down`. */
export interface Zebra { x: number; y: number; w: number; h: number; down: boolean }
const over = (y: number, ...xs: number[]): Zebra[] => xs.map((x) => ({ x, y, w: 2, h: ROAD_W, down: true }));
const across = (x: number, ...ys: number[]): Zebra[] => ys.map((y) => ({ x, y, w: ROAD_W, h: 2, down: false }));
export const ZEBRAS: Zebra[] = [...over(16, 9, 23, 30, 42, 55, 62, 72, 89, 108), ...over(45, 10, 18, 35, 55, 62, 82), ...across(25, 14, 21, 38, 55, 68), ...across(57, 14, 21, 32, 43)];
/** Lo que cuesta de más pisar cada lugar: por eso quien camina solo busca la senda. */
export const roadCost = (x: number, y: number) => { x += 0.5 - CITY; y += 0.5; return onRoad(x, y) && !ZEBRAS.some((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) ? 1.5 : 0; };

/** Locales donde se entra. Los altos van contra el fondo, así ninguno tapa la calle. */
const shop = (id: CityRoomId, name: string, x: number, y: number, w: number, door: number): Place<CityRoomId> => ({ id, name, floor: { x: CITY + x, y, w, h: 9 }, door: { x: CITY + door, y: y + 9 } });
export const CITY_ROOMS = [
  shop('resto', 'Bodegón El Buen Bife', 65, 3, 16, 72),
  shop('cine', 'Cine Pixel', 83, 3, 15, 89),
  shop('disco', 'Discoteca Bit', 100, 3, 17, 108),
  shop('libros', 'Biblioteca Popular', 66, 29, 14, 72),
];
export const PLAZA = { x: 32, y: 23, w: 22, h: 20 };
export const BEACH = { x: 57, y: 52, shore: 63 };
export const PIER = { x: 68, y: 62, w: 2, h: 9 };
/** Manzanas con suelo propio. */
export const HOMES = { x: 1, y: 23, w: 22, h: 20 }, YARD = { x: -23, y: 23, w: 22, h: 20 }, PARKING = { x: 83, y: 39, w: 19, h: 4 }, CIVIC = { x: 32, y: 2, w: 23, h: 11 }, MALL = { x: 64, y: 23, w: 39, h: 20 }, STATION = { x: 1, y: 2.6, w: 22, h: 10 };
/** Paseo con juegos, y la explanada de la canchita, que se mete en el agua. */
export const PASEO = { x: 32, y: 52, w: 24, h: 16 }, JETTY = { x: 32, y: 68, w: 24, h: 19 };
/** Cancha, y arcos en los extremos: ancho de la boca, desde y. */
export const PITCH = { x: CITY + 35, y: 72, w: 18, h: 12, goalY: 76, goalH: 4 };
export const CITY_DANCE = { x: CITY + 104, y: 6, w: 10, h: 4 };
/** La parada del remis que va y viene de la oficina: dársena sobre la vereda. */
export const TAXI = { x: 13, y: 15, w: 6 };
/** Baldosas donde se sube y se baja, al lado del auto. */
export const CITY_GATE = { x: CITY + 14, y: 14, w: 3 };
/** Los nombres que se leen al mirar la ciudad de lejos. */
export const ZONES: { name: string; x: number; y: number }[] = [
  { name: 'Remis a La Ofi', x: 16, y: 16 }, { name: 'Terminal de Colectivos', x: 12, y: 7 }, { name: 'Municipalidad', x: 43, y: 8 }, { name: 'Bodegón El Buen Bife', x: 73, y: 8 }, { name: 'Cine Pixel', x: 90, y: 8 }, { name: 'Discoteca Bit', x: 108, y: 8 },
  { name: 'Barrio Los Ceibos', x: 12, y: 33 }, { name: 'Plaza Central', x: 43, y: 33 }, { name: 'Biblioteca', x: 73, y: 34 }, { name: 'Centro Comercial', x: 93, y: 33 }, { name: 'Zona Industrial', x: -12, y: 33 }, { name: 'Rotonda Central', x: 29, y: 49 }, { name: 'Paseo Costanera', x: 44, y: 60 }, { name: 'La Canchita', x: 44, y: 78 }, { name: 'El Muelle', x: 69, y: 68 }, { name: 'Playa', x: 82, y: 58 },
];

/** Mesas con sillas de madera: esquina y ancho. */
const dining = [[66, 6], [70, 6], [75, 6], [79, 6], [66, 10], [69, 10], [75, 10], [78, 10], [85, 37], [90, 37], [95, 37]] as const, reading = [[68, 33], [74, 33]] as const;
export const HOUSES = [[2, 26], [9, 26], [16, 26], [2, 35], [9, 35], [16, 35]] as const, LOCALS = [83, 88, 93, 98] as const;
export const CITY_PROPS: Prop[] = [
  // Restaurante
  ...group(63, 0, p('counter', 2, 3, 4), p('stove', 7, 3, 3), p('bar', 10, 3, 5), p('aquarium', 15, 3, 2), p('plant', 17, 3), p('board', 8, 13)), ...dining.map(([x, y]) => p('mesa', x, y, 2)),
  // Terminal de colectivos: el edificio, dos andenes y los coches esperando
  p('terminal', 2, 3, 8, 6), p('anden', 11, 3, 12, 2), p('anden', 11, 9, 12, 2), p('car-4-01', 11, 6, 5, 2), p('car-7-01', 17, 6, 5, 2), p('planter', 2, 10), p('planter', 9, 10), p('board', 10, 9),
  // Municipalidad y correo
  p('municipal', 34, 3, 10, 7), p('flag', 33, 11), p('flowers', 34, 12, 2), p('flowers', 42, 12, 2), p('correo', 46, 3, 8, 6), p('busStop', 46, 11, 4), p('busStop', 50, 11, 4), p('bush', 32, 5), p('bush', 32, 8), p('treeA', 45, 4),
  // Cine
  ...group(47, 0, ...[5, 7].flatMap((y) => [p('cineUp', 38, y, 4), p('cineUp', 44, y, 4)]), p('cineUp', 38, 9, 4), p('reception', 45, 10, 3), p('popcorn', 48, 10), p('plant', 36, 3), p('plant', 50, 3), p('plant', 36, 11), p('plant', 50, 11), p('poster', 40, 13), p('poster', 45, 13)),
  // Discoteca
  ...group(47, 0, p('bar', 53, 3, 5), p('stool', 54, 4), p('stool', 56, 4), p('speaker', 58, 4), p('djBooth', 60, 4, 4), p('speaker', 65, 4), p('jukebox', 67, 3), p('plant', 69, 3), p('sofaRed', 67, 7, 3), p('sofaTealUp', 54, 11, 3), p('sofaRedUp', 65, 11, 3), p('plant', 53, 11), p('plant', 69, 11), p('neonPalm', 53, 7), p('neonPalm', 69, 9)),
  // Biblioteca
  ...group(46, 26, ...[20, 22, 24, 26, 28, 30].map((x) => p('bookshelf', x, 3, 2)), p('globe', 32, 3), p('plant', 33, 3), p('reception', 20, 11, 3), p('lamp', 33, 9), p('sofaTealUp', 30, 11, 3), p('plant', 33, 11), p('beanbagA', 24, 11), p('books', 20, 5), p('books', 33, 6)), ...reading.map(([x, y]) => p('reading', x, y, 4)),
  ...[[65, 24], [69, 25], [73, 24], [77, 25], [81, 24]].map(([x, y], i) => p(['treeA', 'treeB', 'treeC'][i % 3], x, y)), p('banco', 67, 40, 2), p('banco', 77, 40, 2), p('planter', 70, 39), p('planter', 75, 39), p('flowers', 65, 42, 2), p('flowers', 79, 42, 2), p('treeB', 64, 40),
  // Centro comercial: los locales, sus mesas y el estacionamiento
  ...LOCALS.map((x, i) => p(`local${i + 1}`, x, 29, 5, 6)), ...[84, 89, 95, 100].map((x, i) => p(['treeB', 'treeA', 'treeC'][i % 3], x, 26)), p('board', 88, 36), p('planter', 82, 37), p('planter', 99, 37), p('atm', 102, 36), p('autoA', 84, 40, 2, 3), p('autoB', 88, 40, 2, 3), p('autoC', 96, 40, 2, 3),
  // Barrio
  ...HOUSES.map(([x, y], i) => p(`casa${i + 1}`, x, y, 5, 4)), ...[[8, 25], [15, 26], [22, 27], [1, 34], [8, 35], [15, 34], [22, 37]].map(([x, y], i) => p(['treeA', 'treeB', 'treeC'][i % 3], x, y)),
  p('mailbox', 7, 30), p('mailbox', 14, 30), p('mailbox', 21, 30), p('flowers', 2, 30, 2), p('bush', 9, 30), p('bush', 16, 30), p('tender', 5, 33, 3), p('pileta', 12, 33, 2, 2), p('cucha', 18, 33), p('huerta', 19, 40, 3, 2), p('bikes', 9, 40, 3), p('bush', 2, 40), p('bush', 6, 40), p('swing', 13, 40, 3),
  // Rotonda
  p('obelisco', 26, 46, 3, 3),
  // Zona industrial
  ...group(-24, -29,   p('galpon', 2, 54, 9, 6), p('fabrica', 13, 54, 8, 6), p('chimenea', 21, 54, 2, 2), p('grua', 13, 64, 8, 3), p('conteA', 1, 65, 4, 2), p('conteB', 1, 68, 4, 2), p('conteA', 6, 70, 4, 2), p('camion', 6, 65, 4, 2), p('tanque', 19, 69, 3, 3), p('boxes', 11, 60), p('boxes', 12, 60), p('boxes', 12, 71), p('boxes', 13, 71), p('trash', 12, 56), p('banco', 15, 61, 2)), p('treeA', 0, 24), p('treeE', -1, 28), p('treeD', 0, 33), p('treeE', -1, 38), p('treeA', 0, 42),
  // Cancha: gradas, banderines y el marcador al medio
  ...group(31, 46, p('goalW', 3, 30, 1, 4), p('goalE', 22, 30, 1, 4), p('score', 12, 24, 3), p('grada', 6, 23, 5, 2), p('grada', 16, 23, 5, 2), ...[[3, 25], [22, 25], [3, 38], [22, 38]].map(([x, y]) => p('flag', x, y))),
  // La baranda contra el agua, y los faroles de la explanada
  ...[32, 36, 40, 44, 48, 52].map((x) => p('barandaX', x, 86, 4)), ...[66, 70, 74, 78, 82].map((y) => p('barandaY', 55, y, 1, 4)), ...[[33, 70], [54, 70], [33, 85], [44, 85], [54, 85]].map(([x, y]) => p('farol', x, y)),
  // Paseo Costanera: merendero de un lado, juegos del otro
  p('grill', 35, 57, 3), p('picnic', 38, 59, 3), p('picnic', 35, 61, 3), p('manta', 39, 63, 2), p('manta', 36, 64, 2), p('trash', 39, 57), p('flowers', 38, 55, 2),
  p('slide', 45, 56, 3), p('swing', 50, 56, 3), p('calesita', 46, 59, 3, 3), p('subeybaja', 51, 60, 3), p('bancoUp', 46, 64, 2), p('bancoUp', 51, 64, 2), p('hydrant', 41, 53),
  ...[[37, 53], [40, 54], [46, 53], [49, 53], [52, 54], [33, 57], [33, 60], [33, 63], [33, 66], [54, 57], [54, 65], [49, 66]].map(([x, y], i) => p(['treeA', 'treeE', 'treeB', 'treeD'][i % 4], x, y)), ...[[41, 56], [44, 58], [41, 65], [44, 65], [54, 60]].map(([x, y]) => p('farol', x, y)), p('bush', 44, 54), p('bush', 34, 59), p('bush', 53, 62),
  // Plaza, simétrica alrededor de la fuente
  ...group(7, 0, p('fountain', 34, 30, 4, 4), p('banco', 31, 28, 2), p('banco', 39, 28, 2), p('bancoUp', 31, 36, 2), p('bancoUp', 39, 36, 2), p('iceCream', 31, 23, 2, 2), p('kiosk', 39, 23, 3, 2), p('statue', 36, 26), p('fireworks', 36, 40),
    ...[[27, 25], [44, 25], [27, 40], [44, 40]].map(([x, y], i) => p(['treeA', 'treeC', 'treeC', 'treeB'][i], x, y)), ...[[28, 29], [43, 29], [28, 35], [43, 35], [33, 40], [39, 40]].map(([x, y]) => p('farol', x, y)),
    ...[[29, 26], [42, 27], [30, 39], [41, 38]].map(([x, y]) => p('flowers', x, y, 2)), ...[[25, 27], [46, 27], [25, 37], [46, 37]].map(([x, y]) => p('bush', x, y))),
  // Playa
  ...group(10, 29, p('beachBar', 50, 23, 4, 2), p('stool', 50, 25), p('stool', 52, 25), p('surf', 55, 24, 2), p('palm', 48, 24), p('palm', 58, 24), p('palm', 70, 24), p('palm', 69, 33),
    ...[[49, 30], [54, 30], [73, 31], [83, 31]].flatMap(([x, y]) => [p('reposeraA', x, y), p('shade', x + 1, y), p('reposeraB', x + 2, y)]), p('lonaA', 61, 30, 1, 2), p('lonaB', 63, 30, 1, 2), p('lonaB', 78, 30, 1, 2), p('sandcastle', 66, 32), p('voley', 63, 27, 5), p('lifeguard', 70, 29), p('telescope', 60, 32), p('farol', 62, 33), p('buoy', 70, 27)),
  // Botes amarrados
  p('lancha', 65, 66, 2, 5), p('bote', 71, 65, 1, 3),
  // Los árboles del final de la avenida
  ...[[106, 26], [111, 25], [116, 27], [108, 31], [114, 32], [106, 37], [111, 38], [117, 37]].map(([x, y], i) => p(['treeD', 'treeE', 'treeA', 'treeD', 'treeB'][i % 5], x, y)), p('banco', 110, 34, 2), p('farol', 113, 35), p('bush', 109, 28),
  // El puesto de choripán, entre el paseo y la playa; y la caña de Don Anchoa, sobre el agua
  p('choripan', 54, 52, 2, 2), p('cana', 70, 69),
  p('noria', 87, 55, 6, 2), p('palm', 95, 54), p('palm', 101, 56), p('faro', 99, 59, 3, 3), p('sandcastle', 88, 61), p('surf', 97, 53, 2),
  // Veredas: faroles, canteros y lo que se deja en la calle
  ...[-20, -8, 5, 20, 33, 64, 82, 99, 117].map((x) => p('farol', x, 15)), ...[-20, -8, 3, 20, 33, 52, 65, 84, 101, 117].map((x) => p('farol', x, 22)), ...[-20, -8, 3, 16, 38, 52, 65, 81, 101].map((x) => p('farol', x, 43)), ...[4, 15, 38, 52, 65, 86, 100].map((x) => p('farol', x, 51)),
  ...[[23, 31], [31, 28], [23, 61], [31, 62], [23, 75], [31, 76], [55, 29], [63, 29], [55, 37], [63, 37]].map(([x, y]) => p('farol', x, y)),
  p('hydrant', 11, 15), p('parada', 17, 14), p('hydrant', 40, 43), p('trash', 37, 15), p('trash', 111, 15), p('trash', 54, 44), p('mailbox', 22, 15), p('bikes', 20, 13, 3),
  ...[70, 75, 85, 94, 104, 111, 115].map((x) => p('planter', x, 13)), ...[7, 15, 34, 50, 68, 75, 95].map((x) => p('planter', x, 22)),
];
const wood = (x: number, y: number, facing: 'up' | 'down'): Seat => ({ tile: { x: CITY + x, y }, facing, chair: 'wood' });
export const CITY_SEATS: Seat[] = [
  ...dining.flatMap(([x, y]) => [0, 1].flatMap((i) => [wood(x + i, y - 1, 'down'), wood(x + i, y + 1, 'up')])),
  ...reading.flatMap(([x, y]) => [0, 3].flatMap((i) => [wood(x + i, y - 1, 'down'), wood(x + i, y + 1, 'up')])),
];

/** Personajes del lugar. */
/** Los que venden van en la fila de atrás de su puesto, con el mostrador adelante. */
export interface Npc { id: string; name: string; look: AvatarLook; x: number; y: number; facing: Facing; /** Lo que ofrece al acercarte. Sin esto, solo está de adorno. */ does?: string }
const npc = (id: string, name: string, x: number, y: number, facing: Facing, look: number[], does?: string): Npc => at({ id: `npc-${id}`, name, x, y, facing, ...(does && { does }), look: { skin: look[0], hair: look[1], style: look[2], outfit: look[3], color: look[4], pants: look[5] ?? 1, extra: look[6] ?? 0 } });
export const NPCS: Npc[] = [
  npc('mozo', 'Tito el mozo', 69, 4, 'down', [1, 0, 8, 4, 6, 1]),
  npc('libros', 'Norma', 67, 36, 'down', [0, 4, 3, 5, 4, 1, 1]),
  npc('cine', 'Rulo', 93, 9, 'down', [2, 2, 4, 9, 1, 0, 4], 'Elegir la película'),
  npc('dj', 'DJ Bitácora', 109, 3, 'down', [3, 6, 12, 1, 2, 1, 3], 'Elegir la música'),
  npc('puerta', 'Mole', 106, 13, 'down', [4, 0, 9, 0, 6, 1, 2]),
  npc('helado', 'Chiche', 38, 23, 'down', [1, 3, 0, 3, 5, 6, 4], 'Comprar un helado'),
  npc('kiosco', 'Pocha', 47, 23, 'down', [0, 2, 3, 11, 8, 1, 9], 'Comprar en el kiosco'),
  npc('chori', 'El Tano', 54, 52, 'down', [1, 1, 0, 8, 1, 0, 4], 'Pedidos y comida'),
  npc('barra', 'Marea', 61, 52, 'down', [3, 7, 11, 5, 8, 3, 7], 'Pedir un licuado'),
  npc('pesca', 'Don Anchoa', 69, 69, 'right', [2, 4, 0, 8, 3, 2, 6], 'Vender la pesca'),
  npc('muni', 'Doña Trámite', 41, 11, 'down', [1, 5, 5, 4, 4, 1, 1]),
  npc('terminal', 'Quique', 8, 10, 'down', [2, 1, 2, 9, 3, 1, 6]),
  npc('barrio', 'Doña Elsa', 18, 41, 'right', [0, 4, 6, 5, 8, 3, 9]),
  npc('fabrica', 'Beto', -16, 32, 'down', [2, 2, 1, 8, 0, 2, 6]),
  npc('noria', 'Lola', 89, 57, 'down', [3, 3, 7, 3, 7, 0, 7]),
];

const t = (kind: ThingKind, x: number, y: number, label: string): Thing => at({ kind, x, y, label });
const stall = (id: string, x: number, y: number, label: string): Thing => ({ ...t('stall', x, y, label), stall: id });
export const CITY_THINGS: Thing[] = [
  t('ride', 15, 15, 'Volver a la oficina'), stall('cafe', 66, 3, 'Pedir un café'), stall('resto', 75, 3, 'Pedir la comida'),
  stall('cine', 95, 10, 'Comprar pochoclos'), ...[[93, 10], [87, 13], [92, 13]].map(([x, y]) => t('film', x, y, 'Elegir la película')),
  stall('disco', 102, 3, 'Pedir un trago'), t('music', 108.5, 4, 'Elegir la música'), t('music', 114, 3, 'Elegir la música'),
  stall('kiosco', 47, 24, 'Comprar en el kiosco'), stall('helado', 39, 24, 'Comprar un helado'), stall('chori', 54.5, 53, 'Pedidos y comida'), stall('playa', 61.5, 53, 'Pedir un licuado'),
  t('score', 44, 70, 'Poner el marcador en cero'), t('fireworks', 43, 40, 'Tirar fuegos artificiales'), t('fish', 68.5, 71, 'Pescar'),
  // Centro comercial
  stall('pan', 85, 34, 'Comprar facturas'), stall('flores', 90, 34, 'Comprar flores'), stall('juegos', 95, 34, 'Jugar una ficha'), t('shop', 100, 34, 'Comprar ropa'), t('atm', 102, 36, 'Ver mis monedas'),
];

/** Lo que se pisa en la ciudad, antes de poner los muebles. */
export function walkCity(fill: (x: number, y: number, w: number, h: number, v: boolean) => void) {
  fill(CITY + 1, 13, CITY_W - 1, CITY_H - 14, true);
  fill(CITY + YARD.x, 21, 24, 24, true); fill(CITY + 1, 5, 24, 8, true); // Zona industrial y terminal
  fill(CITY + 1, 53, 22, CITY_H - 53, false); fill(CITY + JETTY.x, JETTY.y + JETTY.h, BEACH.x - JETTY.x, CITY_H - JETTY.y - JETTY.h, false); // El bosque y el agua
  fill(CITY + BEACH.x, BEACH.shore, CITY_W - BEACH.x, CITY_H - BEACH.shore, false);
  fill(CITY + PIER.x, PIER.y, PIER.w, PIER.h, true);
  fill(CITY + 33, 10, 22, 3, true); // La explanada de la municipalidad y los andenes
  // Los locales del medio de la ciudad: sus paredes, y el jardín de atrás que ellas tapan
  for (const { floor: f, door } of CITY_ROOMS) if (f.y > 13) { fill(f.x - 1, f.y - 3, f.w + 2, f.h + 4, false); fill(f.x, f.y, f.w, f.h, true); fill(door.x, door.y, 2, 1, true); }
  fill(CITY + LOCALS[0], 26, 20, 3, false);
  fill(CITY + TAXI.x, TAXI.y, TAXI.w, 1, false);
  for (const n of NPCS) fill(n.x, n.y, 1, 1, false);
}
