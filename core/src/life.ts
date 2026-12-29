import { CITY, HOUSES, NPCS } from './city';
import type { AvatarLook, Order, Profile } from './types';

/** La vida en la ciudad: cuánto se gana, qué se pesca, a dónde se reparte y qué se vende. Las reglas las aplica la sala. */
export const COINS = { start: 50, daily: 40, /** Tope por trabajo y por día: quien juega más no deja atrás al resto. */ cap: 250 } as const;
/** Cosas que entran en la mochila. */
export const BAG = 30;

/** De la ropa y los accesorios, desde acá empieza lo que se compra en La Moda. Lo que se sumó después, y no está en CLOTHES, es para todos. */
export const FREE = { outfit: 12, extra: 11 } as const;
export interface Cloth { id: string; part: 'outfit' | 'extra'; index: number; name: string; price: number }
const cloth = (part: Cloth['part'], index: number, name: string, price: number): Cloth => ({ id: `${part}-${index}`, part, index: FREE[part] + index, name, price });
/** Lo que vende La Moda. El orden sigue al de los dibujos en web/src/game/art/character.ts. */
export const CLOTHES: Cloth[] = [
  cloth('outfit', 0, 'Poncho', 120), cloth('outfit', 1, 'Campera de cuero', 260), cloth('outfit', 2, 'Esmoquin', 420), cloth('outfit', 3, 'Piloto amarillo', 160), cloth('outfit', 4, 'Kimono', 320), cloth('outfit', 5, 'Traje espacial', 900),
  cloth('extra', 0, 'Sombrero de gaucho', 140), cloth('extra', 1, 'Gorro de cumpleaños', 80), cloth('extra', 2, 'Orejas de gato', 200), cloth('extra', 3, 'Aureola', 600), cloth('extra', 4, 'Parche de pirata', 110), cloth('extra', 5, 'Alas', 750), cloth('extra', 6, 'Gorro de chef', 130), cloth('extra', 7, 'Gorro de pescador', 90),
];
/** Lo puede usar: es para todos, o lo compró. */
export const allowed = (part: Cloth['part'], n: number, wardrobe: string[]) => { const c = CLOTHES.find((x) => x.part === part && x.index === n); return !c || wardrobe.includes(c.id); };
/** Saca lo que se vende y esta persona no compró. */
export function wearable(look: AvatarLook, wardrobe: string[]): AvatarLook {
  const has = (part: Cloth['part'], n = 0) => allowed(part, n, wardrobe);
  return { ...look, outfit: has('outfit', look.outfit) ? look.outfit : 0, ...(look.extra !== undefined && { extra: has('extra', look.extra) ? look.extra : 0 }) };
}

/** Lo que puede salir del agua. weight = qué tan seguido. */
export interface Catch { id: string; icon: string; name: string; /** Con su artículo, para los avisos. */ a: string; price: number; weight: number }
export const CATCHES: Catch[] = [
  { id: 'bota', icon: '👢', name: 'Bota vieja', a: 'una bota vieja', price: 1, weight: 14 }, { id: 'mojarrita', icon: '🐟', name: 'Mojarrita', a: 'una mojarrita', price: 3, weight: 30 },
  { id: 'pejerrey', icon: '🐠', name: 'Pejerrey', a: 'un pejerrey', price: 5, weight: 22 }, { id: 'cangrejo', icon: '🦀', name: 'Cangrejo', a: 'un cangrejo', price: 6, weight: 14 },
  { id: 'corvina', icon: '🐡', name: 'Corvina', a: 'una corvina', price: 10, weight: 12 }, { id: 'pulpo', icon: '🐙', name: 'Pulpo', a: 'un pulpo', price: 18, weight: 6 }, { id: 'dorado', icon: '🏆', name: 'Dorado gigante', a: 'un dorado gigante', price: 60, weight: 2 },
];
export function pickCatch(k: number): Catch { let left = k * CATCHES.reduce((n, c) => n + c.weight, 0); return CATCHES.find((c) => (left -= c.weight) < 0) ?? CATCHES[0]; }
/** Cuánto tarda en picar y cuánto hay para tirar, en ms. */
export const FISHING = { min: 4000, max: 11_000, window: 2400 } as const;

/** Lo que se compra en los puestos y se usa en el momento. En la oficina todo sigue gratis. */
export interface Treat { id: string; icon: string; name: string; /** Con su artículo, para los globos. */ a: string; price: number; /** Se come o se toma; si no, solo se lleva en la mano. */ eat: boolean }
const eat = (id: string, icon: string, name: string, a: string, price: number): Treat => ({ id, icon, name, a, price, eat: true }), hold = (...x: Parameters<typeof eat>): Treat => ({ ...eat(...x), eat: false });
export const TREATS: Treat[] = [
  eat('cafe', '☕', 'Café', 'un café', 4), eat('mila', '🍟', 'Milanesa con papas', 'una milanesa con papas', 14), eat('bife', '🥩', 'Bife de chorizo', 'un bife de chorizo', 18), eat('noquis', '🍝', 'Ñoquis', 'unos ñoquis', 12), eat('muzza', '🍕', 'Porción de muzzarella', 'una porción de muzza', 9), eat('flan', '🍮', 'Flan mixto', 'un flan mixto', 8),
  eat('pochoclos', '🍿', 'Pochoclos', 'unos pochoclos', 8), eat('gaseosa', '🥤', 'Gaseosa', 'una gaseosa', 5), eat('trago', '🍹', 'Trago con sombrillita', 'un trago', 10), eat('agua', '💧', 'Agua fresca', 'un agua', 3),
  eat('caramelos', '🍬', 'Caramelos', 'unos caramelos', 3), eat('alfajor', '🍫', 'Alfajor triple', 'un alfajor', 5), eat('helado', '🍦', 'Helado de dulce de leche', 'un helado', 7), eat('granizado', '🍧', 'Helado de frutilla', 'un helado de frutilla', 7),
  eat('chori', '🌭', 'Choripán', 'un choripán', 10), eat('licuado', '🍓', 'Licuado de frutilla', 'un licuado', 8), eat('coco', '🥥', 'Agua de coco', 'un coco', 9), eat('medialuna', '🥐', 'Medialuna', 'una medialuna', 4), eat('dona', '🍩', 'Dona glaseada', 'una dona', 6),
  hold('rosa', '🌹', 'Rosa', 'una rosa', 10), hold('cactus', '🌵', 'Cactus', 'un cactus', 15), hold('ramo', '💐', 'Ramo de flores', 'un ramo de flores', 25), hold('ficha', '🎮', 'Ficha', 'una ficha', 5),
];
export const STALLS: Record<string, { name: string; items: string[] }> = {
  cafe: { name: 'Cafetería del Bife', items: ['cafe', 'medialuna'] }, resto: { name: 'Bodegón El Buen Bife', items: ['mila', 'bife', 'muzza', 'noquis', 'flan', 'gaseosa'] }, cine: { name: 'Pochoclería', items: ['pochoclos', 'gaseosa'] }, disco: { name: 'Barra de la disco', items: ['trago', 'gaseosa', 'agua'] },
  kiosco: { name: 'Kiosco de Pocha', items: ['caramelos', 'alfajor', 'gaseosa'] }, helado: { name: 'Helados Chiche', items: ['helado', 'granizado'] }, chori: { name: 'Choripanes del Tano', items: ['chori', 'gaseosa'] }, playa: { name: 'Bar de Marea', items: ['licuado', 'coco', 'agua'] },
  pan: { name: 'Panadería', items: ['medialuna', 'dona'] }, flores: { name: 'Flores', items: ['rosa', 'cactus', 'ramo'] }, juegos: { name: 'Jueguitos', items: ['ficha'] },
};
/** Cuánto dura en la mano, en ms, y hasta dónde se puede invitar, en baldosas. */
export const TREAT_MS = 45_000, INVITE = 6;

/** A quién se le puede llevar un pedido. */
export interface Drop { name: string; where: string; x: number; y: number }
const FAMILIES = ['los Pereyra', 'los Gómez', 'la familia Bit', 'los Acosta', 'los Ledesma', 'los Quiroga'];
const TO: Record<string, string> = { 'npc-muni': 'Municipalidad', 'npc-terminal': 'Terminal de Colectivos', 'npc-cine': 'Cine Pixel', 'npc-puerta': 'Discoteca Bit', 'npc-libros': 'Biblioteca', 'npc-fabrica': 'Zona Industrial', 'npc-noria': 'Playa', 'npc-helado': 'Plaza Central', 'npc-kiosco': 'Plaza Central', 'npc-barrio': 'Barrio Los Ceibos', 'npc-mozo': 'El Buen Bife' };
export const DROPS: Drop[] = [
  ...HOUSES.map(([x, y], i) => ({ name: FAMILIES[i], where: 'Barrio Los Ceibos', x: CITY + x + 2, y: y + 3 })),
  ...NPCS.filter((n) => TO[n.id]).map((n) => ({ name: n.name, where: TO[n.id], x: n.x, y: n.y })),
];
export const TANO = NPCS.find((n) => n.id === 'npc-chori')!, ANCHOA = NPCS.find((n) => n.id === 'npc-pesca')!;
const MEALS = ['Un choripán', 'Dos choripanes', 'Un chori completo', 'Un sánguche de bondiola', 'Una docena de empanadas'];
/** Arma un pedido. a y b son azar entre 0 y 1; date, la hora real. */
export function makeOrder(a: number, b: number, date: number, last?: number): Order {
  const options = DROPS.map((_, i) => i).filter((i) => i !== last), to = options[Math.floor(a * options.length)], d = DROPS[to];
  const far = Math.abs(d.x - TANO.x) + Math.abs(d.y - TANO.y), pay = Math.round(8 + far * 0.22);
  return { to, what: MEALS[Math.floor(b * MEALS.length)], pay, tip: Math.round(pay * 0.4), until: date + Math.round((far / 6.8) * 1.6 + 9) * 1000 };
}

/** El día según el reloj de quien tiene prendido el juego. */
export const dayOf = (date: number) => { const d = new Date(date); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const newProfile = (name: string, look: AvatarLook): Profile => ({ name, look, coins: COINS.start, items: {}, wardrobe: [], day: '', earned: { order: 0, fish: 0 }, done: { order: 0, fish: 0 }, seen: 0 });
export const bagSize = (p: Profile) => Object.values(p.items).reduce((n, k) => n + k, 0);
