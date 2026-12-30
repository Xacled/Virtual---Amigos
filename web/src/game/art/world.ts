import { ALL_ROOMS, CORRIDOR, DANCE_FLOOR, ENTRANCE, type Floor, LIFT, MAP_H, MAP_W, type Screen, type RoomId, floorAt } from '@la-ofi/core';
import { EDGE, GROUND, LOW, RISE, T, WALL, iso } from '../iso';
import { type Own, type Sprite, boxSprite, own } from './furniture';
import { Iso, cut, lay, lean, shade } from './isopx';
import { type Fill, K, TILE, carpet, checker, chevron, dark, dots, fill, glass, lite, mix, paper, planks, rug as weave, siding, skirt } from './texturas';
import { paintLand } from './suelo';
import { C } from './palette';
import { Px, seeded } from './pixels';
import { drawText } from './font';

interface Theme { floor: Fill; wall: string; wallDark: string; wallLight: string; dado?: string; color: string }

export const THEMES: Record<RoomId, Theme> = {
  direccion: { floor: chevron('#8a5340'), wall: '#8c3448', wallDark: '#6a2439', wallLight: '#a84a58', dado: C.brown, color: C.coral },
  sistemas: { floor: carpet('#445b84'), wall: '#2f6f74', wallDark: '#235458', wallLight: '#459390', color: C.sky },
  laboratorio: { floor: checker('#c6d6d0', '#d9e5dc', TILE, '#aebfbb'), wall: '#7b69ad', wallDark: '#5c4c8c', wallLight: '#9a88c8', dado: C.silver, color: C.lilac },
  biblioteca: { floor: checker('#e6a673', '#efb985', TILE, '#cf8f60'), wall: '#e08a4a', wallDark: '#bd6a3a', wallLight: '#f2a764', color: C.gold },
  administracion: { floor: carpet('#41755f'), wall: '#d9bd85', wallDark: '#b89662', wallLight: '#ecd6a2', dado: C.wood, color: C.leaf },
  taller: { floor: planks('#d9a56c'), wall: '#cc7f98', wallDark: '#a85f7d', wallLight: '#e39cb0', color: C.pink },
  reuniones: { floor: planks('#8f6a4e'), wall: '#3f5a86', wallDark: '#2e4468', wallLight: '#5673a3', dado: C.bark, color: C.sky },
  fiestas: { floor: planks('#4f3666'), wall: '#6a3a80', wallDark: '#4e2a62', wallLight: '#84509c', color: C.gold },
  comedor: { floor: checker('#efe0c0', '#a9cbb0', TILE, '#93b39b'), wall: '#5f9a86', wallDark: '#477a6c', wallLight: '#79b39c', dado: C.bone, color: C.gold },
  resto: { floor: checker('#f0dcb8', '#c9604f', TILE, '#a94c40'), wall: '#d98f5a', wallDark: '#b0683f', wallLight: '#eeb07a', dado: C.brown, color: C.coral },
  libros: { floor: chevron('#b98050'), wall: '#5d8a6c', wallDark: '#446a54', wallLight: '#78a584', dado: C.wood, color: C.leaf },
  cine: { floor: carpet('#54293f'), wall: '#6a2439', wallDark: '#4e1a2c', wallLight: '#8c3448', color: C.gold },
  disco: { floor: checker('#2e2148', '#3a2a5a', TILE, '#4d3a75', true), wall: '#3b2566', wallDark: '#2a194c', wallLight: '#54368a', color: C.pink },
  terraza: { floor: planks('#b89a78', 18), wall: '#b0604c', wallDark: '#8c4640', wallLight: '#c27058', color: C.leaf },
};
const CAP = '#3a2c50', CAP_HI = '#584470', BRICK = '#b0604c', PLINTH = 5;
const HALLS: Record<number, Pick<Theme, 'wall' | 'wallDark' | 'wallLight' | 'dado'>> = {
  1: { wall: '#c9a87c', wallDark: '#a07f5c', wallLight: '#dcc095', dado: C.pine }, 2: { wall: '#7fa3a0', wallDark: '#5f827f', wallLight: '#9abdb6', dado: C.bark },
};

/** Empapelado de una pared del fondo, visto de frente: rayitas finas, y zócalo de paneles si la sala lo lleva. */
/** Lo mismo para una pared de cualquier alto. */
export const wallPaper = (t: Pick<Theme, 'wall' | 'wallDark' | 'wallLight' | 'dado'>): Fill => {
  const soft = mix(t.wall, t.wallLight, 0.55), low = mix(t.wall, t.wallDark, 0.35), motif = (a: number, b: number) => { const q = a % 24; if (q === 11 || q === 13) return soft; const d = Math.abs(q - (q > 12 ? 24 : 0)) + Math.abs(((b + 7) % 26) - 13); return d < 2 ? t.wallLight : d < 4 ? low : null; };
  return (f, W, H) => { if (t.dado) paper(t.wall, motif, t.dado)(f, W, H); else { f.r(0, 0, W, H, t.wall); dots(f, W, H, motif); skirt(f, W, H, C.brown, 13); } f.r(0, 0, W, 8, t.wallDark).r(0, 0, W, 2, lite(t.wallDark, 0.14)).r(0, 8, W, 1, dark(t.wallDark, 0.4)); };
};
export const wallFace = (p: Px, x: number, w: number, t: Parameters<typeof wallPaper>[0]) => fill(p, wallPaper(t), x, 0, w, WALL);
export const windowOn = (p: Px, x: number, y: number, w = 24) => glass(p, x + 2, y + 2, w - 4, 14, C.bone);
function frame(p: Px, x: number, y: number, w: number, h: number, bg: string, edge: string = C.bark) { p.r(x - 1, y - 1, w + 2, h + 2, C.ink).r(x, y, w, h, edge).r(x + 1, y + 1, w - 2, h - 2, bg); }


type Decor = Partial<Record<RoomId, (p: Px, x: number, y: number) => void>>;
/** Lo que cuelga de la pared norte. */
const NORTH: Decor = {
  direccion: (p, x, y) => {
    windowOn(p, x + 6, y + 5); windowOn(p, x + 106, y + 5); x -= 42;
    frame(p, x + 176, y + 6, 22, 15, C.navy, C.gold); p.r(x + 180, y + 15, 14, 4, C.leaf).r(x + 184, y + 11, 6, 4, C.leaf).r(x + 191, y + 8, 3, 3, C.cream);
  },
  sistemas: (p, x, y) => {
    windowOn(p, x + 6, y + 5); x -= 40;
    frame(p, x + 76, y + 4, 60, 20, C.white, C.silver); // tablero de tareas
    [0, 1, 2].forEach((c) => { p.r(x + 79 + c * 19, y + 6, 16, 2, [C.coral, C.gold, C.leaf][c]); for (let i = 0; i < 4 - c; i++) p.r(x + 80 + c * 19 + (i % 2) * 8, y + 10 + (i >> 1) * 6, 6, 4, [C.cream, C.ice, C.pink, C.lime][(i + c) % 4]); });
  },
  laboratorio: (p, x, y) => {
    x -= 13;
    frame(p, x + 17, y + 4, 60, 20, C.pine, C.wood); // pizarrón
    for (let i = 0; i < 26; i++) p.d(C.white, x + 21 + i, y + 14 + Math.round(Math.sin(i / 3) * 4));
    p.r(x + 52, y + 8, 20, 1, C.ice).r(x + 52, y + 12, 14, 1, C.ice).r(x + 52, y + 16, 18, 1, C.gold);
  },
  reuniones: (p, x, y) => {
    windowOn(p, x + 14, y + 4); x -= 38;
    // Pantalla de presentaciones
    frame(p, x + 158, y + 3, 54, 22, C.white, C.silver); p.r(x + 162, y + 7, 18, 2, C.violet).r(x + 162, y + 12, 14, 1, C.grey).r(x + 162, y + 15, 16, 1, C.grey).r(x + 162, y + 18, 11, 1, C.grey);
    [5, 8, 6, 11, 13].forEach((h, i) => p.r(x + 184 + i * 5, y + 21 - h, 4, h, [C.coral, C.gold, C.leaf, C.sky, C.violet][i]));
  },
  fiestas: (p, x, y) => {
    // Guirnalda de luces y banderines
    for (let i = 0; i < 320; i++) { const h = Math.round(Math.sin(((i % 48) / 48) * Math.PI) * 6); p.d(C.ink, x + 8 + i, y + 4 + h); if (i % 12 === 6) p.r(x + 7 + i, y + 5 + h, 3, 4, [C.gold, C.coral, C.lime, C.sky, C.pink][(i / 12 | 0) % 5]).d(C.white, x + 8 + i, y + 6 + h); }
    for (const [bx, c, d] of [[120, C.coral, C.peach], [129, C.gold, C.cream], [138, C.sky, C.ice]] as const) p.blob(x + bx, y + 9, 9, 11, c).r(x + bx + 2, y + 11, 2, 3, d).r(x + bx + 4, y + 20, 1, 8, C.bone);
  },
};
/** Lo que cuelga de la pared oeste. */
const WEST: Decor = {
  direccion: (p, x, y) => { windowOn(p, x + 36, y + 3, 28); },
  biblioteca: (p, x, y) => {
    frame(p, x + 10, y, 46, 24, C.night, C.bone); // mapa de ideas conectadas
    p.r(x + 18, y + 7, 14, 1, C.slate).r(x + 32, y + 7, 1, 9, C.slate).r(x + 32, y + 16, 14, 1, C.slate).r(x + 18, y + 7, 1, 11, C.slate).r(x + 18, y + 18, 15, 1, C.slate);
    for (const [i, j, c] of [[16, 5, C.gold], [30, 5, C.sky], [44, 14, C.lime], [16, 16, C.coral], [30, 15, C.pink]] as const) p.r(x + i, y + j, 5, 5, c);
    windowOn(p, x + 68, y + 3);
  },
  reuniones: (p, x, y) => { windowOn(p, x + 36, y + 3, 28); },
  comedor: (p, x, y) => {
    frame(p, x + 12, y, 46, 24, C.night, C.wood); drawText(p, 'MENÚ', x + 18, y + 4, C.gold); p.r(x + 18, y + 14, 22, 1, C.bone).r(x + 18, y + 18, 16, 1, C.bone).r(x + 46, y + 14, 6, 1, C.lime).r(x + 46, y + 18, 6, 1, C.lime);
    windowOn(p, x + 68, y + 3);
  },
};

/** Una planta del paisaje: dónde se apoya, en píxeles del dibujo que la contiene, y cuál es. */
export type Plant = [x: number, y: number, kind: 'treeA' | 'treeB' | 'treeC' | 'treeD' | 'treeE' | 'bush'];
/** La sombra de un árbol, a k píxeles por cada uno del mapa. El árbol se apoya en el medio. */
export function shadeCanvas(k: number): HTMLCanvasElement { const p = new Px(44 * k, 16 * k); for (const [a, b] of [[19, 7], [17, 6], [14, 4.6]]) for (let j = -Math.floor(b * k); j < b * k; j++) { const w = Math.round(a * k * Math.sqrt(Math.max(0, 1 - (j / (b * k)) ** 2))); p.r(22 * k - w + 2 * k, 8 * k + j, w * 2, 1, 'rgba(26,20,35,.08)'); } return p.canvas; }
let under: HTMLCanvasElement | null = null;
/** Pinta la sombra de un árbol; el árbol lo pone la escena. */
export const shade1 = (p: Px, x: number, y: number) => p.img((under ??= shadeCanvas(1)), x - 22, y - 8);
/** Qué árbol toca ahí. */
export const treeAt = (x: number, y: number, v: number): Plant => [x, y, v % 19 === 4 ? 'treeC' : v % 7 === 5 ? 'treeD' : v % 5 === 1 ? 'treeB' : v % 3 ? 'treeE' : 'treeA'];
export function tree(p: Px, x: number, y: number, v: number): Plant { shade1(p, x, y); return treeAt(x, y, v); }

const px = (tiles: number) => Math.round(tiles * T);
const rooms = (floor: Floor) => ALL_ROOMS.filter((r) => floorAt(r.floor.x) === floor);

/** El piso visto desde arriba, con sus alfombras. Después se lo acuesta. */
function flatFloor(floor: Floor): HTMLCanvasElement {
  const p = new Px(MAP_W * T, MAP_H * T, K), f1 = floor.id === 1, x1 = px(EDGE.x1), y1 = px(EDGE.y1);
  p.r(x1, y1, px(EDGE.x2) - x1, px(EDGE.y2) - y1, CAP);
  const rug = (x: number, y: number, w: number, h: number, a: string, b: string, hi: string) => p.r(x, y + 0.6, w, h, 'rgba(26,20,35,.25)').img(weave(w / T, h / T, a, mix(hi, b, 0.12)).canvas, x, y);
  const cx = CORRIDOR.x * T, cy = CORRIDOR.y * T, cw = CORRIDOR.w * T, ch = CORRIDOR.h * T;
  fill(p, f1 ? checker('#e3d2b0', '#d8c49e', TILE, '#bda680') : checker('#d3c3cf', '#c5b3c3', TILE, '#a894a8'), cx, cy - 8, cw + 8, ch + 16);
  if (f1) rug(cx + 34, cy + 22, cw - 40, 26, '#4d5f96', C.navy, C.gold); else rug(cx + 34, cy + 22, cw - 60, 26, '#8a3a5c', C.wine, C.gold);
  p.ox = -floor.x * T;
  for (const r of rooms(floor)) {
    const x = r.floor.x * T, y = r.floor.y * T, w = r.floor.w * T, h = r.floor.h * T;
    fill(p, THEMES[r.id].floor, x - 8, y - 8, w + 16, h + 16);
    if (r.id === 'direccion') rug(x + 10, y + 12, 70, 56, C.red, C.wine, C.gold);
    if (r.id === 'sistemas') rug(x + 188, y + 38, 50, 34, C.plum, C.night, C.lilac);
    if (r.id === 'biblioteca') rug(x + 114, y + 34, 70, 42, C.green, C.pine, C.lime);
    if (r.id === 'taller') rug(x + 6, y + 58, 76, 34, '#8a4f88', C.plum, C.pink);
    if (r.id === 'laboratorio') for (let i = 0; i < 44; i += 4) p.r(x + 122 + i, y + 40, 4, 3, i % 8 ? C.ink : C.gold).r(x + 122 + i, y + 68, 4, 3, i % 8 ? C.ink : C.gold);
    if (r.id === 'reuniones') rug(x + 38, y + 14, 180, 70, '#40567d', C.navy, C.gold);
    if (r.id === 'fiestas') p.r(DANCE_FLOOR.x * T - 3, DANCE_FLOOR.y * T - 3, DANCE_FLOOR.w * T + 6, DANCE_FLOOR.h * T + 6, C.gold);
    // Umbral de la puerta
    const dx = r.door.x * T, dy = r.door.y * T;
    mat(p, dx, dy, 32, 16, THEMES[r.id].color);
  }
  p.ox = 0;
  if (f1) p.r(ENTRANCE.x * T, ENTRANCE.y * T, T, ENTRANCE.h * T, C.red).r(ENTRANCE.x * T, ENTRANCE.y * T + 4, 7, ENTRANCE.h * T - 8, C.coral);
  p.r(cx - 2, LIFT.y * T, 3, 32, C.gold);
  // Sombra al pie de las paredes altas
  for (const [n, a] of [[11, 0.08], [7, 0.1], [4, 0.1], [1.7, 0.12]] as const) p.r(x1, 7 * T, px(EDGE.x2) - x1, n, `rgba(26,20,35,${a})`).r(cx, y1, n, px(EDGE.y2) - y1, `rgba(26,20,35,${a})`);
  return p.canvas;
}

const brick = (w: number, h: number, windows: boolean) => {
  const p = new Px(w, h, K); fill(p, (f, W, H) => siding(f, W, H, BRICK, true), 0, 0, w, h);
  p.r(0, 0, w, 3, '#7a3a3c').r(0, 0, w, 0.7, '#9a5450').r(0, 3, w, 0.4, '#5a2a30').r(0, h - 3, w, 3, C.slate).r(0, h - 3, w, 0.7, C.grey);
  if (windows) for (let i = 22; i < w - 34; i += 56) windowOn(p, i, 9, 28);
  return p.canvas;
};
/** Cara de un tabique recortado: canto con luz, rayitas y zócalo. */
export function lowFace(color: string, w: number, h: number): HTMLCanvasElement { const p = new Px(w, h, K); p.r(0, 0, w, h, color); for (let i = 4; i < w; i += 8) p.r(i, 0, 0.4, h - 3, 'rgba(255,255,255,.12)'); return p.r(0, 0, w, 0.7, 'rgba(255,255,255,.25)').r(0, h - 3, w, 3, 'rgba(26,20,35,.24)').r(0, h - 3.4, w, 0.4, 'rgba(26,20,35,.45)').r(0, h - 3, w, 0.4, 'rgba(255,255,255,.2)').r(0, h - 0.7, w, 0.7, 'rgba(26,20,35,.2)').canvas; }
/** Umbral con su felpudo, visto desde arriba. */
export function mat(p: Px, x: number, y: number, w: number, h: number, color: string) { p.r(x, y, w, h, C.wood).r(x, y, w, 0.4, lite(C.wood, 0.25)).r(x, y + h / 2, w, 0.4, dark(C.wood, 0.3)); const a = x + 3, b = y + 2.4, W = w - 6, H = h - 4.8; p.r(a, b, W, H, dark(color, 0.45)).r(a + 0.4, b + 0.4, W - 0.8, H - 0.8, color).r(a + 1.7, b + 1.7, W - 3.4, H - 3.4, lite(color, 0.3)).r(a + 2, b + 2, W - 4, H - 4, dark(color, 0.12)); for (let i = 1; i < W - 1; i += 1) p.r(a + i, b + 0.4, 0.34, H - 0.8, 'rgba(26,20,35,.08)'); }

/** Losa, fachada y paredes del fondo de un piso. El origen del lienzo es la esquina (0, 0) de ese piso. */
export function paintFloor(floor: Floor): Own & { plants: Plant[] } {
  const plants: Plant[] = [];
  const f1 = floor.id === 1, below = f1 ? PLINTH : RISE, g = new Iso(MAP_W * T, MAP_H * T, WALL + 40, 60, K);
  const x1 = px(EDGE.x1), y1 = px(EDGE.y1), x2 = px(EDGE.x2), y2 = px(EDGE.y2), w = x2 - x1, d = y2 - y1;
  // Sombra sobre el pasto
  g.top(x1 + 10, y1 + 22, -below, w, d - 10, 'rgba(26,20,35,.22)');
  const side = brick(d, below, !f1);
  if (!f1) {
    // La puerta de calle, vista desde afuera
    const p = new Px(64, below, K), at = y2 - (ENTRANCE.y + ENTRANCE.h) * T - 8;
    p.r(6, 10, 52, below - 10, C.ink).r(7, 11, 50, below - 11, C.gold).r(10, 14, 44, below - 14, C.bark).r(12, 16, 19, below - 18, C.sky).r(33, 16, 19, below - 18, C.sky).r(12, 16, 19, 3, C.ice).r(33, 16, 19, 3, C.ice).r(28, 34, 2, 8, C.gold).r(34, 34, 2, 8, C.gold).r(3, 6, 58, 4, C.red);
    side.getContext('2d')!.drawImage(p.canvas, at * K, 0);
  }
  g.south(x1, y2, -below, w, below, brick(w, below, !f1)).east(x2, y1, -below, d, below, side);
  g.px.img(lay(flatFloor(floor)), g.ox - MAP_H * T * K, g.oy);
  const rs = rooms(floor), hall = HALLS[floor.id], north = new Px(w, WALL, K), west = new Px(d, WALL, K);
  for (const r of rs) {
    const fx = (r.floor.x - floor.x) * T;
    if (r.floor.y === 7) { wallFace(north, fx - 8 - x1, r.floor.w * T + 16, THEMES[r.id]); NORTH[r.id]?.(north, fx - x1, 9); }
  }
  // La pared oeste se lee desde el sur hacia el norte
  wallFace(west, 0, d, hall);
  for (const r of rs) if (r.floor.x === floor.x + 5) { const a = y2 - (r.floor.y + r.floor.h) * T, n = r.floor.h * T; wallFace(west, a - 8, n + 16, THEMES[r.id]); WEST[r.id]?.(west, a, 9); }
  // Hueco del ascensor: cabina con espejo y botonera
  const la = y2 - (LIFT.y + 2) * T;
  west.r(la - 4, 4, 40, WALL - 4, C.ink).r(la - 3, 5, 38, WALL - 5, C.silver).r(la - 1, 7, 34, WALL - 7, C.slate).r(la, 8, 32, WALL - 8, '#7b5a48').r(la, 8, 32, 2, C.bark).r(la + 10, 8, 1, 32, '#674a3c').r(la + 21, 8, 1, 32, '#674a3c').r(la + 3, 26, 26, 2, C.gold).r(la, WALL - 6, 32, 6, '#5f6279');
  west.r(la + 38, 22, 7, 12, C.ink).r(la + 39, 23, 5, 10, C.silver).r(la + 40, 24, 3, 3, f1 ? C.gold : C.slate).r(la + 40, 29, 3, 3, f1 ? C.slate : C.gold);
  const t = 6;
  g.top(x1, y1, WALL, w, t, CAP_HI).top(x1, y1, WALL, t, d, CAP_HI).top(x1 + 1, y1 + 1, WALL, w - 2, t - 2, CAP).top(x1 + 1, y1 + 1, WALL, t - 2, d - 2, CAP);
  g.south(x1, y1 + t, 0, w, WALL, north.canvas).east(x1 + t, y1, 0, d, WALL, west.canvas);
  g.south(x1, y2, 0, t, WALL, CAP).east(x2, y1, 0, t, WALL, shade(CAP, 0.7));
  // El plano entero tiene mucho vacío alrededor: se guarda solo lo que ocupa el edificio.
  const ox = g.ox / K, oy = g.oy / K, left = Math.floor(ox + x1 - y2 - 6), top = Math.floor(oy + (x1 + y1) / 2 - WALL - 4), out = cut(g.canvas, left * K, top * K, (Math.ceil(x2 - y1 + 16) - (x1 - y2 - 6 | 0)) * K, Math.min(g.canvas.height - top * K, (Math.ceil((x2 + y2) / 2 + below + 18) - ((x1 + y1) / 2 - WALL - 4 | 0)) * K));
  for (let x = x1 + 14; x < x2 - 8; x += 50) plants.push([ox - left + x - y2 - 2, oy - top + Math.floor((x + y2) / 2) + 12 + (f1 ? 0 : RISE), 'bush']);
  return { ...own({ canvas: out, ox: g.ox - left * K, oy: g.oy - top * K, k: K }, MAP_W * T, MAP_H * T), plants };
}

export interface Part { sprite: Sprite; x: number; y: number }
/** Tabiques, frentes recortados, barandas y marcos de puertas: van sueltos para que la gente pase por detrás y por delante. */
export function lowWalls(floor: Floor): Part[] {
  const out: Part[] = [], rs = rooms(floor), th = 0.375, hall = HALLS[floor.id];
  const add = (x: number, y: number, w: number, d: number, south: string | HTMLCanvasElement, east: string | HTMLCanvasElement, top: string | undefined = CAP_HI, h = LOW) => { if (w > 0 && d > 0) out.push({ sprite: boxSprite(px(w), px(d), h, { top, south: typeof south === 'string' ? lowFace(south, px(w), h) : south, east: typeof east === 'string' ? lowFace(east, px(d), h) : east }), x: floor.x + x, y }); };
  const doorsAt = (y: number) => rs.filter((r) => r.door.y === y).map((r) => r.door.x - floor.x).sort((a, b) => a - b);
  for (const y of [13, 18]) {
    let from = 5; const at = y + 0.5 - th / 2;
    for (const door of [...doorsAt(y), EDGE.x2]) {
      // Cada tramo toma el color de la sala a la que mira
      const cuts = [from, ...(y === 18 ? rs.filter((r) => r.floor.y === 19).map((r) => r.floor.x - floor.x - 0.5).filter((x) => x > from && x < door) : []), door];
      for (let i = 1; i < cuts.length; i++) { const r = rs.find((q) => q.floor.y === 19 && cuts[i] - 0.6 < q.floor.x - floor.x + q.floor.w + 0.5); add(cuts[i - 1], at, cuts[i] - cuts[i - 1], th, y === 18 && r ? THEMES[r.id].wall : hall.wall, shade(hall.wall, 0.75)); }
      from = door + 2;
    }
  }
  for (const r of rs) {
    const x = r.floor.x - floor.x, c = THEMES[r.id].color, y = r.door.y + 0.5 - 0.1875;
    for (const dx of [-0.375, 2]) out.push({ sprite: boxSprite(6, 6, 30, { top: c, south: C.sand, east: C.tan }), x: r.door.x + dx, y });
    if (x > 5) add(x - 0.5 - th / 2, r.floor.y === 7 ? 7 : 18.7, th, r.floor.y === 7 ? 6.3 : EDGE.y2 - 18.7, CAP, THEMES[r.id].wall);
  }
  const edge = floor.id === 2 ? 25.5 : EDGE.x2, wall = (n: number) => brick(px(n), LOW, false);
  add(EDGE.x1, EDGE.y2 - th, edge - EDGE.x1, th, wall(edge - EDGE.x1), shade(BRICK, 0.75));
  if (floor.id === 1) {
    add(EDGE.x2 - th, EDGE.y1, th, ENTRANCE.y - EDGE.y1, BRICK, wall(ENTRANCE.y - EDGE.y1));
    add(EDGE.x2 - th, ENTRANCE.y + ENTRANCE.h, th, EDGE.y2 - ENTRANCE.y - ENTRANCE.h, BRICK, wall(EDGE.y2 - ENTRANCE.y - ENTRANCE.h));
    for (const y of [ENTRANCE.y - 0.375, ENTRANCE.y + ENTRANCE.h]) out.push({ sprite: boxSprite(8, 6, 34, { top: C.cream, south: C.gold, east: C.amber }), x: EDGE.x2 - 0.45, y });
  } else {
    add(EDGE.x2 - th, EDGE.y1, th, 18.5 - EDGE.y1, BRICK, wall(18.5 - EDGE.y1));
    const rail = (n: number) => { const p = new Px(px(n), 15, K); p.r(0, 0, p.w, 2, C.white).r(0, 2, p.w, 0.4, C.silver).r(0, 11, p.w, 1, C.bone); for (let i = 1; i < p.w; i += 6) p.r(i, 2, 2, 13, C.bone).r(i + 1.4, 2, 0.6, 13, C.silver); return p.canvas; };
    add(edge, EDGE.y2 - 0.125, EDGE.x2 - edge, 0.125, rail(EDGE.x2 - edge), C.bone, C.white, 15);
    add(EDGE.x2 - 0.125, 18.5, 0.125, EDGE.y2 - 18.5, C.bone, rail(EDGE.y2 - 18.5), C.white, 15);
  }
  return out;
}

/** El terreno: pasto, camino y árboles. */
export function paintGround(): { canvas: HTMLCanvasElement; plants: Plant[] } {
  const p = new Px(GROUND.w, GROUND.h), rnd = seeded(11);
  p.ctx.putImageData(new ImageData(new Uint8ClampedArray(paintLand('office', 1, 0, 0, p.w, p.h).buffer), p.w, p.h), 0, 0);
  // Los árboles no pueden tapar el edificio ni el camino
  const front = (x: number) => { const s = iso(EDGE.x2, EDGE.y2, -PLINTH), a = iso(EDGE.x1, EDGE.y2).x - 30, b = iso(EDGE.x2, EDGE.y1).x + 30; return x > a && x < b ? s.y - Math.abs(x - s.x) / 2 : -Infinity; };
  const trees: [number, number][] = [];
  for (let j = 0; j < 38; j++) for (let i = 0; i < 48; i++) {
    const x = i * 60 + (j % 2) * 30 + Math.floor(rnd() * 24), y = 40 + j * 47 + Math.floor(rnd() * 22), wx = x + GROUND.x, wy = y + GROUND.y, edge = front(wx);
    const a = wx / T, b = (wy * 2) / T, tx = (a + b) / 2, ty = (b - a) / 2, near = Math.min(...[-1, 1].map((k) => Math.abs(wx - (iso(24, 16).x + k * 300)))) < 620;
    if (wy > edge - 90 && wy < edge + 66) continue;
    if (tx > 42 && ty > 12.5 && ty < 22) continue;
    if (rnd() < (near ? 0.35 : 0.12)) continue;
    trees.push([x, y]);
  }
  return { canvas: p.canvas, plants: trees.sort((a, b) => a[1] - b[1]).map(([x, y], i) => tree(p, x, y, i)) };
}

/** Puertas del ascensor, de cerradas (0) a abiertas (LIFT_STEPS). */
export const LIFT_STEPS = 6;
export function liftDoors(): Sprite[] {
  return Array.from({ length: LIFT_STEPS + 1 }, (_, k) => {
    const h = WALL - 8, p = new Px(32, h, K), w = 16 - Math.round((k / LIFT_STEPS) * 14);
    for (const x of [0, 32 - w]) p.r(x, 0, w, h, C.ink).r(x + 1, 1, Math.max(0, w - 2), h - 2, C.grey).r(x + 1, 1, Math.min(3, Math.max(0, w - 2)), h - 2, C.silver).r(x + 1, 24, Math.max(0, w - 2), 1, C.slate).r(x + 1, 1, Math.max(0, w - 2), 0.4, C.white).r(x + Math.max(0, w - 1.7), 1, 0.7, h - 2, C.slate);
    const g = new Iso(1, 32, h, 1, K); g.east(1, 0, 0, 32, h, p.canvas);
    return own(g, 1, 32);
  });
}

/** Pantalla del salón. El centro lo ocupa el video o, si no hay, estos cuadros: 0 apagada, 1 a 4 ecualizador. */
export const SCREEN_EDGE = 3;
export function partyScreenFrames({ id, w: tw, h: th }: Screen): HTMLCanvasElement[] {
  const w = tw * T, h = th * T, E = SCREEN_EDGE;
  return [0, 1, 2, 3, 4].map((f) => {
    const p = new Px(w + E * 2, h + E * 2);
    p.r(0, 0, p.w, p.h, C.ink).r(1, 1, p.w - 2, p.h - 2, C.coal).r(1, 1, p.w - 2, 1, C.slate).r(E - 1, E - 1, w + 2, h + 2, C.ink);
    p.ox = p.oy = E;
    p.r(0, 0, w, h, '#1d1530');
    if (id === 'cine') { if (f === 0) p.r(0, 0, w, h, C.silver).r(3, 3, w - 6, h - 6, C.bone); else { p.r(0, 0, w, h, C.navy).r(0, h - 26, w, 26, C.pine).blob(20 + f * 18, 12, 18, 18, C.gold); for (let i = 0; i < 9; i++) p.r(((i * 23 + f * 6) % (w - 12)), h - 38 + (i % 3) * 5, 9, 38 - (i % 3) * 5, i % 2 ? C.plum : C.night); } }
    else if (f === 0) { for (let i = 0; i < 12; i++) p.r(14 - i, 4 + i, 3, 1, '#2a2042').r(22 - i, 4 + i, 1, 1, '#2a2042'); }
    else for (let i = 0; i < 10; i++) { const n = 2 + ((i * 7 + f * 5 + ((i * f) % 4) * 3) % 9); for (let j = 0; j < n; j++) p.r(5 + i * 7, h - 7 - j * 4, 6, 3, j > 7 ? C.coral : j > 4 ? C.gold : C.lime); }
    return lean(p.canvas);
  });
}
/** Forma del hueco por el que se ve el video, y las líneas de monitor que van encima. */
export function screenHole({ w, h }: Screen): HTMLCanvasElement { const SW = w * T, SH = h * T, p = new Px(SW, SH); p.r(0, 0, SW, SH, '#ffffff'); return lean(p.canvas); }
export function scanlines({ w, h }: Screen): HTMLCanvasElement { const SW = w * T, SH = h * T, p = new Px(SW, SH); for (let y = 0; y < SH; y += 2) p.r(0, y, SW, 1, 'rgba(26,20,35,.2)'); return lean(p.canvas); }

/** Cuántos dibujos distintos hace la pista: cambia uno por tiempo de la música. */
export const DANCE_LOOKS = 16;
/** Pista de baile: apagada, y después anillos, diagonales, damero, barras y corazón latiendo. */
export function danceFloorFrames({ w, h }: { w: number; h: number }): HTMLCanvasElement[] {
  const cs = [['#d9414f', '#f2706a'], ['#d98a2b', '#f5bf45'], ['#4f9e4c', '#8fce5c'], ['#2f7fc4', '#62b4e6'], ['#7f4fc0', '#a97fe0'], ['#c9508f', '#ee8fb0']], off = [['#34264e', '#453563'], ['#2a1f42', '#3a2c55']];
  const lit = (f: number, x: number, y: number): number => {
    const k = f % 4, ring = Math.floor(Math.max(Math.abs(x - (w - 1) / 2), Math.abs(y - (h - 1) / 2) * 2));
    switch (Math.floor(f / 4)) {
      case 0: return (ring + 4 - k) % 4 < 2 ? (ring + f) % 6 : -1;
      case 1: return (x + y + k) % 4 < 2 ? Math.floor((x + y + k) / 2) % 6 : -1;
      case 2: return (x + y + k) % 2 ? (k + (x >> 1)) % 6 : -1;
      default: return h - y <= 1 + ((x * 7 + k * 5) % h) ? x % 6 : -1;
    }
  };
  return Array.from({ length: DANCE_LOOKS + 1 }, (_, n) => {
    const p = new Px(w * T, h * T, K);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = n ? lit(n - 1, x, y) : -1, [a, b] = l < 0 ? off[(x + y) % 2] : cs[l], X = x * T, Y = y * T; p.r(X, Y, T, T, C.ink).r(X + 0.4, Y + 0.4, T - 0.8, T - 0.8, dark(a, 0.25)).r(X + 1, Y + 1, T - 2, T - 2, a);
      // El vidrio: un marco de luz, el centro más claro si está prendida y un reflejo en la esquina.
      if (l >= 0) p.r(X + 3, Y + 3, T - 6, T - 6, mix(a, b, 0.5)).blob(X + 5, Y + 5, T - 10, T - 10, b).blob(X + 6.4, Y + 6.4, T - 12.8, T - 12.8, lite(b, 0.4)); p.r(X + 1, Y + 1, T - 5, 0.7, b).r(X + 1, Y + 1, 0.7, T - 5, b).r(X + 2.4, Y + 2.4, 3, 0.7, lite(b, 0.35));
    }
    return lay(p.canvas);
  });
}
/** Mancha de luz de un foco: tres anillos lisos, sin degradé. */
export function spotCanvas(): HTMLCanvasElement { const w = 104, h = 52, p = new Px(w, h); for (const [k, a] of [[1, 0.3], [0.74, 0.35], [0.45, 0.5]]) for (let y = 0; y < h; y++) { const r = Math.sqrt(Math.max(0, 1 - ((y + 0.5 - h / 2) / (h / 2) / k) ** 2)) * k, n = Math.round((r * w) / 2 / 2) * 2; if (n) p.r(w / 2 - n, y, n * 2, 1, `rgba(255,255,255,${a})`); } return p.canvas; }
/** Resplandor redondo que se apaga de a poco, para sumar luz. */
export function haloCanvas(): HTMLCanvasElement {
  const n = 48, p = new Px(n, n), im = p.ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = Math.max(0, 1 - Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2)) ** 1.7; im.data.set([255, 255, 255, v * 255], (y * n + x) * 4); }
  p.ctx.putImageData(im, 0, 0); return p.canvas;
}
