import { type HomeId, type HomeLevel, bathOf, homeOf, panesOf } from '@la-ofi/core';
import { Iso, lay } from './isopx';
import { MODELS } from './kenney';
import { C } from './palette';
import { Px } from './pixels';
import { FLOORING, K, PAPERS, TILE, checker, dark, lite, mix, pane, planks, rug, siding, tiled } from './texturas';
import { WALL } from '../iso';

/** Las casas por dentro: mismas paredes, marcos y techo que la fachada, cortadas para que se vea el interior. */
/** Todo acá va en píxeles finos: K por cada uno del mapa. */
const U = TILE, HIGH = WALL * K;
/** Grueso de las paredes y margen del dibujo. */
const TH = 6 * K, M = 8 * K;
/** Lo que cambia de una casa a otra: la madera del piso y los azulejos de la cocina, en tiles. */
interface Decor { wood: string; tiles?: [x: number, y: number, w: number, h: number] }
const DECOR: Record<HomeId, Decor[]> = {
  kCasaa: [{ wood: '#c98a55', tiles: [6, 0, 4, 2] }, { wood: '#d9a56c' }],
  kCasae: [{ wood: '#a06a48', tiles: [7, 0, 3, 2] }, { wood: '#b98050' }],
  kCasab: [{ wood: '#b07a4c', tiles: [4, 0, 4, 2] }, { wood: '#c98a55' }],
  kCasah: [{ wood: '#c08a50', tiles: [6, 0, 4, 2] }],
  kCasat: [{ wood: '#7f4a3a', tiles: [7, 0, 3, 2] }, { wood: '#8a5340' }],
  kCasas: [{ wood: '#b8946a', tiles: [6, 0, 4, 2] }, { wood: '#c6a57c' }],
};
/** El sol tiñe la fachada de la casa lavanda más que su color de base. */
const lookOf = (id: HomeId) => (id === 'kCasae' ? { ...MODELS[id].look!, wall: '#cbc6ea' } : MODELS[id].look!);
/** Una muestra para elegirla en el catálogo. */
export function finishSample(id: string): HTMLCanvasElement { const [part, name] = id.split('-'), wall = part === 'pared', p = new Px(TILE * 3, wall ? 96 : TILE * 2); (wall ? PAPERS : FLOORING)[name](p, p.w, p.h); return p.canvas; }
/** Una alfombra acostada en el piso, a K píxeles por cada uno del mapa. */
export const paintRug = (tw: number, th: number, [c, e]: readonly [string, string]) => lay(rug(tw, th, c, e).canvas);
/** El baño: los azulejos se ven aunque se cambie la pared o el piso. */
const BLUE = '#5fa3c4';
/** Pared del fondo o del costado, vista de frente desde adentro. `at` = ventanas. */
function inner(id: HomeId, w: number, at: number[], tiles: [from: number, to: number] | undefined, style: string | null, bath?: [from: number, to: number]) {
  const { wall, trim, base, brick } = lookOf(id), p = new Px(w, HIGH), light = brick ? wall : mix(wall, '#fff6e6', 0.3);
  if (style) PAPERS[style.split('-')[1]](p, w, HIGH); else siding(p, w, HIGH, light, !!brick);
  if (tiles && !style) { const [a, b] = tiles, c = new Px(b - a, HIGH - 30); tiled(c, c.w, c.h); p.img(c.canvas, a, 30).r(a, 26, b - a, 6, base).r(a, 26, b - a, 1, lite(base, 0.35)).r(a, 31, b - a, 1, dark(base, 0.35)); }
  if (bath) { const [a, b] = bath, c = new Px(b - a, HIGH - 30); tiled(c, c.w, c.h); c.r(0, 0, c.w, c.h, 'rgba(96,178,214,0.3)'); p.img(c.canvas, a, 30).r(a, 26, b - a, 6, BLUE).r(a, 26, b - a, 1, lite(BLUE, 0.35)).r(a, 31, b - a, 1, dark(BLUE, 0.35)); }
  p.r(0, 0, w, 7, dark(light, 0.24)).r(0, 7, w, 1, dark(light, 0.45)); if (!style) p.r(0, HIGH - 16, w, 16, dark(base, 0.08)).r(0, HIGH - 17, w, 1, dark(base, 0.5)).r(0, HIGH - 16, w, 2, lite(base, 0.3)).r(0, HIGH - 11, w, 1, dark(base, 0.22)).r(0, HIGH - 3, w, 3, dark(base, 0.3));
  for (const x of at) pane(p, x, 30, 20 * K, 18 * K, trim);
  return p.canvas;
}
/** Frente de la planta de abajo, que se asoma debajo de la de arriba. door = dónde está la puerta. */
function facade(id: HomeId, w: number, h: number, door: number | null, flip = 1) {
  const { wall, base, trim, brick } = lookOf(id), k = flip < 1 ? 0.2 : 0, tone = (c: string) => dark(c, k), p = new Px(w, h);
  siding(p, w, h, tone(wall), !!brick);
  for (let x = 14 * K; x < w - 20 * K; x += 40 * K) if (door === null || Math.abs(x - door) > 18 * K) pane(p, x, 11 * K, 16 * K, 14 * K, tone(trim));
  if (door !== null) {
    const y = 9 * K, wood = '#8a5238'; p.r(door - 6, y - 4, 60, h, dark(trim, 0.55)).r(door - 4, y - 2, 56, h, tone(trim)).r(door - 4, y - 2, 56, 2, lite(trim, 0.4)).r(door + 3, y + 5, 42, h, dark(wood, 0.5)).r(door + 5, y + 7, 38, h, wood);
    for (const [a, b] of [[12, 28], [46, 40]]) p.r(door + 10, y + a, 28, b, dark(wood, 0.3)).r(door + 11, y + a + 1, 27, b - 1, lite(wood, 0.18)).r(door + 12, y + a + 2, 24, b - 4, mix(wood, '#b57a4e', 0.35)); p.r(door + 36, y + 44, 5, 5, dark(C.gold, 0.4)).r(door + 36, y + 44, 4, 4, C.gold);
  }
  return p.r(0, 0, w, 12, tone(trim)).r(0, 0, w, 3, lite(tone(trim), 0.35)).r(0, 12, w, 2, dark(trim, 0.5)).r(0, h - 15, w, 15, tone(base)).r(0, h - 16, w, 1, dark(base, 0.5)).r(0, h - 15, w, 2, lite(tone(base), 0.2)).canvas;
}
/** El pie de la planta baja. */
function plinth(id: HomeId, w: number, h: number, k: number) { const { base } = lookOf(id), c = dark(base, k), p = new Px(w, h); return p.r(0, 0, w, h, c).r(0, 0, w, 2, lite(c, 0.25)).r(0, 7, w, 1, dark(c, 0.2)).r(0, h - 5, w, 5, dark(c, 0.35)).canvas; }

/** Una planta entera: el piso, las paredes del fondo y lo que se ve por fuera hacia abajo. Mide K veces lo que ocupa en el mapa. */
export function paintHome(l: HomeLevel, wallStyle: string | null = null, floorStyle: string | null = null): { canvas: HTMLCanvasElement; ox: number; oy: number } {
  const { home, level, dx, exit, floor: { w, h } } = l, panes = panesOf(l);
  // Los números sueltos acomodan el origen en un píxel entero del mapa.
  const look = lookOf(home), d = DECOR[home][level - 1], W = w * U, D = h * U, deep = (level === 2 ? 42 : 9) * K, g = new Iso(W + M * 2, D + M * 2 + U + 1, HIGH + 5, deep + 6), px = (n: number) => Math.round(n * 16) * K;
  const y1 = M + D + TH, x1 = M + W + TH, door = exit - dx, shown = homeOf(home).levels[0].floor.h === h && door >= 0 && door < w;
  // Por fuera, hasta donde se pierde en lo oscuro.
  g.south(M - TH, y1, -deep, W + TH * 2, deep, level === 2 ? facade(home, W + TH * 2, deep, shown ? door * U + TH : null) : plinth(home, W + TH * 2, deep, 0.08));
  g.east(x1, M - TH, -deep + 1, D + TH * 2, deep, level === 2 ? facade(home, D + TH * 2, deep, null, 0.8) : plinth(home, D + TH * 2, deep, 0.28));
  // Adelante no hay pared, para no tapar nada: solo el borde del piso.
  const rim = lite(look.base, 0.12); g.top(M - TH, M - TH, 0, W + TH * 2, D + TH * 2, lite(rim, 0.25)).top(M - TH, M - TH, 0, W + TH * 2 - 2, D + TH * 2 - 2, rim).top(M - 2, M - 2, 0, W + 4, D + 4, dark(rim, 0.4));
  // El piso
  const f = new Px(W, D); (floorStyle ? FLOORING[floorStyle.split('-')[1]] : planks(d.wood))(f, W, D);
  if (d.tiles && !floorStyle) { const [x, y, a, b] = d.tiles, c = new Px(a * U, b * U); checker('#efe6d6', lite(look.base, 0.55), TILE / 2, '#c6baa9')(c, c.w, c.h); f.img(c.canvas, x * U, y * U).r(x * U, (y + b) * U, a * U, 3, dark(d.wood, 0.45)).r(x * U, (y + b) * U, a * U, 1, lite(d.wood, 0.2)); }
  const bath = bathOf(l); if (bath) { const [x, y, a, b] = bath, c = new Px(a * U, b * U); checker('#f1f6f8', '#a9d3e4', TILE / 2, '#8db6c8')(c, c.w, c.h); f.img(c.canvas, x * U, y * U).r((x + a) * U - 3, y * U, 3, b * U, dark(BLUE, 0.3)).r(x * U, y * U, a * U, 3, dark(BLUE, 0.3)); }
  for (const [n, a] of [[26, 0.07], [18, 0.09], [11, 0.1], [5, 0.12]] as const) f.r(0, 0, W, n, `rgba(26,20,35,${a})`).r(0, 0, n, D, `rgba(26,20,35,${a})`);
  g.px.img(lay(f.canvas), g.ox - D, g.oy + M);
  // Paredes del fondo, con el canto del color del techo
  const north = panes.north.map((x) => px(x)), west = panes.west.map((y) => D - px(y) - 20 * K), tiles = d.tiles && ([px(d.tiles[0]), px(d.tiles[0] + d.tiles[2])] as [number, number]);
  g.south(M, M, 0, W + TH, HIGH, inner(home, W + TH, north, tiles, wallStyle)).east(M, M, 0, D + TH, HIGH, inner(home, D + TH, west.map((y) => y + TH), undefined, wallStyle, bath ? [D - (bath[1] + bath[3]) * U + (bath[1] + bath[3] < h ? TH : 0), D - bath[1] * U + TH] : undefined));
  g.south(M - TH, y1, 0, TH, HIGH, dark(look.wall, 0.05)).east(x1, M - TH, 0, TH, HIGH, dark(look.wall, 0.25));
  const cap = lite(look.roof, 0.22), lip = dark(look.roof, 0.3);
  g.top(M - TH, M - TH, HIGH, W + TH * 2, TH, lip).top(M - TH, M - TH, HIGH, TH, D + TH * 2, lip).top(M - TH, M - TH, HIGH, W + TH * 2, TH - 2, look.roof).top(M - TH, M - TH, HIGH, TH - 2, D + TH * 2, look.roof).top(M - TH, M - TH, HIGH, W + TH * 2, 3, cap).top(M - TH, M - TH, HIGH, 3, D + TH * 2, cap);
  // El umbral, con su felpudo
  if (level === 1) { const x = M + exit * U, mat = look.roof; g.box(x - 3, y1, -deep, U + 6, 39, deep - 6, { top: '#b9aeb4', south: '#8f848c', east: '#766b74' }).top(x - 1, y1 + 2, -6, U + 2, 35, '#c8bec3').top(x + 5, y1 + 6, -6, U - 10, 26, dark(mat, 0.35)).top(x + 6, y1 + 7, -6, U - 12, 24, mat).top(x + 9, y1 + 10, -6, U - 18, 18, lite(mat, 0.3)).top(x + 10, y1 + 11, -6, U - 20, 16, lite(mat, 0.12)); }
  g.outline().outline(); return { canvas: g.canvas, ox: g.ox / K, oy: (g.oy + M) / K };
}
