import { useEffect, useMemo, useRef } from 'react';
import { ANIM, FRAME_H, FRAME_W, characterSheet } from '../game/art/character';
import { C } from '../game/art/palette';

const K: Record<string, string> = { '.': '', k: C.ink, w: C.bone, y: C.gold, o: C.amber, r: C.coral, R: C.red, g: C.leaf, G: C.green, b: C.sky, B: C.blue, l: C.ice, p: C.lilac, P: C.violet, s: C.silver, S: C.slate, t: C.tan, T: C.brown, n: C.peach };
const ART = {
  map: ['kkkkkkkkkkkk', 'kggkllkggGgk', 'kggkllkgggGk', 'kGgkllkkkkkk', 'kkkkllllllbk', 'kttttkkbllbk', 'ktTttkgkbllk', 'kttttkgGkbbk', 'kkkkkkggGkkk', 'kyyRykgggGgk', 'kyyyykGggggk', 'kkkkkkkkkkkk'],
  friends: ['....kkkk....', '...kTTTTk...', '..kTTTTTTk..', '..kTnnnnTk..', '..knknnknk..', '..knnnnnnk..', '...knrrnk...', '..kkkkkkkk..', '.kbbbwwbbbk.', '.kbbbwybbbk.', '.knbbbybbnk.', '..kkkkkkkk..'],
  desks: ['............', '.kkkkkkk....', '.kSSSSSk....', '.kbblbbk....', '.kblbbbk.kk.', '.kkkkkkk.kyk', '...kSk...kkk', 'kkkkkkkkkkkk', 'kttttttttttk', 'kkkkkkkkkkkk', '.kTk....kTk.', '.kkk....kkk.'],
  music: ['............', '....kkkkkkk.', '....kyyyyyk.', '....kykkkyk.', '....kyk.kyk.', '....kyk.kyk.', '....kyk.kyk.', '.kkkkyk.kykk', 'kyyyyykyyyyk', 'kyoyykkyoyyk', '.kkkk..kkkk.', '............'],
  chat: ['............', '.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwSSSSSSSwwk', 'kwwwwwwwwwwk', 'kwSSSSSwwwwk', 'kwwwwwwwwwwk', '.kkkwwkkkkk.', '...kwwk.....', '...kwk......', '...kk.......', '............'],
  voice: ['....kkkk....', '...kwwsSk...', '...kwssSk...', '...kwwsSk...', '...kwssSk...', '.kkkwwsSkkk.', '.kykwssSkyk.', '.kyykkkkyyk.', '..kyyyyyyk..', '...kkyykk...', '...kkyykk...', '..kkkkkkkk..'],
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

const sheets = new Map<string, HTMLCanvasElement>();
const sheetOf = (id: string) => { let s = sheets.get(id); if (!s) sheets.set(id, (s = characterSheet(id))); return s; };

/** Retrato vivo: usa los mismos cuadros que el personaje del mapa. */
export function Portrait({ id, scale = 2, face = false }: { id: string; scale?: number; face?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const h = face ? 18 : FRAME_H;
  const frames = useMemo(() => (face ? [0] : ANIM.idle.down), [face]);
  useEffect(() => {
    const g = ref.current!.getContext('2d')!;
    let i = 0;
    const draw = () => { g.clearRect(0, 0, FRAME_W, h); g.drawImage(sheetOf(id), frames[i++ % frames.length] * FRAME_W, 0, FRAME_W, h, 0, 0, FRAME_W, h); };
    draw();
    if (frames.length < 2) return;
    const t = setInterval(draw, 1000 / 1.5);
    return () => clearInterval(t);
  }, [id, frames, h]);
  return <canvas ref={ref} width={FRAME_W} height={h} className="px" style={{ width: FRAME_W * scale, height: h * scale }} aria-hidden />;
}
