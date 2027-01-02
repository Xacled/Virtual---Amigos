import { CITY, CITY_NPCS, FRONTS, type Npc } from './city';
import { FACE, HOMES_END, HOME_X, HOME_Y } from './casas';
import { PIECES, type RugColor, type Turn, rugKind, sizeOf, snug } from './muebles';
import type { Place, Prop, Seat, Thing } from './office';
import type { AvatarLook, CityRoomId, Facing, Tile } from './types';

/**
 * Los locales donde se entra: restaurante, cine, discoteca y biblioteca. En la ciudad son un edificio cerrado (FRONTS, en city.ts);
 * cada interior es un mapa propio, como las casas, y se dibuja recién al entrar. Todo va en tiles contados desde la esquina del fondo.
 */
const STEP = 200;
/** Un mueble puesto. turn = hacia dónde mira. */
export interface Fitting { kind: string; x: number; y: number; w: number; h: number; turn: Turn }
/** Un tabique bajo: ocupa cuadros enteros y no se pasa. */
export interface Divider { x: number; y: number; w: number; h: number }
export interface Venue extends Place<CityRoomId> {
  /** Dónde empieza su mapa, y el alto de las paredes del fondo, en píxeles. */
  x: number; wall: number;
  /** El umbral, de dos cuadros: del lado de la calle y del lado de adentro. */
  out: Tile; inside: Tile;
  /** La puerta de calle cae a medio cuadro y toca tres. */
  wide: boolean;
  /** Todo lo que se dibuja: muebles, sillas, alfombras y lo que va colgado. Ya en la grilla. */
  fittings: Fitting[]; dividers: Divider[];
  /** Detrás de un mostrador: se ve, pero no se pasa. */
  closed: Divider[];
  /** No tiene ventanas: adentro siempre es de noche. */
  dark: boolean;
}
type Item = [kind: string, x: number, y: number, turn?: Turn];
type Who = [id: string, name: string, x: number, y: number, facing: Facing, look: number[], more?: { does?: string; says?: string[] }];
interface Plan { w: number; h: number; wall: number; door: number; dark?: boolean; items: Item[]; dividers?: [number, number, number, number][]; /** Detrás de un mostrador: no se pasa. */ closed?: [number, number, number, number][]; folk: Who[]; things: [Thing['kind'], number, number, string, string?][] }

/** Medidas de lo que no está en el catálogo de las casas. */
const SIZES: Record<string, [w: number, h: number]> = { counter: [4, 1], stove: [3, 1], reception: [3, 1], receptionSide: [1, 3], djBooth: [4, 1], cineUp: [4, 1], buffet: [4, 1] };
const rug = (size: string, color: RugColor, x: number, y: number, turn: Turn = 0): Item => [rugKind(size, color), x, y, turn];
/** Mesa para cuatro, con dos sillas de cada lado. */
const four = (x: number, y: number): Item[] => [['mesa', x, y], ...[0, 1].flatMap((i): Item[] => [['silla', x + i, y - 1, 0], ['silla', x + i, y + 1, 2]])];
/** Mesa larga de lectura. */
const study = (x: number, y: number): Item[] => [['reading', x, y], ...[0, 1, 2, 3].flatMap((i): Item[] => [['silla', x + i, y - 1, 0], ['silla', x + i, y + 1, 2]])];
/** Reservado contra la pared del costado: sofá, mesa y dos sillas enfrente. */
const booth = (y: number, sofa: string): Item[] => [[sofa, 0, y, 3], ['mesa', 2, y, 3], ['silla', 3, y, 1], ['silla', 3, y + 1, 1]];

const PLANS: Record<CityRoomId, Plan> = {
  // Cocina a la vista a la izquierda, cafetería a la derecha y el salón adelante, con un pasillo al medio.
  resto: { w: 22, h: 17, wall: 60, door: 10, dividers: [[10, 0, 1, 4]],
    items: [
      ['heladera', 0, 0], ['mesada', 1, 0], ['stove', 3, 0], ['horno', 6, 0], ['mesada', 7, 0], ['cabinet', 9, 0], ['counter', 0, 3], ['counter', 4, 3],
      ['bar', 12, 0], ['stool', 13, 1, 2], ['stool', 15, 1, 2], ['aquarium', 18, 0], ['plant', 21, 0], ['sofaTeal', 21, 2, 1], ['ratona', 19, 2, 3],
      ...booth(6, 'sofaRed'), ...booth(10, 'sofaRed'), ...four(5, 7), ...four(5, 11), ...four(13, 7), ...four(17, 7), ...four(13, 11), ...four(17, 11),
      ['planter', 9, 5], ['planter', 12, 5], ['plant', 0, 4], ['jukebox', 0, 14, 3], ['plant', 0, 16], ['lamp', 21, 13], ['plant', 21, 9], ['board', 8, 16], ['plant', 13, 16], ['bench', 15, 15], ['planter', 21, 16], 
      rug('4x2', 'vino', 9, 6, 3), rug('4x2', 'vino', 9, 10, 3), ['cuadroGrande', 0, 9, 3], ['reloj', 0, 5, 3], ['cuadroFlor', 0, 13, 3],
    ],
    folk: [['mozo', 'Tito el mesero', 5, 2, 'down', [1, 0, 8, 4, 6, 1], { does: 'Pedir la comida' }], ['chef', 'Chef Ágata', 4, 1, 'up', [3, 1, 5, 2, 7, 1, 13], { says: ['La salsa lleva dos horas al fuego. No la apures.', 'Hoy recomiendo los ñoquis. Mañana también.', 'Si sale humo, es parte de la receta.'] }]],
    things: [['stall', 1.5, 3, 'Pedir la comida', 'resto'], ['stall', 14, 0, 'Pedir un café', 'cafe'], ['music', 0, 14, 'Elegir la música']] },
  // La sala al fondo, con la pantalla de pared a pared, y adelante el hall con la boletería.
  cine: { w: 20, h: 18, wall: 124, door: 9, dark: true, dividers: [[0, 12, 9, 1], [11, 12, 9, 1]],
    items: [
      ...[4, 6, 8, 10].flatMap((y) => [1, 5, 11, 15].map((x): Item => ['cineUp', x, y])), ['plant', 0, 0], ['plant', 19, 0], ['speaker', 2, 0], ['speaker', 17, 0],
      // Hall: boletería y dulcería a la izquierda, la alfombra roja al medio, y a la derecha los sillones, el telón de fotos y los juegos.
      ['taquilla', 1, 15], ['plant', 0, 13], ['cartelera', 3, 13], ['palomitera', 4, 13], ['dulceria', 5, 13], ['refrescos', 8, 13], ['cordon', 8, 15, 3], ['cordon', 11, 15, 3], ['estatuilla', 8, 17], ['estatuilla', 11, 17], ['robotCarton', 5, 17], ['proyector', 6, 17], ['carretes', 0, 16], ['plant', 0, 17],
      ['gafas', 11, 13], ['sofaRed', 12, 13], ['ratona', 12, 15], ['fondoFotos', 15, 13], ['asientoDirector', 15, 14], ['claqueta', 17, 14], ['arcade', 18, 13], ['arcade', 19, 13], ['bench', 12, 17, 2], ['lamp', 14, 17], ['plant', 19, 17],
      rug('4x2', 'rojo', 9, 13, 3), rug('3x2', 'vino', 12, 15),
    ],
    folk: [['cine', 'Rulo', 2, 14, 'down', [2, 2, 4, 9, 1, 0, 4], { does: 'Elegir la película' }]],
    things: [['stall', 6, 13, 'Comprar palomitas', 'cine'], ['film', 3, 13, 'Elegir la película'], ['stall', 18.5, 13, 'Jugar una ficha', 'juegos']] },
  // La pista al medio, la barra a la izquierda, los sillones a la derecha y el reservado detrás de la baranda.
  disco: { w: 24, h: 18, wall: 96, door: 11, dark: true, dividers: [[17, 11, 7, 1], [16, 11, 1, 3]],
    items: [
      ['neonPalm', 0, 0], ['vendingB', 2, 0], ['vending', 3, 0], ['speaker', 8, 1], ['speaker', 9, 1], ['djBooth', 10, 1], ['speaker', 14, 1], ['speaker', 15, 1], ['neonPalm', 18, 0], ['jukebox', 20, 0],
      // El hueco del medio queda libre, para pedir de pie.
      ['barraLuz', 1, 4, 3], ...[4, 5, 7, 8].map((y): Item => ['banquetaPista', 2, y, 1]),
      // Lo alto va contra una pared o suelto: nunca pegado por delante de un asiento o una mesa, que quedarían tapados.
      ['sofaNoche', 23, 1, 1], ['mesaLuz', 21, 1, 3], ['tuboLuz', 23, 5], ['sofaPista', 23, 7, 1], ['mesaLuz', 21, 7, 3], ['tuboLuz', 5, 3], ['tuboLuz', 18, 3], ['tuboLuz', 5, 11],
      ['sofaPista', 0, 11, 3], ['mesaLuz', 2, 11, 3], ['cuboCeleste', 1, 15], ['mesaLuz', 3, 15], ['cuboRosa', 6, 15], ['sofaNoche', 3, 17, 2], ['tuboLuz', 0, 17], ['neonPalm', 9, 17], ['neonPalm', 14, 17],
      ['sofaPista', 18, 12], ['champanera', 22, 12], ['champanera', 23, 12], ['mesaVip', 18, 14], ['cuboRosa', 18, 16], ['cuboCeleste', 20, 16], ['sofaPista', 23, 14, 1],
      rug('4x3', 'violeta', 18, 13), rug('4x2', 'violeta', 1, 10, 3), rug('4x2', 'azul', 21, 1, 3), rug('4x2', 'azul', 21, 6, 3),
    ],
    closed: [[0, 3, 1, 6]],
    folk: [['tragos', 'Kai el barman', 0, 6, 'right', [3, 6, 0, 4, 9, 7], { does: 'Pedir una bebida' }], ['dj', 'DJ Bitácora', 12, 0, 'down', [3, 6, 12, 1, 2, 1, 3], { does: 'Elegir la música' }]],
    things: [['stall', 1.6, 6, 'Pedir una bebida', 'disco'], ['music', 11.5, 1, 'Elegir la música'], ['music', 20, 0, 'Elegir la música']] },
  // Los pasillos de libros a la izquierda, la sala de estudio a la derecha, el hogar al fondo y el rincón infantil junto a la entrada.
  libros: { w: 22, h: 17, wall: 72, door: 10,
    items: [
      ...[0, 2, 4, 6, 14, 16, 18, 20].map((x): Item => ['bookshelf', x, 0]), ...[3, 6, 9].flatMap((y) => [0, 2, 4].map((x): Item => ['bookshelf', x, y])),
      ['plant', 8, 0], ['hogar', 10, 0], ['sofaTeal', 9, 4, 2], ['sofaRed', 13, 1, 1], ['lamp', 8, 4], rug('4x3', 'verde', 9, 1),
      ...study(16, 5), ...study(16, 9), ['lamp', 21, 3], ['globe', 21, 7], ['printer', 21, 11], ['plant', 14, 11],
      ['receptionSide', 6, 13], ['bookshelf', 0, 12], ['books', 3, 12], ['plant', 0, 16], ['water', 0, 14, 3],
      ['beanbagA', 16, 14], ['beanbagB', 19, 14], ['beanbagA', 18, 16], ['books', 21, 13], ['globe', 14, 16], ['telescope', 21, 16], ['plant', 14, 13], rug('4x3', 'dorado', 16, 13),
      rug('4x2', 'verde', 10, 7, 3), rug('4x2', 'verde', 10, 12, 3), ['cuadroMar', 0, 4, 3], ['reloj', 0, 13, 3],
    ],
    folk: [['libros', 'Norma', 5, 14, 'right', [0, 4, 3, 5, 4, 1, 1]]],
    things: [['water', 0, 14, 'Tomar agua']] },
};

export const VENUES: Venue[] = [];
export const venueOf = (id: CityRoomId) => VENUES.find((v) => v.id === id)!;
/** Lo que ocupa lugar y no es una silla. */
export const VENUE_PROPS: Prop[] = [];
export const VENUE_SEATS: Seat[] = [];
export const VENUE_THINGS: Thing[] = [];
export const VENUE_NPCS: Npc[] = [];
FRONTS.forEach((f, n) => {
  const plan = PLANS[f.id], x = HOMES_END + n * STEP, X = x + HOME_X, Y = HOME_Y, out = { x: Math.floor(CITY + f.x + f.door), y: f.y + f.h }, wide = (f.x + f.door) % 1 > 0, inside = { x: X + plan.door, y: Y + plan.h }, boxes = (all: [number, number, number, number][] = []) => all.map(([a, b, w, h]) => ({ x: X + a, y: Y + b, w, h }));
  const v: Venue = { id: f.id, name: f.name, x, wall: plan.wall, floor: { x: X, y: Y, w: plan.w, h: plan.h }, door: inside, out, wide, inside, dark: !!plan.dark, fittings: [], dividers: boxes(plan.dividers), closed: boxes(plan.closed) };
  for (const [kind, a, b, turn = 0] of plan.items) {
    const d = PIECES[kind], [w, h] = SIZES[kind] ?? (d ? [sizeOf(kind, d.turns.includes(turn) ? turn : 0).w, sizeOf(kind, d.turns.includes(turn) ? turn : 0).h] : [1, 1]), near = d?.pad ? snug(kind, d.turns.includes(turn) ? turn : 0, a, b, plan) : { x: a, y: b }, at = { kind, x: X + near.x, y: Y + near.y, w, h };
    // Los que se ven igual de todos lados se dibujan sin girar, aunque quien se sienta mire a otro lado.
    v.fittings.push({ ...at, turn: d && !d.turns.includes(turn) ? 0 : turn });
    if (d && d.on !== 'floor') continue;
    if (kind !== 'silla') VENUE_PROPS.push({ ...at, turn, solid: true });
    if (kind === 'cineUp') for (let i = 0; i < w; i++) VENUE_SEATS.push({ tile: { x: at.x + i, y: at.y }, facing: 'up', on: kind, spot: [i, w] });
    if (d?.sit) for (let i = 0; i < d.w; i++) VENUE_SEATS.push({ tile: turn % 2 ? { x: at.x, y: at.y + i } : { x: at.x + i, y: at.y }, facing: FACE[turn], ...(kind === 'silla' ? { chair: 'wood' as const } : { on: d.w > 1 && (turn === 1 || turn === 2) ? `${kind}Up` : kind, spot: [i, d.w] as [number, number] }) });
  }
  for (const [kind, a, b, label, stall] of plan.things) VENUE_THINGS.push({ kind, x: X + a, y: Y + b, label, ...(stall && { stall }) });
  VENUE_THINGS.push({ kind: 'venue', x: CITY + f.x + f.door + 0.5, y: out.y - 0.5, label: `Entrar ${f.to}`, room: f.id }, { kind: 'exit', x: inside.x + 0.5, y: inside.y - 0.5, label: 'Salir', room: f.id });
  for (const [id, name, a, b, facing, l, more] of plan.folk) VENUE_NPCS.push({ id: `npc-${id}`, name, x: X + a, y: Y + b, facing, look: { skin: l[0], hair: l[1], style: l[2], outfit: l[3], color: l[4], pants: l[5] ?? 1, extra: l[6] ?? 0 } satisfies AvatarLook, ...more });
  VENUES.push(v);
});
/** Las mesas del restaurante, y en cuál de sus sillas está sentado el cliente. x, y = el medio de la mesa. */
export const TABLES = venueOf('resto').fittings.filter((f) => f.kind === 'mesa').map((f, n) => {
  const near = VENUE_SEATS.filter((s) => s.chair && s.tile.x >= f.x - 1 && s.tile.x <= f.x + f.w && s.tile.y >= f.y - 1 && s.tile.y <= f.y + f.h);
  return { x: f.x + (f.w - 1) / 2, y: f.y + (f.h - 1) / 2, guest: near[n % near.length] };
});
export const VENUES_END = HOMES_END + VENUES.length * STEP;
/** El local donde cae esa columna de la grilla, o null. */
export const venueAt = (x: number): Venue | null => (x < HOMES_END - 50 ? null : VENUES[Math.floor((x - HOMES_END + 50) / STEP)] ?? null);

const FULL = new Map<Venue, { x: number; y: number; w: number; h: number }[]>();
/** Si ese punto de un local está libre, midiendo cada mueble por lo que ocupa y no por cuadros enteros. null = no es un local. */
export function venueOpen(x: number, y: number): boolean | null {
  const v = venueAt(x); if (!v) return null; const f = v.floor, i = v.inside, on = (b: { x: number; y: number; w: number; h: number }) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
  let all = FULL.get(v); if (!all) FULL.set(v, (all = [...VENUE_PROPS, ...VENUE_SEATS.map((s) => ({ ...s.tile, w: 1, h: 1 })), ...VENUE_NPCS.map((n) => ({ x: n.x, y: n.y, w: 1, h: 1 })), ...v.dividers, ...v.closed].filter((b) => venueAt(b.x) === v)));
  return (on(f) || on({ ...i, w: 2, h: 1 })) && !all.some(on);
}

/** Todos los personajes fijos. */
export const NPCS: Npc[] = [...CITY_NPCS, ...VENUE_NPCS];
const disco = venueOf('disco').floor, cine = venueOf('cine').floor;
/** La pista de la disco. */
export const DISCO_FLOOR = { x: disco.x + 6, y: disco.y + 4, w: 12, h: 6 };
/** La parte del cine que se oscurece durante la película: la sala, sin el hall. */
export const THEATRE = { ...cine, h: 12.5 };

/** Lo que se pisa adentro, antes de poner los muebles. */
export function walkVenues(fill: (x: number, y: number, w: number, h: number, v: boolean) => void) {
  for (const { floor: f, inside, dividers, closed } of VENUES) { fill(f.x, f.y, f.w, f.h, true); fill(inside.x, inside.y, 2, 1, true); for (const d of [...dividers, ...closed]) fill(d.x, d.y, d.w, d.h, false); }
  for (const n of VENUE_NPCS) fill(n.x, n.y, 1, 1, false);
}
