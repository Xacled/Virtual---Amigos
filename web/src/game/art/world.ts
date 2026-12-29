import { ALL_ROOMS, CORRIDOR, DANCE_FLOOR, ENTRANCE, type Floor, LIFT, MAP_H, MAP_W, type Place, type Screen, type RoomId, floorAt } from '@la-ofi/core';
import { EDGE, GROUND, LOW, RISE, T, WALL, iso } from '../iso';
import { type Own, type Sprite, boxSprite, own } from './furniture';
import { Iso, lay, lean, shade } from './isopx';
import { C } from './palette';
import { Px, seeded } from './pixels';
import { drawText, textWidth } from './font';

interface Theme { floor: (p: Px, x: number, y: number, w: number, h: number) => void; wall: string; wallDark: string; wallLight: string; dado?: string; color: string }

const planks = (a: string, b: string, line: string) => (p: Px, x: number, y: number, w: number, h: number) => {
  p.r(x, y, w, h, a);
  for (let j = 0; j < h; j += 8) {
    p.r(x, y + j + 7, w, 1, line);
    for (let i = (j % 16) * 2 + 6; i < w; i += 40) p.r(x + i, y + j, 1, 7, line);
    for (let i = (j * 5) % 40; i < w; i += 56) p.r(x + i, y + j + 3, Math.min(9, w - i), 1, b);
  }
};
const checker = (a: string, b: string, size: number, edge?: string) => (p: Px, x: number, y: number, w: number, h: number) => {
  for (let j = 0; j < h; j += size) for (let i = 0; i < w; i += size) {
    p.r(x + i, y + j, Math.min(size, w - i), Math.min(size, h - j), ((i + j) / size) % 2 ? a : b);
    if (edge) p.d(edge, x + i, y + j);
  }
};
const carpet = (a: string, b: string, c: string) => (p: Px, x: number, y: number, w: number, h: number) => {
  p.r(x, y, w, h, a);
  for (let j = 0; j < h; j += 4) for (let i = (j % 8) / 2; i < w; i += 4) p.d((i * 3 + j * 5) % 7 ? b : c, x + i, y + j);
};
const parquet = (a: string, b: string, line: string) => (p: Px, x: number, y: number, w: number, h: number) => {
  for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16) {
    const v = ((i + j) / 16) % 2 === 0;
    p.r(x + i, y + j, 16, 16, v ? a : b);
    for (let k = 3; k < 16; k += 4) v ? p.r(x + i, y + j + k, 16, 1, line) : p.r(x + i + k, y + j, 1, 16, line);
  }
};

export const THEMES: Record<RoomId, Theme> = {
  direccion: { floor: parquet('#8a5340', '#7f4a3a', '#6b3d33'), wall: '#8c3448', wallDark: '#6a2439', wallLight: '#a84a58', dado: C.brown, color: C.coral },
  sistemas: { floor: carpet('#40567d', '#4a6390', '#567ba6'), wall: '#2f6f74', wallDark: '#235458', wallLight: '#459390', color: C.sky },
  laboratorio: { floor: checker('#c6d6d0', '#d9e5dc', 16, '#aebfbb'), wall: '#7b69ad', wallDark: '#5c4c8c', wallLight: '#9a88c8', dado: C.silver, color: C.lilac },
  biblioteca: { floor: checker('#e6a673', '#efb985', 16, '#cf8f60'), wall: '#e08a4a', wallDark: '#bd6a3a', wallLight: '#f2a764', color: C.gold },
  administracion: { floor: carpet('#3c6e5a', '#467d66', '#5a9478'), wall: '#d9bd85', wallDark: '#b89662', wallLight: '#ecd6a2', dado: C.wood, color: C.leaf },
  taller: { floor: planks('#d9a56c', '#e6b880', '#bd8653'), wall: '#cc7f98', wallDark: '#a85f7d', wallLight: '#e39cb0', color: C.pink },
  reuniones: { floor: planks('#8f6a4e', '#9d785a', '#73533e'), wall: '#3f5a86', wallDark: '#2e4468', wallLight: '#5673a3', dado: C.bark, color: C.sky },
  fiestas: { floor: planks('#4a3260', '#573c70', '#38264c'), wall: '#6a3a80', wallDark: '#4e2a62', wallLight: '#84509c', color: C.gold },
  comedor: { floor: checker('#efe0c0', '#a9cbb0', 16, '#93b39b'), wall: '#5f9a86', wallDark: '#477a6c', wallLight: '#79b39c', dado: C.bone, color: C.gold },
  resto: { floor: checker('#f0dcb8', '#c9604f', 16, '#a94c40'), wall: '#d98f5a', wallDark: '#b0683f', wallLight: '#eeb07a', dado: C.brown, color: C.coral },
  libros: { floor: parquet('#b98050', '#ad7547', '#8f5d39'), wall: '#5d8a6c', wallDark: '#446a54', wallLight: '#78a584', dado: C.wood, color: C.leaf },
  cine: { floor: carpet('#4a2438', '#5b2c44', '#6d3a52'), wall: '#6a2439', wallDark: '#4e1a2c', wallLight: '#8c3448', color: C.gold },
  disco: { floor: checker('#2e2148', '#3a2a5a', 16, '#4d3a75'), wall: '#3b2566', wallDark: '#2a194c', wallLight: '#54368a', color: C.pink },
  terraza: { floor: planks('#b89a78', '#c6aa88', '#957a5e'), wall: '#b0604c', wallDark: '#8c4640', wallLight: '#c27058', color: C.leaf },
};
const CAP = '#3a2c50', CAP_HI = '#584470', BRICK = '#b0604c', PLINTH = 5;
const HALLS: Record<number, Pick<Theme, 'wall' | 'wallDark' | 'wallLight' | 'dado'>> = {
  1: { wall: '#c9a87c', wallDark: '#a07f5c', wallLight: '#dcc095', dado: C.pine }, 2: { wall: '#7fa3a0', wallDark: '#5f827f', wallLight: '#9abdb6', dado: C.bark },
};

/** Empapelado de una pared del fondo, visto de frente. */
export function wallFace(p: Px, x: number, w: number, t: Pick<Theme, 'wall' | 'wallDark' | 'wallLight' | 'dado'>) {
  p.r(x, 0, w, WALL, t.wall);
  for (let i = 4; i < w; i += 8) p.r(x + i, 0, 1, WALL, t.wallLight);
  p.r(x, 0, w, 3, t.wallDark);
  if (t.dado) { p.r(x, WALL - 13, w, 13, t.dado).r(x, WALL - 13, w, 1, C.sand); for (let i = 3; i < w - 6; i += 12) p.r(x + i, WALL - 9, 8, 1, C.bark); }
  p.r(x, WALL - 4, w, 4, C.bark).r(x, WALL - 4, w, 1, C.brown);
}
export function windowOn(p: Px, x: number, y: number, w = 24) {
  p.r(x - 1, y - 1, w + 2, 20, C.ink).r(x, y, w, 18, C.bone).r(x + 2, y + 2, w - 4, 14, C.sky).r(x + 2, y + 10, w - 4, 6, C.ice);
  p.r(x + 5, y + 4, 6, 2, C.white).r(x + w - 9, y + 6, 5, 2, C.white).r(x + (w >> 1) - 1, y + 2, 2, 14, C.bone).r(x + 2, y + 8, w - 4, 1, C.bone).r(x - 2, y + 18, w + 4, 2, C.sand);
}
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

/** Cartel con el nombre de la sala. Va de frente para que se lea. */
export function plaque(room: Place): HTMLCanvasElement {
  const w = textWidth(room.name) + 12, p = new Px(w + 2, 17), col = THEMES[room.id].color;
  p.r(0, 0, w + 2, 17, C.ink).r(1, 1, w, 15, C.night).r(1, 1, w, 2, col).r(1, 14, w, 2, col);
  drawText(p, room.name, 7, 6, C.bone);
  return p.canvas;
}

/** Una planta del paisaje: dónde se apoya, en píxeles del dibujo que la contiene, y cuál es. */
export type Plant = [x: number, y: number, kind: 'treeA' | 'treeB' | 'treeC' | 'treeD' | 'treeE' | 'bush'];
/** Pinta la sombra; el árbol lo pone la escena. */
export function tree(p: Px, x: number, y: number, v: number): Plant { for (const [a, b] of [[19, 7], [17, 6], [14, 4.6]]) for (let j = -Math.floor(b); j < b; j++) { const w = Math.round(a * Math.sqrt(1 - (j / b) ** 2)); p.r(x - w + 2, y + j, w * 2, 1, 'rgba(26,20,35,.08)'); } return [x, y, v % 19 === 4 ? 'treeC' : v % 7 === 5 ? 'treeD' : v % 5 === 1 ? 'treeB' : v % 3 ? 'treeE' : 'treeA']; }


const px = (tiles: number) => Math.round(tiles * T);
const rooms = (floor: Floor) => ALL_ROOMS.filter((r) => floorAt(r.floor.x) === floor);

/** El piso visto desde arriba, con sus alfombras. Después se lo acuesta. */
function flatFloor(floor: Floor): HTMLCanvasElement {
  const p = new Px(MAP_W * T, MAP_H * T), f1 = floor.id === 1, x1 = px(EDGE.x1), y1 = px(EDGE.y1);
  p.r(x1, y1, px(EDGE.x2) - x1, px(EDGE.y2) - y1, CAP);
  const rug = (x: number, y: number, w: number, h: number, a: string, b: string, hi: string) => p.r(x, y, w, h, b).r(x + 2, y + 2, w - 4, h - 4, a).r(x + 4, y + 4, w - 8, 1, hi).r(x + 4, y + h - 5, w - 8, 1, hi).r(x + 4, y + 4, 1, h - 8, hi).r(x + w - 5, y + 4, 1, h - 8, hi);
  const cx = CORRIDOR.x * T, cy = CORRIDOR.y * T, cw = CORRIDOR.w * T, ch = CORRIDOR.h * T;
  checker(...(f1 ? ['#e3d2b0', '#d8c49e', 16, '#bda680'] : ['#d3c3cf', '#c5b3c3', 16, '#a894a8']) as [string, string, number, string])(p, cx, cy - 8, cw + 8, ch + 16);
  if (f1) rug(cx + 34, cy + 22, cw - 40, 26, '#4d5f96', C.navy, C.gold); else rug(cx + 34, cy + 22, cw - 60, 26, '#8a3a5c', C.wine, C.gold);
  p.ox = -floor.x * T;
  for (const r of rooms(floor)) {
    const x = r.floor.x * T, y = r.floor.y * T, w = r.floor.w * T, h = r.floor.h * T;
    p.ctx.save(); p.ctx.beginPath(); p.ctx.rect(x + p.ox - 8, y - 8, w + 16, h + 16); p.ctx.clip();
    THEMES[r.id].floor(p, x - 16, y - 16, w + 32, h + 32);
    p.ctx.restore();
    if (r.id === 'direccion') rug(x + 10, y + 12, 70, 56, C.red, C.wine, C.gold);
    if (r.id === 'sistemas') rug(x + 188, y + 38, 50, 34, C.plum, C.night, C.lilac);
    if (r.id === 'biblioteca') rug(x + 114, y + 34, 70, 42, C.green, C.pine, C.lime);
    if (r.id === 'taller') rug(x + 6, y + 58, 76, 34, '#8a4f88', C.plum, C.pink);
    if (r.id === 'laboratorio') for (let i = 0; i < 44; i += 4) p.r(x + 122 + i, y + 40, 4, 3, i % 8 ? C.ink : C.gold).r(x + 122 + i, y + 68, 4, 3, i % 8 ? C.ink : C.gold);
    if (r.id === 'reuniones') rug(x + 38, y + 14, 180, 70, '#40567d', C.navy, C.gold);
    if (r.id === 'fiestas') p.r(DANCE_FLOOR.x * T - 3, DANCE_FLOOR.y * T - 3, DANCE_FLOOR.w * T + 6, DANCE_FLOOR.h * T + 6, C.gold);
    // Umbral de la puerta
    const dx = r.door.x * T, dy = r.door.y * T;
    p.r(dx, dy, 32, 16, C.wood).r(dx + 3, dy + 3, 26, 10, THEMES[r.id].wallDark).r(dx + 5, dy + 5, 22, 6, THEMES[r.id].color);
  }
  p.ox = 0;
  if (f1) p.r(ENTRANCE.x * T, ENTRANCE.y * T, T, ENTRANCE.h * T, C.red).r(ENTRANCE.x * T, ENTRANCE.y * T + 4, 7, ENTRANCE.h * T - 8, C.coral);
  p.r(cx - 2, LIFT.y * T, 3, 32, C.gold);
  // Sombra al pie de las paredes altas
  for (const [n, a] of [[8, 0.16], [4, 0.18]] as const) p.r(x1, 7 * T, px(EDGE.x2) - x1, n, `rgba(26,20,35,${a})`).r(cx, y1, n, px(EDGE.y2) - y1, `rgba(26,20,35,${a})`);
  return p.canvas;
}

const brick = (w: number, h: number, windows: boolean) => {
  const p = new Px(w, h);
  p.r(0, 0, w, h, BRICK);
  for (let j = 0; j < h; j += 4) { p.r(0, j + 3, w, 1, '#8c4640'); for (let i = (j % 8) * 1.5; i < w; i += 12) p.r(i, j, 1, 3, '#8c4640'); }
  p.r(0, 0, w, 3, '#7a3a3c').r(0, h - 3, w, 3, C.slate);
  if (windows) for (let i = 22; i < w - 34; i += 56) windowOn(p, i, 9, 28);
  return p.canvas;
};

/** Losa, fachada y paredes del fondo de un piso. El origen del lienzo es la esquina (0, 0) de ese piso. */
export function paintFloor(floor: Floor): Own & { plants: Plant[] } {
  const plants: Plant[] = [];
  const f1 = floor.id === 1, below = f1 ? PLINTH : RISE, g = new Iso(MAP_W * T, MAP_H * T, WALL + 40, 60);
  const x1 = px(EDGE.x1), y1 = px(EDGE.y1), x2 = px(EDGE.x2), y2 = px(EDGE.y2), w = x2 - x1, d = y2 - y1;
  // Sombra sobre el pasto
  g.top(x1 + 10, y1 + 22, -below, w, d - 10, 'rgba(26,20,35,.22)');
  const side = brick(d, below, !f1);
  if (!f1) {
    // La puerta de calle, vista desde afuera
    const p = new Px(64, below), at = y2 - (ENTRANCE.y + ENTRANCE.h) * T - 8;
    p.r(0, 3, 64, below - 3, BRICK).r(6, 10, 52, below - 10, C.ink).r(7, 11, 50, below - 11, C.gold).r(10, 14, 44, below - 14, C.bark).r(12, 16, 19, below - 18, C.sky).r(33, 16, 19, below - 18, C.sky).r(12, 16, 19, 3, C.ice).r(33, 16, 19, 3, C.ice).r(28, 34, 2, 8, C.gold).r(34, 34, 2, 8, C.gold).r(3, 6, 58, 4, C.red);
    side.getContext('2d')!.drawImage(p.canvas, at, 0);
  }
  g.south(x1, y2, -below, w, below, brick(w, below, !f1)).east(x2, y1, -below, d, below, side);
  g.px.img(lay(flatFloor(floor)), g.ox - MAP_H * T, g.oy);
  const rs = rooms(floor), hall = HALLS[floor.id], north = new Px(w, WALL), west = new Px(d, WALL);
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
  for (let x = x1 + 14; x < x2 - 8; x += 50) plants.push([g.ox + x - y2 - 2, g.oy + Math.floor((x + y2) / 2) + 12 + (f1 ? 0 : RISE), 'bush']);
  return { ...own(g, MAP_W * T, MAP_H * T), plants };
}

export interface Part { sprite: Sprite; x: number; y: number }
/** Tabiques, frentes recortados, barandas y marcos de puertas: van sueltos para que la gente pase por detrás y por delante. */
export function lowWalls(floor: Floor): Part[] {
  const out: Part[] = [], rs = rooms(floor), th = 0.375, hall = HALLS[floor.id];
  const add = (x: number, y: number, w: number, d: number, south: string | HTMLCanvasElement, east: string | HTMLCanvasElement, top: string | undefined = CAP_HI, h = LOW) => { if (w > 0 && d > 0) out.push({ sprite: boxSprite(px(w), px(d), h, { top, south, east }), x: floor.x + x, y }); };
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
    const rail = (n: number) => { const p = new Px(px(n), 15); p.r(0, 0, p.w, 2, C.white).r(0, 11, p.w, 1, C.bone); for (let i = 1; i < p.w; i += 6) p.r(i, 0, 2, 15, C.bone); return p.canvas; };
    add(edge, EDGE.y2 - 0.125, EDGE.x2 - edge, 0.125, rail(EDGE.x2 - edge), C.bone, C.white, 15);
    add(EDGE.x2 - 0.125, 18.5, 0.125, EDGE.y2 - 18.5, C.bone, rail(EDGE.y2 - 18.5), C.white, 15);
  }
  return out;
}

/** El terreno: pasto, camino y árboles. */
export function paintGround(): { canvas: HTMLCanvasElement; plants: Plant[] } {
  const p = new Px(GROUND.w, GROUND.h), rnd = seeded(11), W = p.w, H = p.h;
  p.r(0, 0, W, H, '#6fae55');
  for (let i = 0; i < 9000; i++) { const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H); p.d(rnd() < 0.5 ? '#80c060' : '#5b9a4c', x, y, x + 1, y - 1, x + 2, y); }
  for (let i = 0; i < 300; i++) { const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H); p.d([C.cream, C.pink, C.white, C.mist][i % 4], x, y - 1, x - 1, y, x + 1, y, x, y + 1).d(C.amber, x, y); }
  // Camino de baldosas hasta la entrada
  const long = 60, path = new Px(long * T, ENTRANCE.h * T);
  for (let i = 0; i < long; i++) for (let j = 0; j < 3; j++) path.blob(i * 16 + (j % 2 ? 8 : 0), j * 16 + 1, 15, 14, (i + j) % 2 ? '#d8c39a' : '#cbb389');
  const o = iso(EDGE.x2, ENTRANCE.y, -PLINTH);
  p.img(lay(path.canvas), Math.round(o.x - GROUND.x - ENTRANCE.h * T), Math.round(o.y - GROUND.y));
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
    const h = WALL - 8, p = new Px(32, h), w = 16 - Math.round((k / LIFT_STEPS) * 14);
    for (const x of [0, 32 - w]) p.r(x, 0, w, h, C.ink).r(x + 1, 1, Math.max(0, w - 2), h - 2, C.grey).r(x + 1, 1, Math.min(3, Math.max(0, w - 2)), h - 2, C.silver).r(x + 1, 24, Math.max(0, w - 2), 1, C.slate);
    const g = new Iso(1, 32, h); g.east(1, 0, 0, 32, h, p.canvas);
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

/** Cartel sobre el ascensor. */
export function liftSign(floor: Floor): HTMLCanvasElement {
  const label = floor.id === 1 ? 'PISO 2' : 'PISO 1', w = textWidth(label) + 18, p = new Px(w, 14);
  p.r(0, 0, w, 14, C.ink).r(1, 1, w - 2, 12, C.night).r(1, 1, w - 2, 1, C.slate).r(1, 12, w - 2, 1, C.slate);
  for (let i = 0; i < 4; i++) { const y = floor.id === 1 ? 5 + i : 8 - i; p.r(7 - i, y, 1 + i * 2, 1, C.gold); }
  drawText(p, label, 14, 4, C.gold);
  return p.canvas;
}
/** Cuántos dibujos distintos hace la pista: cambia uno por tiempo de la música. */
export const DANCE_LOOKS = 16;
/** Pista de baile: apagada, y después anillos, diagonales, damero, barras y corazón latiendo. */
export function danceFloorFrames(): HTMLCanvasElement[] {
  const cs = [['#d9414f', '#f2706a'], ['#d98a2b', '#f5bf45'], ['#4f9e4c', '#8fce5c'], ['#2f7fc4', '#62b4e6'], ['#7f4fc0', '#a97fe0'], ['#c9508f', '#ee8fb0']], off = [['#34264e', '#453563'], ['#2a1f42', '#3a2c55']], { w, h } = DANCE_FLOOR;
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
    const p = new Px(w * T, h * T);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = n ? lit(n - 1, x, y) : -1, [a, b] = l < 0 ? off[(x + y) % 2] : cs[l]; p.r(x * T, y * T, T, T, C.ink).r(x * T, y * T, T - 1, T - 1, a).r(x * T + 1, y * T + 1, T - 5, 2, b).r(x * T + 1, y * T + 1, 2, T - 5, b); if (l >= 0) p.r(x * T + 6, y * T + 6, 4, 4, b); }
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
