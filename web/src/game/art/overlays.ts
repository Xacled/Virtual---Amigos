import { C } from './palette';
import { Px } from './pixels';
import { drawText, plain, textWidth } from './font';

/** Parte un texto en renglones; una palabra más larga que el renglón se corta. */
function wrap(text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (let word of plain(text).split(' ')) {
    if (line && textWidth(`${line} ${word}`) <= max) { line += ` ${word}`; continue; }
    if (line) out.push(line);
    while (textWidth(word) > max) { let n = word.length; while (textWidth(word.slice(0, n)) > max) n--; out.push(word.slice(0, n)); word = word.slice(n); }
    line = word;
  }
  return [...out, line];
}

/** Globo de diálogo, de varios renglones si hace falta. */
export function bubbleCanvas(text: string): HTMLCanvasElement {
  const lines = wrap(text, 116), w = Math.max(...lines.map(textWidth)) + 9, h = 4 + lines.length * 10, p = new Px(w + 2, h + 6);
  p.ox = 1; p.oy = 1;
  p.blob(0, 0, w, h, C.white).r((w >> 1) - 2, h, 4, 1, C.white).r((w >> 1) - 1, h + 1, 2, 1, C.white);
  p.outline();
  lines.forEach((l, i) => drawText(p, l, 5, 4 + i * 10, C.ink));
  return p.canvas;
}
/** Cartel de un puesto: cómo se llama y de quién es. */
export function deskCanvas(title: string, name: string): HTMLCanvasElement {
  const a = plain(title), b = plain(name), w = Math.max(textWidth(a), textWidth(b)) + 8, p = new Px(w, 25);
  p.r(0, 0, w, 25, C.ink).r(1, 1, w - 2, 23, C.night).r(1, 1, w - 2, 1, C.gold);
  drawText(p, a, (w - textWidth(a)) >> 1, 5, C.gold); drawText(p, b, (w - textWidth(b)) >> 1, 15, C.bone);
  return p.canvas;
}
export function tagCanvas(name: string): HTMLCanvasElement {
  const text = plain(name);
  const w = textWidth(text) + 6, p = new Px(w, 13);
  p.r(0, 0, w, 13, C.ink).r(1, 12, w - 2, 1, C.gold);
  drawText(p, text, 3, 4, C.bone);
  return p.canvas;
}
/** Tecla de acción sobre lo que se puede usar. */
export function keyCanvas(): HTMLCanvasElement {
  const p = new Px(15, 16);
  p.blob(0, 0, 15, 16, C.ink).blob(1, 1, 13, 11, C.white).r(2, 12, 11, 2, C.silver);
  drawText(p, 'E', 5, 3, C.ink);
  return p.canvas;
}
export function arrowCanvas(): HTMLCanvasElement {
  const p = new Px(13, 11); p.ox = p.oy = 1;
  p.r(3, 0, 5, 4, C.gold).r(3, 0, 5, 1, C.cream).r(0, 4, 11, 1, C.gold).r(1, 5, 9, 1, C.gold).r(2, 6, 7, 1, C.amber).r(3, 7, 5, 1, C.amber).r(4, 8, 3, 1, C.amber);
  return p.outline().canvas;
}
export function shadowCanvas(): HTMLCanvasElement { const p = new Px(16, 6); p.r(2, 0, 12, 6, C.ink).r(0, 1, 16, 4, C.ink); return p.canvas; }
