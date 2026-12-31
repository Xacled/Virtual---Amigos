import type { Dance } from '@la-ofi/core';
import type { Pose } from './character';
import * as more from './bailes';
import { TAU, at, mirror, mix, step } from './pasos';
import type { V3 } from './solid';

/**
 * Los bailes. `b` = tiempo de la música: cada paso cae justo en el golpe.
 * Cada uno dice cuántos tiempos dura antes de repetirse; se dibujan cuatro cuadros por tiempo.
 */
function groove(b: number): Pose {
  const { beat, side, drop } = at(b), m: Pose = { z: -1.3 * drop + 0.1, mouth: 'smile' }, feet = step(side, (1 - drop) * 1.8, 1.4);
  if (beat < 2) return { ...m, sway: side * 1.2, side: side * 0.06, feet, hands: side > 0 ? [[0.6, 3.6, -4.6], [5, 2, 4.8]] : [[-5, 2, 4.8], [-0.6, 3.6, -4.6]] };
  if (beat < 4) return { ...m, twist: side * 0.28 * (0.4 + drop), look: -side * 0.18, feet, hands: [[0.4, 4.6, -3 + side * 1.4], [-0.4, 4.6, -3 - side * 1.4]] };
  if (beat < 6) return { ...m, mouth: 'open', sway: side * 1.2, side: side * 0.07, nod: -0.08, feet: [[-1.4, 0, 0], [1.4, 0, 0]], hands: [[-5 + side * 0.9, 1.6, 4.8], [5 + side * 0.9, 1.6, 4.8]] };
  return { ...m, mouth: 'open', sway: -side, feet, hands: [[-6, 2.4, -1 + side * 2.6], [6, 2.4, -1 - side * 2.6]] };
}

/** Poses duras: llega rápido a cada una y se queda quieto. */
const BOT: { hands: [V3, V3]; twist: number; look: number }[] = [
  { hands: [[-4, 3.4, 3.4], [4, 3.4, -5.4]], twist: 0.3, look: -0.4 }, { hands: [[-4, 3.4, -5.4], [4, 3.4, 3.4]], twist: -0.3, look: 0.4 },
  { hands: [[0, 6, -2.4], [0, 6, -2.4]], twist: 0, look: 0 }, { hands: [[-6.4, 1, -1.6], [6.4, 1, -1.6]], twist: 0, look: 0.45 },
];
function robot(b: number): Pose {
  const { beat, f } = at(b), to = BOT[beat % 4], from = BOT[(beat + 3) % 4], t = Math.min(1, f * 3.4), mid = (x: number, y: number) => x + (y - x) * t;
  return { face: 'smile', z: -0.3 + (t < 1 ? 0.3 : 0), hands: [mix(from.hands[0], to.hands[0], t), mix(from.hands[1], to.hands[1], t)], twist: mid(from.twist, to.twist), look: mid(from.look, to.look), feet: [[-0.8, 0, 0], [0.8, 0, 0]] };
}

/** Una mano en la cintura y la otra señala el cielo y el piso. A los cuatro tiempos cambia de brazo. */
function disco(b: number): Pose {
  const { beat, side, drop } = at(b), left = beat >= 4, up = side < 0, hands: [V3, V3] = [[-2.6, 0.8, -5], up ? [5, 1.6, 5.4] : [-2.6, 5, -5]], s = left ? -1 : 1;
  return { z: -1.1 * drop, mouth: up ? 'open' : 'smile', hands: left ? mirror(hands) : hands, sway: s * (up ? -1.3 : 1), side: s * (up ? -0.08 : 0.07), nod: up ? -0.12 : 0.1, look: s * (up ? 0.2 : -0.15), feet: left ? [[-2, 0, 0], [1, 0, up ? 0 : 0.9]] : [[-1, 0, up ? 0 : 0.9], [2, 0, 0]] };
}

/** Pasito atrás y pasito adelante, con la cadera. */
function cumbia(b: number): Pose {
  const { side, f, drop } = at(b), k = Math.sin(f * Math.PI), w = Math.sin((b / 2) * TAU);
  return { z: -0.9 * drop - 0.1, mouth: 'smile', sway: w * 1.5, side: -w * 0.08, twist: w * 0.24, look: -w * 0.16, feet: side > 0 ? [[-1, -2.4 * k, k], [1, 0.6, 0]] : [[-1, 0.6, 0], [1, -2.4 * k, k]], hands: [[-2.4, 4.2 + w, -4 + w * 1.3], [2.4, 4.2 - w, -4 - w * 1.3]] };
}

/** Baja girando la cadera y vuelve a subir. */
function twist(b: number): Pose {
  const w = Math.sin(b * Math.PI), low = (1 - Math.cos((b / 4) * TAU)) / 2;
  return { z: -0.6 - low * 2.6, mouth: low > 0.6 ? 'open' : 'smile', twist: w * 0.5, look: -w * 0.3, lean: low * 0.1, feet: [[-1.6 + w * 0.5, 0.6 - w * 0.8, 0], [1.6 + w * 0.5, 0.6 + w * 0.8, 0]], hands: [[-2, 4 + w * 2, -3.6], [2, 4 - w * 2, -3.6]] };
}

/** Saltar con los brazos arriba, como en un recital. */
function pogo(b: number): Pose {
  const { side, f } = at(b), h = 4 * f * (1 - f), fist: [V3, V3] = [[-3.4, 1.6, 5.6], [3.4, 2.4, 2 + h * 2]];
  return { face: 'wow', mouth: 'open', z: h * 2.6 - 0.9, nod: -0.08 + (1 - h) * 0.12, tilt: side * 0.07, feet: [[-0.6, -0.6 * h, h * 2.6], [0.6, -0.6 * h, h * 2.6]], hands: side > 0 ? fist : mirror(fist) };
}

/** Una vuelta entera, y remata con una pose. */
function trompo(b: number): Pose {
  const { f, drop } = at(b);
  if (b < 2) { const t = b / 2, e = t * t * (3 - 2 * t); return { spin: e * TAU, z: Math.sin(t * Math.PI) * 0.8, mouth: 'smile', feet: [[0.4, 0, 0.8], [-0.2, 0, 0]], hands: [[-5.8, 1.6, -1.6], [5.8, 1.6, -1.6]] }; }
  const second = b >= 3, hands: [V3, V3] = [[-5.4, 1.4, 5], [2.8, 0.8, -5]];
  return { z: -1.2 * drop + (second ? 0 : 0.2), mouth: 'open', sway: second ? -1 : 1, side: second ? 0.08 : -0.08, look: second ? 0.2 : -0.2, feet: [[-1.8, 0, 0], [1.8, 0, f > 0.6 ? 0.8 : 0]], hands: second ? mirror(hands) : hands };
}

/** Una ola que entra por una mano y sale por la otra. */
function ola(b: number): Pose {
  const a = (b / 2) * TAU, l = Math.sin(a), r = Math.sin(a - 2.2), m = Math.sin(a - 1.1);
  return { z: -0.7 + m * 0.6, mouth: 'smile', sway: m * 0.9, side: (r - l) * 0.05, tilt: (l - r) * 0.06, feet: [[-1.2, 0, 0], [1.2, 0, 0]], hands: [[-6.6, 1.4, -1 + l * 3.6], [6.6, 1.4, -1 + r * 3.6]] };
}

/** Tres pasitos al costado y un golpe de cadera; después, lo mismo para el otro lado. */
function bachata(b: number): Pose {
  const { beat, f } = at(b), half = beat % 4, dir = beat < 4 ? 1 : -1, tap = half === 3, k = Math.sin(f * Math.PI), go = Math.min(1, f * 1.8);
  // De -1.8 a 1.8 en los tres pasos: primero se abre un pie y después lo sigue el otro.
  const lead = dir * (-1.8 + [go * 1.8, 1.8, 1.8 + go * 1.8, 3.6][half]), tail = dir * (-1.8 + [0, go * 1.8, 1.8, 1.8 + go * 1.8][half]), body = (lead + tail) / 2;
  const front: V3 = [lead + dir * 0.9, 0, half % 2 ? 0 : k * 1.1], back: V3 = [tail - dir * 0.9 + (tap ? dir * 0.5 : 0), tap ? 0.7 : 0, half % 2 ? k * (tap ? 1.9 : 1.1) : 0];
  const hip = tap ? -dir * 1.7 * k : (half % 2 ? -1 : 1) * dir * 0.7 * k, w = body * 0.2;
  return { z: -0.7 - (tap ? 0 : 0.5 * k), mouth: 'smile', sway: body + hip, side: -hip * 0.075, twist: hip * 0.12, look: -hip * 0.07, feet: dir > 0 ? [back, front] : [front, back], hands: [[-1.6 + w, 4.8, -2.2 + hip * 0.4], [2.4 + w, 4.4, -1 - hip * 0.4]] };
}

const every = (beats: number, pose: (b: number) => Pose): [number, (p: number) => Pose] => [beats * 4, (p) => pose(p * beats)];
export const DANCE_MOVES = {
  dance: every(8, groove), robot: every(4, robot), disco: every(8, disco), cumbia: every(2, cumbia), twist: every(4, twist), pogo: every(2, pogo), trompo: every(4, trompo), ola: every(2, ola), bachata: every(8, bachata),
  salsa: every(8, more.salsa), merengue: every(2, more.merengue), samba: every(2, more.samba), tango: every(8, more.tango), chacha: every(4, more.chacha), regueton: every(2, more.regueton),
  shuffle: every(2, more.shuffle), kpop: every(8, more.kpop), hiphop: every(4, more.hiphop), breaker: every(8, more.breaker), floss: every(2, more.floss), afro: every(4, more.afro),
  metal: every(4, more.metal), guitarra: every(4, more.guitarra), charleston: every(4, more.charleston), vals: every(6, more.vals), flamenco: every(8, more.flamenco), country: every(4, more.country),
  cosaco: every(2, more.cosaco), arabe: every(4, more.arabe), bollywood: every(8, more.bollywood), irlandes: every(2, more.irlandes),
} satisfies Record<Dance, [number, (p: number) => Pose]>;
/** El cuadro que mejor cuenta cada baile, para mostrarlo quieto. */
export const DANCE_POSE: Record<Dance, number> = { dance: 1, robot: 2, disco: 1, cumbia: 2, twist: 6, pogo: 2, trompo: 9, ola: 2, bachata: 14,
  salsa: 26, merengue: 2, samba: 1, tango: 13, chacha: 10, regueton: 5, shuffle: 0, kpop: 6, hiphop: 7, breaker: 28, floss: 0, afro: 2, metal: 2, guitarra: 5, charleston: 2, vals: 0, flamenco: 7, country: 2, cosaco: 2, arabe: 4, bollywood: 5, irlandes: 1 };
