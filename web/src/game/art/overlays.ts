import { C } from './palette';
import { Px } from './pixels';

/* Los textos de la gente no son parte del mapa: miden siempre lo mismo en pantalla, con cualquier zoom. */
const FACE = "'La Ofi Numeros', 'Jersey 15', 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', monospace";
let k = 1, SIZE = 16, LINE = 15, FONT = `${SIZE}px ${FACE}`;
/** Acompaña el tamaño de la interfaz. Los carteles ya hechos se vuelven a dibujar solos. */
export function setTextSize(n: number) { k = n; SIZE = Math.round(16 * n); LINE = Math.round(15 * n); FONT = `${SIZE}px ${FACE}`; }
export const textSize = () => k;
/** Hay que esperarla antes de dibujar: un cartel ya hecho no cambia de letra solo. */
export const loadFont = () => Promise.race([Promise.all(['16px "La Ofi Numeros"', '16px "Jersey 15"', '16px "Jersey 25"'].map((f) => document.fonts.load(f, 'A6'))), new Promise((r) => setTimeout(r, 3000))]).catch(() => {});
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
  const padX = Math.round(o.padX * k), padY = Math.round(o.padY * k), dot = o.dot ? 9 : 0, inner = dot + Math.max(...lines.map((l) => width(l.text))), w = (inner + padX * 2 + 1) & ~1, h = lines.length * LINE + padY * 2;
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!; canvas.width = w; canvas.height = h + (o.tail ? 5 : 0);
  const r = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  if (o.tail) {
    r(2, 0, w - 4, h, C.ink); r(0, 2, w, h - 4, C.ink); r(2, 2, w - 4, h - 4, o.bg);
    const m = w / 2; r(m - 5, h - 2, 10, 3, C.ink); r(m - 3, h + 1, 6, 2, C.ink); r(m - 1, h + 3, 2, 2, C.ink); r(m - 3, h - 2, 6, 2, o.bg); r(m - 1, h, 2, 2, o.bg);
  } else { r(0, 0, w, h, o.bg); if (o.line) r(1, h - 1, w - 2, 1, o.line); }
  if (o.dot) r(padX, (h >> 1) - 3, 6, 6, o.dot);
  g.font = FONT; g.textBaseline = 'alphabetic';
  lines.forEach((l, i) => { g.fillStyle = l.color; g.fillText(l.text, Math.round((w + dot - width(l.text)) / 2), padY + i * LINE + Math.round(12 * k)); });
  return canvas;
}
/** Globo de diálogo, de varios renglones si hace falta. */
export const bubbleCanvas = (text: string) => box(wrap(text, 170 * k).map((t) => ({ text: t, color: C.ink })), { bg: C.white, padX: 7, padY: 4, tail: true });
/** Cómo está alguien en la voz: '' = no está. */
export type VoiceMark = '' | 'npc' | 'open' | 'muted' | 'talking';
const DOTS: Record<VoiceMark, string | undefined> = { '': undefined, npc: undefined, open: C.slate, muted: C.red, talking: C.lime };
/** Llega como "marca|nombre", o "marca+|nombre" si sos vos: el tuyo va en amarillo, para encontrarte entre la gente. */
export function tagCanvas(text: string) {
  const at = text.indexOf('|'), mine = text[at - 1] === '+', mark = text.slice(0, mine ? at - 1 : at) as VoiceMark;
  if (mine) return box([{ text: text.slice(at + 1), color: C.ink }], { bg: C.gold, padX: 4, padY: 0, line: mark === 'talking' ? C.green : C.amber, dot: mark === 'talking' ? C.green : DOTS[mark] });
  return box([{ text: text.slice(at + 1), color: mark === 'talking' ? C.lime : mark === 'npc' ? C.gold : C.bone }], { bg: C.ink, padX: 4, padY: 0, line: mark === 'talking' ? C.lime : C.gold, dot: DOTS[mark] });
}
/** Dibujito que sube desde la cabeza de quien reacciona. */
export function emojiCanvas(icon: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 32;
  g.font = `24px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 16, 17);
  return c;
}
/** Cartel de un puesto: cómo se llama y de quién es. */
export const deskCanvas = (title: string, name: string) => box([{ text: title, color: C.gold }, { text: name, color: C.bone }], { bg: C.ink, padX: 5, padY: 1 });
export function arrowCanvas(): HTMLCanvasElement {
  const p = new Px(13, 11); p.ox = p.oy = 1;
  p.r(3, 0, 5, 4, C.gold).r(3, 0, 5, 1, C.cream).r(0, 4, 11, 1, C.gold).r(1, 5, 9, 1, C.gold).r(2, 6, 7, 1, C.amber).r(3, 7, 5, 1, C.amber).r(4, 8, 3, 1, C.amber);
  return p.outline().canvas;
}
/** El paquete de un reparto. */
export function parcelCanvas(): HTMLCanvasElement {
  const p = new Px(12, 11); p.ox = p.oy = 1;
  return p.r(0, 2, 10, 7, C.tan).r(7, 2, 3, 7, C.wood).r(0, 2, 10, 1, C.sand).r(4, 2, 2, 7, C.coral).r(3, 0, 1, 2, C.coral).r(6, 0, 1, 2, C.coral).outline().canvas;
}
/** Una bandeja con platos servidos. */
export function trayCanvas(): HTMLCanvasElement {
  const p = new Px(20, 11); p.ox = p.oy = 1;
  return p.r(0, 7, 18, 1, C.ice).r(1, 8, 16, 1, C.silver).r(2, 5, 6, 2, C.white).r(3, 3, 4, 2, C.coral).r(4, 2, 2, 1, C.gold).r(9, 5, 6, 2, C.white).r(10, 4, 4, 1, C.wood).r(10, 3, 2, 1, C.lime).r(15, 3, 2, 4, C.sky).outline().canvas;
}
/** Una caña con la línea en el agua. Se dibuja hacia la izquierda; bite = la punta se dobla. */
export function rodCanvas(bite: boolean): HTMLCanvasElement {
  const p = new Px(26, 34), top = bite ? 6 : 2;
  for (let x = 4; x <= 22; x++) p.r(x, Math.round(top + ((x - 4) / 18) ** (bite ? 0.6 : 1) * (18 - top)), 1, 2, x > 18 ? C.bark : C.wood);
  return p.r(4, top + 1, 1, 28 - top, C.white).r(3, 28, 3, 2, C.coral).r(3, 30, 3, 1, C.white).r(bite ? 0 : 2, 32, bite ? 9 : 5, 1, C.ice).canvas;
}
/** Óvalo de sombra, al triple de detalle como los muñecos: se muestra a un tercio. */
export function shadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 54; c.height = 24; g.scale(1, 24 / 54);
  const fade = g.createRadialGradient(27, 27, 14, 27, 27, 27); fade.addColorStop(0, C.ink); fade.addColorStop(1, `${C.ink}00`); g.fillStyle = fade; g.fillRect(0, 0, 54, 54); return c;
}
