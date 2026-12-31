import type { Seat } from '@la-ofi/core';

/** Cuánto se corre el muñeco desde el centro de su lugar para quedar bien apoyado, en píxeles: `u` a lo largo del mueble, `v` hacia el sur (los que miran a un costado son el espejo), `z` hacia arriba. */
export interface Settle { u: number; v: number; z: number; /** En el piso o recostado: piernas estiradas. */ low?: boolean }
const NONE: Settle = { u: 0, v: 0, z: 0 };
/** En una silla: contra el respaldo y sobre el almohadón. */
const CHAIR: Settle = { u: 0, v: 0, z: 1.6 }, CHAIR_UP: Settle = { u: 0, v: 0.5, z: 1.6 };
const SOFA: Settle = { u: 0, v: 3, z: 2 }, SOFA_UP: Settle = { u: 0, v: -2, z: 4 }, DECK: Settle = { u: 0, v: -1, z: 5.5, low: true }, TOWEL: Settle = { u: 0, v: -11, z: -1, low: true };
const AT: Record<string, Settle> = {
  sofaRed: SOFA, sofaTeal: SOFA, bench: SOFA, sofaRedUp: SOFA_UP, sofaTealUp: SOFA_UP, benchUp: SOFA_UP, cineUp: SOFA_UP, asientoDirector: { u: 0, v: 1, z: 1.4 },
  sofaRosa: SOFA, sofaGris: SOFA, sofaRosaUp: SOFA_UP, sofaGrisUp: SOFA_UP, sillonMiel: SOFA, sillonMenta: SOFA, sillonMielUp: SOFA_UP, sillonMentaUp: SOFA_UP,
  sofaPista: SOFA, sofaNoche: SOFA, sofaPistaUp: SOFA_UP, sofaNocheUp: SOFA_UP, cuboRosa: { u: 0, v: 2.5, z: 5 }, cuboCeleste: { u: 0, v: 2.5, z: 5 }, banquetaPista: { u: 0, v: 1, z: 5 },
  banco: { u: 0, v: 1, z: 3 }, bancoUp: { u: 0, v: -0.5, z: 3 }, picnicA: { u: 0, v: 2, z: 2 }, picnicB: { u: 0, v: -1, z: 2 }, grada: { u: 0, v: 3, z: 3.5 },
  manta: { u: 0, v: -3, z: -1, low: true }, reposeraA: DECK, reposeraB: DECK, lonaA: TOWEL, lonaB: TOWEL,
  beanbagA: { u: 0, v: -1.5, z: 3.5 }, beanbagB: { u: 0, v: -1.5, z: 3.5 }, stool: { u: 0, v: 1, z: 5 },
};
/** Banquetas redondas: de frente, el cuerpo va más atrás que de espaldas para quedar en el medio. */
const ROUND = new Set(['stool', 'banquetaPista']);
/** Donde los de las puntas van más adentro: los que tienen apoyabrazos, y las bancas, para que nadie quede con medio cuerpo afuera. */
const ARMS = new Set(['banco', 'bancoUp', 'picnicA', 'picnicB', 'grada', 'sofaRosa', 'sofaGris', 'sofaRosaUp', 'sofaGrisUp', 'sofaPista', 'sofaNoche', 'sofaPistaUp', 'sofaNocheUp', 'sofaRed', 'sofaTeal', 'bench', 'sofaRedUp', 'sofaTealUp', 'benchUp']);
export function settle({ on, spot, facing }: Seat): Settle {
  if (!on) return facing === 'up' || facing === 'left' ? CHAIR_UP : CHAIR;
  const at = AT[on]; if (!at) return NONE;
  if (ROUND.has(on) && (facing === 'down' || facing === 'right')) return { ...at, v: -1 };
  return ARMS.has(on) && spot ? { ...at, u: 4 - (8 * (spot[0] + 0.5)) / spot[1] } : at;
}
