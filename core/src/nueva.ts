import type { Npc } from './city';
import type { Prop, Thing } from './office';
import type { Facing, Tile } from './types';

/**
 * Ciudad nueva, de prueba: hecha con los modelos de Kenney (ver `web/src/game/art/kenney.ts`).
 * Va en la misma grilla que todo lo demás, corrida NEW tiles. Acá está escrita en tiles propios.
 */
export const NEW = 800, NEW_W = 64, NEW_H = 50;
const p = (kind: string, x: number, y: number, w = 1, h = 1): Prop => ({ kind, x: x + NEW, y, w, h, solid: true });
const many = (kind: string, spots: [number, number][], w = 1, h = 1) => spots.map(([x, y]) => p(kind, x, y, w, h));

/** Dos avenidas y una calle que las cruza. */
export const NEW_ROAD = 5, NEW_AVENUES = [14, 36], NEW_STREET = 29;
export const onNewRoad = (x: number, y: number) => NEW_AVENUES.some((a) => y >= a && y < a + NEW_ROAD) || (x >= NEW_STREET && x < NEW_STREET + NEW_ROAD);
export const NEW_ZEBRAS = [...NEW_AVENUES.flatMap((y) => [5, 26, 35, 55].map((x) => ({ x, y, w: 2, h: NEW_ROAD, down: true }))), ...[11, 20, 33, 42].map((y) => ({ x: NEW_STREET, y, w: NEW_ROAD, h: 2, down: false }))];
export const newRoadCost = (x: number, y: number) => { x += 0.5 - NEW; y += 0.5; return onNewRoad(x, y) && !NEW_ZEBRAS.some((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) ? 1.5 : 0; };
/** Manzanas: casas, parque con su laguna, y estacionamiento. */
export const NEW_HOMES = { x: 1, y: 21, w: 26, h: 13 }, NEW_PARK = { x: 36, y: 21, w: 27, h: 13 }, NEW_CARS = { x: 2, y: 43, w: 23, h: 5 }, NEW_POND = { x: 52, y: 27, rx: 5.4, ry: 3.3 }, NEW_RING = { x: 41.5, y: 27.5, r: 2.8 };
export const inPond = (x: number, y: number, more = 0) => ((x - NEW_POND.x) / (NEW_POND.rx + more)) ** 2 + ((y - NEW_POND.y) / (NEW_POND.ry + more)) ** 2 < 1;

/** Torres del fondo: solo se ven, están afuera de la grilla. */
export const NEW_BACK: Prop[] = [p('kTorrea', 1, -3, 5, 5), p('kTorrec', 8, -5, 5, 5), p('kTorred', 15, -7, 5, 5), p('kTorree', 22, -4, 5, 5), p('kTorreb', 36, -5, 5, 5), p('kTorrec', 43, -7, 5, 5), p('kTorrea', 49, -5, 5, 5), p('kTorred', 57, -7, 5, 5)];
export const NEW_PROPS: Prop[] = [
  // Centro
  p('kLocalk', 1, 7, 10, 5), p('kLocalg', 12, 7, 5, 5), p('kLocali', 18, 6, 6, 6), p('kLocalj', 36, 6, 10, 6), p('kLocalf', 47, 7, 4, 5), p('kLocaln', 52, 4, 11, 8),
  // Parada del autobús, y los faroles de las veredas
  p('busStop', 38, 12, 4), ...many('farol', [[3, 13], [11, 13], [18, 13], [27, 13], [34, 13], [45, 13], [54, 13], [61, 13], [3, 19], [14, 19], [34, 19], [48, 19], [61, 19], [8, 35], [20, 35], [27, 35], [41, 35], [52, 35], [61, 35], [3, 41], [14, 41], [34, 41], [48, 41], [61, 41]]),
  ...many('planter', [[8, 12], [24, 13], [48, 13], [57, 13], [10, 19], [41, 19], [57, 41]]), p('trash', 37, 12), p('mailbox', 25, 19), p('hydrant', 16, 41), p('k_cono', 24, 41), p('k_cono', 26, 41), p('k_valla', 25, 41),
  // Casas
  p('kCasaa', 2, 22, 5, 4), p('kCasab', 9, 22, 7, 4), p('kCasae', 19, 22, 5, 4), p('kCasah', 2, 30, 5, 4), p('kCasas', 8, 30, 5, 4), p('kCasat', 14, 29, 5, 5), p('kCasao', 21, 30, 5, 4),
  ...many('treeA', [[17, 22], [1, 28]]), ...many('treeE', [[25, 24], [7, 31]]), ...many('k_pinoB', [[7, 23], [25, 28]]), ...many('bush', [[13, 29], [20, 32], [1, 25]]), ...many('flowers', [[10, 26], [21, 26]], 2), p('banco', 17, 26, 2),
  // Parque
  p('iceCream', 38, 25, 2, 2), p('k_carpa', 37, 22, 3, 2), p('k_piedras', 42, 22, 2, 2), p('k_troncos', 45, 22, 2, 2), p('k_statue_obelisk', 41, 27), p('k_canoa', 50, 26, 1, 3), ...many('k_nenufar', [[48, 27], [54, 25], [55, 27], [53, 29]]), p('k_roca', 59, 23, 2, 2), p('k_hongos', 47, 24), p('k_statue_head', 61, 27),
  ...many('k_pinoA', [[36, 21], [49, 21], [55, 21], [62, 22], [62, 31]]), ...many('k_pinoB', [[52, 21], [58, 21], [46, 32]]), ...many('k_cipres', [[36, 25], [36, 28], [36, 31]]), ...many('treeC', [[58, 32]]),
  p('banco', 40, 24, 2), p('bancoUp', 38, 31, 2), p('bancoUp', 42, 31, 2), p('picnic', 53, 32, 3), ...many('flowers', [[45, 30], [48, 23], [59, 29]], 2), ...many('farol', [[45, 26], [58, 26]]),
  // Estacionamiento y jardín de abajo
  ...['kAuto_rojo-0', 'kAuto_azul-2', 'kAuto_reparto-0', 'kAuto_violeta-2', 'kAuto_verde-0'].map((k, i) => p(k, 3 + i * 4 + (i > 2 ? 2 : 0), 44, 2, 3)),
  ...many('k_cipres', [[36, 47], [40, 47], [44, 47], [48, 47], [52, 47], [56, 47], [60, 47]]), p('k_statue_ring', 47, 44), p('banco', 42, 44, 2), p('banco', 51, 44, 2), ...many('flowers', [[38, 45], [44, 45], [49, 45], [55, 45]], 2), ...many('treeB', [[26, 44], [1, 47]]),
];
/** Adónde deja y de dónde sale el autobús, en cada ciudad. */
export const NEW_GATE: Tile = { x: NEW + 43, y: 12 };
const stall = (id: string, x: number, y: number, label: string): Thing => ({ kind: 'stall', stall: id, x: x + NEW, y, label });
export const NEW_THINGS: Thing[] = [
  { kind: 'trip', ...NEW_GATE, label: 'Volver a la ciudad' },
  stall('mercado', 6, 12, 'Comprar en el mercado'), stall('ramen', 14, 12, 'Pedir la comida'), stall('regalos', 21, 12, 'Comprar un regalo'), stall('burger', 49, 12, 'Pedir la comida'), stall('paletas', 39, 27, 'Comprar un helado'),
];
/** Los locales con cartel: qué dice, sobre qué frente va (x del medio) y su color. */
export const NEW_SHOPS = [
  { name: 'MERCADO', stall: 'mercado', x: 8.4, color: '#2f7a5b' }, { name: 'RAMEN', stall: 'ramen', x: 15.2, color: '#b8323f' }, { name: 'REGALOS', stall: 'regalos', x: 22, color: '#6a4a9c' }, { name: 'BURGER', stall: 'burger', x: 48.6, color: '#c4643c' },
];
const who = (id: string, name: string, x: number, y: number, facing: Facing, l: number[], more: Pick<Npc, 'does' | 'says'>): Npc => ({ id: `npc-${id}`, name, x: x + NEW, y, facing, look: { skin: l[0], hair: l[1], style: l[2], outfit: l[3], color: l[4], pants: l[5], extra: l[6] }, ...more });
/** Quienes atienden, y los vecinos con quienes se puede hablar. */
export const NEW_NPCS: Npc[] = [
  who('mercado', 'Iris', 5, 12, 'down', [2, 1, 6, 4, 3, 1, 0], { does: 'Comprar en el mercado' }),
  who('ramen', 'Kenji', 12, 12, 'down', [0, 0, 7, 4, 1, 0, 17], { does: 'Pedir la comida' }),
  who('regalos', 'Violeta', 19, 12, 'down', [1, 6, 1, 3, 8, 0, 7], { does: 'Comprar un regalo' }),
  who('burger', 'Bruno', 51, 12, 'down', [3, 0, 0, 4, 5, 1, 4], { does: 'Pedir la comida' }),
  who('paletas', 'Nina', 38, 25, 'down', [2, 3, 3, 3, 5, 6, 4], { does: 'Comprar un helado' }),
  who('vera', 'Vera', 46, 12, 'down', [1, 2, 2, 9, 3, 1, 6], { says: ['¡Bienvenido a la Ciudad Nueva! Los locales están a un lado y otro de la avenida.', 'El autobús para justo aquí. Cuando quieras volver, te espero.', 'Si tienes hambre, prueba el ramen de Kenji. Queda cruzando la calle.'] }),
  who('sol', 'Doctora Sol', 59, 12, 'down', [3, 0, 3, 5, 0, 1, 1], { says: ['Hoy el hospital está tranquilo. ¡Que siga así!', '¿Ya tomaste agua? Con este sol hace falta.', 'Un paseo por el parque todos los días. Esa es mi receta.'] }),
  who('rosa', 'Doña Rosa', 24, 20, 'down', [0, 4, 3, 5, 8, 3, 1], { says: ['Vivo en la casa del techo rojo desde siempre.', 'Las flores del barrio las planté yo. Se miran, pero no se tocan.', 'Violeta vende unos peluches preciosos. Yo ya tengo tres.'] }),
  who('memo', 'Memo', 24, 44, 'left', [2, 0, 0, 8, 1, 2, 6], { says: ['Le cambié el aceite al auto rojo y quedó como nuevo.', 'Cuidado con los conos, que estamos arreglando la vereda.', 'El camión naranja sale todas las noches. Nadie sabe adónde.'] }),
  who('nilo', 'Nilo', 45, 28, 'right', [1, 5, 0, 8, 2, 2, 18], { says: ['Esa canoa la hice yo. Flota... casi siempre.', 'Aquí no se pesca. Para eso está el muelle de la otra ciudad.', 'Si te quedas quieto, se escuchan las ranas.'] }),
  who('tomi', 'Tomi', 44, 24, 'down', [2, 1, 13, 1, 6, 0, 9], { says: ['Anoche dormimos en la carpa. ¡Yo no tuve miedo!', 'Junté todos esos troncos para la fogata.', 'Una vez Nina me regaló una paleta de fresa. ¡Es la mejor!'] }),
];

export function walkNew(fill: (x: number, y: number, w: number, h: number, v: boolean) => void) {
  fill(NEW + 1, 12, NEW_W - 2, NEW_H - 14, true);
  for (let y = 22; y < 33; y++) for (let x = 45; x < 60; x++) if (inPond(x + 0.5, y + 0.5, 0.25)) fill(NEW + x, y, 1, 1, false);
  for (const n of NEW_NPCS) fill(n.x, n.y, 1, 1, false);
}
