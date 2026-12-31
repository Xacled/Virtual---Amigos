/** La ropa de cada cama: color de la manta, y a cuántos píxeles de la almohada empieza y termina su doblez blanco. Lo usan el mueble y quien duerme. */
export interface Bedding { c: string; fold: number; white: number; /** Cuánto sobresale la cabecera del colchón. */ board: number; /** Dibujito salteado de la manta. */ dot?: string }
export const BEDDING: Record<string, Bedding> = {
  camaA: { c: '#4f86c8', fold: 7.4, white: 4, board: 9.4 }, camaB: { c: '#c4554f', fold: 7.4, white: 4, board: 9.4 }, camaC: { c: '#4a9a72', fold: 7.4, white: 4, board: 9.4 },
  camaEstrellas: { c: '#3f4f94', fold: 6.2, white: 3.4, board: 7.4, dot: '#ffe08a' }, camaFlores: { c: '#e79ab4', fold: 6.2, white: 3.4, board: 7.4, dot: '#fff4f0' },
};
/** Dónde está el medio de la almohada, desde la cabecera, y a qué altura queda el colchón. En píxeles. */
export const PILLOW = 7.6, MATTRESS = 10;
