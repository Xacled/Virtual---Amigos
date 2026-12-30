/** Todo lo que se puede poner en una casa. Agregar un mueble acá alcanza para que aparezca en el catálogo; el dibujo se busca por su nombre. */
/** Hacia dónde mira: 0 = adelante a la izquierda (sur), 1 = oeste, 2 = norte, 3 = este. */
export type Turn = 0 | 1 | 2 | 3;
export type Shelf = 'asientos' | 'mesas' | 'dormitorio' | 'cocina' | 'bano' | 'luces' | 'deco' | 'pared' | 'alfombras' | 'local';
export const SHELVES: { id: Shelf; name: string }[] = [
  { id: 'asientos', name: 'Asientos' }, { id: 'mesas', name: 'Mesas' }, { id: 'dormitorio', name: 'Dormitorio' }, { id: 'cocina', name: 'Cocina' }, { id: 'bano', name: 'Baño' }, { id: 'luces', name: 'Luces' }, { id: 'deco', name: 'Decoración' }, { id: 'pared', name: 'Para la pared' }, { id: 'alfombras', name: 'Alfombras' },
];
export interface Piece {
  name: string; price: number; shelf: Shelf;
  /** Lo que ocupa mirando al sur, en tiles. */
  w: number; h: number;
  /** En qué posiciones se puede poner. Los que se ven igual de todos lados tienen una sola. */
  turns: Turn[];
  /** En el piso, debajo de todo, o colgado. */
  on: 'floor' | 'rug' | 'wall';
  sit?: boolean;
  /** Para qué sirve, además de verse bien. */
  use?: { kind: 'coffee' | 'water' | 'snack' | 'bar' | 'home'; label: string };
}
const ALL: Turn[] = [0, 1, 2, 3], TWO: Turn[] = [0, 3], ONE: Turn[] = [0];
const p = (shelf: Shelf, name: string, price: number, w = 1, h = 1, turns = ALL, more: Partial<Piece> = {}): Piece => ({ name, price, shelf, w, h, turns, on: 'floor', ...more });
const seat = { sit: true }, wall = (name: string, price: number, w = 1): Piece => ({ name, price, shelf: 'pared', w, h: 1, turns: TWO, on: 'wall' });

export const RUG_COLORS = { rojo: ['#c4554f', '#f6dcb8'], azul: ['#3f6f9c', '#cfe0f0'], verde: ['#37917a', '#c9efd9'], violeta: ['#6a4a9c', '#d9c8f2'], dorado: ['#d99a34', '#fff0d2'], vino: ['#8f2f38', '#e8c890'], gris: ['#5d5468', '#e8c890'], salvia: ['#6e8f7c', '#f6ecd6'] } as const;
export type RugColor = keyof typeof RUG_COLORS;
export const RUG_SIZES = ['2x2', '3x1', '3x2', '4x1', '4x2', '4x3', '5x2', '6x3'] as const;
export const rugKind = (size: string, color: RugColor) => `alfombra-${size}-${color}`;
const rugs = Object.fromEntries(RUG_SIZES.flatMap((size) => { const [w, h] = size.split('x').map(Number); return Object.keys(RUG_COLORS).map((c) => [rugKind(size, c as RugColor), { name: `Alfombra de ${w} por ${h}`, price: 6 + w * h * 4, shelf: 'alfombras', w, h, turns: w === h ? ONE : TWO, on: 'rug' } satisfies Piece]); }));

export const PIECES: Record<string, Piece> = {
  silla: p('asientos', 'Silla de madera', 15, 1, 1, ALL, seat), sillaOficina: p('asientos', 'Silla de oficina', 35, 1, 1, ALL, seat), stool: p('asientos', 'Banquito', 15, 1, 1, ONE, seat),
  beanbagA: p('asientos', 'Puf violeta', 30, 1, 1, ONE, seat), beanbagB: p('asientos', 'Puf amarillo', 30, 1, 1, ONE, seat),
  bench: p('asientos', 'Sofá azul', 65, 2, 1, ALL, seat), sofaRed: p('asientos', 'Sofá rojo', 90, 3, 1, ALL, seat), sofaTeal: p('asientos', 'Sofá verde', 90, 3, 1, ALL, seat), sofaRosa: p('asientos', 'Sofá rosa', 90, 3, 1, ALL, seat), sofaGris: p('asientos', 'Sofá gris', 90, 3, 1, ALL, seat),
  sillonMiel: p('asientos', 'Sillón amarillo', 50, 1, 1, ALL, seat), sillonMenta: p('asientos', 'Sillón menta', 50, 1, 1, ALL, seat),
  ratona: p('mesas', 'Mesa baja', 35, 2, 1, TWO), mesa: p('mesas', 'Mesa con mantel', 40, 2, 1, TWO), reading: p('mesas', 'Mesa de lectura', 70, 4, 1, TWO),
  mesaRedonda: p('mesas', 'Mesa redonda', 30, 1, 1, ONE), mesaGrande: p('mesas', 'Mesa familiar', 110, 3, 2, TWO), escritorio: p('mesas', 'Escritorio', 95, 2), escritorioGamer: p('mesas', 'Escritorio gamer', 220, 2),
  consola: p('mesas', 'Mesita de entrada', 30, 1, 1, ALL, { use: { kind: 'home', label: 'Opciones de tu casa' } }), trophy: p('mesas', 'Mueble con trofeo', 60, 2), bar: p('mesas', 'Barra de bar', 260, 5, 1, ALL, { use: { kind: 'bar', label: 'Tomar una bebida' } }),
  camaA: p('dormitorio', 'Cama azul', 120, 2, 3), camaB: p('dormitorio', 'Cama roja', 120, 2, 3), camaC: p('dormitorio', 'Cama verde', 120, 2, 3),
  velador: p('dormitorio', 'Mesita de noche', 30), ropero: p('dormitorio', 'Armario', 110, 2), cabinet: p('dormitorio', 'Cajonera', 45),
  camaEstrellas: p('dormitorio', 'Cama de estrellas', 80, 1, 3), camaFlores: p('dormitorio', 'Cama de flores', 80, 1, 3), tocador: p('dormitorio', 'Tocador', 100, 2), perchero: p('dormitorio', 'Perchero', 30, 1, 1, ONE),
  heladera: p('cocina', 'Refrigerador', 110, 1, 1, ALL, { use: { kind: 'water', label: 'Tomar algo fresco' } }), mesada: p('cocina', 'Lavaplatos y cafetera', 100, 2, 1, ALL, { use: { kind: 'coffee', label: 'Tomar un café' } }), horno: p('cocina', 'Horno', 90), isla: p('cocina', 'Isla de cocina', 120, 2), alacena: p('cocina', 'Alacena', 95, 2), lavadora: p('cocina', 'Lavadora', 85), microondas: p('cocina', 'Mueble con microondas', 65),
  water: p('cocina', 'Dispensador de agua', 40, 1, 1, ALL, { use: { kind: 'water', label: 'Tomar agua' } }), popcorn: p('cocina', 'Máquina de palomitas', 90, 1, 1, ALL, { use: { kind: 'snack', label: 'Comer palomitas' } }),
  banera: p('bano', 'Bañera', 130, 2), inodoro: p('bano', 'Inodoro', 45), lavabo: p('bano', 'Lavabo con espejo', 60),
  lamparaLava: p('luces', 'Lámpara de lava', 45, 1, 1, ONE), lamparaPapel: p('luces', 'Lámpara de papel', 40, 1, 1, ONE),
  lamp: p('luces', 'Lámpara de pie', 35, 1, 1, ONE), hogar: p('luces', 'Chimenea', 180, 2),
  plant: p('deco', 'Planta', 20, 1, 1, ONE), planter: p('deco', 'Maceta con flores', 25, 1, 1, ONE), globe: p('deco', 'Globo terráqueo', 35, 1, 1, ONE), boxes: p('deco', 'Cajas', 10), telescope: p('deco', 'Telescopio', 50),
  piano: p('deco', 'Piano', 240, 2), guitarra: p('deco', 'Guitarra', 70), cactus: p('deco', 'Cactus', 25, 1, 1, ONE), palmera: p('deco', 'Palmera de interior', 35, 1, 1, ONE), rascador: p('deco', 'Gato en su rascador', 75, 1, 1, ONE), camaPerro: p('deco', 'Perro en su cama', 75, 1, 1, ONE), oso: p('deco', 'Oso de peluche', 40), globos: p('deco', 'Globos', 12, 1, 1, ONE), pecera: p('deco', 'Pecera redonda', 45, 1, 1, ONE),
  bookshelf: p('deco', 'Librero', 90, 2), aquarium: p('deco', 'Acuario', 120, 2), tele: p('deco', 'Televisor', 150, 2), jukebox: p('deco', 'Rocola', 160), arcade: p('deco', 'Máquina de juegos', 170), speaker: p('deco', 'Parlante', 80), statue: p('deco', 'Estatua', 130),
  cuadroMar: wall('Cuadro del mar', 25), cuadroFlor: wall('Cuadro de flores', 25), cuadroLuna: wall('Cuadro de la luna', 25), cuadroGrande: wall('Cuadro grande', 45, 2), cuadroGato: wall('Cuadro del gato', 25), cuadroMontana: wall('Cuadro de montañas', 45, 2), repisaLibros: wall('Repisa con libros', 45, 2), mapa: wall('Mapa del tesoro', 35, 2), neonCorazon: wall('Corazón de neón', 55), espejo: wall('Espejo', 35), reloj: wall('Reloj', 30), estante: wall('Estante con plantas', 40, 2), banderines: wall('Banderines', 20, 3), luces: wall('Guirnalda de luces', 30, 3),
  // Solo para los locales de la ciudad: no se venden.
  sofaPista: p('local', 'Reservado violeta', 0, 3, 1, ALL, seat), sofaNoche: p('local', 'Reservado azul', 0, 3, 1, ALL, seat), cuboRosa: p('local', 'Cubo de luz rosa', 0, 1, 1, ONE, seat), cuboCeleste: p('local', 'Cubo de luz celeste', 0, 1, 1, ONE, seat), banquetaPista: p('local', 'Banqueta', 0, 1, 1, ONE, seat),
  mesaLuz: p('local', 'Mesa de luz', 0, 2, 1, TWO), mesaVip: p('local', 'Mesa con champán', 0, 2, 1, TWO), barraLuz: p('local', 'Barra iluminada', 0, 5), tuboLuz: p('local', 'Columna de luz', 0, 1, 1, ONE), champanera: p('local', 'Vitrina de champán', 0),
  ...rugs,
};
/** Se puede comprar para una casa. */
export const onSale = (kind: string) => Object.hasOwn(PIECES, kind) && PIECES[kind].shelf !== 'local';
/** Terminaciones de paredes y pisos. Una vez pagadas, quedan para esa casa. */
export interface Finish { id: string; name: string; price: number }
export const WALLS: Finish[] = [
  ['crema', 'Crema', 30], ['celeste', 'Celeste', 30], ['menta', 'Menta', 30], ['rosa', 'Rosa', 30], ['rayas', 'Rayas', 50], ['lunares', 'Lunares', 50], ['ladrillo', 'Ladrillo', 60], ['madera', 'Madera', 60], ['noche', 'Noche estrellada', 70],
].map(([id, name, price]) => ({ id: `pared-${id}`, name, price }) as Finish);
export const GROUNDS: Finish[] = [
  ['claro', 'Madera clara', 30], ['roble', 'Roble', 30], ['nogal', 'Nogal', 30], ['espiga', 'Espiga', 50], ['ajedrez', 'Ajedrez', 50], ['azulejo', 'Azulejo', 50], ['moqueta', 'Moqueta', 50], ['piedra', 'Piedra', 60],
].map(([id, name, price]) => ({ id: `piso-${id}`, name, price }) as Finish);
/** Medidas ya girado. */
export const sizeOf = (kind: string, turn: Turn) => { const { w, h } = PIECES[kind]; return turn % 2 ? { w: h, h: w } : { w, h }; };
/** La posición siguiente al girarlo. */
export const nextTurn = (kind: string, turn: Turn): Turn => { const { turns } = PIECES[kind]; return turns[(turns.indexOf(turn) + 1) % turns.length]; };
