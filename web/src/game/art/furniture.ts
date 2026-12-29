import type { ScreenKind } from '@la-ofi/core';
import atlas from '../../assets/atlas.json';
import { Iso } from './isopx';
import { BUILDINGS } from './buildings';

/** Textura donde están todos los muebles. La arma `npm run atlas` con los modelos de `hd/`. */
export const ATLAS = 'atlas';
/** Un dibujo y dónde queda, dentro de él, la esquina del fondo de su huella. Todo en píxeles del mapa. */
export interface Sprite {
  ox: number; oy: number; w: number; d: number;
  /** Tamaño del dibujo entero. */
  W: number; H: number;
  /** Lienzo propio, o lugar en el atlas: esquina y cuántos píxeles tiene por cada píxel del mapa. */
  canvas?: HTMLCanvasElement; cut?: { x: number; y: number; k: number };
}
const SHEET = atlas as unknown as Record<string, [x: number, y: number, W: number, H: number, ox: number, oy: number, w: number, d: number, k: number]>;
/** Dibujo en su propio lienzo. */
export const own = (g: { canvas: HTMLCanvasElement; ox: number; oy: number }, w: number, d: number) => ({ canvas: g.canvas, W: g.canvas.width, H: g.canvas.height, ox: g.ox, oy: g.oy, w, d }) satisfies Sprite;
export type Own = ReturnType<typeof own>;
export function atlasSprite(name: string): Sprite | null { const a = SHEET[name]; return a ? { cut: { x: a[0], y: a[1], k: a[8] }, W: a[2] / a[8], H: a[3] / a[8], ox: a[4], oy: a[5], w: a[6], d: a[7] } : null; }

/** Un dibujo por cuadro de animación. */
export function pieceFrames(kind: string): Sprite[] {
  const out: Sprite[] = []; for (let f = 0, s; (s = atlasSprite(`${kind}-${f}`)); f++) out.push(s);
  if (out.length) return out;
  const b = BUILDINGS[kind]; if (!b) throw new Error(`Sin dibujo: ${kind}`);
  const g = new Iso(b.w, b.d, b.h); b.draw(g); g.outline(); return [own(g, b.w, b.d)];
}
/** Las ventanas prendidas de un edificio, o null si no tiene. */
export function litPiece(kind: string): Sprite | null { if (atlasSprite(`${kind}-0`)) return null; const b = BUILDINGS[kind]; if (!b?.lit) return null; const g = new Iso(b.w, b.d, b.h); b.lit(g); return own(g, b.w, b.d); }
/** Caja suelta, para tabiques y marcos. */
export function boxSprite(w: number, d: number, h: number, faces: Parameters<Iso['box']>[6]) { const g = new Iso(w, d, h); g.box(0, 0, 0, w, d, h, faces); return own(g, w, d); }

const LOOKS: Record<ScreenKind, string> = { code: 'code', ui: 'ui', design: 'ui', text: 'text', terminal: 'terminal', shield: 'shield', lab: 'lab', ops: 'charts', tests: 'charts', charts: 'charts', graph: 'charts', sheet: 'charts', ceo: 'charts' };
/** Escritorio: el primer cuadro es apagado y los otros tres, trabajando. */
export const deskFrames = (kind: ScreenKind, facing: 'up' | 'down') => { const all = pieceFrames(facing === 'up' ? `desk-${LOOKS[kind]}` : kind === 'ceo' ? 'deskCeo' : 'deskDown'); return [0, 1, 2, 3].map((i) => all[i % all.length]); };
