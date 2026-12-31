import type { Pose } from './character';
import { TAU, at, mirror, mix, step } from './pasos';
import type { V3 } from './solid';

/** Los bailes del catálogo, por estilo. `b` = tiempo de la música, igual que en dances.ts. */
type Pair = [V3, V3];
const swing = (b: number, beats: number, from = 0) => Math.sin((b / beats + from) * TAU);
/** Sube y baja una vez en el tiempo. */
const arc = (f: number) => Math.sin(f * Math.PI);
const blend = (a: Pair, b: Pair, t: number): Pair => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
/** El pie izquierdo hace una cosa y el derecho otra; `side` los cambia. */
const legs = (side: number, moving: V3, still: V3): Pair => (side < 0 ? [[-moving[0], moving[1], moving[2]], [-still[0], still[1], still[2]]] : [still, moving]);

// ---- Latinos ----
/** Adelante con uno, al centro, atrás con el otro, al centro; medio paso más y una vuelta con el brazo arriba. */
export function salsa(b: number): Pose {
  if (b >= 6) { const t = (b - 6) / 2, e = t * t * (3 - 2 * t), k = arc((t * 4) % 1); return { spin: e * TAU, z: -0.4, mouth: 'open', feet: step(Math.floor(t * 4) % 2 ? 1 : -1, k * 1.2, 0.8), hands: [[-3, 3.4, -3.4], [2.6, 1.4, 6.6]] }; }
  b %= 4;
  const { beat, f } = at(b), k = beat % 2 ? 1 - Math.min(1, f * 2) : Math.min(1, f * 2), front = beat < 2, w = swing(b, 2), hip = (front ? 1 : -1) * k;
  return { z: -0.8 - 0.5 * k, mouth: 'smile', sway: hip * 1.3, side: -hip * 0.1, twist: hip * 0.26, look: -hip * 0.16, feet: front ? [[-1, 3.4 * k, arc(f) * 0.7], [1, 0, 0]] : [[-1, 0, 0], [1, -3 * k, arc(f) * 0.7]], hands: [[-3.4, 4 + w * 1.8, -1.6 + w * 2.6], [3.4, 4 - w * 1.8, -1.6 - w * 2.6]] };
}
/** Marcha corta, con mucha cadera y los brazos en abrazo. */
export function merengue(b: number): Pose {
  const { side, f } = at(b), k = arc(f), h = side * k;
  return { z: -0.8 - 0.3 * k, mouth: 'smile', sway: -h * 1.9, side: h * 0.13, twist: -h * 0.12, feet: step(side, k * 1.9, 1.1), hands: [[-4.8, 3, 1.6 + h * 0.5], [-0.4, 5, -3 - h * 0.5]] };
}
/** Pies rapidísimos, brazos abiertos. */
export function samba(b: number): Pose {
  const w = swing(b, 1), q = Math.abs(swing(b, 1)), slow = swing(b, 2);
  return { face: 'smile', z: -0.9 + q * 0.6, mouth: 'open', sway: w * 1.5, side: -w * 0.1, twist: w * 0.22, nod: -0.08, feet: [[-1.2, Math.max(0, w) * 2.4, Math.max(0, w) * 1.4], [1.2, Math.max(0, -w) * 2.4, Math.max(0, -w) * 1.4]], hands: [[-6.2, 1.8, 0.6 + slow * 2.2], [6.2, 1.8, 0.6 - slow * 2.2]] };
}
/** Caminata larga, corte y quebrada. Los brazos no se sueltan nunca. */
export function tango(b: number): Pose {
  const { beat, f } = at(b), left = beat >= 4, half = beat % 4, go = Math.min(1, f * 2.4), s = left ? -1 : 1, turn = half === 2 ? go : half === 3 ? 1 - go * 0.2 : 1 - go;
  const dip = half === 3 ? arc(Math.min(1, f * 1.1)) : 0, k = arc(f);
  const feet: Pair = half === 0 ? [[-0.6, 3.6 * go, k * 0.5], [0.6, -1, 0]] : half === 1 ? [[-0.6, 3.6 - 3 * go, 0], [0.6, -1 + 4 * go, k * 0.5]] : half === 2 ? [[-0.6, 0.6, 0], [0.6 + 1.6 * go, 3 - 3 * go, 0]] : [[-1.4 - dip * 1.6, 0.6, 0], [2.2 + dip * 1.4, 0, 0]];
  const hands: Pair = [[-6, 3, 0.4 - dip * 1.4], [-0.6, 5.2, -1.4]];
  return { face: 'think', z: -0.7 - dip * 2.2, sway: s * (half === 3 ? dip * 1.5 : 0), side: s * dip * 0.16, twist: -s * 0.14, look: s * (0.3 - turn * 0.8), nod: -0.05, feet: left ? mirror(feet) : feet, hands: left ? mirror(hands) : hands };
}
/** Dos pasos lentos y tres cortitos: cha, cha, chá. */
export function chacha(b: number): Pose {
  const quick = b >= 2, t = quick ? (b - 2) * 1.5 : b, f = t % 1, n = Math.floor(t), side = n % 2 ? 1 : -1, k = arc(f), h = side * k;
  return { z: -0.6 - k * 0.4, mouth: quick ? 'open' : 'smile', sway: h * (quick ? 0.8 : 1.6), side: -h * 0.09, twist: h * 0.2, look: -h * 0.12, feet: quick ? step(side, k * 1.2, 1.5) : n ? [[-1, 0, 0], [1, 3.2 * k, k * 0.6]] : [[-1, -2.6 * k, k * 0.6], [1, 0, 0]], hands: quick ? [[-4.2, 3.4, 2.4 + h], [4.2, 3.4, 2.4 - h]] : [[-2.6, 4.4, -2 + h], [2.6, 4.4, -2 - h]] };
}
/** Bien abajo, con rebote doble. */
export function regueton(b: number): Pose {
  const { side } = at(b), d = Math.abs(Math.sin(b * TAU)), w = swing(b, 2);
  return { z: -2.7 + d * 1.1, mouth: 'smile', lean: 0.14, nod: -0.1 + d * 0.12, sway: w * 1.7, side: -w * 0.12, twist: w * 0.16, feet: [[-2.4, 0, 0], [2.4, 0, 0]], hands: side > 0 ? [[-3.4, 4.6, -0.6 + d * 1.8], [1.6, 3.4, -5.4]] : [[-1.6, 3.4, -5.4], [3.4, 4.6, -0.6 + d * 1.8]] };
}

// ---- Fiesta ----
/** Corre en el lugar: una rodilla arriba y el otro pie se desliza atrás. */
export function shuffle(b: number): Pose {
  const { side, f } = at(b), k = 1 - f, a = side * (1 - f * 2);
  return { z: -0.6 + arc(f) * 1.1, mouth: 'open', lean: 0.1, twist: a * 0.2, feet: legs(side, [0.8, 2.8 * k, 3.6 * k], [-0.8, -2.8 * f, 0]), hands: [[-1.8, 3 + a * 2.6, -3.6 + a * 1.8], [1.8, 3 - a * 2.6, -3.6 - a * 1.8]] };
}
/** Una coreografía: cada dos tiempos, una pose nueva. */
const POSES: { hands: Pair; feet: Pair; look: number; side: number; sway: number; twist: number }[] = [
  { hands: [[-1.8, 4.6, 1.4], [5.6, 2.6, 3.4]], feet: [[-0.8, 0, 0], [2.4, 0, 0]], look: 0.3, side: -0.08, sway: -1, twist: 0.12 },
  { hands: [[2.2, 5, -1], [-2.2, 5, -1]], feet: [[-1, 0, 0], [1, 0, 0]], look: 0, side: 0, sway: 0, twist: 0 },
  { hands: [[-5.6, 2.6, 3.4], [1.8, 4.6, 1.4]], feet: [[-2.4, 0, 0], [0.8, 0, 0]], look: -0.3, side: 0.08, sway: 1, twist: -0.12 },
  { hands: [[2.6, 1.6, 6.4], [-2.6, 1.6, 6.4]], feet: [[-1.6, 0, 0], [1.6, 0, 0]], look: 0, side: 0, sway: 0, twist: 0 },
];
export function kpop(b: number): Pose {
  const i = Math.floor(b / 2), g = b % 2, to = POSES[i], from = POSES[(i + 3) % 4], t = Math.min(1, g * 2.4), l = (x: number, y: number) => x + (y - x) * t, pulse = Math.exp(-(b % 1) * 4);
  return { face: 'smile', mouth: i === 3 ? 'open' : 'smile', z: -0.3 - pulse * 0.9, look: l(from.look, to.look), side: l(from.side, to.side), sway: l(from.sway, to.sway), twist: l(from.twist, to.twist), feet: blend(from.feet, to.feet, t), hands: blend(from.hands, to.hands, t) };
}

// ---- Urbanos ----
/** Rebote pesado: cruza los brazos al pecho y los abre. */
export function hiphop(b: number): Pose {
  const { beat, f, drop } = at(b), s = beat < 2 ? 1 : -1, open = beat % 2 === 1, t = Math.min(1, f * 3), shut: Pair = [[3, 4.4, -2.4], [-3, 4.8, -1.6]], wide: Pair = [[-5.2, 3, -2.6], [5.2, 3, 0.6]];
  const hands = open ? blend(shut, wide, t) : blend(wide, shut, t);
  return { z: -1.9 * drop - 0.5, mouth: 'smile', lean: 0.08, nod: 0.12 * drop, sway: s * 1.3, side: -s * 0.12, twist: s * (open ? 0.22 : -0.08), look: -s * 0.12, feet: s > 0 ? [[-1.4, 0, 0], [2.2, 0.8, open ? 0 : arc(f)]] : [[-2.2, 0.8, open ? 0 : arc(f)], [1.4, 0, 0]], hands: s > 0 ? hands : mirror(hands) };
}
/** Pasos cruzados, un giro agachado y se queda congelado. */
export function breaker(b: number): Pose {
  const { beat, f, side } = at(b);
  if (beat < 4) { const k = arc(f); return { z: -0.8 + k * 0.7, mouth: 'smile', twist: side * 0.3 * k, sway: -side * 0.6, feet: legs(side, [-1.6 * k + 0.6, 3.8 * k, k * 1.4], [1.2, 0, 0]), hands: beat % 2 ? [[-5.4, 2.4, -1 + k * 2], [2, 4.6, -2]] : [[-2, 4.6, -2], [5.4, 2.4, -1 + k * 2]] }; }
  if (beat < 6) { const t = (b - 4) / 2, low = Math.min(1, t * 4); return { spin: t * TAU * 2, z: -0.6 - low * 4.2, lean: low * 0.34, mouth: 'open', feet: [[-1.2, 0, 0], [2.4 * low + 1, 2.4 * low, 0.6 * low]], hands: [[-2.4, 4, -6], [5.6, 1.4, 0.6]] }; }
  const t = Math.min(1, (b - 6) * 2.4), out = Math.max(0, (b - 7.5) * 2);
  return { face: 'smile', z: (-4.8 + t * 1.4) * (1 - out) - 0.4, lean: -0.08 * t, side: 0.14 * t, look: -0.2, feet: [[-1.4 - t, 0, 0], [1.4 + t * 1.2, 1.6 * t, 0]], hands: blend([[-1, 1, -7], [1, 1, -7]], [[3, 4.4, -2.2], [-3.4, 4.8, -0.4]], t * (1 - out * 0.4)) };
}
/** Los brazos van para un lado y la cadera para el otro, por delante y por detrás. */
export function floss(b: number): Pose {
  const w = Math.cos(b * Math.PI * 2), back = Math.floor(b) % 2 ? -1 : 1, s = w;
  return { z: -0.5, mouth: 'smile', sway: -s * 1.9, side: s * 0.1, feet: [[-1.2, 0, 0], [1.2, 0, 0]], hands: [[s * 5.8 - 0.6, back > 0 ? 4 : -2.4, -4], [s * 5.8 + 0.6, back > 0 ? -2.4 : 4, -4]] };
}
/** Rodillas sueltas, hombros y el pie que marca afuera. */
export function afro(b: number): Pose {
  const { beat, f } = at(b), s = beat < 2 ? 1 : -1, k = arc((f * 2) % 1), pull = beat % 2 ? 1 - f : f;
  const hands: Pair = [[-3.6, 3.6 - pull, -3 + pull * 3.6], [3.4, 4.8 - pull * 3, -1.6 - pull * 1.6]];
  return { face: 'smile', z: -2.1 + k * 0.9, mouth: 'open', lean: 0.12, sway: -s * 1.1, side: s * 0.09, twist: s * 0.2 * (1 - pull * 2), feet: s > 0 ? [[-1.4, 0, 0], [1.6 + k * 1.6, 1.2 * k, k * 0.8]] : [[-1.6 - k * 1.6, 1.2 * k, k * 0.8], [1.4, 0, 0]], hands: s > 0 ? hands : mirror(hands) };
}

// ---- Rock ----
/** Cabeceo a fondo, con la mano en alto. */
export function metal(b: number): Pose {
  const { f, beat } = at(b), down = (1 + Math.cos(f * TAU)) / 2, hands: Pair = [[-2, 4, -4.6 - down], [4.4, 1.8, 5.4 - down * 0.8]];
  return { face: 'angry', mouth: 'open', z: -1.2 - down * 0.7, lean: 0.06 + down * 0.24, nod: -0.16 + down * 0.6, tilt: beat % 2 ? 0.05 : -0.05, feet: [[-2, 1, 0], [2, -1, 0]], hands: beat < 2 ? hands : mirror(hands) };
}
/** Un solo de guitarra imaginaria, que termina con un salto. */
export function guitarra(b: number): Pose {
  const { beat, f } = at(b), pick = Math.sin(b * TAU * 2), jump = beat === 3 ? 4 * f * (1 - f) : 0, slide = swing(b, 4);
  return { face: beat === 3 ? 'wow' : 'smile', mouth: 'open', z: -1.2 + jump * 3.4, lean: beat === 3 ? 0 : -0.08, side: 0.09, twist: -0.18, nod: beat === 3 ? -0.1 : 0.1 - 0.14 * f, look: 0.14, feet: jump ? [[-1.8, 0, jump * 3.2], [1.8, -1.6 * jump, jump * 4]] : [[-2, 1.4, 0], [2, -0.6, 0]], hands: [[-0.6, 4, -5.2 + pick * 1.9], [6.6 + slide * 0.7, 2.6, 0.4 + slide * 1.4]] };
}
/** Patadita adelante y toque atrás, con las rodillas para adentro. */
export function charleston(b: number): Pose {
  const { beat, f } = at(b), k = arc(f), s = beat < 2 ? 1 : -1, kick = beat % 2 === 0, a = (kick ? 1 : -1) * k;
  return { z: -0.7 + k * 0.4, mouth: 'smile', lean: a * -0.05, twist: -s * a * 0.24, feet: legs(s, kick ? [1, 4.8 * k, 2.6 * k] : [1, -3.8 * k, 1.2 * k], [-1, 0, 0]), hands: s > 0 ? [[-4.2, 2.6 + a * 2.4, -2 + a * 2], [4.2, 2.6 - a * 2.4, -2 - a * 2]] : [[-4.2, 2.6 - a * 2.4, -2 - a * 2], [4.2, 2.6 + a * 2.4, -2 + a * 2]] };
}

// ---- Del mundo ----
/** Un, dos, tres: gira despacio, con los brazos en abrazo. */
export function vals(b: number): Pose {
  const { beat, f } = at(b), n = beat % 3, k = arc(f), s = beat < 3 ? 1 : -1, rise = n ? 0.7 : -0.6;
  return { spin: (b / 6) * TAU, z: rise * k - 0.4, mouth: 'smile', side: s * 0.06, look: -0.16, feet: n === 0 ? legs(s, [1, 2.6 * k, k * 0.5], [-1, 0, 0]) : step(n === 1 ? -s : s, k * 0.8, 1), hands: [[-5.8, 2.6, 0.4 + rise * k * 0.5], [-0.2, 5.2, -1.6]] };
}
/** Un brazo en arco, el otro a la cintura, y taconeo. */
export function flamenco(b: number): Pose {
  const { beat, f, side } = at(b), half = beat % 4, left = beat >= 4, s = left ? -1 : 1, up = Math.min(1, (b % 4) / 1.4), curl = Math.sin(b * TAU) * 0.6;
  const claps = half === 3, k = arc((f * 2) % 1), hands: Pair = claps ? [[3.6 - k * 1.4, 4, 2], [-3.6 + k * 1.4, 4, 2]] : [[-2.4, 0.8, -5], mix([3, 4.4, -3], [2 + curl, 1.4, 6.8], up)];
  return { face: 'think', z: -0.5, lean: -0.06, side: -s * 0.1, twist: s * 0.24, look: -s * 0.2, nod: -0.08, sway: s * 0.7, feet: step(f < 0.5 ? side : -side, k * 1.7, 0.8), hands: left ? mirror(hands) : hands };
}
/** Pulgares al cinturón, taco afuera y pisotón. */
export function country(b: number): Pose {
  const { beat, f, drop } = at(b), s = beat < 2 ? 1 : -1, heel = beat % 2 === 0, k = arc(f);
  return { z: -0.5 - drop * 0.7, mouth: 'smile', sway: -s * 0.9, side: s * 0.06, twist: s * 0.12, nod: 0.08 * drop, feet: heel ? legs(s, [1 + 1.6 * k, 3.6 * k, 0.9 * k], [-1, 0, 0]) : legs(s, [1, 0, 2.6 * k], [-1, 0, 0]), hands: [[-2.6, 0.8, -5], [2.6, 0.8, -5]] };
}
/** Agachado y de brazos cruzados, tira una pierna y después la otra. */
export function cosaco(b: number): Pose {
  const { side, f } = at(b), k = arc(f);
  return { face: 'smile', z: -5.4 + k * 1.6, mouth: 'open', lean: -0.05, feet: legs(side, [1 + 2.4 * k, 6 * k, 1.8 * k], [-1, -0.6, 0]), hands: [[4, 4.4, -2.2], [-4, 4.7, -1.4]] };
}
/** Los brazos ondulan arriba y la cadera marca cada golpe. */
export function arabe(b: number): Pose {
  const { side, drop } = at(b), w = swing(b, 4), hip = side * (0.4 + drop * 1.4);
  return { z: -0.6 - drop * 0.4, mouth: 'smile', sway: hip, side: -hip * 0.1, twist: hip * 0.16, look: w * 0.2, feet: side > 0 ? [[-0.8, 0, 0], [1.2, 1.4, 0.7]] : [[-1.2, 1.4, 0.7], [0.8, 0, 0]], hands: [[-4.6 - w, 1.6, 4 + swing(b, 2) * 1.7], [4.6 - w, 1.6, 4 + swing(b, 2, 0.5) * 1.7]] };
}
/** Una mano enrosca un foco y la otra acaricia un perro. */
export function bollywood(b: number): Pose {
  const { beat, f } = at(b), left = beat >= 4, s = left ? -1 : 1, k = Math.sin(f * TAU), tap = arc(f), hands: Pair = [[-4 + k * 0.6, 3, -4.4 + k * 0.8], [4.2 + k * 0.7, 1.8, 5.4 + k * 0.5]];
  return { face: 'smile', z: -1 + tap * 0.6, mouth: 'open', sway: s * k * 1.1, side: -s * 0.08, tilt: k * 0.09, twist: s * 0.12, feet: left ? [[-1.8, 1.6 * tap, tap], [1, 0, 0]] : [[-1, 0, 0], [1.8, 1.6 * tap, tap]], hands: left ? mirror(hands) : hands };
}
/** Los brazos quietos y los pies volando. */
export function irlandes(b: number): Pose {
  const { side, f } = at(b), k = arc(f), hop = arc((f * 2) % 1);
  return { z: -0.1 + hop * 1.3, mouth: 'smile', nod: -0.06, feet: legs(side, f < 0.5 ? [-0.8 * k, 3.2 * k, 3.4 * k + hop] : [1.4 * k, 4.6 * k, 2.2 * k + hop], [-0.4, 0, hop * 1.2]), hands: [[0.2, 0, -7.9], [-0.2, 0, -7.9]] };
}
