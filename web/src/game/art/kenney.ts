/**
 * Qué modelos de Kenney (kenney.nl, dominio público) usa la ciudad nueva y con qué tamaño.
 * `npm run kenney` los dibuja en `src/assets/nueva.png`.
 */
export interface Kenney {
  /** Archivo dentro de `arte/kenney`, sin la extensión. */
  file: string;
  /** Huella en baldosas y píxeles de piso por cada unidad del modelo. */
  w: number; d: number; scale: number;
  /** Cuartos de vuelta. */
  turn?: number;
  /** Tiene ventanas que se prenden de noche. */
  lit?: boolean;
  /** Se dibuja mirando a los cuatro lados. */
  car?: boolean;
  /** Colores de un edificio. `brick` = paredes de ladrillo en vez de tablas. */
  look?: { wall: string; base: string; trim: string; roof: string; brick?: boolean };
  /** Color de la chapa, o de las hojas. */
  paint?: string; leaf?: string;
}
type Look = NonNullable<Kenney['look']>;
const look = (wall: string, base: string, trim: string, roof: string, brick = false): Look => ({ wall, base, trim, roof, brick });
const L = [look('#f3e2c0', '#b9694f', '#8a5a4a', '#c8553d'), look('#d98f6c', '#a35c48', '#f1e3c8', '#4c6a8c', true), look('#cfe0d2', '#6e8f7c', '#f6ecd6', '#7a5146'), look('#f0c987', '#a8704a', '#fff0d2', '#3f7f77'), look('#c9d3e6', '#5e6f96', '#f4ead8', '#8d4a5c'), look('#c4644c', '#8d4238', '#f3dfc0', '#5d5468', true), look('#f1d3c6', '#b0707a', '#fbf0de', '#5b8a52')];
const house = (k: string, l: number, w: number, d: number, scale = 60): Kenney => ({ file: `suburban/building-type-${k}`, w, d, scale, lit: true, look: L[l] });
const block = (k: string, l: number, w: number, d: number, turn = 0, scale = 74): Kenney => ({ file: `commercial/building-${k}`, w, d, scale, lit: true, look: L[l], turn });
const tower = (k: string, l: number) => block(`skyscraper-${k}`, l, 5, 5, 0, 62);
const car = (k: string, paint?: string): Kenney => ({ file: `cars/${k}`, w: 2, d: 3, scale: 16, car: true, ...(paint && { paint }) });
const wild = (k: string, scale: number, w = 1, d = 1): Kenney => ({ file: `nature/${k}`, w, d, scale });

export const MODELS: Record<string, Kenney> = {
  kCasaa: house('a', 0, 5, 4), kCasab: house('b', 1, 7, 4), kCasae: house('e', 4, 5, 4), kCasah: house('h', 3, 5, 4), kCasao: house('o', 0, 5, 4), kCasas: house('s', 2, 5, 4), kCasat: house('t', 5, 5, 5),
  kLocalk: block('k', 2, 10, 5, 2), kLocalg: block('g', 4, 5, 5, 2), kLocali: block('i', 3, 6, 6, 2), kLocalj: block('j', 6, 10, 6, 2), kLocalf: block('f', 1, 4, 5, 2), kLocaln: block('n', 4, 11, 8, 2),
  kTorrea: tower('a', 4), kTorreb: tower('b', 0), kTorrec: tower('c', 3), kTorred: tower('d', 2), kTorree: tower('e', 6),
  kAuto_rojo: car('sedan', '#d9483b'), kAuto_crema: car('sedan', '#e9c46a'), kAuto_taxi: car('taxi'), kAuto_azul: car('van', '#3f7fb8'), kAuto_verde: car('suv', '#4f9a5b'), kAuto_policia: car('police'), kAuto_ambulancia: car('ambulance'), kAuto_violeta: car('hatchback-sports', '#8a63b8'), kAuto_reparto: car('delivery', '#e08a3c'),
  k_pinoA: { ...wild('tree_pineRoundA', 44), leaf: '#3f8a56' }, k_pinoB: { ...wild('tree_pineRoundC', 46), leaf: '#4c9a52' }, k_cipres: { ...wild('tree_tall', 40), leaf: '#569f4a' },
  ...Object.fromEntries(['statue_head', 'statue_ring', 'statue_obelisk'].map((k) => [`k_${k}`, wild(k, 40)])),
  k_canoa: wild('canoe', 40, 1, 3), k_nenufar: wild('lily_large', 40), k_piedras: wild('campfire_stones', 50, 2, 2), k_carpa: wild('tent_detailedOpen', 50, 3, 2), k_troncos: wild('log_stack', 40, 2, 2), k_roca: wild('stone_largeA', 34, 2, 2), k_hongos: wild('mushroom_redGroup', 36),
  k_valla: { file: 'roads/construction_barrier', w: 1, d: 1, scale: 70 }, k_cono: { file: 'roads/construction_pylon', w: 1, d: 1, scale: 90 },
};
