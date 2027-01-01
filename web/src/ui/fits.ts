import type { Item } from '../game/art/character';

/** Lo que se muestra solo en Femenino o solo en Masculino, por número de dibujo. Lo que no está acá es para todos. */
const ONLY: Record<'male' | 'female', Partial<Record<Item, number[]>>> = {
  male: { outfit: [14, 30, 53, 55, 57, 58, 68, 71, 78], pants: [27, 28, 29, 30], shoes: [27, 33, 39], extra: [6, 38, 45, 54] },
  female: { outfit: [5, 31, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 59, 60, 61, 62, 63, 64, 65, 66, 67, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89], pants: [18, 19, 20, 21, 22, 23, 24, 31, 32, 33, 34, 36, 37, 41, 42], shoes: [22, 23, 24, 25, 26, 29, 30, 31, 35, 41, 42], extra: [7, 31, 35, 39, 40, 41, 42, 43, 46, 52, 55], more: [16, 18, 19, 21] },
};
/** Si va con el género elegido: 0 masculino, 1 femenino, 2 personalizado (todo). */
export const fits = (part: string, i: number, gender = 2) => gender === 2 || !ONLY[gender ? 'male' : 'female'][part as Item]?.includes(i);
