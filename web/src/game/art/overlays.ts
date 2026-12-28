import { C } from './palette';
import { Px } from './pixels';
import { drawText } from './font';

/* Los textos de la gente no son parte del mapa: miden siempre lo mismo en pantalla, con cualquier zoom. */
const SIZE = 16, LINE = 15, FONT = `${SIZE}px VT323, 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', monospace`;
/** Hay que esperarla antes de dibujar: un cartel ya hecho no cambia de letra solo. */
export const loadFont = () => Promise.race([document.fonts.load(`${SIZE}px VT323`), new Promise((r) => setTimeout(r, 3000))]).catch(() => {});
const pen = document.createElement('canvas').getContext('2d')!;
const width = (t: string) => { pen.font = FONT; return Math.ceil(pen.measureText(t).width); };

/** Parte un texto en renglones; una palabra más larga que el renglón se corta. */
function wrap(text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const word of text.split(' ')) {
    if (line && width(`${line} ${word}`) <= max) { line += ` ${word}`; continue; }
    if (line) out.push(line);
    line = '';
    for (const ch of word) { if (line && width(line + ch) > max) { out.push(line); line = ''; } line += ch; }
  }
  return [...out, line];
}
/** Una caja con renglones centrados. El ancho es par, para que al centrarla caiga justo en los píxeles de la pantalla. */
function box(lines: { text: string; color: string }[], o: { bg: string; padX: number; padY: number; tail?: boolean; line?: string; dot?: string }) {
  const dot = o.dot ? 9 : 0, inner = dot + Math.max(...lines.map((l) => width(l.text))), w = (inner + o.padX * 2 + 1) & ~1, h = lines.length * LINE + o.padY * 2;
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!; canvas.width = w; canvas.height = h + (o.tail ? 5 : 0);
  const r = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  if (o.tail) {
    r(2, 0, w - 4, h, C.ink); r(0, 2, w, h - 4, C.ink); r(2, 2, w - 4, h - 4, o.bg);
    const m = w / 2; r(m - 5, h - 2, 10, 3, C.ink); r(m - 3, h + 1, 6, 2, C.ink); r(m - 1, h + 3, 2, 2, C.ink); r(m - 3, h - 2, 6, 2, o.bg); r(m - 1, h, 2, 2, o.bg);
  } else { r(0, 0, w, h, C.ink); if (o.line) r(1, h - 1, w - 2, 1, o.line); }
  if (o.dot) r(o.padX, (h >> 1) - 3, 6, 6, o.dot);
  g.font = FONT; g.textBaseline = 'alphabetic';
  lines.forEach((l, i) => { g.fillStyle = l.color; g.fillText(l.text, Math.round((w + dot - width(l.text)) / 2), o.padY + i * LINE + 12); });
  return canvas;
}
/** Globo de diálogo, de varios renglones si hace falta. */
export const bubbleCanvas = (text: string) => box(wrap(text, 170).map((t) => ({ text: t, color: C.ink })), { bg: C.white, padX: 7, padY: 4, tail: true });
/** Cómo está alguien en la voz: '' = no está. */
export type VoiceMark = '' | 'npc' | 'open' | 'muted' | 'talking';
const DOTS: Record<VoiceMark, string | undefined> = { '': undefined, npc: undefined, open: C.slate, muted: C.red, talking: C.lime };
/** Llega como "marca|nombre". */
export function tagCanvas(text: string) {
  const at = text.indexOf('|'), mark = text.slice(0, at) as VoiceMark;
  return box([{ text: text.slice(at + 1), color: mark === 'talking' ? C.lime : mark === 'npc' ? C.gold : C.bone }], { bg: C.ink, padX: 4, padY: 0, line: mark === 'talking' ? C.lime : C.gold, dot: DOTS[mark] });
}
/** Dibujito que sube desde la cabeza de quien reacciona. */
export function emojiCanvas(icon: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 32;
  g.font = `24px ${FONT.slice(FONT.indexOf('VT323'))}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 16, 17);
  return c;
}
/** Cartel de un puesto: cómo se llama y de quién es. */
export const deskCanvas = (title: string, name: string) => box([{ text: title, color: C.gold }, { text: name, color: C.bone }], { bg: C.ink, padX: 5, padY: 1 });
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
