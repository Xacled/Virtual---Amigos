import type { AvatarLook, Facing } from '@la-ofi/core';
import { C } from './palette';
import { Px } from './pixels';

type Hair = 'short' | 'long' | 'bob' | 'bun' | 'curly' | 'afro' | 'ponytail' | 'spiky' | 'swept' | 'bald' | 'undercut' | 'braids' | 'mohawk' | 'fringe';
type Extra = 'none' | 'glasses' | 'sunglasses' | 'headphones' | 'cap' | 'beanie' | 'beard' | 'flower' | 'scarf' | 'backpack' | 'crown';
type Outfit = 'suit' | 'hoodie' | 'shirt' | 'lab' | 'vest' | 'dress' | 'tee' | 'jacket' | 'overalls' | 'striped' | 'jersey' | 'coat';
export interface Look {
  skin: [string, string]; hair: [string, string]; style: Hair;
  outfit: Outfit; main: string; shade: string; accent: string; pants: string; pantsDark: string; shoes: string;
  extra: Extra;
}

const S = {
  light: ['#f7c9a0', '#dd9a78'], fair: ['#ffdcb8', '#e8ad8b'], tan: ['#e0a070', '#b87450'], brown: ['#a86a48', '#7e4836'], deep: ['#7a4a38', '#573028'], rose: ['#fbd0c0', '#e39a90'],
} satisfies Record<string, [string, string]>;
const H = {
  black: ['#2e2438', '#4b3d5c'], brown: ['#5e3428', '#8a5238'], ginger: ['#b5502c', '#e0803c'], blond: ['#d49a3a', '#f5cf6b'],
  grey: ['#8d90a3', '#c9cdd3'], teal: ['#27717a', '#4fb3a8'], pink: ['#b8487c', '#ee8fb0'], plum: ['#5a3a86', '#8f68c4'], blue: ['#2f5aa0', '#5f9be0'],
} satisfies Record<string, [string, string]>;

/* Opciones del creador de avatares. El orden importa: es lo que viaja por la red. */
const SKINS = Object.values(S), HAIRS = Object.values(H);
const STYLES: Hair[] = ['short', 'long', 'bob', 'bun', 'curly', 'afro', 'ponytail', 'spiky', 'swept', 'bald', 'undercut', 'braids', 'mohawk', 'fringe'];
const OUTFITS: Outfit[] = ['suit', 'hoodie', 'shirt', 'lab', 'vest', 'dress', 'tee', 'jacket', 'overalls', 'striped', 'jersey', 'coat'];
const PANTS: [string, string][] = [['#34507f', '#243a63'], ['#4a4a62', '#343447'], ['#8a5a44', '#66402f'], ['#d6c19a', '#b39a72'], ['#8c3448', '#66233a'], ['#4d7a58', '#35583f'], ['#e4dfd6', '#bdb8b4']];
const EXTRAS: Extra[] = ['none', 'glasses', 'sunglasses', 'headphones', 'cap', 'beanie', 'beard', 'flower', 'scarf', 'backpack', 'crown'];
const COLORS: [string, string, string][] = [[C.gold, C.amber, C.wine], [C.coral, C.red, C.cream], [C.sky, C.blue, C.white], [C.leaf, C.green, C.cream], [C.lilac, C.violet, C.gold], [C.pink, '#b8487c', C.white], [C.slate, C.coal, C.coral], [C.bone, C.silver, C.sky], ['#3fb0a0', '#27717a', C.cream], ['#4a4560', '#322c46', C.gold]];
/** Registra el aspecto de un muñeco y devuelve su clave. */
export function avatarKey(l: AvatarLook): string {
  const pants = l.pants ?? 0, extra = l.extra ?? 0, key = `av-${l.skin}-${l.hair}-${l.style}-${l.outfit}-${l.color}-${pants}-${extra}`;
  const [main, shade, accent] = COLORS[l.color];
  LOOKS[key] ??= { skin: SKINS[l.skin], hair: HAIRS[l.hair], style: STYLES[l.style], outfit: OUTFITS[l.outfit], main, shade, accent, pants: PANTS[pants][0], pantsDark: PANTS[pants][1], shoes: C.white, extra: EXTRAS[extra] };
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
  const p = new Px(FRAME_W, FRAME_H), sit = pose.legs === 'sit';
  p.ox = 1; p.oy = 3;
  if (!sit) legs(p, k, pose);
  p.oy += (pose.bob ?? 0) + (sit ? 3 : 0);
  front(p, k, pose);
  volume(p);
  return p.outline().canvas;
}
/** Luz desde la izquierda: aclara un borde y oscurece el otro, así nada queda plano. */
function volume(p: Px) {
  const { w, h } = p, im = p.ctx.getImageData(0, 0, w, h), a = im.data, solid = (x: number, y: number) => x >= 0 && x < w && a[(y * w + x) * 4 + 3] > 200, next = new Uint8ClampedArray(a);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y)) continue;
    const i = (y * w + x) * 4, k = !solid(x + 1, y) ? 0.8 : !solid(x + 2, y) ? 0.91 : !solid(x - 1, y) ? 1.09 : 1;
    // La sombra tira a violeta, como el resto del mundo.
    for (let c = 0; c < 3; c++) next[i + c] = k < 1 ? a[i + c] * k + [10, 4, 16][c] * (1 - k) * 2 : a[i + c] * k;
  }
  a.set(next); p.ctx.putImageData(im, 0, 0);
}

function legs(p: Px, k: Look, { legs: l, dir }: Pose) {
  const bare = k.outfit === 'dress' || k.outfit === 'jersey', c = bare ? k.skin[0] : k.pants, d = bare ? k.skin[1] : k.pantsDark, toe = dir === 'down' ? 1 : 0;
  const leg = (x: number, a: string, up: number) => {
    p.r(x, 20, 3, 5 - up, a);
    if (k.outfit === 'jersey') p.r(x, 23 - up, 3, 2, C.white);
    p.r(x, 25 - up, 3 + toe, 2, k.shoes).r(x, 26 - up, 3 + toe, 1, C.silver).d(k.shade, x, 25 - up);
  };
  p.r(6, 19, 8, 2, k.outfit === 'jersey' ? C.white : c);
  leg(11, d, l === 2 ? 2 : 0); leg(6, c, l === 1 ? 2 : 0);
  if (k.outfit === 'jersey') p.r(6, 20, 3, 2, C.white).r(11, 20, 3, 2, C.silver);
  if (!bare) p.r(9, 21, 2, 1, d);
}

function front(p: Px, k: Look, { dir, arms = 'rest', blink, mouth }: Pose) {
  const up = dir === 'up', [skin, dim] = k.skin, o = k.outfit;
  // Mochila y capuchas asoman por detrás de los hombros
  if (k.extra === 'backpack' && !up) p.r(4, 12, 1, 6, C.wine).r(15, 12, 1, 6, C.wine);
  // Torso
  p.r(6, 12, 8, 8, k.main).r(12, 13, 2, 6, k.shade).r(6, 18, 8, 2, k.shade);
  if (o === 'dress') p.r(5, 17, 10, 4, k.main).r(4, 20, 12, 2, k.main).r(12, 17, 3, 5, k.shade).r(4, 22, 12, 1, k.accent).r(6, 16, 8, 1, k.accent);
  if (o === 'lab' || o === 'coat') p.r(5, 17, 10, 5, k.main).r(12, 17, 3, 5, k.shade).r(5, 21, 10, 1, k.shade);
  if (o === 'striped') p.r(6, 13, 8, 1, k.accent).r(6, 15, 8, 1, k.accent).r(6, 17, 8, 1, k.accent);
  if (o === 'overalls') p.r(6, 12, 8, 3, k.accent).r(6, 15, 8, 5, k.main).r(12, 15, 2, 5, k.shade).r(7, 12, 1, 3, k.main).r(12, 12, 1, 3, k.main);
  if (!up) {
    switch (o) {
      case 'suit': p.r(9, 12, 3, 5, C.bone).r(10, 13, 1, 4, k.accent).d(k.shade, 8, 13, 8, 14, 9, 15, 9, 16, 12, 14).d(C.white, 7, 14).d(C.cream, 10, 18); break;
      case 'vest': p.r(8, 12, 4, 3, C.bone).r(9, 13, 2, 3, k.accent).d(k.shade, 8, 15, 11, 15, 9, 16, 10, 16).d(C.cream, 10, 18).r(6, 17, 2, 1, k.shade); break;
      case 'lab': p.r(8, 12, 4, 7, k.accent).r(8, 12, 1, 3, k.main).r(11, 12, 1, 3, k.main).r(6, 16, 2, 2, k.shade).d(C.red, 6, 15); break;
      case 'hoodie': p.r(6, 12, 8, 1, k.shade).r(8, 13, 4, 1, k.shade).d(k.accent, 8, 14, 11, 14, 8, 15).r(7, 17, 6, 2, k.shade).d(k.main, 9, 17, 10, 17); break;
      case 'jacket': p.r(9, 12, 3, 8, k.accent).r(8, 12, 1, 8, k.shade).r(6, 12, 2, 2, k.shade).d(C.silver, 9, 15, 9, 18).r(6, 17, 2, 1, k.shade); break;
      case 'shirt': p.d(C.white, 8, 12, 9, 13, 11, 13, 12, 12).r(10, 14, 1, 6, k.shade).d(C.white, 10, 15, 10, 17).r(6, 15, 2, 1, k.shade); break;
      case 'tee': p.r(8, 12, 4, 1, k.shade).r(8, 14, 4, 3, k.accent).d(k.main, 8, 14, 11, 14).d(k.shade, 9, 16); break;
      case 'dress': p.d(k.accent, 8, 12, 9, 13, 10, 13, 11, 12).d(k.accent, 6, 19, 9, 20, 12, 19); break;
      case 'overalls': p.d(C.gold, 7, 15, 12, 15).r(8, 16, 4, 2, k.shade); break;
      case 'striped': p.r(8, 12, 4, 1, k.shade); break;
      case 'jersey': p.r(8, 12, 4, 1, C.white).r(9, 14, 2, 1, C.white).r(10, 14, 1, 4, C.white); break;
      case 'coat': p.r(9, 12, 2, 4, k.accent).r(8, 12, 1, 4, k.shade).r(11, 12, 1, 4, k.shade).r(6, 16, 8, 1, k.shade).d(C.gold, 10, 16, 8, 18, 8, 20); break;
    }
  } else {
    if (o === 'hoodie') p.r(6, 12, 8, 3, k.shade).r(7, 12, 6, 2, k.main);
    if (o === 'jersey') p.r(8, 13, 4, 1, C.white).r(11, 14, 1, 1, C.white).r(10, 15, 1, 3, C.white);
    if (o === 'jacket' || o === 'suit' || o === 'coat') p.r(10, 16, 1, 4, k.shade);
    if (k.extra === 'backpack') p.blob(6, 11, 8, 9, C.red).r(7, 15, 6, 4, C.wine).r(9, 16, 2, 1, C.gold).r(8, 10, 4, 1, C.wine);
  }

  // Brazos
  const s = o === 'vest' ? C.bone : o === 'overalls' ? k.accent : k.shade, f = o === 'tee' || o === 'jersey' || o === 'dress' ? skin : s;
  const arm = (x: number, y: number, h: number) => { p.r(x, y, 2, 3, s).r(x, y + 3, 2, h - 3, f).r(x, y + h, 2, 2, skin); if (o === 'striped') p.r(x, y + 1, 2, 1, k.accent).r(x, y + 3, 2, 1, k.accent); };
  switch (arms) {
    case 'swingA': arm(4, 13, 3); arm(14, 13, 5); break;
    case 'swingB': arm(4, 13, 5); arm(14, 13, 3); break;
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
    case 'talk': arm(4, 13, 4); p.r(14, 13, 2, 3, s).r(15, 11, 2, 3, f).r(15, 9, 2, 2, skin); break;
    case 'sip': arm(4, 13, 4); p.r(13, 13, 3, 3, s).r(11, 11, 3, 3, C.white).d(C.coral, 12, 12).d(C.silver, 14, 12); break;
    case 'head': break;
    default: arm(4, 13, 4); arm(14, 13, 4);
  }

  // Cabeza
  p.blob(5, 3, 10, 10, skin);
  if (!up) {
    p.r(6, 12, 8, 1, dim).r(6, 6, 8, 1, dim); // sombra del mentón y del flequillo
    p.ox++; // un píxel de giro alcanza para que mire en diagonal
    if (blink) p.r(7, 9, 2, 1, dim).r(11, 9, 2, 1, dim);
    else p.r(7, 7, 2, 1, k.hair[0]).r(11, 7, 2, 1, k.hair[0]).r(7, 8, 2, 2, C.white).r(11, 8, 2, 2, C.white).r(8, 8, 1, 2, C.ink).r(12, 8, 1, 2, C.ink);
    p.d(dim, 10, 10); // nariz
    if (k.extra === 'beard') p.r(5, 10, 2, 2, k.hair[0]).r(6, 11, 7, 2, k.hair[0]).r(7, 13, 5, 1, k.hair[0]).r(8, 10, 4, 1, k.hair[1]);
    if (mouth === 'open') p.r(9, 11, 2, 1, C.wine).r(9, 12, 2, 1, C.coral);
    else if (mouth === 'sad') p.r(9, 11, 2, 1, C.wine);
    else p.r(9, 11, 2, 1, '#a8523f');
    if (k.extra !== 'beard') p.d(C.peach, 6, 10, 13, 10);
    if (k.extra === 'glasses') p.r(6, 7, 4, 1, C.ink).r(10, 7, 4, 1, C.ink).r(6, 10, 4, 1, C.ink).r(10, 10, 4, 1, C.ink).r(6, 8, 1, 2, C.ink).r(9, 8, 1, 2, C.ink).r(13, 8, 1, 2, C.ink).d(C.ice, 7, 8, 11, 8);
    if (k.extra === 'sunglasses') p.r(5, 7, 9, 1, C.ink).r(6, 8, 4, 2, C.ink).r(10, 8, 4, 2, C.ink).d(C.sky, 7, 8, 11, 8).d(skin, 9, 9);
    p.ox--;
    if (k.style !== 'bald') p.r(5, 5, 2, 4, k.hair[0]);
    p.d(dim, 5, 9);
  }
  hairFront(p, k, up);
  const e = k.extra;
  if (e === 'cap') { p.blob(5, 0, 10, 5, k.main).r(6, 1, 4, 1, k.accent).r(5, 4, 10, 1, k.shade); if (!up) p.r(8, 5, 9, 1, k.shade).r(9, 2, 3, 2, C.white); }
  if (e === 'beanie') p.blob(5, 0, 10, 5, k.main).r(4, 4, 12, 2, k.shade).d(k.main, 5, 4, 7, 4, 9, 4, 11, 4, 13, 4).blob(8, -3, 4, 4, k.accent);
  if (e === 'crown') p.r(6, 0, 8, 2, C.gold).d(C.gold, 6, -1, 9, -1, 10, -1, 13, -1, 6, -2, 13, -2).d(C.coral, 8, 1, 11, 1).r(6, 1, 1, 1, C.cream);
  if (e === 'headphones') p.r(6, 0, 8, 1, C.slate).r(5, 1, 1, 4, C.slate).r(14, 1, 1, 4, C.slate).r(3, 6, 2, 4, C.coral).r(15, 6, 2, 4, C.coral).d(C.peach, 3, 7);
  if (e === 'flower') p.d(C.pink, 12, 2, 14, 2, 13, 1, 13, 3).d(C.gold, 13, 2);
  if (e === 'scarf') { p.blob(5, 12, 10, 3, C.coral).r(6, 13, 8, 1, C.peach); if (!up) p.r(7, 14, 3, 5, C.coral).r(7, 16, 3, 1, C.peach).r(7, 18, 3, 1, C.red); }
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
      case 'braids': back(11); p.r(4, 10, 3, 8, h).r(13, 10, 3, 8, h).d(hi, 5, 11, 5, 13, 5, 15, 14, 11, 14, 13, 14, 15).r(4, 17, 3, 1, k.accent).r(13, 17, 3, 1, k.accent); break;
      case 'mohawk': p.r(5, 4, 10, 5, k.skin[1]).r(8, -2, 4, 12, h).r(9, -2, 1, 10, hi); break;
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
    case 'braids': p.r(5, 6, 4, 1, h).r(11, 6, 4, 1, h).r(3, 9, 2, 8, h).r(15, 9, 2, 8, h).r(4, 5, 1, 5, h).r(15, 5, 1, 5, h).d(hi, 3, 10, 3, 12, 3, 14, 16, 10, 16, 12, 16, 14).r(3, 16, 2, 1, k.accent).r(15, 16, 2, 1, k.accent); break;
    case 'mohawk': p.r(5, 2, 3, 4, k.skin[1]).r(12, 2, 3, 4, k.skin[1]).r(8, -2, 4, 7, h).r(9, -2, 1, 6, hi); break;
    case 'fringe': p.r(5, 5, 10, 2, h).r(5, 7, 4, 1, h).r(14, 6, 1, 4, h).r(4, 4, 1, 7, h).d(hi, 7, 5, 8, 5, 11, 5); break;
    case 'undercut': p.clear(5, 5, 1, 1).r(5, 5, 1, 2, hi).r(14, 5, 1, 2, hi).r(6, 0, 8, 1, h); break;
    default: p.r(5, 6, 1, 2, h).r(14, 6, 1, 2, h).d(h, 7, 6, 8, 6, 12, 6);
  }
}
