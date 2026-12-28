import type { AvatarLook, CityRoomId, Facing } from './types';
import type { Place, Prop, Seat, Thing, ThingKind } from './office';

/** La ciudad va en la misma grilla que la oficina, corrida CITY tiles. Todo lo de acá está escrito en tiles propios y se corre al exportar. */
export const CITY = 400, CITY_W = 72, CITY_H = 44;
const at = <T extends { x: number }>(o: T): T => ({ ...o, x: o.x + CITY });
const p = (kind: string, x: number, y: number, w = 1, h = 1): Prop => at({ kind, x, y, w, h, solid: true });

/** Locales: todos contra el fondo, así ninguno tapa la calle. */
const shop = (id: CityRoomId, name: string, motto: string, x: number, w: number, door: number): Place<CityRoomId> => ({ id, name, motto, floor: { x: CITY + x, y: 3, w, h: 9 }, door: { x: CITY + door, y: 12 } });
export const CITY_ROOMS = [
  shop('resto', 'El Buen Bife', 'Se come rico y se paga después', 2, 16, 9),
  shop('libros', 'Biblioteca Popular', 'Shhh', 20, 14, 26),
  shop('cine', 'Cine Pixel', 'Apagá el celular', 36, 15, 42),
  shop('disco', 'Discoteca Bit', 'Hasta que salga el sol', 53, 17, 61),
];
/** Avenida, de lado a lado. Los autos van por dos carriles. */
export const ROAD = { y: 16, h: 5, lanes: [17.3, 19.7] };
export const PLAZA = { x: 25, y: 23, w: 22, h: 20 };
export const BEACH = { x: 48, y: 23, w: 23, shore: 34 };
export const PIER = { x: 58, y: 33, w: 2, h: 9 };
/** Cancha, y arcos en los extremos: ancho de la boca, desde y. */
export const PITCH = { x: CITY + 4, y: 26, w: 18, h: 12, goalY: 30, goalH: 4 };
export const CITY_DANCE = { x: CITY + 57, y: 6, w: 10, h: 4 };
/** Donde se llega desde la oficina. */
export const CITY_GATE = { x: CITY + 1, y: 13, h: 3 };

/** Mesas con sillas de madera: esquina y ancho. */
const dining = [[3, 6], [7, 6], [12, 6], [16, 6], [3, 10], [6, 10], [12, 10], [15, 10]] as const, reading = [[22, 7], [28, 7]] as const;
export const CITY_PROPS: Prop[] = [
  // Restaurante
  p('counter', 2, 3, 4), p('stove', 7, 3, 3), p('bar', 10, 3, 5), p('aquarium', 15, 3, 2), p('plant', 17, 3), ...dining.map(([x, y]) => p('mesa', x, y, 2)),
  // Biblioteca
  ...[20, 22, 24, 26, 28, 30].map((x) => p('bookshelf', x, 3, 2)), p('globe', 32, 3), p('plant', 33, 3), p('reception', 20, 11, 3), p('lamp', 33, 9), p('sofaTealUp', 30, 11, 3), p('plant', 33, 11), p('beanbagA', 24, 11), p('books', 20, 5), p('books', 33, 6), ...reading.map(([x, y]) => p('reading', x, y, 4)),
  // Cine
  ...[5, 7].flatMap((y) => [p('cineUp', 38, y, 4), p('cineUp', 44, y, 4)]), p('cineUp', 38, 9, 4), p('reception', 45, 10, 3), p('popcorn', 48, 10), p('plant', 36, 3), p('plant', 50, 3), p('plant', 36, 11), p('plant', 50, 11), p('poster', 40, 13), p('poster', 45, 13),
  // Discoteca
  p('bar', 53, 3, 5), p('stool', 54, 4), p('stool', 56, 4), p('speaker', 58, 4), p('djBooth', 60, 4, 4), p('speaker', 65, 4), p('jukebox', 67, 3), p('plant', 69, 3), p('sofaRed', 67, 7, 3), p('sofaTealUp', 54, 11, 3), p('sofaRedUp', 65, 11, 3), p('plant', 53, 11), p('plant', 69, 11), p('neonPalm', 53, 7), p('neonPalm', 69, 9),
  // Veredas: la parada mira a la calle, y hay verde y carteles en las puertas
  ...[5, 19, 35, 52, 70].map((x) => p('farol', x, 15)), ...[3, 23, 47, 66].map((x) => p('farol', x, 22)), p('busStop', 31, 13, 4), p('hydrant', 15, 15), p('trash', 36, 15), p('trash', 64, 15), p('mailbox', 21, 15), p('board', 12, 13), p('bikes', 21, 13, 3), p('choripan', 49, 21, 2),
  ...[7, 14, 29, 38, 47, 57, 64, 68].map((x) => p('planter', x, 13)), ...[9, 15, 28, 44, 54, 61].map((x) => p('planter', x, 22)),
  // Cancha: gradas, banderines y el marcador al medio
  p('goalW', 3, 30, 1, 4), p('goalE', 22, 30, 1, 4), p('score', 12, 24, 3), p('grada', 6, 23, 5, 2), p('grada', 16, 23, 5, 2), ...[[3, 25], [22, 25], [3, 38], [22, 38]].map(([x, y]) => p('flag', x, y)),
  // Merendero, debajo de la cancha
  p('treeA', 1, 41), p('manta', 4, 41, 2), p('grill', 8, 40, 3), p('picnic', 12, 41, 3), p('slide', 17, 40, 3), p('treeB', 21, 41), p('treeC', 15, 42), p('bush', 7, 42), p('bush', 20, 39), p('treeB', 1, 28), p('treeA', 1, 35),
  // Plaza, simétrica alrededor de la fuente
  p('fountain', 34, 30, 4, 4), p('banco', 31, 28, 2), p('banco', 39, 28, 2), p('bancoUp', 31, 36, 2), p('bancoUp', 39, 36, 2), p('iceCream', 31, 24, 2), p('kiosk', 39, 24, 3), p('statue', 36, 26), p('fireworks', 36, 40),
  ...[[27, 25], [44, 25], [27, 40], [44, 40]].map(([x, y], i) => p(['treeA', 'treeC', 'treeC', 'treeB'][i], x, y)), ...[[28, 29], [43, 29], [28, 35], [43, 35], [33, 40], [39, 40]].map(([x, y]) => p('farol', x, y)),
  ...[[29, 26], [42, 27], [30, 39], [41, 38]].map(([x, y]) => p('flowers', x, y, 2)), ...[[25, 27], [46, 27], [25, 37], [46, 37]].map(([x, y]) => p('bush', x, y)),
  // Playa
  p('beachBar', 50, 24, 4), p('stool', 50, 25), p('stool', 52, 25), p('surf', 55, 24, 2), p('palm', 48, 24), p('palm', 58, 24), p('palm', 70, 24), p('palm', 69, 33),
  ...[[49, 30], [54, 30]].flatMap(([x, y]) => [p('reposeraA', x, y), p('shade', x + 1, y), p('reposeraB', x + 2, y)]), p('lonaA', 61, 30, 1, 2), p('lonaB', 63, 30, 1, 2), p('sandcastle', 66, 32), p('voley', 63, 27, 5), p('lifeguard', 70, 29), p('telescope', 60, 32), p('farol', 62, 33), p('buoy', 70, 27),
];
const wood = (x: number, y: number, facing: 'up' | 'down'): Seat => ({ tile: { x: CITY + x, y }, facing, chair: 'wood' });
export const CITY_SEATS: Seat[] = [
  ...dining.flatMap(([x, y]) => [0, 1].flatMap((i) => [wood(x + i, y - 1, 'down'), wood(x + i, y + 1, 'up')])),
  ...reading.flatMap(([x, y]) => [0, 3].flatMap((i) => [wood(x + i, y - 1, 'down'), wood(x + i, y + 1, 'up')])),
];

/** Personajes del lugar. Solo hablan con quien se les acerca. */
export interface Npc { id: string; name: string; look: AvatarLook; x: number; y: number; facing: Facing; says: string[] }
const npc = (id: string, name: string, x: number, y: number, facing: Facing, look: number[], ...says: string[]): Npc => at({ id: `npc-${id}`, name, x, y, facing, says, look: { skin: look[0], hair: look[1], style: look[2], outfit: look[3], color: look[4], pants: look[5] ?? 1, extra: look[6] ?? 0 } });
export const NPCS: Npc[] = [
  npc('mozo', 'Tito el mozo', 6, 4, 'down', [1, 0, 8, 4, 6, 1], 'La milanesa sale volando', 'Mesa para cuántos?', 'Hoy el flan es casero', 'La propina es con cariño'),
  npc('libros', 'Norma', 21, 10, 'down', [0, 4, 3, 5, 4, 1, 1], 'Shhh...', 'Ese libro lo devolvías en marzo', 'Los de terror están abajo de todo', 'Si te dormís, no ronques'),
  npc('cine', 'Rulo', 46, 9, 'down', [2, 2, 4, 9, 1, 0, 4], 'Elegí la que quieras', 'La de anoche terminó con aplausos', 'Nada de spoilers, eh', 'El pochoclo, dulce. No se discute'),
  npc('dj', 'DJ Bitácora', 62, 3, 'down', [3, 6, 12, 1, 2, 1, 3], '¡Pedime un tema en la rocola!', '¡Arriba esas manos!', 'Este lo mezclé yo'),
  npc('puerta', 'Mole', 59, 13, 'down', [4, 0, 9, 0, 6, 1, 2], 'Con zapatillas no se entra. Mentira, pasá', '¿Estás en la lista? No hay lista', 'Pórtense bien'),
  npc('helado', 'Chiche', 32, 23, 'down', [1, 3, 0, 3, 5, 6, 4], '¿Dulce de leche o dulce de leche?', 'El cucurucho va doble', 'Con este calor vuelan'),
  npc('kiosco', 'Pocha', 42, 24, 'down', [0, 2, 3, 11, 8, 1, 9], '¿Qué va a llevar, corazón?', 'No tengo cambio, te doy caramelos', 'El diario de hoy ya es de ayer'),
  npc('chori', 'El Tano', 51, 21, 'down', [1, 1, 0, 8, 1, 0, 4], '¡Choris calentitos!', '¿Chimi o criolla?', 'El secreto está en el pan'),
  npc('barra', 'Marea', 54, 24, 'down', [3, 7, 11, 5, 8, 3, 7], '¿Licuado o agua de coco?', 'Hoy hay ola linda', 'Ponete protector'),
  npc('pesca', 'Don Anchoa', 57, 33, 'right', [2, 4, 0, 8, 3, 2, 6], 'Hoy no pica nada', 'El que pesqué ayer era así de grande', 'Silencio, que los asustás'),
];

const t = (kind: ThingKind, x: number, y: number, label: string, ...says: string[]): Thing => at({ kind, x, y, label, says });
const FACTS = ['Los pulpos tienen tres corazones', 'La miel no se vence nunca', 'Un día en Venus dura más que su año', 'Las nutrias duermen de la mano', 'El primer mouse era de madera', 'Las vacas tienen mejores amigas'];
export const CITY_THINGS: Thing[] = [
  t('coffee', 3, 3, 'Pedir un café', '¡Qué rico café!', 'Un cortado, por favor'), t('snack', 12, 3, 'Pedir la comida', '¡Milanesa con papas! 🍟', '¡Bife de chorizo! 🥩', '¡Ñoquis del 29! 🍝', '¡Flan mixto! 🍮'), t('look', 15.5, 3, 'Mirar los peces', 'Ese se llama Nemo', 'Glu glu glu 🐠'),
  ...[21, 25, 29].map((x) => t('look', x + 0.5, 3, 'Leer un libro', ...FACTS)), t('look', 32, 3, 'Girar el globo', '¡Nos vamos a Japón!', '¡Vacaciones en Brasil!'),
  t('snack', 48, 10, 'Comprar pochoclos', '¡Pochoclos! 🍿', 'El balde grande 🍿'), t('film', 46, 10, 'Elegir la película', 'Vengan, que empieza'), ...[40, 45].map((x) => t('film', x, 13, 'Ver la cartelera', '¿Qué dan hoy?')),
  t('bar', 55, 3, 'Pedir un trago', '¡Salud!', 'Con mucho hielo'), t('music', 61.5, 4, 'Elegir la música', '¡Temazo!'), t('music', 67, 3, 'Elegir la música', '¡Temazo!'),
  t('look', 21, 15, 'Mandar una carta', 'Ojalá llegue', 'Le puse estampilla'), t('look', 32.5, 13, 'Esperar el colectivo', 'Ya viene, ya viene...', 'Pasó lleno', 'El 60 no viene más'),
  t('score', 13, 24, 'Poner el marcador en cero', '¡Arranca de nuevo!'), t('look', 35.5, 33, 'Pedir un deseo', 'Pedí un deseo 🪙', 'No lo puedo contar 🪙'), t('look', 35.5, 30, 'Pedir un deseo', 'Pedí un deseo 🪙'),
  t('snack', 40, 24, 'Comprar en el kiosco', '¡Caramelos!', 'Una revista y un alfajor'), t('snack', 32, 24, 'Comprar un helado', '¡Dulce de leche! 🍦', '¡Frutilla y limón! 🍦', 'Se me está derritiendo 🍦'),
  t('fireworks', 36, 40, 'Tirar fuegos artificiales'), t('look', 58.5, 42, 'Pescar', '¡Una bota! 👢', '¡Un pez gigante! 🐟', 'Se me escapó', '¡Un cangrejo! 🦀', 'Pesqué otra vez el mismo 🐟'), t('look', 60, 32, 'Mirar el mar', '¡Vi un delfín! 🐬', 'Pasa un velero'),
  t('snack', 49.5, 21, 'Comprar un choripán', '¡Un chori con chimichurri! 🌭', '¡Con lechuga y tomate! 🌭'), t('bar', 53, 24, 'Pedir un licuado', '¡Licuado de frutilla! 🍓', '¡Coco bien frío! 🥥'), t('look', 65, 27, 'Jugar al vóley', '¡Mía, mía!', '¡Remate! 🏐', 'La mandé al mar'),
  t('look', 66, 32, 'Agrandar el castillo', 'Le hice una torre', '¡Que no venga la ola!'), t('look', 55.5, 24, 'Agarrar una tabla', '¡A surfear! 🏄', 'Mejor desde la orilla'), t('look', 18, 40, 'Tirarte del tobogán', '¡Wiiiii!', '¡Otra vez!'),
  t('grill', 9, 40, 'Hacer un asado', '¡Un aplauso para el asador!', 'Le falta un toque'), t('look', 36, 26, 'Leer la placa', 'Al primer píxel, con cariño', 'Dice que se llama Don Bit'), t('look', 12, 13, 'Leer el menú', 'Hoy: milanesa con puré', 'Hay flan casero'),
];

/** Lo que se pisa en la ciudad, antes de poner los muebles. */
export function walkCity(fill: (x: number, y: number, w: number, h: number, v: boolean) => void) {
  fill(CITY + 1, 13, CITY_W - 1, CITY_H - 14, true);
  fill(CITY + BEACH.x, BEACH.shore, CITY_W, CITY_H - BEACH.shore, false);
  fill(CITY + PIER.x, PIER.y, PIER.w, PIER.h, true);
  for (const n of NPCS) fill(n.x, n.y, 1, 1, false);
}
