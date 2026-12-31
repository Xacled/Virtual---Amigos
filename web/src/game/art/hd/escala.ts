import type { V3 } from '../solid';
import type { Kit, Model } from './kit';

/**
 * Cuánto se achica cada cosa para que quede a la medida de los personajes, que miden 31 de alto: todo parejo, o ancho y alto por
 * separado. Lo que va en fila con otros (cocina, archivadores, máquinas) solo baja, para que no queden huecos.
 */
export const SCALE: Record<string, number | [wide: number, tall: number]> = {
  velador: 0.88, ropero: 0.86, comoda: 0.88, tocador: 0.88, perchero: 0.8, trophy: 0.9, consola: 0.88, mesaRedonda: 0.9,
  heladera: [1, 0.86], alacena: [1, 0.86], cabinet: [1, 0.82], water: 0.84, popcorn: [1, 0.88], vending: [1, 0.94], vendingB: [1, 0.94], rack: [1, 0.86],
  banera: [0.94, 0.78], inodoro: 0.76, lavabo: 0.88, lamparaLava: 0.82, lamparaPapel: 0.78, lamp: 0.88, hogar: [0.94, 0.86],
  plant: 0.84, planter: 0.88, globe: 0.76, boxes: 0.84, telescope: 0.84, piano: 0.88, guitarra: 0.74, cactus: 0.78, palmera: 0.9, rascador: 0.72, camaPerro: 0.84, oso: 0.72, globos: 0.88, pecera: 0.84,
  aquarium: 0.88, tele: 0.88, jukebox: 0.86, arcade: [0.94, 0.88], speaker: [0.94, 0.8], statue: 0.88, champanera: [1, 0.86], printer: 0.8, books: 0.8, specimens: 0.88, flipchart: 0.88,
  dog: 0.8, ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`cat${i}`, 0.74])),
};
/** Lo que se ve igual de todos lados se achica hacia su medio; lo demás, hacia la pared de atrás. */
const ROUND = new Set(['mesaRedonda', 'perchero', 'lamparaLava', 'lamparaPapel', 'lamp', 'plant', 'planter', 'globe', 'cactus', 'palmera', 'rascador', 'camaPerro', 'globos', 'pecera', 'oso', 'books', 'dog', ...Array.from({ length: 8 }, (_, i) => `cat${i}`)]);
/** Cuánto baja lo que está a cierta altura en ese mueble. */
export const shrink = (kind: string) => { const s = SCALE[kind] ?? 1; return typeof s === 'number' ? s : s[1]; };
export const scaled = (all: Record<string, Model>): Record<string, Model> => Object.fromEntries(Object.entries(all).map(([kind, m]) => {
  const k = SCALE[kind]; if (!k) return [kind, m]; const [wide, tall] = typeof k === 'number' ? [k, k] : k, px = m.w / 2, py = ROUND.has(kind) ? (m.d ?? 16) / 2 : 1.5;
  const size = ([x, y, z]: V3): V3 => [x * wide, y * wide, z * tall], at = ([x, y, z]: V3): V3 => [px + (x - px) * wide, py + (y - py) * wide, z * tall];
  return [kind, { ...m, draw: (kit: Kit, f: number) => { m.draw(kit, f); for (const i of kit.items) { i.p.c = at(i.p.c); i.p.axes = i.p.axes.map(size) as [V3, V3, V3]; if (i.soft) i.soft = { c: at(i.soft.c), r: size(i.soft.r), k: i.soft.k * Math.min(wide, tall) }; } } }];
}));
