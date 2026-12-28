import type { AvatarLook, CityRoomId, Facing } from './types';
import type { Place, Prop, Seat, Thing, ThingKind } from './office';

/** La ciudad va en la misma grilla que la oficina, corrida CITY tiles. Todo lo de acá está escrito en tiles propios y se corre al exportar. */
export const CITY = 400, CITY_W = 104, CITY_H = 76;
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
export const ZEBRAS: Zebra[] = [...over(16, 9, 23, 30, 42, 55, 62, 71, 90), ...over(45, 10, 18, 35, 55, 62, 82), ...across(25, 14, 21, 38, 55, 66), ...across(57, 14, 21, 32, 43)];
/** Lo que cuesta de más pisar cada lugar: por eso quien camina solo busca la senda. */
export const roadCost = (x: number, y: number) => { x += 0.5 - CITY; y += 0.5; return onRoad(x, y) && !ZEBRAS.some((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) ? 1.5 : 0; };

/** Locales donde se entra. Los altos van contra el fondo, así ninguno tapa la calle. */
const shop = (id: CityRoomId, name: string, motto: string, x: number, y: number, w: number, door: number): Place<CityRoomId> => ({ id, name, motto, floor: { x: CITY + x, y, w, h: 9 }, door: { x: CITY + door, y: y + 9 } });
export const CITY_ROOMS = [
  shop('resto', 'El Buen Bife', 'Se come rico y se paga después', 2, 3, 16, 9),
  shop('cine', 'Cine Pixel', 'Apagá el celular', 65, 3, 15, 71),
  shop('disco', 'Discoteca Bit', 'Hasta que salga el sol', 82, 3, 17, 90),
  shop('libros', 'Biblioteca Popular', 'Shhh', 66, 29, 14, 72),
];
export const PLAZA = { x: 32, y: 23, w: 22, h: 20 };
export const BEACH = { x: 57, y: 52, shore: 63 };
export const PIER = { x: 68, y: 62, w: 2, h: 9 };
/** Manzanas con suelo propio. */
export const HOMES = { x: 1, y: 23, w: 22, h: 20 }, YARD = { x: 1, y: 52, w: 22, h: 21 }, PARKING = { x: 83, y: 39, w: 19, h: 4 }, CIVIC = { x: 32, y: 2, w: 23, h: 11 }, MALL = { x: 64, y: 23, w: 39, h: 20 };
/** Cancha, y arcos en los extremos: ancho de la boca, desde y. */
export const PITCH = { x: CITY + 35, y: 55, w: 18, h: 12, goalY: 59, goalH: 4 };
export const CITY_DANCE = { x: CITY + 86, y: 6, w: 10, h: 4 };
/** La parada del remis que va y viene de la oficina: dársena sobre la vereda. */
export const TAXI = { x: 13, y: 15, w: 6 };
/** Baldosas donde se sube y se baja, al lado del auto. */
export const CITY_GATE = { x: CITY + 14, y: 14, w: 3 };
/** Los nombres que se leen al mirar la ciudad de lejos. */
export const ZONES: { name: string; x: number; y: number }[] = [
  { name: 'Remis a La Ofi', x: 16, y: 16 }, { name: 'El Buen Bife', x: 10, y: 8 }, { name: 'Municipalidad', x: 39, y: 8 }, { name: 'Terminal', x: 50, y: 8 }, { name: 'Cine Pixel', x: 72, y: 8 }, { name: 'Discoteca Bit', x: 90, y: 8 },
  { name: 'Barrio Los Ceibos', x: 12, y: 33 }, { name: 'Plaza Central', x: 43, y: 33 }, { name: 'Biblioteca', x: 73, y: 34 }, { name: 'Centro Comercial', x: 93, y: 33 }, { name: 'Zona Industrial', x: 12, y: 62 }, { name: 'La Canchita', x: 44, y: 61 }, { name: 'Playa', x: 78, y: 58 },
];

/** Mesas con sillas de madera: esquina y ancho. */
const dining = [[3, 6], [7, 6], [12, 6], [16, 6], [3, 10], [6, 10], [12, 10], [15, 10], [85, 37], [90, 37], [95, 37]] as const, reading = [[68, 33], [74, 33]] as const;
export const HOUSES = [[2, 26], [9, 26], [16, 26], [2, 35], [9, 35], [16, 35]] as const, LOCALS = [83, 88, 93, 98] as const;
export const CITY_PROPS: Prop[] = [
  // Restaurante
  p('counter', 2, 3, 4), p('stove', 7, 3, 3), p('bar', 10, 3, 5), p('aquarium', 15, 3, 2), p('plant', 17, 3), ...dining.map(([x, y]) => p('mesa', x, y, 2)),
  // Municipalidad y terminal
  p('municipal', 34, 3, 10, 7), p('flag', 33, 11), p('flowers', 34, 12, 2), p('flowers', 42, 12, 2), p('terminal', 46, 3, 8, 6), p('busStop', 46, 11, 4), p('busStop', 50, 11, 4), p('bush', 32, 5), p('bush', 32, 8), p('treeA', 45, 4),
  // Cine
  ...group(29, 0, ...[5, 7].flatMap((y) => [p('cineUp', 38, y, 4), p('cineUp', 44, y, 4)]), p('cineUp', 38, 9, 4), p('reception', 45, 10, 3), p('popcorn', 48, 10), p('plant', 36, 3), p('plant', 50, 3), p('plant', 36, 11), p('plant', 50, 11), p('poster', 40, 13), p('poster', 45, 13)),
  // Discoteca
  ...group(29, 0, p('bar', 53, 3, 5), p('stool', 54, 4), p('stool', 56, 4), p('speaker', 58, 4), p('djBooth', 60, 4, 4), p('speaker', 65, 4), p('jukebox', 67, 3), p('plant', 69, 3), p('sofaRed', 67, 7, 3), p('sofaTealUp', 54, 11, 3), p('sofaRedUp', 65, 11, 3), p('plant', 53, 11), p('plant', 69, 11), p('neonPalm', 53, 7), p('neonPalm', 69, 9)),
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
  p('galpon', 2, 54, 9, 6), p('fabrica', 13, 54, 8, 6), p('chimenea', 21, 54, 2, 2), p('grua', 13, 64, 8, 3), p('conteA', 1, 65, 4, 2), p('conteB', 1, 68, 4, 2), p('conteA', 6, 70, 4, 2), p('camion', 6, 65, 4, 2), p('tanque', 19, 70, 3, 3), p('boxes', 11, 60), p('boxes', 12, 60), p('boxes', 12, 71), p('boxes', 13, 71), p('trash', 12, 56), p('banco', 15, 61, 2),
  // Cancha: gradas, banderines y el marcador al medio
  ...group(31, 29, p('goalW', 3, 30, 1, 4), p('goalE', 22, 30, 1, 4), p('score', 12, 24, 3), p('grada', 6, 23, 5, 2), p('grada', 16, 23, 5, 2), ...[[3, 25], [22, 25], [3, 38], [22, 38]].map(([x, y]) => p('flag', x, y)),
    // Merendero, debajo de la cancha
    p('treeA', 1, 41), p('manta', 4, 41, 2), p('grill', 8, 40, 3), p('picnic', 12, 41, 3), p('slide', 17, 40, 3), p('treeB', 23, 42), p('bush', 7, 42), p('treeB', 1, 28), p('treeA', 1, 35)),
  // Plaza, simétrica alrededor de la fuente
  ...group(7, 0, p('fountain', 34, 30, 4, 4), p('banco', 31, 28, 2), p('banco', 39, 28, 2), p('bancoUp', 31, 36, 2), p('bancoUp', 39, 36, 2), p('iceCream', 31, 23, 2, 2), p('kiosk', 39, 23, 3, 2), p('statue', 36, 26), p('fireworks', 36, 40),
    ...[[27, 25], [44, 25], [27, 40], [44, 40]].map(([x, y], i) => p(['treeA', 'treeC', 'treeC', 'treeB'][i], x, y)), ...[[28, 29], [43, 29], [28, 35], [43, 35], [33, 40], [39, 40]].map(([x, y]) => p('farol', x, y)),
    ...[[29, 26], [42, 27], [30, 39], [41, 38]].map(([x, y]) => p('flowers', x, y, 2)), ...[[25, 27], [46, 27], [25, 37], [46, 37]].map(([x, y]) => p('bush', x, y))),
  // Playa
  ...group(10, 29, p('beachBar', 50, 23, 4, 2), p('stool', 50, 25), p('stool', 52, 25), p('surf', 55, 24, 2), p('palm', 48, 24), p('palm', 58, 24), p('palm', 70, 24), p('palm', 69, 33),
    ...[[49, 30], [54, 30], [73, 31], [83, 31]].flatMap(([x, y]) => [p('reposeraA', x, y), p('shade', x + 1, y), p('reposeraB', x + 2, y)]), p('lonaA', 61, 30, 1, 2), p('lonaB', 63, 30, 1, 2), p('lonaB', 78, 30, 1, 2), p('sandcastle', 66, 32), p('voley', 63, 27, 5), p('lifeguard', 70, 29), p('telescope', 60, 32), p('farol', 62, 33), p('buoy', 70, 27)),
  // El puesto de choripán, entre la cancha y la playa; y la caña de Don Anchoa, sobre el agua
  p('choripan', 54, 52, 2, 2), p('cana', 70, 69),
  p('noria', 87, 55, 6, 2), p('palm', 95, 54), p('palm', 101, 56), p('faro', 99, 59, 3, 3), p('sandcastle', 88, 61), p('surf', 97, 53, 2),
  // Veredas: faroles, canteros y lo que se deja en la calle
  ...[5, 20, 33, 64, 81, 100].map((x) => p('farol', x, 15)), ...[3, 20, 33, 52, 65, 84, 101].map((x) => p('farol', x, 22)), ...[3, 16, 38, 52, 65, 81, 101].map((x) => p('farol', x, 43)), ...[4, 15, 38, 52, 65, 86, 100].map((x) => p('farol', x, 51)),
  ...[[23, 31], [31, 28], [23, 61], [31, 62], [55, 29], [63, 29], [55, 37], [63, 37]].map(([x, y]) => p('farol', x, y)),
  p('hydrant', 11, 15), p('parada', 17, 14), p('hydrant', 40, 43), p('trash', 37, 15), p('trash', 93, 15), p('trash', 54, 44), p('mailbox', 22, 15), p('board', 8, 13), p('bikes', 20, 13, 3),
  ...[7, 12, 67, 76, 86, 93, 97].map((x) => p('planter', x, 13)), ...[7, 15, 34, 50, 68, 75, 95].map((x) => p('planter', x, 22)),
];
const wood = (x: number, y: number, facing: 'up' | 'down'): Seat => ({ tile: { x: CITY + x, y }, facing, chair: 'wood' });
export const CITY_SEATS: Seat[] = [
  ...dining.flatMap(([x, y]) => [0, 1].flatMap((i) => [wood(x + i, y - 1, 'down'), wood(x + i, y + 1, 'up')])),
  ...reading.flatMap(([x, y]) => [0, 3].flatMap((i) => [wood(x + i, y - 1, 'down'), wood(x + i, y + 1, 'up')])),
];

/** Personajes del lugar. Solo hablan con quien se les acerca. */
/** Los que venden van en la fila de atrás de su puesto, con el mostrador adelante. */
export interface Npc { id: string; name: string; look: AvatarLook; x: number; y: number; facing: Facing; says: string[] }
const npc = (id: string, name: string, x: number, y: number, facing: Facing, look: number[], ...says: string[]): Npc => at({ id: `npc-${id}`, name, x, y, facing, says, look: { skin: look[0], hair: look[1], style: look[2], outfit: look[3], color: look[4], pants: look[5] ?? 1, extra: look[6] ?? 0 } });
export const NPCS: Npc[] = [
  npc('mozo', 'Tito el mozo', 6, 4, 'down', [1, 0, 8, 4, 6, 1], 'La milanesa sale volando', 'Mesa para cuántos?', 'Hoy el flan es casero', 'La propina es con cariño'),
  npc('libros', 'Norma', 67, 36, 'down', [0, 4, 3, 5, 4, 1, 1], 'Shhh...', 'Ese libro lo devolvías en marzo', 'Los de terror están abajo de todo', 'Si te dormís, no ronques'),
  npc('cine', 'Rulo', 75, 9, 'down', [2, 2, 4, 9, 1, 0, 4], 'Elegí la que quieras', 'La de anoche terminó con aplausos', 'Nada de spoilers, eh', 'El pochoclo, dulce. No se discute'),
  npc('dj', 'DJ Bitácora', 91, 3, 'down', [3, 6, 12, 1, 2, 1, 3], '¡Pedime un tema en la rocola!', '¡Arriba esas manos!', 'Este lo mezclé yo'),
  npc('puerta', 'Mole', 88, 13, 'down', [4, 0, 9, 0, 6, 1, 2], 'Con zapatillas no se entra. Mentira, pasá', '¿Estás en la lista? No hay lista', 'Pórtense bien'),
  npc('helado', 'Chiche', 38, 23, 'down', [1, 3, 0, 3, 5, 6, 4], '¿Dulce de leche o dulce de leche?', 'El cucurucho va doble', 'Con este calor vuelan'),
  npc('kiosco', 'Pocha', 47, 23, 'down', [0, 2, 3, 11, 8, 1, 9], '¿Qué va a llevar, corazón?', 'No tengo cambio, te doy caramelos', 'El diario de hoy ya es de ayer'),
  npc('chori', 'El Tano', 54, 52, 'down', [1, 1, 0, 8, 1, 0, 4], '¡Choris calentitos!', '¿Chimi o criolla?', 'El secreto está en el pan'),
  npc('barra', 'Marea', 61, 52, 'down', [3, 7, 11, 5, 8, 3, 7], '¿Licuado o agua de coco?', 'Hoy hay ola linda', 'Ponete protector'),
  npc('pesca', 'Don Anchoa', 69, 69, 'right', [2, 4, 0, 8, 3, 2, 6], 'Hoy no pica nada', 'El que pesqué ayer era así de grande', 'Silencio, que los asustás'),
  npc('muni', 'Doña Trámite', 41, 11, 'down', [1, 5, 5, 4, 4, 1, 1], 'Saque número, por favor', 'Le falta la fotocopia de la fotocopia', 'Eso es en la otra ventanilla', 'Cerramos en cinco minutos'),
  npc('terminal', 'Quique', 54, 12, 'down', [2, 1, 2, 9, 3, 1, 6], 'El de las ocho sale a las nueve', '¿Ventanilla o pasillo?', 'Suba por la puerta de adelante'),
  npc('barrio', 'Doña Elsa', 18, 41, 'right', [0, 4, 6, 5, 8, 3, 9], 'Los tomates van a salir bárbaros', '¿Vos sos nuevo en el barrio?', 'Pasá a tomar unos mates', 'No me pises la huerta'),
  npc('fabrica', 'Beto', 8, 61, 'down', [2, 2, 1, 8, 0, 2, 6], 'Acá se fabrican píxeles', '¡Ojo con la grúa!', 'Hoy salieron tres camiones', 'Casco siempre, eh'),
  npc('noria', 'Lola', 89, 57, 'down', [3, 3, 7, 3, 7, 0, 7], '¡Suban, suban!', 'Desde arriba se ve toda la ciudad', 'Agarrate el sombrero'),
];

const t = (kind: ThingKind, x: number, y: number, label: string, ...says: string[]): Thing => at({ kind, x, y, label, says });
const FACTS = ['Los pulpos tienen tres corazones', 'La miel no se vence nunca', 'Un día en Venus dura más que su año', 'Las nutrias duermen de la mano', 'El primer mouse era de madera', 'Las vacas tienen mejores amigas'];
const BELL = ['¿Quién es?', 'Riiing... no hay nadie', 'Ya va, ya va', 'No compramos nada, gracias', '¡Rin raje!'];
export const CITY_THINGS: Thing[] = [
  t('ride', 15, 15, 'Volver a la oficina'), t('coffee', 3, 3, 'Pedir un café', '¡Qué rico café!', 'Un cortado, por favor'), t('snack', 12, 3, 'Pedir la comida', '¡Milanesa con papas! 🍟', '¡Bife de chorizo! 🥩', '¡Ñoquis del 29! 🍝', '¡Flan mixto! 🍮'), t('look', 15.5, 3, 'Mirar los peces', 'Ese se llama Nemo', 'Glu glu glu 🐠'),
  ...[67, 71, 75].map((x) => t('look', x + 0.5, 29, 'Leer un libro', ...FACTS)), t('look', 78, 29, 'Girar el globo', '¡Nos vamos a Japón!', '¡Vacaciones en Brasil!'),
  t('snack', 77, 10, 'Comprar pochoclos', '¡Pochoclos! 🍿', 'El balde grande 🍿'), t('film', 75, 10, 'Elegir la película', 'Vengan, que empieza'), ...[69, 74].map((x) => t('film', x, 13, 'Ver la cartelera', '¿Qué dan hoy?')),
  t('bar', 84, 3, 'Pedir un trago', '¡Salud!', 'Con mucho hielo'), t('music', 90.5, 4, 'Elegir la música', '¡Temazo!'), t('music', 96, 3, 'Elegir la música', '¡Temazo!'),
  t('look', 22, 15, 'Mandar una carta', 'Ojalá llegue', 'Le puse estampilla'), ...[47.5, 51.5].map((x) => t('look', x, 11, 'Esperar el colectivo', 'Ya viene, ya viene...', 'Pasó lleno', 'El 60 no viene más')), t('look', 38, 9, 'Hacer un trámite', 'Me falta un papel', 'Saqué el número 487', 'Vuelva mañana', '¡Me lo sellaron!'),
  t('score', 44, 53, 'Poner el marcador en cero', '¡Arranca de nuevo!'), t('look', 42.5, 33, 'Pedir un deseo', 'Pedí un deseo 🪙', 'No lo puedo contar 🪙'), t('look', 42.5, 30, 'Pedir un deseo', 'Pedí un deseo 🪙'),
  t('snack', 47, 24, 'Comprar en el kiosco', '¡Caramelos!', 'Una revista y un alfajor'), t('snack', 39, 24, 'Comprar un helado', '¡Dulce de leche! 🍦', '¡Frutilla y limón! 🍦', 'Se me está derritiendo 🍦'),
  t('fireworks', 43, 40, 'Tirar fuegos artificiales'), t('look', 68.5, 71, 'Pescar', '¡Una bota! 👢', '¡Un pez gigante! 🐟', 'Se me escapó', '¡Un cangrejo! 🦀', 'Pesqué otra vez el mismo 🐟'), t('look', 70, 61, 'Mirar el mar', '¡Vi un delfín! 🐬', 'Pasa un velero'),
  t('snack', 54.5, 53, 'Comprar un choripán', '¡Un chori con chimichurri! 🌭', '¡Con lechuga y tomate! 🌭'), t('bar', 61.5, 53, 'Pedir un licuado', '¡Licuado de frutilla! 🍓', '¡Coco bien frío! 🥥'), t('look', 75, 56, 'Jugar al vóley', '¡Mía, mía!', '¡Remate! 🏐', 'La mandé al mar'),
  ...[76, 88].map((x) => t('look', x, 61, 'Agrandar el castillo', 'Le hice una torre', '¡Que no venga la ola!')), ...[65.5, 97.5].map((x) => t('look', x, 53, 'Agarrar una tabla', '¡A surfear! 🏄', 'Mejor desde la orilla')), t('look', 49, 69, 'Tirarte del tobogán', '¡Wiiiii!', '¡Otra vez!'),
  t('grill', 40, 69, 'Hacer un asado', '¡Un aplauso para el asador!', 'Le falta un toque'), t('look', 43, 26, 'Leer la placa', 'Al primer píxel, con cariño', 'Dice que se llama Don Bit'), t('look', 8, 13, 'Leer el menú', 'Hoy: milanesa con puré', 'Hay flan casero'),
  // Comercios, barrio, fábrica y costa
  t('snack', 85, 34, 'Comprar facturas', '¡Media docena de medialunas! 🥐', 'Con dulce de leche 🍩'), t('look', 90, 34, 'Comprar flores', '¡Un ramo de rosas! 🌹', 'Un cactus, que aguanta 🌵'), t('arcade', 95, 34, 'Jugar una ficha', '¡Nuevo récord!', 'Una más y me voy'), t('look', 100, 34, 'Mirar la vidriera', 'Cuando cobre me lo compro', '¡Está de oferta!'), t('look', 102, 36, 'Sacar plata', 'Saldo: 3 pesos', 'Se tragó la tarjeta'),
  ...HOUSES.map(([x, y]) => t('look', x + 2, y + 3, 'Tocar el timbre', ...BELL)), t('look', 12.5, 34, 'Meter los pies', '¡Está helada! 🥶', 'De acá no me saca nadie'), t('look', 18, 33, 'Mirar la cucha', '¡Guau!', 'Está vacía'), t('look', 20, 41, 'Regar la huerta', '¡Creció un tomate! 🍅', 'Ya asoma la lechuga 🥬'), t('look', 14, 40, 'Hamacarte', '¡Más alto!', '¡Wiiii!'),
  t('look', 6, 59, 'Fichar la entrada', '¡Llegué temprano!', 'Otra vez tarde...'), t('look', 17, 59, 'Mirar las máquinas', '¡Cuántos píxeles por minuto!', 'Prrr, chac, chac'), t('look', 16.5, 66, 'Manejar la grúa', '¡Lo levanté!', 'Uy, se me soltó', 'Un poquito a la izquierda'), t('look', 3, 69, 'Abrir un contenedor', 'Está lleno de patitos de goma 🦆', 'Más cajas adentro de cajas'),
  t('look', 90, 56, 'Subirte a la vuelta al mundo', '¡Se ve toda la ciudad! 🎡', 'No mires para abajo', '¡Otra vuelta!'), t('look', 100, 61, 'Mirar el faro', '¡Barco a la vista! ⛵', 'Se ve hasta el horizonte'),
];

/** Lo que se pisa en la ciudad, antes de poner los muebles. */
export function walkCity(fill: (x: number, y: number, w: number, h: number, v: boolean) => void) {
  fill(CITY + 1, 13, CITY_W - 1, CITY_H - 14, true);
  fill(CITY + BEACH.x, BEACH.shore, CITY_W - BEACH.x, CITY_H - BEACH.shore, false);
  fill(CITY + PIER.x, PIER.y, PIER.w, PIER.h, true);
  fill(CITY + 33, 10, 22, 3, true); // La explanada de la municipalidad y los andenes
  // Los locales del medio de la ciudad: sus paredes, y el jardín de atrás que ellas tapan
  for (const { floor: f, door } of CITY_ROOMS) if (f.y > 13) { fill(f.x - 1, f.y - 3, f.w + 2, f.h + 4, false); fill(f.x, f.y, f.w, f.h, true); fill(door.x, door.y, 2, 1, true); }
  fill(CITY + LOCALS[0], 26, 20, 3, false);
  fill(CITY + TAXI.x, TAXI.y, TAXI.w, 1, false);
  for (const n of NPCS) fill(n.x, n.y, 1, 1, false);
}
