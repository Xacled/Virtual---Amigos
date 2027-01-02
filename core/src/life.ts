import { CITY, HOUSES } from './city';
import { NPCS, TABLES, venueAt, venueOf } from './locales';
import type { Tile } from './types';
import type { AvatarLook, Order, Profile, Work } from './types';

/** La vida en la ciudad: cuánto se gana, qué se pesca, a dónde se reparte y qué se vende. Las reglas las aplica la sala. */
export const COINS = { start: 250, /** Desde el segundo día. */ daily: 40, /** Tope por trabajo y por día: quien juega más no deja atrás al resto. */ cap: 250, /** Tope de monedas para regalar, y para recibir, por día: si no, alcanzaría con crear personajes. */ gift: 100 } as const;
/** Cosas que entran en la mochila. */
export const BAG = 30;

/** De la ropa y los accesorios, desde acá empieza lo que se compra en La Moda. Lo que se sumó después, y no está en CLOTHES, es para todos. */
export const FREE = { outfit: 12, extra: 11, pants: 35, shoes: 34 } as const;
export interface Cloth { id: string; part: keyof typeof FREE; index: number; name: string; price: number }
const cloth = (part: Cloth['part'], index: number, name: string, price: number): Cloth => ({ id: `${part}-${index}`, part, index: FREE[part] + index, name, price });
/** Los de las tandas siguientes: su número es directamente el del dibujo. */
const later = (part: Cloth['part'], index: number, name: string, price: number): Cloth => ({ id: `${part}-${index}`, part, index, name, price });
/** Lo que vende La Moda. El orden sigue al de los dibujos en web/src/game/art/character.ts. */
export const CLOTHES: Cloth[] = [
  cloth('outfit', 0, 'Poncho', 120), cloth('outfit', 1, 'Chaqueta de cuero', 260), cloth('outfit', 2, 'Esmoquin', 420), cloth('outfit', 3, 'Impermeable amarillo', 160), cloth('outfit', 4, 'Kimono', 320), cloth('outfit', 5, 'Traje espacial', 900),
  cloth('extra', 0, 'Sombrero marrón', 140), cloth('extra', 1, 'Gorro de cumpleaños', 80), cloth('extra', 2, 'Orejas de gato', 200), cloth('extra', 3, 'Aureola', 600), cloth('extra', 4, 'Parche de pirata', 110), cloth('extra', 5, 'Alas', 750), cloth('extra', 6, 'Gorro de chef', 130), cloth('extra', 7, 'Gorro de pescador', 90),
  later('outfit', 23, 'Pijama', 90), later('outfit', 24, 'Delantal', 70), later('outfit', 25, 'Marinero', 150), later('outfit', 26, 'Karateka', 180), later('outfit', 27, 'Traje navideño', 220), later('outfit', 28, 'Pirata', 240), later('outfit', 29, 'Ninja', 300), later('outfit', 30, 'Mariachi', 340), later('outfit', 31, 'Vestido de gala', 380), later('outfit', 32, 'Superhéroe', 500), later('outfit', 33, 'Disfraz de dinosaurio', 650),
  later('extra', 23, 'Sombrero de mago', 190), later('extra', 24, 'Sombrero de copa', 210), later('extra', 25, 'Orejas de conejo', 160), later('extra', 26, 'Sombrero charro', 240), later('extra', 27, 'Gorro navideño', 90), later('extra', 28, 'Sombrero pirata', 200), later('extra', 29, 'Cuernos de diablito', 150), later('extra', 30, 'Casco vikingo', 260), later('extra', 31, 'Corona de flores', 120), later('extra', 32, 'Gorro de rana', 170),
  later('outfit', 45, 'Porrista', 200), later('outfit', 46, 'Bruja', 240), later('outfit', 47, 'Bailarina', 260), later('outfit', 48, 'Vestido flamenco', 320), later('outfit', 49, 'Vestido de noche', 360), later('outfit', 50, 'Vestido de princesa', 420), later('outfit', 51, 'Hada', 460), later('extra', 43, 'Tiara', 220),
  later('outfit', 68, 'Esmoquin blanco', 440), later('outfit', 69, 'Vaquero', 210), later('outfit', 70, 'Caballero', 520), later('outfit', 71, 'Príncipe', 460), later('outfit', 72, 'Bombero', 260), later('outfit', 73, 'Uniforme médico', 130), later('outfit', 74, 'Piloto de carreras', 280), later('outfit', 75, 'Gabardina', 230), later('outfit', 76, 'Abeja', 250), later('outfit', 77, 'Samurái', 560), later('outfit', 78, 'Guayabera', 110),
  later('outfit', 79, 'Sirena', 480), later('outfit', 80, 'Vestido de novia', 620), later('outfit', 81, 'Vestido chino', 300), later('outfit', 82, 'Diosa griega', 390), later('outfit', 83, 'Vestido bordado', 280), later('outfit', 84, 'Vestido gótico', 310), later('outfit', 85, 'Vestido de lentejuelas', 270), later('outfit', 86, 'Vestido de quinceañera', 580), later('outfit', 87, 'Sari', 330),
  later('extra', 47, 'Orejas de oso', 140), later('extra', 48, 'Sombrero vaquero', 170), later('extra', 49, 'Casco de bombero', 180), later('extra', 50, 'Casco de caballero', 280), later('extra', 51, 'Antenas de abeja', 90), later('extra', 52, 'Velo de novia', 240), later('extra', 53, 'Laureles dorados', 260), later('extra', 54, 'Sombrero de detective', 150),
  later('pants', 35, 'Pantalón de cuero', 160), later('pants', 36, 'Falda de tul', 170), later('pants', 37, 'Falda larga floreada', 180), later('pants', 38, 'Pantalón dorado', 260), later('pants', 39, 'Deportivo rojo', 90), later('pants', 40, 'Pantalón a rayas', 110),
  later('shoes', 34, 'Botines dorados', 190), later('shoes', 35, 'Tacones de cristal', 280), later('shoes', 36, 'Botas plateadas', 170), later('shoes', 37, 'Botas de peluche', 150), later('shoes', 38, 'Patines dorados', 240), later('shoes', 39, 'Zapatos de dos colores', 140), later('shoes', 40, 'Pantuflas verdes', 60),
];
/** Lo puede usar: es para todos, o lo compró. */
export const allowed = (part: Cloth['part'], n: number, wardrobe: string[]) => { const c = CLOTHES.find((x) => x.part === part && x.index === n); return !c || wardrobe.includes(c.id); };
/** Saca lo que se vende y esta persona no compró. */
export function wearable(look: AvatarLook, wardrobe: string[]): AvatarLook {
  const has = (part: Cloth['part'], n = 0) => allowed(part, n, wardrobe);
  const out = { ...look, outfit: has('outfit', look.outfit) ? look.outfit : 0 };
  for (const part of ['extra', 'pants', 'shoes'] as const) if (look[part] !== undefined && !has(part, look[part])) out[part] = 0;
  return out;
}

/** Lo que puede salir del agua. weight = qué tan seguido. */
export interface Catch { id: string; icon: string; name: string; /** Con su artículo, para los avisos. */ a: string; price: number; weight: number }
export const CATCHES: Catch[] = [
  { id: 'bota', icon: '👢', name: 'Bota vieja', a: 'una bota vieja', price: 1, weight: 14 }, { id: 'mojarrita', icon: '🐟', name: 'Sardina', a: 'una sardina', price: 3, weight: 30 },
  { id: 'pejerrey', icon: '🐠', name: 'Trucha', a: 'una trucha', price: 5, weight: 22 }, { id: 'cangrejo', icon: '🦀', name: 'Cangrejo', a: 'un cangrejo', price: 6, weight: 14 },
  { id: 'corvina', icon: '🐡', name: 'Corvina', a: 'una corvina', price: 10, weight: 12 }, { id: 'pulpo', icon: '🐙', name: 'Pulpo', a: 'un pulpo', price: 18, weight: 6 }, { id: 'dorado', icon: '🏆', name: 'Dorado gigante', a: 'un dorado gigante', price: 60, weight: 2 },
];
export function pickCatch(k: number): Catch { let left = k * CATCHES.reduce((n, c) => n + c.weight, 0); return CATCHES.find((c) => (left -= c.weight) < 0) ?? CATCHES[0]; }
/** Cuánto tarda en picar y cuánto hay para tirar, en ms. */
export const FISHING = { min: 4000, max: 11_000, window: 2400 } as const;

/** De a cuántas monedas se regala. */
export const GIFTS = [5, 10, 25, 50];

/** Lo que se compra en los puestos y se usa en el momento. En la oficina todo sigue gratis. */
export interface Treat { id: string; icon: string; name: string; /** Con su artículo, para los globos. */ a: string; price: number; /** Se come o se toma; si no, solo se lleva en la mano. */ eat: boolean }
const eat = (id: string, icon: string, name: string, a: string, price: number): Treat => ({ id, icon, name, a, price, eat: true }), hold = (...x: Parameters<typeof eat>): Treat => ({ ...eat(...x), eat: false });
export const TREATS: Treat[] = [
  eat('cafe', '☕', 'Café', 'un café', 4), eat('mila', '🍟', 'Milanesa con papas', 'una milanesa con papas', 14), eat('bife', '🥩', 'Filete a la parrilla', 'un filete a la parrilla', 18), eat('noquis', '🍝', 'Ñoquis', 'unos ñoquis', 12), eat('muzza', '🍕', 'Porción de pizza', 'una porción de pizza', 9), eat('flan', '🍮', 'Flan con crema', 'un flan con crema', 8),
  eat('pochoclos', '🍿', 'Palomitas', 'unas palomitas', 8), eat('trago', '🍹', 'Cóctel con sombrilla', 'una bebida', 10), eat('cerveza', '🍺', 'Cerveza', 'una cerveza', 7), eat('vino', '🍷', 'Copa de vino', 'una copa de vino', 9), eat('martini', '🍸', 'Martini', 'un martini', 12), eat('whisky', '🥃', 'Whisky con hielo', 'un whisky', 14), eat('champan', '🥂', 'Copa de champaña', 'una copa de champaña', 20),
  eat('gaseosa', '🥤', 'Refresco', 'un refresco', 5), eat('agua', '💧', 'Agua fresca', 'un agua', 3),
  eat('caramelos', '🍬', 'Caramelos', 'unos caramelos', 3), eat('alfajor', '🍫', 'Chocolate', 'un chocolate', 5), eat('helado', '🍦', 'Helado de caramelo', 'un helado', 7), eat('granizado', '🍧', 'Helado de fresa', 'un helado de fresa', 7),
  eat('chori', '🌭', 'Hot dog', 'un hot dog', 10), eat('licuado', '🍓', 'Licuado de fresa', 'un licuado', 8), eat('coco', '🥥', 'Agua de coco', 'un coco', 9), eat('medialuna', '🥐', 'Croissant', 'un croissant', 4), eat('dona', '🍩', 'Dona glaseada', 'una dona', 6),
  eat('manzana', '🍎', 'Manzana', 'una manzana', 3), eat('jugo', '🧃', 'Jugo de naranja', 'un jugo', 5), eat('sandwich', '🥪', 'Sándwich', 'un sándwich', 9), eat('ramen', '🍜', 'Ramen', 'un ramen', 13), eat('sushi', '🍣', 'Sushi', 'un plato de sushi', 15), eat('te', '🍵', 'Té verde', 'un té verde', 4),
  eat('burger', '🍔', 'Hamburguesa', 'una hamburguesa', 12), eat('papas', '🍟', 'Papas fritas', 'unas papas fritas', 7), eat('paleta', '🍭', 'Paleta dulce', 'una paleta', 4),
  hold('globo', '🎈', 'Globo', 'un globo', 6), hold('cometa', '🪁', 'Cometa', 'una cometa', 18), hold('peluche', '🧸', 'Peluche', 'un peluche', 30),
  hold('rosa', '🌹', 'Rosa', 'una rosa', 10), hold('cactus', '🌵', 'Cactus', 'un cactus', 15), hold('ramo', '💐', 'Ramo de flores', 'un ramo de flores', 25), hold('ficha', '🎮', 'Ficha', 'una ficha', 5),
];
export const STALLS: Record<string, { name: string; items: string[] }> = {
  cafe: { name: 'Cafetería El Buen Sabor', items: ['cafe', 'medialuna'] }, resto: { name: 'Restaurante El Buen Sabor', items: ['mila', 'bife', 'muzza', 'noquis', 'flan', 'gaseosa'] }, cine: { name: 'Palomitas', items: ['pochoclos', 'gaseosa'] }, disco: { name: 'Barra de la disco', items: ['trago', 'cerveza', 'vino', 'martini', 'whisky', 'champan', 'gaseosa', 'agua'] },
  kiosco: { name: 'Kiosco de Pocha', items: ['caramelos', 'alfajor', 'gaseosa'] }, helado: { name: 'Helados Chiche', items: ['helado', 'granizado'] }, chori: { name: 'Hot dogs de Toni', items: ['chori', 'gaseosa'] }, playa: { name: 'Bar de Marea', items: ['licuado', 'coco', 'agua'] },
  pan: { name: 'Panadería', items: ['medialuna', 'dona'] }, flores: { name: 'Flores', items: ['rosa', 'cactus', 'ramo'] }, juegos: { name: 'Juegos', items: ['ficha'] },
  // Ciudad nueva
  mercado: { name: 'Mercado de Iris', items: ['manzana', 'jugo', 'sandwich', 'agua'] }, ramen: { name: 'Ramen Kenji', items: ['ramen', 'sushi', 'te'] }, regalos: { name: 'Regalos Violeta', items: ['globo', 'cometa', 'peluche'] }, burger: { name: 'Burger Bruno', items: ['burger', 'papas', 'gaseosa'] }, paletas: { name: 'Helados Nina', items: ['paleta', 'helado', 'granizado'] },
};
/** Lo que se sirve gratis de una máquina o un mueble. */
export const FREEBIES = ['cafe', 'agua', 'alfajor', 'pochoclos', 'trago', 'pastel'];
export const freebie = (kind: string, label: string) => (kind === 'coffee' ? 'cafe' : kind === 'water' ? 'agua' : /palomitas/.test(label) ? 'pochoclos' : /pastel/.test(label) ? 'pastel' : kind === 'bar' ? 'trago' : 'alfajor');
/** Cuánto dura en la mano, en ms, y hasta dónde se puede invitar, en baldosas. */
export const TREAT_MS = 45_000, INVITE = 6;

/** A quién se le puede llevar un pedido. */
export interface Drop { name: string; where: string; x: number; y: number; /** Está adentro de un local: por dónde se entra. */ door?: Tile; /** Una mesa del restaurante, para los meseros. */ table?: boolean }
const FAMILIES = ['los Pereyra', 'los Gómez', 'la familia Bit', 'los Acosta', 'los Ledesma', 'los Quiroga'];
const TO: Record<string, string> = { 'npc-muni': 'Municipalidad', 'npc-terminal': 'Terminal de Autobuses', 'npc-cine': 'Cine Pixel', 'npc-puerta': 'Discoteca Bit', 'npc-libros': 'Biblioteca', 'npc-fabrica': 'Zona Industrial', 'npc-noria': 'Playa', 'npc-helado': 'Plaza Central', 'npc-kiosco': 'Plaza Central', 'npc-barrio': 'Barrio Los Pinos', 'npc-mozo': 'El Buen Sabor' };
export const DROPS: Drop[] = [
  ...HOUSES.map((c, i) => ({ name: FAMILIES[i], where: 'Barrio Los Pinos', x: CITY + c.x + 2, y: c.y + c.h - 1 })),
  ...NPCS.filter((n) => TO[n.id]).map((n) => ({ name: n.name, where: TO[n.id], x: n.x, y: n.y, ...(venueAt(n.x) && { door: venueAt(n.x)!.out }) })),
  ...TABLES.map((t, i) => ({ name: `la mesa ${i + 1}`, where: 'El Buen Sabor', x: t.x, y: t.y, door: venueOf('resto').out, table: true })),
];
export const TANO = NPCS.find((n) => n.id === 'npc-chori')!, ANCHOA = NPCS.find((n) => n.id === 'npc-pesca')!, TITO = NPCS.find((n) => n.id === 'npc-mozo')!;
const MEALS = ['Un hot dog', 'Dos hot dogs', 'Un hot dog completo', 'Un sándwich de cerdo', 'Una docena de empanadas'];
/** Arma un pedido. a y b son azar entre 0 y 1; date, la hora real. */
export function makeOrder(a: number, b: number, date: number, last?: number): Order {
  const options = DROPS.map((_, i) => i).filter((i) => i !== last && !DROPS[i].table), to = options[Math.floor(a * options.length)], d = DROPS[to];
  const at = d.door ?? d, far = Math.abs(at.x - TANO.x) + Math.abs(at.y - TANO.y) + (d.door ? 12 : 0), pay = Math.round(8 + far * 0.22);
  return { to, what: MEALS[Math.floor(b * MEALS.length)], pay, tip: Math.round(pay * 0.4), until: date + Math.round((far / 6.8) * 1.6 + 9) * 1000 };
}

/** Cuántos platos entran en la bandeja, y lo que paga cada mesa. */
const TRAY = 3, PLATE = { pay: 4, tip: 2 };
/** Hasta cuándo hay propina en la próxima mesa. */
const tableBy = (from: Tile, to: number, date: number) => date + Math.round(((Math.abs(DROPS[to].x - from.x) + Math.abs(DROPS[to].y - from.y)) / 5.2) * 1.6 + 7) * 1000;
/** Carga la bandeja: tres platos, cada uno para una mesa distinta. */
export function makeTray(random: () => number, date: number): Order {
  const left = DROPS.flatMap((d, i) => (d.table ? [i] : [])), dishes = STALLS.resto.items.map((id) => TREATS.find((t) => t.id === id)!.name), pick = <T>(a: T[]) => Math.min(a.length - 1, Math.floor(random() * a.length));
  const [first, ...rest] = Array.from({ length: TRAY }, () => ({ to: left.splice(pick(left), 1)[0], what: dishes[pick(dishes)] }));
  return { ...first, ...PLATE, until: tableBy(TITO, first.to, date), rest };
}
/** Lo que sigue en la bandeja después de servir una mesa. */
export function nextPlate(o: Order, date: number): Order | null { const [next, ...rest] = o.rest ?? []; return next ? { ...o, ...next, rest, until: tableBy(DROPS[o.to], next.to, date) } : null; }

/** El día según el reloj de quien tiene prendido el juego. */
export const dayOf = (date: number) => { const d = new Date(date); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const noWork = (): Work => ({ order: 0, serve: 0, fish: 0, office: 0 });
export const newProfile = (name: string, look: AvatarLook): Profile => ({ name, look, coins: COINS.start, items: {}, wardrobe: [], day: '', earned: noWork(), done: noWork(), seen: 0 });
export const bagSize = (p: Profile) => Object.values(p.items).reduce((n, k) => n + k, 0);
