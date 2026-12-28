import type { AvatarLook, Facing } from '@la-ofi/core';
import { C } from './palette';
import { Px } from './pixels';

type Hair = 'short' | 'long' | 'bob' | 'bun' | 'curly' | 'afro' | 'ponytail' | 'spiky' | 'swept' | 'bald' | 'undercut';
type Outfit = 'suit' | 'hoodie' | 'shirt' | 'lab' | 'vest' | 'dress' | 'tee' | 'jacket';
export interface Look {
  skin: [string, string]; hair: [string, string]; style: Hair;
  outfit: Outfit; main: string; shade: string; accent: string; pants: string; shoes: string;
  glasses?: string; headphones?: string; beard?: boolean; cap?: string; earring?: string; badge?: boolean;
}

const S = {
  light: ['#f7c9a0', '#dd9a78'], fair: ['#ffdcb8', '#e8ad8b'], tan: ['#e0a070', '#b87450'], brown: ['#a86a48', '#7e4836'], deep: ['#7a4a38', '#573028'],
} satisfies Record<string, [string, string]>;
const H = {
  black: ['#2e2438', '#4b3d5c'], brown: ['#5e3428', '#8a5238'], ginger: ['#b5502c', '#e0803c'], blond: ['#d49a3a', '#f5cf6b'],
  grey: ['#8d90a3', '#c9cdd3'], teal: ['#27717a', '#4fb3a8'], pink: ['#b8487c', '#ee8fb0'], plum: ['#5a3a86', '#8f68c4'],
} satisfies Record<string, [string, string]>;

/* Opciones del creador de avatares. El orden importa: es lo que viaja por la red. */
const SKINS = Object.values(S), HAIRS = Object.values(H);
const STYLES: Hair[] = ['short', 'long', 'bob', 'bun', 'curly', 'afro', 'ponytail', 'spiky', 'swept', 'bald'];
const OUTFITS: Outfit[] = ['suit', 'hoodie', 'shirt', 'lab', 'vest', 'dress', 'tee', 'jacket'];
const COLORS: [string, string, string][] = [[C.gold, C.amber, C.wine], [C.coral, C.red, C.cream], [C.sky, C.blue, C.white], [C.leaf, C.green, C.cream], [C.lilac, C.violet, C.gold], [C.pink, '#b8487c', C.white], [C.slate, C.coal, C.coral], [C.bone, C.silver, C.sky]];
/** Registra el aspecto de un muñeco y devuelve su clave. */
export function avatarKey(l: AvatarLook): string {
  const key = `av-${l.skin}-${l.hair}-${l.style}-${l.outfit}-${l.color}`;
  const [main, shade, accent] = COLORS[l.color];
  LOOKS[key] ??= { skin: SKINS[l.skin], hair: HAIRS[l.hair], style: STYLES[l.style], outfit: OUTFITS[l.outfit], main, shade, accent, pants: C.navy, shoes: C.white };
  return key;
}

/** Los aspectos ya armados, por clave. */
export const LOOKS: Record<string, Look> = {};

type Dir = 'down' | 'up';
type Arms = 'rest' | 'swingA' | 'swingB' | 'typeA' | 'typeB' | 'up' | 'upB' | 'head' | 'talk' | 'sip' | 'danceA' | 'danceB';
interface Pose { dir: Dir; bob?: number; legs?: 0 | 1 | 2 | 'sit'; arms?: Arms; blink?: boolean; mouth?: 'open' | 'smile' | 'sad' }

export const FRAME_W = 22, FRAME_H = 31;
const POSES: Pose[] = [
  // Frente: 0-1 quieto, 2-5 camina, 6-7 teclea, 8-9 conversa, 10-11 festeja, 12-13 trabado
  { dir: 'down' }, { dir: 'down', blink: true, bob: 1 },
  { dir: 'down', legs: 1, arms: 'swingA', bob: -1 }, { dir: 'down' }, { dir: 'down', legs: 2, arms: 'swingB', bob: -1 }, { dir: 'down' },
  { dir: 'down', legs: 'sit', arms: 'typeA' }, { dir: 'down', legs: 'sit', arms: 'typeB' },
  { dir: 'down', arms: 'talk', mouth: 'open' }, { dir: 'down', mouth: 'smile' },
  { dir: 'down', arms: 'up', mouth: 'open' }, { dir: 'down', arms: 'upB', mouth: 'open', bob: -1 },
  { dir: 'down', arms: 'head', mouth: 'sad' }, { dir: 'down', arms: 'head', mouth: 'sad', blink: true, bob: 1 },
  // Espalda: 14-15 quieto, 16-19 camina, 20-21 teclea, 22-23 trabado
  { dir: 'up' }, { dir: 'up', bob: 1 },
  { dir: 'up', legs: 1, arms: 'swingA', bob: -1 }, { dir: 'up' }, { dir: 'up', legs: 2, arms: 'swingB', bob: -1 }, { dir: 'up' },
  { dir: 'up', legs: 'sit', arms: 'typeA' }, { dir: 'up', legs: 'sit', arms: 'typeB' },
  { dir: 'up', legs: 'sit', arms: 'head' }, { dir: 'up', legs: 'sit', arms: 'head', bob: 1 },
  // 24-25 toma algo, 26-27 trabado y sentado de frente
  { dir: 'down', arms: 'sip' }, { dir: 'down', blink: true },
  { dir: 'down', legs: 'sit', arms: 'head', mouth: 'sad' }, { dir: 'down', legs: 'sit', arms: 'head', mouth: 'sad', blink: true, bob: 1 },
  // 28-31 baila de frente, 32-33 de espalda
  { dir: 'down', arms: 'danceA', legs: 1, bob: -1, mouth: 'open' }, { dir: 'down', arms: 'up', bob: 1, mouth: 'open' }, { dir: 'down', arms: 'danceB', legs: 2, bob: -1, mouth: 'open' }, { dir: 'down', arms: 'up', bob: 1, blink: true, mouth: 'open' },
  { dir: 'up', arms: 'danceA', legs: 1, bob: -1 }, { dir: 'up', arms: 'danceB', legs: 2, bob: -1 },
];
export const ANIM = {
  idle: { down: [0, 0, 0, 1], up: [14, 14, 14, 15] },
  walk: { down: [2, 3, 4, 5], up: [16, 17, 18, 19] },
  sit: { down: [6], up: [20] }, type: { down: [6, 7], up: [20, 21] },
  talk: { down: [8, 9], up: [14, 15] },
  celebrate: [10, 11], stuck: [12, 13], stuckSit: { down: [26, 27], up: [22, 23] }, sip: [25, 25, 24, 24],
  dance: [28, 29, 30, 31, 28, 29, 30, 31, 32, 33, 32, 33], wave: [30, 8],
} as const;
/** Las dos vistas, de frente y de espalda, están giradas hacia la derecha; espejadas miran hacia la izquierda. */
export const VIEWS: Record<Facing, { dir: 'down' | 'up'; flip: boolean }> = { right: { dir: 'down', flip: false }, down: { dir: 'down', flip: true }, up: { dir: 'up', flip: false }, left: { dir: 'up', flip: true } };

export function characterSheet(id: string): HTMLCanvasElement {
  const look = LOOKS[id], sheet = new Px(FRAME_W * POSES.length, FRAME_H);
  POSES.forEach((pose, i) => sheet.img(drawPose(look, pose), i * FRAME_W, 0));
  return sheet.canvas;
}

function drawPose(k: Look, pose: Pose): HTMLCanvasElement {
  const p = new Px(FRAME_W, FRAME_H);
  const sit = pose.legs === 'sit';
  p.ox = 1; p.oy = 3;
  if (!sit) legs(p, k, pose);
  p.oy += (pose.bob ?? 0) + (sit ? 3 : 0);
  front(p, k, pose);
  return p.outline().canvas;
}

function legs(p: Px, k: Look, { legs: l }: Pose) {
  const c = k.pants, skirt = k.outfit === 'dress', leg = skirt ? k.skin[1] : c;
  const up = (n: number) => (l === n ? 2 : 0);
  p.r(6, 19, 8, 2, leg);
  p.r(6, 20, 3, 5 - up(1), leg).r(6, 25 - up(1), 3, 2, k.shoes);
  p.r(11, 20, 3, 5 - up(2), leg).r(11, 25 - up(2), 3, 2, k.shoes);
}

function sleeve(k: Look) { return k.outfit === 'vest' ? C.bone : k.outfit === 'tee' ? k.main : k.outfit === 'dress' ? k.shade : k.shade; }
function forearm(k: Look) { return k.outfit === 'tee' ? k.skin[0] : sleeve(k); }

function front(p: Px, k: Look, { dir, arms = 'rest', blink, mouth }: Pose) {
  const up = dir === 'up', [skin, dim] = k.skin;
  // Torso
  p.r(6, 12, 8, 8, k.main).r(6, 18, 8, 2, k.shade);
  if (k.outfit === 'dress') p.r(5, 18, 10, 4, k.main).r(5, 21, 10, 1, k.accent);
  if (k.outfit === 'lab') p.r(5, 18, 10, 4, k.main).r(5, 21, 10, 1, k.shade);
  if (!up) {
    switch (k.outfit) {
      case 'suit': p.r(9, 12, 2, 5, C.bone).r(9, 13, 2, 5, k.accent).d(k.shade, 8, 13, 8, 14, 11, 13, 11, 14); break;
      case 'vest': p.r(8, 12, 4, 3, C.bone).r(9, 13, 2, 4, k.accent); break;
      case 'lab': p.r(8, 12, 4, 7, k.accent).d(k.shade, 7, 15, 12, 15); break;
      case 'hoodie': p.r(7, 12, 6, 1, k.shade).d(k.accent, 8, 13, 11, 13, 8, 14, 11, 14).r(8, 17, 4, 1, k.shade); break;
      case 'jacket': p.r(8, 12, 4, 7, k.accent).r(9, 12, 2, 7, k.accent); break;
      case 'shirt': p.d(C.white, 8, 12, 11, 12).r(9, 12, 2, 7, k.shade).d(k.accent, 7, 15); break;
      case 'tee': p.r(8, 14, 4, 3, k.accent); break;
      case 'dress': p.d(k.accent, 8, 12, 9, 13, 10, 13, 11, 12); break;
    }
    if (k.badge) p.r(12, 15, 2, 2, C.white);
  } else if (k.outfit === 'hoodie') p.r(7, 12, 6, 3, k.shade);

  // Brazos
  const s = sleeve(k), f = forearm(k);
  const arm = (x: number, y: number, h: number) => p.r(x, y, 2, 3, s).r(x, y + 3, 2, h - 3, f).r(x, y + h, 2, 1, skin);
  switch (arms) {
    case 'swingA': arm(4, 13, 4); arm(14, 13, 6); break;
    case 'swingB': arm(4, 13, 6); arm(14, 13, 4); break;
    case 'typeA': case 'typeB': {
      const a = arms === 'typeA' ? 0 : 1;
      if (up) { p.r(4, 13, 2, 4, s).r(14, 13, 2, 4, s).r(3, 14 - a, 1, 2, skin).r(16, 13 + a, 1, 2, skin); }
      else { p.r(4, 13, 2, 4, s).r(14, 13, 2, 4, s).r(5, 17 - a, 3, 2, skin).r(12, 16 + a, 3, 2, skin); }
      break;
    }
    case 'up': p.r(3, 6, 2, 8, s).r(3, 4, 2, 2, skin).r(15, 6, 2, 8, s).r(15, 4, 2, 2, skin); break;
    case 'upB': p.r(2, 7, 2, 6, s).r(2, 5, 2, 2, skin).r(16, 7, 2, 6, s).r(16, 5, 2, 2, skin).r(4, 12, 1, 2, s).r(15, 12, 1, 2, s); break;
    case 'danceA': p.r(3, 6, 2, 8, s).r(3, 4, 2, 2, skin).r(14, 13, 3, 2, s).r(16, 14, 2, 3, f).r(16, 17, 2, 1, skin); break;
    case 'danceB': p.r(15, 6, 2, 8, s).r(15, 4, 2, 2, skin).r(3, 13, 3, 2, s).r(2, 14, 2, 3, f).r(2, 17, 2, 1, skin); break;
    case 'talk': arm(4, 13, 5); p.r(14, 13, 2, 3, s).r(15, 11, 2, 3, f).r(15, 10, 2, 1, skin); break;
    case 'sip': arm(4, 13, 5); p.r(13, 13, 3, 3, s).r(11, 11, 3, 3, C.white).d(C.coral, 12, 12); break;
    case 'head': break;
    default: arm(4, 13, 5); arm(14, 13, 5);
  }

  // Cabeza
  p.blob(5, 3, 10, 10, skin);
  if (!up) {
    p.r(6, 12, 8, 1, dim);
    p.ox++; // un píxel de giro alcanza para que mire en diagonal
    if (blink) p.r(8, 9, 1, 1, dim).r(12, 9, 1, 1, dim); else p.r(8, 8, 1, 2, C.ink).r(12, 8, 1, 2, C.ink);
    if (k.beard) p.r(5, 10, 8, 2, k.hair[0]).r(6, 12, 6, 1, k.hair[0]);
    if (mouth === 'open') p.r(9, 10, 2, 2, C.wine);
    else if (mouth === 'sad') p.r(9, 11, 2, 1, C.wine);
    else p.r(9, 11, 2, 1, k.beard ? dim : '#a8523f');
    if (!k.beard) p.d(C.peach, 6, 10, 13, 10);
    if (k.glasses) p.r(6, 7, 3, 1, k.glasses).r(11, 7, 3, 1, k.glasses).d(k.glasses, 6, 8, 8, 8, 11, 8, 13, 8, 9, 8, 10, 8, 6, 9, 8, 9, 11, 9, 13, 9);
    p.ox--;
    if (k.style !== 'bald') p.r(5, 5, 2, 4, k.hair[0]);
  }
  hairFront(p, k, up);
  if (k.cap) { p.blob(5, 1, 10, 4, k.cap).r(6, 1, 5, 1, C.gold); if (!up) p.r(5, 5, 10, 1, C.brown); }
  if (k.earring && !up) p.d(k.earring, 4, 10, 15, 10);
  if (k.headphones) p.r(6, 1, 8, 1, k.headphones).r(4, 6, 2, 4, k.headphones).r(14, 6, 2, 4, k.headphones);
  if (arms === 'head') p.r(3, 9, 2, 6, s).r(15, 9, 2, 6, s).r(3, 5, 2, 4, skin).r(15, 5, 2, 4, skin).r(5, 4, 1, 2, skin).r(14, 4, 1, 2, skin);
}

function hairFront(p: Px, k: Look, up: boolean) {
  const [h, hi] = k.hair;
  const back = (bottom: number) => p.blob(5, 2, 10, bottom - 2, h).r(7, 3, 5, 1, hi);
  const crown = () => p.r(6, 1, 8, 1, h).r(5, 2, 10, 4, h).r(7, 2, 5, 1, hi);
  if (k.style === 'bald') { if (up) p.r(5, 8, 10, 3, h); else p.r(5, 6, 1, 4, h).r(14, 6, 1, 4, h); return; }
  if (up) {
    crown();
    switch (k.style) {
      case 'long': p.r(4, 4, 12, 11, h).r(5, 15, 10, 2, h).r(6, 5, 1, 9, hi).r(10, 6, 1, 9, hi); break;
      case 'bob': p.r(4, 4, 12, 8, h).r(5, 12, 10, 1, h).r(6, 5, 1, 6, hi); break;
      case 'bun': back(10); p.blob(7, -2, 6, 5, h).r(8, -1, 2, 1, hi); break;
      case 'ponytail': back(10); p.r(8, 5, 4, 11, h).r(9, 6, 1, 9, hi).r(8, 5, 4, 1, k.main); break;
      case 'afro': p.blob(3, 0, 14, 12, h).d(hi, 6, 2, 9, 3, 12, 2, 5, 6, 13, 7); break;
      case 'curly': p.blob(4, 1, 12, 10, h).d(hi, 6, 3, 9, 2, 12, 4, 7, 7, 11, 8); break;
      case 'spiky': back(10); p.d(h, 6, 0, 9, 0, 9, -1, 12, 0, 14, 1); break;
      case 'undercut': back(7); p.r(5, 7, 10, 2, hi); break;
      default: back(10);
    }
    return;
  }
  crown();
  switch (k.style) {
    case 'long': p.r(4, 4, 2, 12, h).r(14, 4, 2, 12, h).r(5, 6, 4, 1, h).d(hi, 4, 8, 15, 8, 4, 12, 15, 12); break;
    case 'bob': p.r(4, 4, 2, 8, h).r(14, 4, 2, 8, h).r(5, 6, 7, 1, h).d(hi, 4, 7, 15, 7); break;
    case 'bun': p.blob(7, -2, 6, 4, h).r(8, -1, 2, 1, hi).r(5, 6, 1, 2, h).r(14, 6, 1, 2, h); break;
    case 'ponytail': p.r(5, 6, 1, 3, h).r(14, 6, 1, 3, h).r(9, 6, 5, 1, h).r(15, 4, 2, 7, h).d(hi, 16, 5); break;
    case 'afro': p.blob(3, 0, 14, 6, h).r(3, 4, 2, 6, h).r(15, 4, 2, 6, h).d(hi, 6, 1, 10, 2, 13, 1, 4, 5); break;
    case 'curly': p.blob(4, 0, 12, 6, h).r(4, 5, 1, 4, h).r(15, 5, 1, 4, h).d(h, 6, 6, 9, 6, 12, 6).d(hi, 6, 1, 9, 2, 13, 2); break;
    case 'spiky': p.d(h, 6, 0, 9, 0, 9, -1, 12, 0, 14, 1, 7, 6, 10, 6, 13, 6).r(5, 6, 1, 2, h).r(14, 6, 1, 2, h); break;
    case 'swept': p.r(5, 6, 6, 1, h).r(5, 6, 1, 3, h).r(14, 5, 1, 2, h).r(12, 0, 3, 2, h).d(hi, 12, 1); break;
    case 'undercut': p.clear(5, 5, 1, 1).r(5, 5, 1, 2, hi).r(14, 5, 1, 2, hi).r(6, 0, 8, 1, h); break;
    default: p.r(5, 6, 1, 2, h).r(14, 6, 1, 2, h).d(h, 7, 6, 8, 6, 12, 6);
  }
}
