import { Px } from './pixels';

/** Tipografía de 5×7 propia del mundo. Cada glifo son columnas; el bit 0 es la fila superior. */
const G: Record<string, string> = {
  A: '7C1211127C', B: '7F49494936', C: '3E41414122', D: '7F4141413E', E: '7F49494941', F: '7F09090901', G: '3E41495972', H: '7F0808087F',
  I: '417F41', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E',
  R: '7F09192946', S: '2649494932', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0304780403', Z: '6151494543',
  '0': '3E5149453E', '1': '427F40', '2': '6251494946', '3': '2241494936', '4': '1814127F10', '5': '2745454539', '6': '3C4A494931', '7': '0171090503', '8': '3649494936', '9': '064949291E',
  '!': '5F', '¡': '7D', '?': '0201590906', '¿': '30484D4020', '.': '40', ',': '4020', ':': '24', '-': '080808', '%': '2313086462', '/': '6010080403', '+': '08083E0808', '«': '0814221408', "'": '03',
};
const BASE: Record<string, [string, string]> = { Á: ['A', '´'], É: ['E', '´'], Í: ['I', '´'], Ó: ['O', '´'], Ú: ['U', '´'], Ñ: ['N', '~'], Ü: ['U', '¨'] };
const cols = (g: string) => g.match(/../g)!.map((h) => parseInt(h, 16));

export function textWidth(s: string) {
  let w = 0;
  for (const ch of s.toUpperCase()) w += ch === ' ' ? 3 : cols(G[BASE[ch]?.[0] ?? ch] ?? G['?']).length + 1;
  return Math.max(0, w - 1);
}
/** y es la línea superior de las mayúsculas; las tildes suben 2 px más. */
export function drawText(p: Px, s: string, x: number, y: number, color: string) {
  for (const ch of s.toUpperCase()) {
    if (ch === ' ') { x += 3; continue; }
    const [base, mark] = BASE[ch] ?? [ch, ''];
    const g = cols(G[base] ?? G['?']);
    g.forEach((c, i) => { for (let b = 0; b < 7; b++) if (c & (1 << b)) p.d(color, x + i, y + b); });
    const m = x + (g.length >> 1);
    if (mark === '´') p.d(color, m, y - 2, m + 1, y - 3);
    if (mark === '~') p.d(color, m - 2, y - 2, m - 1, y - 3, m, y - 2, m + 1, y - 2, m + 2, y - 3);
    if (mark === '¨') p.d(color, m - 1, y - 2, m + 1, y - 2);
    x += g.length + 1;
  }
}

/** Deja solo lo que esta tipografía sabe dibujar: sin emojis, y con las letras raras en su versión simple. */
export function plain(s: string): string {
  const known = (c: string) => c === ' ' || c in G || c in BASE;
  const out = [...s.toUpperCase()].map((c) => (known(c) ? c : [...c.normalize('NFKD')].filter(known).join(''))).join('').replace(/ +/g, ' ').trim();
  return out || '...';
}
