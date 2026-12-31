/** La ropa de cada cama: color de la manta, y a cuántos píxeles de la almohada empieza y termina su doblez blanco. Lo usan el mueble y quien duerme. */
export interface Bedding { c: string; fold: number; white: number; /** Cuánto sobresale la cabecera del colchón. */ board: number; /** Dibujito salteado de la manta. */ dot?: string }
export const BEDDING: Record<string, Bedding> = {
  camaA: { c: '#4f86c8', fold: 5.5, white: 3, board: 7.2 }, camaB: { c: '#c4554f', fold: 5.5, white: 3, board: 7.2 }, camaC: { c: '#4a9a72', fold: 5.5, white: 3, board: 7.2 },
  camaEstrellas: { c: '#3f4f94', fold: 5.5, white: 3, board: 6.2, dot: '#ffe08a' }, camaFlores: { c: '#e79ab4', fold: 5.5, white: 3, board: 6.2, dot: '#fff4f0' },
};
/** Dónde está el medio de la almohada, desde la cabecera, y a qué altura queda el colchón. En píxeles. */
export const PILLOW = 6.3, MATTRESS = 8.2;
