import { C } from './palette';
import { K, dark, lite } from './texturas';

/** Carteles del mapa. Van a K píxeles por cada uno del mapa, como los muebles, con la misma letra que el resto del juego. */
const FACE = "'La Ofi Numeros', 'Jersey 15', monospace";
const pen = document.createElement('canvas').getContext('2d')!;
/** Ancho de un texto en píxeles finos. */
export const wide = (text: string, size: number) => { pen.font = `${size}px ${FACE}`; return Math.ceil(pen.measureText(text).width); };
/** Escribe centrado en (x, y), en píxeles finos. */
export function letter(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) { g.font = `${size}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y); }
/** Un lienzo cuyo tamaño cae justo en píxeles del mapa. */
function sheet(w: number, h: number) { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = Math.ceil(w / (K * 2)) * K * 2; c.height = Math.ceil(h / K) * K; return { c, g, w: c.width, h: c.height, r: (x: number, y: number, a: number, b: number, color: string) => { g.fillStyle = color; g.fillRect(x, y, a, b); } }; }
/** Inclina un cartel como la pared de la que cuelga. */
function slant(flat: HTMLCanvasElement) { const { c, g } = sheet(flat.width, flat.height + flat.width / 2); for (let x = 0; x < flat.width; x++) g.drawImage(flat, x, 0, 1, flat.height, x, x >> 1, 1, flat.height); return c; }

/** Cartel con el nombre de una sala. Va de frente para que se lea. */
export function plaque(name: string, color: string): HTMLCanvasElement {
  const { c, g, w, h, r } = sheet(wide(name, 32) + 40, 51); r(0, 0, w, h, C.ink); r(3, 3, w - 6, h - 6, C.night); r(3, 3, w - 6, 6, color); r(3, 3, w - 6, 2, lite(color, 0.35)); r(3, h - 9, w - 6, 6, color); r(3, h - 5, w - 6, 2, dark(color, 0.3));
  letter(g, name, w / 2, h / 2 + 1, 32, C.bone); return c;
}
/** Cartel de calle con el nombre de una zona. */
export function zoneSign(name: string): HTMLCanvasElement {
  const { c, g, w, h, r } = sheet(wide(name, 32) + 38, 48), white = '#dfeaff'; r(0, 0, w, h, C.ink); r(3, 3, w - 6, h - 6, '#23478c'); r(3, 3, w - 6, 2, '#3b63ad'); r(6, 6, w - 12, 2, white); r(6, h - 8, w - 12, 2, white); r(6, 6, 2, h - 12, white); r(w - 8, 6, 2, h - 12, white);
  letter(g, name, w / 2, h / 2 + 1, 32, C.white); return c;
}
/** Cartel luminoso de un local: letras de tubo y lamparitas alrededor. */
export function neonSign(name: string, color: string): HTMLCanvasElement {
  const { c, g, w, h, r } = sheet(wide(name, 60) + 66, 90); r(0, 0, w, h, C.ink); r(3, 3, w - 6, h - 6, dark(color, 0.25)); r(3, 3, w - 6, 2, lite(color, 0.4)); r(9, 9, w - 18, h - 18, C.ink); r(11, 11, w - 22, h - 22, '#231a38'); r(11, 11, w - 22, 3, '#1a1329');
  const bulb = (x: number, y: number) => { r(x - 1, y - 2, 3, 5, C.cream); r(x - 2, y - 1, 5, 3, C.cream); r(x, y - 1, 1, 1, '#ffffff'); };
  for (let x = 18; x < w - 12; x += 18) { bulb(x, 6); bulb(x, h - 7); } for (let y = 24; y < h - 18; y += 21) { bulb(6, y); bulb(w - 7, y); }
  g.globalAlpha = 0.16; for (const [a, b] of [[-4, 0], [4, 0], [0, -4], [0, 4], [-3, -3], [3, 3], [3, -3], [-3, 3]]) letter(g, name, w / 2 + a, h / 2 + 1 + b, 60, color); g.globalAlpha = 1;
  letter(g, name, w / 2, h / 2 + 3, 60, dark(color, 0.45)); letter(g, name, w / 2, h / 2 + 1, 60, lite(color, 0.12)); return slant(c);
}
/** Cartel sobre el ascensor: a qué piso lleva. */
export function liftSign(up: boolean): HTMLCanvasElement {
  const label = up ? 'Piso 2' : 'Piso 1', { c, g, w, h, r } = sheet(wide(label, 30) + 60, 42); r(0, 0, w, h, C.ink); r(3, 3, w - 6, h - 6, C.night); r(3, 3, w - 6, 2, C.slate); r(3, h - 5, w - 6, 2, C.slate);
  for (let i = 0; i < 10; i++) r(24 - i, up ? 16 + i : 26 - i, 2 + i * 2, 1, C.gold); letter(g, label, w / 2 + 13, h / 2 + 1, 30, C.gold); return c;
}
/** Los números del marcador van inclinados, como su cartel. */
export function scoreCanvas([a, b]: [number, number]): HTMLCanvasElement {
  const text = `${a}-${b}`, { c, g, w, h } = sheet(46 * K, 26 * K); let size = 54; while (wide(text, size) > w - 12) size -= 3;
  letter(g, text, w / 2, h / 2, size, C.lime); const out = document.createElement('canvas'), o = out.getContext('2d')!; out.width = w; out.height = 48 * K; for (let x = 0; x < w; x++) o.drawImage(c, x, 0, 1, h, x, x >> 1, 1, h); return out;
}
