import type { ScreenKind } from '@la-ofi/core';
import atlas from '../../assets/atlas.json';
import casas from '../../assets/casas.json';
import nueva from '../../assets/nueva.json';
import { Iso, shade } from './isopx';
import { K } from './texturas';
import { BUILDINGS } from './buildings';
import { FRONT_ART } from './frentes';
import { SHOP_ART } from './negocios';

/** Textura donde están todos los muebles. La arma `npm run atlas` con los modelos de `hd/`. */
export const ATLAS = 'atlas';
/** Las casas, y los dibujos de la ciudad nueva, van en otras hojas que arma `npm run kenney`. */
export const CASAS = 'casas';
export const NUEVA = 'nueva';
/** Un dibujo y dónde queda, dentro de él, la esquina del fondo de su huella. Todo en píxeles del mapa. */
export interface Sprite {
  ox: number; oy: number; w: number; d: number;
  /** Tamaño del dibujo entero. */
  W: number; H: number;
  /** Lienzo propio, o lugar en el atlas: esquina y cuántos píxeles tiene por cada píxel del mapa. */
  canvas?: HTMLCanvasElement; /** Cuántos píxeles tiene el lienzo por cada uno del mapa. */ k?: number; cut?: { x: number; y: number; k: number; sheet: string };
}
type Sheet = Record<string, [x: number, y: number, W: number, H: number, ox: number, oy: number, w: number, d: number, k: number]>;
const SHEETS = [[ATLAS, atlas], [CASAS, casas], [NUEVA, nueva]] as unknown as [string, Sheet][];
/** Dibujo en su propio lienzo. */
export const own = ({ canvas, ox, oy, k = 1 }: { canvas: HTMLCanvasElement; ox: number; oy: number; k?: number }, w: number, d: number) => ({ canvas, k, W: canvas.width / k, H: canvas.height / k, ox: ox / k, oy: oy / k, w, d }) satisfies Sprite;
export type Own = ReturnType<typeof own>;
export function atlasSprite(name: string): Sprite | null { const [sheet, all] = SHEETS.find(([, s]) => s[name]) ?? [ATLAS, {}], a = all[name]; return a ? { cut: { x: a[0], y: a[1], k: a[8], sheet }, W: a[2] / a[8], H: a[3] / a[8], ox: a[4], oy: a[5], w: a[6], d: a[7] } : null; }

/** Un dibujo por cuadro de animación. */
export function pieceFrames(kind: string): Sprite[] {
  const out: Sprite[] = []; for (let f = 0, s; (s = atlasSprite(`${kind}-${f}`)); f++) out.push(s);
  if (out.length) return out;
  const b = SHOP_ART[kind] ?? BUILDINGS[kind] ?? FRONT_ART[kind]; if (!b) throw new Error(`Sin dibujo: ${kind}`);
  const g = new Iso(b.w, b.d, b.h, 1, K); b.draw(g); g.outline().outline(); return [own(g, b.w, b.d)];
}
/** Las ventanas prendidas de un edificio, o null si no tiene. */
export function litPiece(kind: string, image: (sheet: string) => CanvasImageSource): Sprite | null {
  const n = atlasSprite(`${kind}Luz-0`); if (n?.cut) { const c = document.createElement('canvas'), g = c.getContext('2d')!, { x, y, k, sheet } = n.cut; c.width = n.W; c.height = n.H; g.imageSmoothingEnabled = false; g.drawImage(image(sheet), x, y, n.W * k, n.H * k, 0, 0, n.W, n.H); return { ...n, cut: undefined, canvas: c }; }
  if (atlasSprite(`${kind}-0`)) return null; const b = SHOP_ART[kind] ?? BUILDINGS[kind] ?? FRONT_ART[kind]; if (!b?.lit) return null; const g = new Iso(b.w, b.d, b.h); b.lit(g); return own(g, b.w, b.d); }
/** Caja suelta, para tabiques y marcos, con el canto de arriba biselado. Los dibujos de las caras van a K píxeles por cada uno del mapa. */
export function boxSprite(w: number, d: number, h: number, faces: { top?: string; south?: string | HTMLCanvasElement; east?: string | HTMLCanvasElement }) {
  const g = new Iso(w, d, h, 1, K), e = 1 / K, { top } = faces; g.box(0, 0, 0, w, d, h, { south: faces.south, east: faces.east });
  if (top) g.top(0, 0, h, w, d, shade(top, 1.25)).top(e, e, h, w - e, d - e, shade(top, 0.8)).top(e, e, h, w - e * 2, d - e * 2, top); return own(g, w, d);
}

const LOOKS: Record<ScreenKind, string> = { code: 'code', ui: 'ui', design: 'ui', text: 'text', terminal: 'terminal', shield: 'shield', lab: 'lab', ops: 'charts', tests: 'charts', charts: 'charts', graph: 'charts', sheet: 'charts', ceo: 'charts' };
/** Escritorio: el primer cuadro es apagado y los otros tres, trabajando. */
export const deskFrames = (kind: ScreenKind, facing: 'up' | 'down') => { const all = pieceFrames(facing === 'up' ? `desk-${LOOKS[kind]}` : kind === 'ceo' ? 'deskCeo' : 'deskDown'); return [0, 1, 2, 3].map((i) => all[i % all.length]); };
