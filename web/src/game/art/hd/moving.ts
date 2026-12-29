import { C } from '../palette';
import { type M } from './indoor';
import { container } from './outdoor';
import { type Face, type Kit, type Model, art, dk } from './kit';

/** Hacia dónde mira: a lo largo de x o de y, y si se le ve el frente. Los nombres son `car-<pintura>-<cruza><frente>`. */
export const PAINTS: [color: string, bus: boolean][] = [['#e8685a', false], ['#4b90cf', false], ['#2f3148', false], ['#5fae5c', false], ['#4778b8', true], ['#ece4d4', false], ['#a27bd0', false], ['#cf4a50', true]];
const TAXI = 2, WIDE = 20, GLASS = '#33405c', TIRE = '#2b2b3e';

/** Se arma como si fuera hacia adelante (u) y después se gira. Las caras: la de adelante o atrás y la del costado, con u contada desde la cola. */
function turner(k: Kit, long: number, turned: boolean, ahead: boolean) {
  const place = (u: number, v: number, lu: number, lv: number) => { const a = ahead ? u : long - u - lu, b = ahead === turned ? WIDE - v - lv : v; return turned ? { x: b, y: a, w: lv, d: lu } : { x: a, y: b, w: lu, d: lv }; };
  return {
    box(u: number, v: number, z: number, lu: number, lv: number, h: number, c: string, r: number, f: { side?: Face; end?: Face; top?: string } = {}) {
      const p = place(u, v, lu, lv), side: Face = (s, t) => f.side?.(ahead !== turned ? s : lu - s, t), t: Face = () => f.top;
      return k.soft(p.x, p.y, z, p.w, p.d, h, c, r, turned ? { s: f.end, e: side, t } : { s: side, e: f.end, t });
    },
    wheel(u: number, r: number) { for (const v of [0.6, WIDE - 0.6]) { const a = place(u, v, 0, 0), m = place(u, v < 9 ? 4 : WIDE - 4, 0, 0), o = place(u, v < 9 ? 0.2 : WIDE - 0.2, 0, 0); k.join(() => k.rod([a.x, a.y, r], [m.x, m.y, r], r, TIRE).rod([a.x, a.y, r], [o.x, o.y, r], r * 0.56, '#c3c7d4').rod([o.x, o.y, r], [a.x, a.y, r], r * 0.2, '#6a7090')); } },
  };
}
const car = (paint: number, turned: boolean, ahead: boolean): Model => {
  const [c, bus] = PAINTS[paint], long = bus ? 76 : 42, taxi = paint === TAXI, roof = taxi ? '#f5bf45' : c;
  return { w: turned ? WIDE : long, d: turned ? long : WIDE, h: bus ? 36 : 24, draw: (k) => {
    const t = turner(k, long, turned, ahead);
    if (bus) {
      t.wheel(15, 4); t.wheel(58, 4);
      t.box(0, 1.4, 3, long, 17.2, 28, c, 1.8, {
        top: '#e8eaf2',
        side: art(long, 28, null, (a) => { a.r(0, 15.6, long, 1.2, '#f5bf45').r(0, 17.2, long, 1, '#fff4e0').r(0, 25, long, 3, dk(c, 0.7)); for (let i = 0; i < 6; i++) a.p(4 + i * 10.6, 5, 9, 8.6, GLASS).line(6 + i * 10.6, 12, 10 + i * 10.6, 6, '#6f86ad', 0.8); a.p(68, 5, 5.4, 19, GLASS).r(70.6, 5, 0.5, 19, dk(c, 0.6)); a.o(15, 27, 5.4, 5.4, dk(c, 0.45)).o(58, 27, 5.4, 5.4, dk(c, 0.45)); }),
        end: art(17.2, 28, null, (a) => { a.p(1.6, 5, 14, 9.6, GLASS).line(4, 13, 9, 6, '#6f86ad', 1).p(3, 1.4, 11.2, 2.4, '#1d2036'); if (ahead) a.text('LA OFI', 8.6, 1.7, '!#ffd76a', 1 / 3); a.r(0, 16.4, 17.2, 1.2, '#f5bf45').p(1.6, 19.4, 3.4, 2.4, ahead ? '!#fff3c4' : '#ff6a5a').p(12.2, 19.4, 3.4, 2.4, ahead ? '!#fff3c4' : '#ff6a5a').p(6.4, 20, 4.4, 1.8, C.white).r(0, 24.4, 17.2, 1.6, '#aeb4c2'); }),
      });
      t.box(16, 5, 31, 14, 10, 1.8, '#c9cedb', 0.7); t.box(46, 5, 31, 14, 10, 1.8, '#c9cedb', 0.7); return;
    }
    t.wheel(8.4, 3.8); t.wheel(33, 3.8);
    t.box(0, 1.4, 2.6, long, 17.2, 9.4, c, 2.4, {
      side: art(long, 9.4, null, (a) => { a.o(8.4, 8.4, 5, 5, dk(c, 0.45)).o(33, 8.4, 5, 5, dk(c, 0.45)).r(13.6, 6.8, 14.4, 0.7, dk(c, 0.7)).r(20.6, 0.6, 0.34, 6.4, dk(c, 0.62)).r(17.6, 2.4, 2, 0.5, '#dfe1ea').r(27, 2.4, 2, 0.5, '#dfe1ea'); if (taxi) a.o(24.4, 4, 1.7, 1.7, '#f5bf45'); }),
      end: art(17.2, 9.4, null, (a) => { a.p(1.4, 2.4, 3.2, 2, ahead ? '!#fff3c4' : '#ff6a5a').p(12.6, 2.4, 3.2, 2, ahead ? '!#fff3c4' : '#ff6a5a'); if (ahead) a.p(5.8, 2.6, 5.6, 1.6, '#4b4d63'); a.r(0.4, 5.6, 16.4, 1.5, '#c3c7d4').p(6.6, 5.4, 4, 1.7, C.white); }),
    });
    const glass = (w: number, posts: number[]) => art(w, 7.4, null, (a) => { a.p(1.2, 1.5, w - 2.4, 4.8, GLASS).line(3, 6, 6, 1.8, '#6f86ad', 0.9); for (const x of posts) a.r(x, 1, 0.9, 6, roof); });
    t.box(8.4, 2.6, 11.4, 22, 14.8, 7.6, roof, 2.2, { side: glass(22, [10.6]), end: glass(14.8, []) });
    if (taxi) t.box(17, 6, 19, 4, 8, 2.4, '#fff3c4', 0.6, { side: () => '!#fff3c4', end: () => '!#fff3c4' });
  } };
};

/** Pancho: 0 y 1 camina, 2 y 3 sentado moviendo la cola. */
const dog: Model = { w: 20, d: 12, h: 20, frames: 4, draw: (k, f) => k.join(() => {
  const a = '#ece0cc', b = '#a8683e', w = f % 2 ? 1.3 : -1.3, sit = f > 1, y = 6;
  if (!sit) { k.rod([5, y, 7], [12.6, y, 7.4], 2.9, a).ball(8, y + 0.4, 8.6, 3, 2.9, 1.9, b); for (const [x, q, s] of [[5, 4.4, w], [5.4, 7.8, -w], [12, 4.4, -w], [12.4, 7.8, w]]) k.rod([x, q, 6], [x + s, q, 0.9], 1, a); k.rod([3, y, 8], [0.8, y + w * 0.5, 12], 0.8, b); }
  else { k.ball(6.4, y, 4, 4, 3.8, 3.8, a).rod([7, y, 5], [11, y, 9.4], 2.9, a).ball(6, y + 1, 5.4, 2.8, 2.9, 2, b); for (const q of [4.4, 7.8]) k.rod([11.6, q, 7], [12.4, q, 0.9], 1, a); k.rod([3, y, 2], [0.4, y + w, 4], 0.8, b); }
  const X = sit ? 12.6 : 15, Z = sit ? 14 : 12;
  k.ball(X, y, Z, 3.5, 3.4, 3.3, a).ball(X + 3, y + 0.4, Z - 1.1, 1.9, 1.8, 1.5, C.white).ball(X + 4.7, y + 0.6, Z - 0.4, 0.8, 0.8, 0.7, C.ink).ball(X + 2.6, y + 2.6, Z + 0.7, 0.7, 0.7, 0.9, C.ink).ball(X + 3.3, y - 1, Z + 0.7, 0.7, 0.7, 0.9, C.ink).ball(X - 0.8, y + 3.3, Z + 0.2, 1.5, 0.9, 2.6, b).ball(X - 0.4, y - 3.1, Z + 0.4, 1.5, 0.9, 2.6, b).cyl(X - 1.4, y, Z - 4, 1.2, 2.6, '#cf4a50');
}) };

/** Pelajes: cuerpo, rayas o manchas, panza y hocico, ojos. `kind`: rayado, puntas oscuras, manchas o liso. */
const COATS: { a: string; b: string; belly: string; eye: string; kind: 'tabby' | 'points' | 'patch' | 'plain'; c?: string }[] = [
  { a: '#e59a4c', b: '#bd6a2c', belly: '#f8e2c0', eye: '#4f8a4a', kind: 'tabby' }, { a: '#ead8bd', b: '#6b4a3c', belly: '#f2e6d2', eye: '#4b90cf', kind: 'points' },
  { a: '#f1ece4', b: '#d9d0c6', belly: '#ffffff', eye: '#4b90cf', kind: 'plain' }, { a: '#f1ece4', b: '#d98a42', belly: '#ffffff', eye: '#5fae5c', kind: 'patch', c: '#4a3c44' },
  { a: '#454256', b: '#363346', belly: '#545068', eye: '#f5cf45', kind: 'plain' }, { a: '#9b9bab', b: '#686878', belly: '#e4e2ea', eye: '#8fc45a', kind: 'tabby' },
  { a: '#f1ece4', b: '#454256', belly: '#ffffff', eye: '#8fc45a', kind: 'patch' }, { a: '#d8b98c', b: '#a07c50', belly: '#f6ead4', eye: '#5fae5c', kind: 'tabby' },
];
/** Gato: 0 a 3 camina, 4 y 5 sentado moviendo la cola, 6 dormido. */
const cat = (n: number): Model => ({ w: 18, d: 10, h: 18, frames: 7, draw: (k, f) => k.join(() => {
  const { a, b, c, belly, eye, kind } = COATS[n], y = 5, tip = kind === 'plain' ? a : b, paw = kind === 'points' ? b : belly;
  const fur = (seed: number) => (u: number, v: number, t: number) => t < -0.45 ? belly : kind === 'tabby' ? (Math.sin(u * 11 + seed + Math.abs(v)) > 0.45 && t > -0.25 ? b : a) : kind === 'patch' ? (Math.sin(u * 3.4 + seed) + Math.sin(v * 3 + seed * 2) > 0.55 ? b : c && Math.sin(u * 3 - v * 3 + seed) > 0.7 ? c : a) : a;
  const head = (x: number, z: number, asleep = false) => {
    k.ball(x, y, z, 3.1, 3.2, 2.9, a, (u, v, t) => u > 0.35 && t < 0 ? (kind === 'points' ? b : belly) : kind === 'tabby' ? (t > 0.35 && Math.sin(v * 9) > 0.35 ? b : a) : kind === 'patch' ? (v > 0.15 && t > -0.1 ? b : c && v < -0.4 ? c : a) : a);
    for (const q of [-1, 1]) k.rod([x - 0.4, y + q * 1.9, z + 1.8], [x - 0.5, y + q * 2.4, z + 4.4], 1.3, kind === 'plain' ? a : b, 0.25);
    k.ball(x + 2.9, y, z - 0.7, 0.6, 0.6, 0.5, '#e58a8a');
    for (const q of [-1, 1]) asleep ? k.ball(x + 2.5, y + q * 1.5, z + 0.1, 0.5, 0.7, 0.24, C.ink) : k.ball(x + 2.4, y + q * 1.5, z + 0.5, 0.7, 0.75, 0.85, eye).ball(x + 2.95, y + q * 1.5, z + 0.5, 0.36, 0.4, 0.75, C.ink);
  };
  if (f < 4) {
    const s = Math.sin((f * Math.PI) / 2 + 0.6), bob = f % 2 ? 0.35 : 0;
    k.ball(7.4, y, 6.2 + bob, 5.4, 2.6, 2.6, a, fur(n));
    for (const [x, q, w] of [[3.8, 3.7, s], [4, 6.3, -s], [10.6, 3.7, -s], [10.8, 6.3, s]]) k.rod([x, q, 5.4], [x + w * 1.7, q, 1 + Math.max(0, w) * 0.5], 0.95, kind === 'points' ? b : a).ball(x + w * 1.7 + 0.4, q, 0.9 + Math.max(0, w) * 0.5, 1.1, 0.95, 0.8, paw);
    k.rod([2.6, y, 7.2], [0.6, y + s * 0.4, 10.6], 0.85, a).rod([0.6, y + s * 0.4, 10.6], [0.9, y + s * 1.1, 13.8], 0.85, tip); head(13.2, 9.4 + bob);
  } else if (f < 6) {
    const w = f === 5 ? 1.5 : -0.4;
    k.ball(6.4, y, 3.6, 3.8, 3.5, 3.6, a, fur(n)).rod([7.4, y, 4.4], [9.8, y, 8.8], 2.4, a).ball(10.4, y, 6.4, 1.5, 1.8, 2.6, belly);
    for (const q of [-1, 1]) k.rod([10.6, y + q * 1.4, 6], [11.2, y + q * 1.4, 1], 0.9, kind === 'points' ? b : a).ball(11.6, y + q * 1.4, 0.8, 1.1, 0.95, 0.75, paw);
    k.rod([4, y + 2, 1.2], [4.6, y + 5, 1.1 + Math.max(0, w)], 0.85, a).rod([4.6, y + 5, 1.1 + Math.max(0, w)], [8, y + 5.6 + w * 0.3, 1.1 + Math.max(0, w) * 1.7], 0.85, tip); head(11, 12.2);
  } else {
    k.ball(7.4, y, 2.8, 5.2, 4.3, 2.9, a, fur(n)); k.rod([3.4, y + 3.2, 1.2], [8.4, y + 5, 1.1], 0.95, a).rod([8.4, y + 5, 1.1], [12, y + 3.8, 1.1], 0.95, tip).ball(12.4, y - 1.4, 0.8, 1.2, 0.9, 0.7, paw); head(11.6, 3.7, true);
  }
}) });

const truck: Model = { w: 64, d: 32, h: 42, draw: (k) => {
  for (const x of [8, 18, 52]) for (const y of [5, 26]) k.join(() => k.rod([x, y - 1.4, 4], [x, y + 1.4, 4], 4, TIRE).rod([x, y + 1.4, 4], [x, y + 1.8, 4], 2.2, '#c3c7d4'));
  k.box(0, 5, 5, 63, 21, 2.4, '#33354e'); container(k, 0, 4, 7.4, '#3a8a84', 'FLETES', 43, 23);
  k.soft(45, 4.6, 6, 18, 22, 22, '#d9504f', 1.8, { s: art(18, 22, null, (a) => a.p(4, 3, 10.4, 7.4, GLASS).line(6, 9, 9, 4, '#6f86ad', 1).r(3, 12.4, 12.4, 0.34, dk('#d9504f', 0.6)).r(4.4, 14, 2.4, 0.7, STEEL)), e: art(22, 22, null, (a) => a.p(2, 3, 18, 8, GLASS).line(5, 10, 10, 4, '#6f86ad', 1.2).p(6, 13.4, 10, 3.4, '#4b4d63').p(1.6, 14, 3, 2.2, '!#fff3c4').p(17.4, 14, 3, 2.2, '!#fff3c4').r(0.6, 18.4, 20.8, 2, STEEL)) }).box(46, 6, 28, 12, 18, 3.4, '#d9504f');
} };
const STEEL = '#aeb4c2';

/** Paloma: 0 parada, 1 picotea, 2 y 3 vuela. body, wing, head, neck: colores. */
const bird = (body: string, wing: string, head: string, neck: string): Model => ({ w: 12, d: 8, h: 14, frames: 4, draw: (k, f) => k.join(() => {
  const fly = f > 1, peck = f === 1, y = 4, X = peck ? 9.6 : 8.4, Z = peck ? 3.4 : 9, bar = dk(wing, 0.5);
  k.rod([3, y, 4.6], [-0.6, y, peck ? 5.8 : 3.8], 1.2, wing, 1.25).ball(4.8, y, 4.6, 3.5, 2.5, 2.4, body, (_a, _b, z) => (z < -0.45 ? dk(body, 1.12) : undefined));
  k.rod([6.6, y, 5.4], [X - 0.4, y, Z - 0.6], 1.55, neck, 0.9).ball(X, y, Z, 1.75, 1.7, 1.6, head).rod([X + 1.3, y, Z - 0.1], [X + 3, y, Z - 0.7], 0.62, '#f2b04a', 0.4).ball(X + 0.75, y + 1.35, Z + 0.35, 0.62, 0.5, 0.62, '!#ffffff').ball(X + 1, y + 1.7, Z + 0.35, 0.36, 0.36, 0.42, '!#1a1423');
  if (!fly) { k.ball(4, y + 2.2, 4.9, 3.3, 0.9, 1.7, wing, (a) => ((a > -0.35 && a < -0.1) || a < -0.66 ? bar : undefined)); for (const q of [-0.9, 0.9]) k.rod([5, y + q, 2.6], [5.4, y + q, 0.5], 0.42, C.coral).rod([5.4, y + q, 0.4], [6.6, y + q, 0.4], 0.4, C.coral); }
  else for (const q of [-1, 1]) { const up = f === 2 ? 5.4 : -2.6; k.rod([5.2, y + q * 1.6, 5.6], [3.6, y + q * 5, 5.6 + up], 1.7, wing, 0.72).rod([3.6, y + q * 5, 5.6 + up], [1.8, y + q * 7.2, 5.6 + up * 1.35], 1.25, bar, 0.3); }
}) });

/** Pelota de fútbol: tres cuadros de un giro que empalma. */
const PENTA: [number, number, number][] = [[0, 1, 0], [0, -1, 0], ...Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, s = 2 / Math.sqrt(5); return [Math.cos(a) * s, i % 2 ? -0.447 : 0.447, Math.sin(a) * s] as [number, number, number]; })];
const football: Model = { w: 12, d: 12, h: 12, frames: 3, draw: (k, f) => { const r = (f / 3) * ((Math.PI * 2) / 5), c = Math.cos(r), s = Math.sin(r); k.ball(6, 6, 4.6, 4.6, 4.6, 4.6, C.white, (x, y, z) => { const u = x * c - z * s, w = x * s + z * c; return PENTA.some(([a, b, d]) => a * u + b * y + d * w > 0.93) ? '#2b2b3e' : undefined; }); } };

const sail = (f: (u: number, v: number) => string | null) => ({ s: f, e: () => '', t: () => '' });
const sailboat: Model = { w: 46, d: 16, h: 56, draw: (k) => {
  k.ball(23, 8, 6, 22, 6.6, 7, '#fffaf0', (_a, _b, z) => (z > 0.1 || z < -0.7 ? null : z > -0.14 ? '#ed6251' : undefined)).ball(23, 8, 6.3, 20.6, 5.4, 0.9, '#d0935a', (_a, b) => (Math.floor((b + 1) * 5.4) % 3 === 0 ? '#a8653f' : undefined));
  k.soft(9, 5, 6.6, 9, 6, 4, C.white, 1, { s: (u, v) => (v > 1 && v < 2.6 && u % 4 > 1 ? '#3664a0' : null) });
  k.rod([24, 8, 6], [24, 8, 53], 0.8, '#7a4536').box(3, 7.6, 11, 20.4, 0.8, 38, C.white, sail((u, v) => (u < 20.4 - (v / 38) * 19 ? '' : v > 26 && v < 30 ? '#ed6251' : v > 32 && v < 34 ? '#ed6251' : null))).box(25, 7.8, 13, 15, 0.8, 30, '#f5bf45', sail((u, v) => (u > (v / 30) * 14 + 0.6 ? '' : null))).rod([3, 8.2, 10.6], [24, 8.2, 10.6], 0.6, '#7a4536').box(24.6, 7.8, 50, 6, 0.6, 3, '#ed6251');
} };

/** Bola de espejos: azulejos lisos que se van corriendo. Los de arriba a la izquierda brillan. */
const mirror: Model = { w: 18, d: 18, h: 42, frames: 4, draw: (k, f) => {
  k.rod([9, 9, 17], [9, 9, 41], 0.55, '#6a7090').cyl(9, 9, 16, 2, 2.2, '#8b90a8').ball(9, 9, 9, 8.4, 8.4, 8.4, '#9fb4d8', (x, y, z) => {
    const rows = 9, lat = Math.asin(Math.max(-1, Math.min(1, z))) / Math.PI + 0.5, row = Math.min(rows - 1, Math.floor(lat * rows)), n = Math.max(4, Math.round(Math.sin(((row + 0.5) / rows) * Math.PI) * 18)), a = (Math.atan2(x - y, x + y) / (Math.PI * 2) + 1) * n + f / 4, col = Math.floor(a), fu = a - col, fv = lat * rows - row;
    if (fu < 0.14 || fv < 0.16) return '!#4a4f7a';
    const s = z * 0.75 - (x - y) * 0.5 - 0.1, q = Math.abs(Math.sin(row * 12.9 + (col % n) * 78.2) * 43758) % 1;
    return q > 0.9 ? '!#ff9fd0' : q > 0.82 ? '!#ffe28a' : q > 0.74 ? '!#8fe0ff' : s > 0.5 ? (q > 0.4 ? '!#ffffff' : '!#dcecff') : s > -0.25 ? (q > 0.5 ? '!#b9cbea' : '!#9fb4d8') : q > 0.5 ? '!#7f8cc0' : '!#6a70a6';
  });
} };
/** Foco de la disco, apoyado en el borde de la pared y mirando a la pista. */
const spotlight: Model = { w: 12, d: 12, h: 18, draw: (k) => { k.box(3, 4, 0, 6, 4, 1.4, '#5f6279').box(2, 5, 1, 1.2, 2, 8, '#8b90a8').box(8.8, 5, 1, 1.2, 2, 8, '#8b90a8').rod([6, 3, 10], [6, 9.4, 6.4], 3, '#4b4d6b', 1.15).rod([6, 9.4, 6.4], [6, 10.2, 6], 3.7, '#33354e').rod([6, 10.2, 6], [6, 10.6, 5.8], 2.8, '!#fff3c4'); } };

export const MOVING: M = { dog, paloma: bird('#8f98b4', '#b4bcd2', '#5d6788', '#4a9a86'), torcaza: bird('#f3ede4', '#d9d0c6', '#fffaf0', '#f3ede4'), pelota: football, velero: sailboat, bola: mirror, foco: spotlight, ...Object.fromEntries(COATS.map((_c, i) => [`cat${i}`, cat(i)])), camion: truck, ...Object.fromEntries(PAINTS.flatMap((_p, i) => [false, true].flatMap((t) => [false, true].map((a) => [`car-${i}-${+t}${+a}`, car(i, t, a)])))) };
