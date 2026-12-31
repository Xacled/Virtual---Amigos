import type { Item } from '../game/art/character';

/** Lo que se muestra solo en Femenino o solo en Masculino, por número de dibujo. Lo que no está acá es para todos. */
const ONLY: Record<'male' | 'female', Partial<Record<Item, number[]>>> = {
  male: { outfit: [14, 30], extra: [6, 38] },
  female: { outfit: [5, 31, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52], pants: [18, 19, 20, 21, 22, 23, 24], shoes: [22, 23, 24, 25, 26], extra: [7, 31, 35, 39, 40, 41, 42, 43], more: [16, 18, 19] },
};
/** Si va con el género elegido: 0 masculino, 1 femenino, 2 personalizado (todo). */
export const fits = (part: string, i: number, gender = 2) => gender === 2 || !ONLY[gender ? 'male' : 'female'][part as Item]?.includes(i);
