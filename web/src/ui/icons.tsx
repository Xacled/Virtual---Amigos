import { useEffect, useRef } from 'react';
import { DENSITY, characterFrame, framesOf } from '../game/art/character';
import { C } from '../game/art/palette';

const K: Record<string, string> = { '.': '', k: C.ink, w: C.bone, y: C.gold, o: C.amber, r: C.coral, R: C.red, g: C.leaf, G: C.green, b: C.sky, B: C.blue, l: C.ice, p: C.lilac, P: C.violet, s: C.silver, S: C.slate, t: C.tan, T: C.brown, n: C.peach };
const ART = {
  map: ['kkkkkkkkkkkk', 'kggkllkggGgk', 'kggkllkgggGk', 'kGgkllkkkkkk', 'kkkkllllllbk', 'kttttkkbllbk', 'ktTttkgkbllk', 'kttttkgGkbbk', 'kkkkkkggGkkk', 'kyyRykgggGgk', 'kyyyykGggggk', 'kkkkkkkkkkkk'],
  friends: ['....kkkk....', '...kTTTTk...', '..kTTTTTTk..', '..kTnnnnTk..', '..knknnknk..', '..knnnnnnk..', '...knrrnk...', '..kkkkkkkk..', '.kbbbwwbbbk.', '.kbbbwybbbk.', '.knbbbybbnk.', '..kkkkkkkk..'],
  desks: ['............', '.kkkkkkk....', '.kSSSSSk....', '.kbblbbk....', '.kblbbbk.kk.', '.kkkkkkk.kyk', '...kSk...kkk', 'kkkkkkkkkkkk', 'kttttttttttk', 'kkkkkkkkkkkk', '.kTk....kTk.', '.kkk....kkk.'],
  music: ['............', '....kkkkkkk.', '....kyyyyyk.', '....kykkkyk.', '....kyk.kyk.', '....kyk.kyk.', '....kyk.kyk.', '.kkkkyk.kykk', 'kyyyyykyyyyk', 'kyoyykkyoyyk', '.kkkk..kkkk.', '............'],
  chat: ['............', '.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwSSSSSSSwwk', 'kwwwwwwwwwwk', 'kwSSSSSwwwwk', 'kwwwwwwwwwwk', '.kkkwwkkkkk.', '...kwwk.....', '...kwk......', '...kk.......', '............'],
  voice: ['....kkkk....', '...kwwsSk...', '...kwssSk...', '...kwwsSk...', '...kwssSk...', '.kkkwwsSkkk.', '.kykwssSkyk.', '.kyykkkkyyk.', '..kyyyyyyk..', '...kkyykk...', '...kkyykk...', '..kkkkkkkk..'],
  bag: ['....kkkk....', '...kTkkTk...', '..kkrrrrkk..', '.krrrrrrrrk.', '.krRRRRRRrk.', '.krrryyrrrk.', '.krrrrrrrrk.', 'kkkkkkkkkkkk', 'kRkrrrrrrkRk', 'kRkryyyyrkRk', 'kRkrrrrrrkRk', '.kkkkkkkkkk.'],
  settings: ['....kkkk....', '.kk.kssk.kk.', 'kskkkssskksk', '.ksssssssk..', '.kssskkssskk', 'ksssk..kssss', 'ksssk..kssss', '.kssskkssskk', '..ksssssssk.', '.kskkssskksk', '.kk.kssk.kk.', '....kkkk....'],
} as const;
export type IconName = keyof typeof ART;

const cache = new Map<string, string>();
export function iconUrl(name: IconName) {
  let u = cache.get(name);
  if (!u) {
    const c = document.createElement('canvas'); c.width = c.height = 12;
    const g = c.getContext('2d')!;
    ART[name].forEach((row, y) => [...row].forEach((ch, x) => { if (K[ch]) { g.fillStyle = K[ch]; g.fillRect(x, y, 1, 1); } }));
    cache.set(name, (u = c.toDataURL()));
  }
  return u;
}
export const Icon = ({ name, size = 36 }: { name: IconName; size?: number }) => <img src={iconUrl(name)} width={size} height={size} alt="" className="px" draggable={false} />;

const frames = new Map<string, HTMLCanvasElement>();
const frameOf = (id: string, i: number) => { const key = `${id}|${i}`; let c = frames.get(key); if (!c) { if (frames.size > 300) frames.clear(); frames.set(key, (c = characterFrame(id, 'down', 'idle', i))); } return c; };
/** Qué parte del cuadro se ve en la cara y en el cuerpo entero, en píxeles del mapa. */
const CROP = { face: { x: 6, y: 12, w: 22, h: 18 }, body: { x: 3, y: 1, w: 28, h: 44 } };

/** Retrato vivo: usa los mismos cuadros que el personaje del mapa. */
export function Portrait({ id, scale = 2, face = false }: { id: string; scale?: number; face?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), { x, y, w, h } = face ? CROP.face : CROP.body, D = DENSITY;
  useEffect(() => {
    const g = ref.current!.getContext('2d')!; let i = 0;
    const draw = () => { g.clearRect(0, 0, w * D, h * D); g.drawImage(frameOf(id, i++ % framesOf('idle')), x * D, y * D, w * D, h * D, 0, 0, w * D, h * D); };
    draw(); if (face) return;
    const t = setInterval(draw, 200); return () => clearInterval(t);
  }, [id, face, x, y, w, h, D]);
  return <canvas ref={ref} width={w * D} height={h * D} className="px" style={{ width: w * scale, height: h * scale }} aria-hidden />;
}
