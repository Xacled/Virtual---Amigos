import { CITY, CITY_GATE, CITY_H, CITY_PROPS, CITY_ROOMS, CITY_SEATS, CITY_THINGS, CITY_W, walkCity } from './city';
import type { CommonRoomId, DepartmentId, RoomId, Tile } from './types';

/** Plano de la oficina en tiles. El servidor lo usa para saber por dónde se camina; el juego, para dibujar. */
export const MAP_W = 48;
export const MAP_H = 32;
/**
 * Los dos pisos y la ciudad comparten una sola grilla: el segundo está corrido F2 tiles a la derecha.
 * El ascensor es un salto entre dos tiles, así caminar de un piso a otro no es un caso especial.
 */
export const F2 = 200;
export const GRID_W = CITY + CITY_W, GRID_H = Math.max(MAP_H, CITY_H);
export type FloorId = 1 | 2 | 3;
export interface Floor { id: FloorId; name: string; x: number }
export const FLOORS: Floor[] = [{ id: 1, name: 'Piso 1', x: 0 }, { id: 2, name: 'Piso 2', x: F2 }, { id: 3, name: 'Ciudad', x: CITY }];
export const floorAt = (x: number): Floor => FLOORS[x >= CITY - 50 ? 2 : x >= F2 - 50 ? 1 : 0];
/** Cabina del ascensor, en la pared del fondo del pasillo de ambos pisos: dos tiles por lado. La columna de atrás es la que viaja. */
export const LIFT = { x: 3, y: 15 };
/** Entrada principal en la pared este. */
export const ENTRANCE = { x: 43, y: 15, h: 3 };
/** street = es la puerta de calle, no el ascensor. */
export interface Portal extends Tile { street: boolean }
const PORTALS = new Map<string, Portal>();
const link = (a: Tile, b: Tile, street: boolean) => { PORTALS.set(`${a.x},${a.y}`, { ...b, street }); PORTALS.set(`${b.x},${b.y}`, { ...a, street }); };
for (const i of [0, 1]) link({ x: LIFT.x, y: LIFT.y + i }, { x: LIFT.x + F2, y: LIFT.y + i }, false);
for (let i = 0; i < ENTRANCE.h; i++) link({ x: ENTRANCE.x, y: ENTRANCE.y + i }, { x: CITY_GATE.x + i, y: CITY_GATE.y }, true);
/** Si se puede pasar de un punto a otro por un ascensor o una puerta. */
export const throughPortal = (a: Tile, b: Tile) => [...PORTALS].some(([k, to]) => { const [x, y] = k.split(',').map(Number); return Math.hypot(x + 0.5 - a.x, y + 0.5 - a.y) < 2.5 && Math.hypot(to.x + 0.5 - b.x, to.y + 0.5 - b.y) < 2.5; });
export const portalFrom = (x: number, y: number) => PORTALS.get(`${x},${y}`);

export const BUILDING = { x: 4, y: 6, w: 40, h: 20 };

export interface Place<Id extends RoomId = RoomId> {
  id: Id;
  name: string;
  motto: string;
  /** Rectángulo de piso caminable. */
  floor: { x: number; y: number; w: number; h: number };
  /** Puerta: dos tiles de ancho desde x, en la fila de pared y. */
  door: Tile;
}

export const ROOMS: Place<DepartmentId>[] = [
  { id: 'direccion', name: 'Dirección', motto: 'Para quien se crea que manda', floor: { x: 5, y: 7, w: 10, h: 6 }, door: { x: 11, y: 13 } },
  { id: 'sistemas', name: 'Sistemas', motto: '¿Probaste apagarlo y prenderlo?', floor: { x: 16, y: 7, w: 15, h: 6 }, door: { x: 28, y: 13 } },
  { id: 'laboratorio', name: 'Laboratorio', motto: 'No toques el tubo verde', floor: { x: 32, y: 7, w: 11, h: 6 }, door: { x: 37, y: 13 } },
  { id: 'biblioteca', name: 'Biblioteca', motto: 'Silencio, o casi', floor: { x: 5, y: 19, w: 12, h: 6 }, door: { x: 10, y: 18 } },
  { id: 'administracion', name: 'Administración', motto: 'Todo por triplicado', floor: { x: 18, y: 19, w: 12, h: 6 }, door: { x: 27, y: 18 } },
  { id: 'taller', name: 'Taller', motto: 'Se arregla con cinta', floor: { x: 31, y: 19, w: 12, h: 6 }, door: { x: 39, y: 18 } },
];
export const COMMON_ROOMS: Place<CommonRoomId>[] = [
  { id: 'reuniones', name: 'Reuniones', motto: 'Lo que se habla acá, queda acá', floor: { x: F2 + 5, y: 7, w: 16, h: 6 }, door: { x: F2 + 11, y: 13 } },
  { id: 'fiestas', name: 'Salón de Fiestas', motto: 'Música, videos y pista', floor: { x: F2 + 22, y: 7, w: 21, h: 6 }, door: { x: F2 + 27, y: 13 } },
  { id: 'comedor', name: 'Comedor', motto: 'Almuerzo, café y una ficha', floor: { x: F2 + 5, y: 19, w: 20, h: 6 }, door: { x: F2 + 15, y: 18 } },
  { id: 'terraza', name: 'Terraza', motto: 'Aire fresco y parrilla', floor: { x: F2 + 26, y: 19, w: 17, h: 6 }, door: { x: F2 + 33, y: 18 } },
];
export const ALL_ROOMS: Place[] = [...ROOMS, ...COMMON_ROOMS, ...CITY_ROOMS];
/** En qué sala está un punto, o null si es pasillo o calle. */
export const roomAt = (x: number, y: number) => ALL_ROOMS.find(({ floor: f }) => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h) ?? null;
export const CORRIDOR = { x: 5, y: 14, w: 38, h: 4 };
export type ScreenKind = 'ceo' | 'ops' | 'code' | 'ui' | 'tests' | 'terminal' | 'charts' | 'sheet' | 'text' | 'lab' | 'graph' | 'shield' | 'design';

export interface Desk {
  id: string;
  /** Tile izquierdo del escritorio (3 de ancho). */
  x: number; y: number;
  /** Hacia dónde mira quien se sienta. */
  facing: 'up' | 'down';
  screen: ScreenKind;
}

export const DESKS: Desk[] = [
  { id: 'ceo', x: 6, y: 9, facing: 'down', screen: 'ceo' },
  { id: 'ops', x: 11, y: 9, facing: 'up', screen: 'ops' },
  { id: 'backend', x: 16, y: 8, facing: 'up', screen: 'code' },
  { id: 'frontend', x: 20, y: 8, facing: 'up', screen: 'ui' },
  { id: 'qa', x: 16, y: 12, facing: 'down', screen: 'tests' },
  { id: 'devops', x: 20, y: 12, facing: 'down', screen: 'terminal' },
  { id: 'security', x: 24, y: 8, facing: 'up', screen: 'shield' },
  { id: 'design', x: 24, y: 12, facing: 'down', screen: 'design' },
  { id: 'research', x: 33, y: 8, facing: 'up', screen: 'lab' },
  { id: 'data', x: 33, y: 12, facing: 'down', screen: 'graph' },
  { id: 'prompts', x: 5, y: 20, facing: 'up', screen: 'text' },
  { id: 'memory', x: 5, y: 24, facing: 'down', screen: 'graph' },
  { id: 'evals', x: 19, y: 22, facing: 'down', screen: 'tests' },
  { id: 'guardrails', x: 23, y: 20, facing: 'up', screen: 'shield' },
  { id: 'tools', x: 32, y: 20, facing: 'up', screen: 'terminal' },
  { id: 'monitor', x: 36, y: 22, facing: 'down', screen: 'sheet' },
];

export const seatOf = (d: Desk): Tile => ({ x: d.x + 1, y: d.facing === 'up' ? d.y + 1 : d.y - 1 });

export interface Prop { kind: string; x: number; y: number; w: number; h: number; solid: boolean }
const p = (kind: string, x: number, y: number, w = 1, h = 1, solid = true): Prop => ({ kind, x, y, w, h, solid });

/** Mobiliario apoyado en el piso (x, y = tile superior izquierdo de su base). */
export const PROPS: Prop[] = [
  // Dirección
  p('bookshelf', 5, 7, 2), p('trophy', 9, 7, 2), p('globe', 12, 7), p('plant', 14, 7), p('sofaRedUp', 6, 12, 3), p('lamp', 5, 12), p('plant', 14, 12),
  // Sistemas
  p('rack', 28, 7), p('rack', 29, 7), p('rack', 30, 7), p('beanbagA', 28, 10), p('beanbagB', 30, 12), p('lamp', 30, 10),
  // Laboratorio
  p('plant', 32, 7), p('labBench', 37, 7, 3), p('specimens', 41, 7), p('core', 40, 10, 2), p('lamp', 32, 12), p('telescope', 42, 12),
  // Biblioteca
  p('plant', 8, 19), p('cabinet', 13, 19), p('cabinet', 14, 19), p('bookshelf', 15, 19, 2), p('sofaTealUp', 13, 24, 3), p('lamp', 9, 24), p('boxes', 16, 24),
  // Administración
  p('cabinet', 18, 19), p('cabinet', 19, 19), p('cabinet', 20, 19), p('printer', 21, 19), p('plant', 29, 19), p('safe', 18, 24), p('boxes', 19, 24), p('sofaRedUp', 23, 24, 3), p('lamp', 26, 24), p('plant', 29, 24),
  // Taller
  p('plant', 31, 19), p('rack', 41, 19), p('rack', 42, 19), p('workbench', 32, 24, 4), p('stool', 32, 23), p('stool', 35, 23), p('lamp', 31, 24), p('sofaTealUp', 40, 24, 3),
  // Pasillo
  p('plant', 5, 14), p('trophy', 7, 14, 2), p('reception', 40, 14, 3), p('plant', 15, 14), p('counter', 17, 14, 4), p('vending', 21, 14), p('vendingB', 22, 14), p('water', 24, 14), p('sofaTeal', 31, 14, 3), p('plant', 35, 14),
  p('plant', 20, 17), p('plant', 34, 17),
  // Piso 2: reuniones
  p('bigTable', F2 + 8, 9, 10, 2), p('flipchart', F2 + 6, 7), p('plant', F2 + 5, 7), p('water', F2 + 18, 7), p('bookshelf', F2 + 19, 7, 2), p('plant', F2 + 20, 12),
  // Piso 2: fiestas
  p('bar', F2 + 22, 7, 5), p('stool', F2 + 23, 8), p('stool', F2 + 25, 8), p('jukebox', F2 + 28, 7), p('speaker', F2 + 30, 8), p('djBooth', F2 + 32, 8, 4), p('speaker', F2 + 37, 8), p('plant', F2 + 42, 7),
  p('sofaRed', F2 + 40, 10, 3), p('buffet', F2 + 39, 12, 4), p('sofaTealUp', F2 + 22, 12, 3), p('plant', F2 + 25, 12),
  // Piso 2: pasillo
  p('plant', F2 + 5, 14), p('trophy', F2 + 6, 14, 2), p('sofaTeal', F2 + 16, 14, 3), p('plant', F2 + 20, 14), p('sofaRed', F2 + 32, 14, 3), p('plant', F2 + 36, 14), p('plant', F2 + 5, 17), p('plant', F2 + 25, 17), p('plant', F2 + 42, 17),
  // Piso 2: comedor
  p('counter', F2 + 5, 19, 4), p('vendingB', F2 + 9, 19), p('water', F2 + 10, 19), p('plant', F2 + 21, 19), p('arcade', F2 + 23, 19), p('arcade', F2 + 24, 19), p('lamp', F2 + 5, 24), p('plant', F2 + 24, 24),
  ...[6, 12, 18].map((x) => p('lunch', F2 + x, 22, 4)),
  // Piso 2: terraza
  p('grill', F2 + 27, 19, 3), p('plant', F2 + 26, 19), p('bench', F2 + 38, 19, 2), p('plant', F2 + 42, 19), p('parasol', F2 + 29, 23, 3), p('parasol', F2 + 37, 23, 3), p('lamp', F2 + 26, 24), p('plant', F2 + 34, 24), p('telescope', F2 + 42, 23),
  ...CITY_PROPS,
];

/** Dónde se puede sentar alguien. desk = es la silla de un puesto. */
export interface Seat { tile: Tile; facing: 'up' | 'down'; desk?: string; /** Es parte de un mueble: no lleva silla. */ on?: string; /** Silla de madera en vez de la de oficina. */ chair?: 'wood' }
/** Muebles donde uno se puede sentar, y hacia dónde mira. */
const SOFT: Record<string, 'up' | 'down'> = { sofaRed: 'down', sofaTeal: 'down', sofaRedUp: 'up', sofaTealUp: 'up', bench: 'down', cineUp: 'up', beanbagA: 'down', beanbagB: 'down', banco: 'down', bancoUp: 'up', grada: 'down', manta: 'down', picnic: 'down', reposeraA: 'down', reposeraB: 'down', lonaA: 'down', lonaB: 'down' };
const softFacing = (f: Prop) => (f.kind === 'stool' ? (f.x > F2 - 50 ? 'up' : 'down') : SOFT[f.kind]);
export const SEATS: Seat[] = [
  ...DESKS.map((d) => ({ tile: seatOf(d), facing: d.facing, desk: d.id })),
  ...[9, 11, 13, 15, 17].flatMap((x): Seat[] => [{ tile: { x: F2 + x, y: 8 }, facing: 'down' }, { tile: { x: F2 + x, y: 11 }, facing: 'up' }]),
  ...[6, 12, 18].flatMap((x) => [0, 3].flatMap((i): Seat[] => [{ tile: { x: F2 + x + i, y: 21 }, facing: 'down' }, { tile: { x: F2 + x + i, y: 23 }, facing: 'up' }])),
  ...CITY_SEATS,
  ...PROPS.filter(softFacing).flatMap((f) => Array.from({ length: f.w }, (_, i): Seat => ({ tile: { x: f.x + i, y: f.y + f.h - 1 }, facing: softFacing(f), on: f.kind }))),
];
/** Las pantallas donde se ve YouTube: esquina sobre la pared, alto desde el piso (px) y medidas. */
export interface Screen { id: 'fiestas' | 'disco' | 'cine'; x: number; y: number; top: number; w: number; h: number }
export const SCREENS: Screen[] = [
  { id: 'fiestas', x: F2 + 31.5, y: 7, top: 72, w: 5, h: 2.8125 }, { id: 'disco', x: CITY + 88.5, y: 3, top: 72, w: 5, h: 2.8125 }, { id: 'cine', x: CITY + 67.5, y: 3, top: 98, w: 9, h: 5.0625 },
];
export const DANCE_FLOOR = { x: F2 + 29, y: 9, w: 10, h: 4 };

/** Cosas que un avatar puede usar. De says se elige una frase al azar. */
export type ThingKind = 'coffee' | 'water' | 'snack' | 'arcade' | 'music' | 'bar' | 'grill' | 'look' | 'film' | 'fireworks' | 'score' | 'ride';
export interface Thing { kind: ThingKind; x: number; y: number; label: string; says: string[] }
const thing = (kind: ThingKind, x: number, y: number, label: string, ...says: string[]): Thing => ({ kind, x, y, label, says });
const COFFEE = ['¡Qué rico café!', 'Ahora sí arranco', 'Uh, me quemé'], WATER = ['Glup', 'A hidratarse'], SNACK = ['¡Alfajor!', 'Se trabó la máquina...', 'Triple de chocolate, obvio'], TUNE = ['¡Temazo!', 'Esta la bailo'];
const BOOK = ['Leo una página y vuelvo', 'Este ya lo leí', 'Le falta el final'], STARS = ['¡Vi una estrella fugaz!', 'Se ve la casa de mi vieja', 'Está tapado de nubes'];
export const THINGS: Thing[] = [
  thing('coffee', 18, 14, 'Servirte un café', ...COFFEE), thing('snack', 21.5, 14, 'Comprar un alfajor', ...SNACK), thing('water', 24, 14, 'Tomar agua', ...WATER),
  thing('look', 40.5, 10, 'Mirar el núcleo', 'Oooh...', 'Me parece que respira', 'No toco nada'), thing('look', 12, 7, 'Girar el globo', '¡Nos vamos a Japón!', 'Cayó en el medio del mar', '¡Vacaciones en Brasil!'),
  thing('look', 5.5, 7, 'Agarrar un libro', ...BOOK), thing('look', 42, 12, 'Mirar por el telescopio', ...STARS), thing('look', 41, 7, 'Mirar el frasco', 'Me guiñó un ojo', '¿Eso se movió?'),
  thing('look', 15.5, 19, 'Agarrar un libro', ...BOOK), thing('look', 21, 19, 'Usar la impresora', 'Se atascó el papel', 'PC LOAD LETTER', '¡Imprimió a la primera!'), thing('look', 18, 24, 'Probar la caja fuerte', '1, 2, 3, 4... no', '¡Clic! Ah, no', 'Adentro hay un sándwich'),
  thing('look', 7.5, 14, 'Lustrar los trofeos', 'Empleado del mes: yo', 'Quedó brillante'),
  thing('water', F2 + 18, 7, 'Tomar agua', ...WATER), thing('look', F2 + 6, 7, 'Dibujar en la pizarra', 'Dibujé un gato', 'Acá está el plan', 'Se secó el marcador'), thing('look', F2 + 19.5, 7, 'Agarrar un libro', ...BOOK),
  thing('bar', F2 + 24, 7, 'Pedir un trago', '¡Salud!', 'Con mucho hielo', 'La próxima la pagás vos'), thing('music', F2 + 28, 7, 'Elegir la música', ...TUNE), thing('music', F2 + 33.5, 8.5, 'Elegir la música', ...TUNE),
  thing('bar', F2 + 40.5, 12, 'Probar la torta', 'Mmm, torta', 'Una porción más y listo'), thing('look', F2 + 6.5, 14, 'Lustrar los trofeos', 'Campeones del metegol', 'Quedó brillante'),
  thing('coffee', F2 + 6, 19, 'Servirte un café', ...COFFEE), thing('snack', F2 + 9, 19, 'Comprar un alfajor', ...SNACK), thing('arcade', F2 + 23.5, 19, 'Jugar una ficha', '¡Nuevo récord!', 'Perdí en el primer nivel', 'Una más y me voy'),
  thing('grill', F2 + 28, 19, 'Dar vuelta el asado', '¡Un aplauso para el asador!', 'Le falta un ratito', 'Vuelta y vuelta'), thing('look', F2 + 42, 23, 'Mirar por el telescopio', ...STARS),
  ...CITY_THINGS,
];

/** Grilla de colisiones: true = se puede caminar. */
export function buildWalkable(): boolean[][] {
  const g = Array.from({ length: GRID_H }, () => new Array<boolean>(GRID_W).fill(false));
  const fill = (x: number, y: number, w: number, h: number, v: boolean) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = v;
  };
  for (const r of ALL_ROOMS) {
    fill(r.floor.x, r.floor.y, r.floor.w, r.floor.h, true);
    fill(r.door.x, r.door.y, 2, 1, true);
  }
  walkCity(fill);
  fill(ENTRANCE.x, ENTRANCE.y, 1, ENTRANCE.h, true);
  for (const f of FLOORS.filter((f) => f.id !== 3)) {
    fill(f.x + CORRIDOR.x, CORRIDOR.y, CORRIDOR.w, CORRIDOR.h, true);
    fill(f.x + LIFT.x, LIFT.y, 2, 2, true);
  }
  for (const f of PROPS) if (f.solid) fill(f.x, f.y, f.w, f.h, false);
  for (const d of DESKS) fill(d.x, d.y, 3, 1, false);
  for (const s of SEATS) g[s.tile.y][s.tile.x] = false;
  return g;
}

export const roomOfDesk = (id: string): Place<DepartmentId> => { const d = DESKS.find((k) => k.id === id)!; return ROOMS.find((r) => d.x >= r.floor.x && d.x < r.floor.x + r.floor.w && d.y >= r.floor.y && d.y < r.floor.y + r.floor.h)!; };
