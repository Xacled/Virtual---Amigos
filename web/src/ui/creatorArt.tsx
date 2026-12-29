import { useEffect, useRef } from 'react';
import { DENSITY, FRAME_H, FRAME_W, ITEM, type Item, characterView, framesOf, itemView } from '../game/art/character';

/** Símbolos de un solo color: toman el del texto. */
const GLYPHS = {
  hanger: ['.....xx.....', '....x..x....', '.......x....', '......x.....', '.....x......', '.....x......', '...xx.xx....', '..x.....xx..', '.x........x.', 'x..........x', 'xxxxxxxxxxxx', '............'],
  general: ['.....xx.....', '..x.xxxx.x..', '.xxxxxxxxxx.', '..xxxxxxxx..', '.xxxx..xxxx.', 'xxxx....xxxx', 'xxxx....xxxx', '.xxxx..xxxx.', '..xxxxxxxx..', '.xxxxxxxxxx.', '..x.xxxx.x..', '.....xx.....'],
  skin: ['...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.', '.xxxxxxxxxx.', '.xx..xx..xx.', '.xx..xx..xx.', '.xxxxxxxxxx.', '.xxxxxxxxxx.', '.xxx....xxx.', '..xxxxxxxx..', '...xxxxxx...', '............'],
  hair: ['...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.', 'xxxxxxxxxxxx', 'xxx.xx.xx.xx', 'xx..x..x..xx', 'xx........xx', 'xx.x....x.xx', 'xx........xx', 'xx........xx', 'xxx......xxx', '.x........x.'],
  drop: ['.....xx.....', '.....xx.....', '....xxxx....', '....xxxx....', '...xxxxxx...', '..xxxxxxxx..', '..xxxxxxxx..', '.xx.xxxxxxx.', '.xx.xxxxxxx.', '..xx.xxxxx..', '..xxxxxxxx..', '....xxxx....'],
  shirt: ['...x....x...', '..xxx..xxx..', '.xxxxxxxxxx.', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx', 'xx.xxxxxx.xx', '...xxxxxx...', '...xxxxxx...', '...xxxxxx...', '...xxxxxx...', '...xxxxxx...', '............'],
  pants: ['..xxxxxxxx..', '..xxxxxxxx..', '............', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxxxxxx..', '..xxx..xxx..', '..xxx..xxx..', '..xxx..xxx..', '..xxx..xxx..', '..xxx..xxx..', '..xxx..xxx..'],
  shoes: ['............', '............', '.xx.........', '.xxxx.......', '.xxxxx......', '.xxxx.xx....', '.xxxxx.xxx..', '.xxxxxxxxxx.', '.xxxxxxxxxxx', '............', '.xxxxxxxxxxx', '............'],
  extra: ['............', '............', 'x..........x', 'x..........x', 'xxxxx..xxxxx', 'x...xxxx...x', 'x.x.x..x.x.x', 'x...x..x...x', 'xxxxx..xxxxx', '............', '............', '............'],
  more: ['.....xx.....', '.....xx.....', '....xxxx....', '....xxxx....', 'xxxxxxxxxxxx', '.xxxxxxxxxx.', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxxxxxx..', '.xxxx..xxxx.', '.xx......xx.', '............'],
  dice: ['.xxxxxxxxxx.', 'x..........x', 'x.xx....xx.x', 'x.xx....xx.x', 'x..........x', 'x....xx....x', 'x....xx....x', 'x..........x', 'x.xx....xx.x', 'x.xx....xx.x', 'x..........x', '.xxxxxxxxxx.'],
  key: ['............', '..xxxx......', '.xx..xx.....', 'xx....xx....', 'xx....xxxxxx', 'xx....xxxxxx', 'xx....xx.x.x', '.xx..xx..x.x', '..xxxx......', '............', '............', '............'],
  expand: ['xxxx....xxxx', 'xxx......xxx', 'xxxx....xxxx', 'x.xx....xx.x', '............', '............', '............', '............', 'x.xx....xx.x', 'xxxx....xxxx', 'xxx......xxx', 'xxxx....xxxx'],
  left: ['............', '.....xx.....', '....xxx.....', '...xxx......', '..xxx.......', '.xxxxxxxxxx.', '.xxxxxxxxxx.', '..xxx.......', '...xxx......', '....xxx.....', '.....xx.....', '............'],
  right: ['............', '.....xx.....', '.....xxx....', '......xxx...', '.......xxx..', '.xxxxxxxxxx.', '.xxxxxxxxxx.', '.......xxx..', '......xxx...', '.....xxx....', '.....xx.....', '............'],
  male: ['.......xxxxx', '.........xxx', '........xx.x', '.......xx..x', '..xxxxxx...x', '.xx...xx....', 'xx.....xx...', 'x.......x...', 'x.......x...', 'xx.....xx...', '.xx...xx....', '..xxxxx.....'],
  female: ['...xxxxxx...', '..xx....xx..', '..x......x..', '..x......x..', '..xx....xx..', '...xxxxxx...', '.....xx.....', '.....xx.....', '...xxxxxx...', '...xxxxxx...', '.....xx.....', '.....xx.....'],
  spark: ['....x.......', '....x.......', '...xxx......', '.xxxxxxx..x.', '...xxx...xxx', '....x.....x.', '....x.......', '.......x....', '......xxx...', '.....xxxxx..', '......xxx...', '.......x....'],
  person: ['....xxxx....', '....xxxx....', '....xxxx....', '............', '..xxxxxxxx..', '..xxxxxxxx..', '..x.xxxx.x..', '..x.xxxx.x..', '....xxxx....', '....x..x....', '....x..x....', '....x..x....'],
  none: ['...xxxxxx...', '..xxxxxxxx..', '.xxx....xxx.', 'xxx....xxxxx', 'xx....xxx.xx', 'xx...xxx..xx', 'xx..xxx...xx', 'xx.xxx....xx', 'xxxxx....xxx', '.xxx....xxx.', '..xxxxxxxx..', '...xxxxxx...'],
  play: ['............', '..xx........', '..xxxx......', '..xxxxxx....', '..xxxxxxxx..', '..xxxxxxxxx.', '..xxxxxxxxx.', '..xxxxxxxx..', '..xxxxxx....', '..xxxx......', '..xx........', '............'],
} as const;
export type GlyphName = keyof typeof GLYPHS;
const urls = new Map<string, string>();
function paint(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  let u = urls.get(key); if (!u) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); urls.set(key, (u = `url(${c.toDataURL()})`)); }
  return u;
}
export function Glyph({ name, size = 24 }: { name: GlyphName; size?: number }) {
  const u = paint(name, 12, 12, (g) => GLYPHS[name].forEach((r, y) => [...r].forEach((c, x) => { if (c === 'x') g.fillRect(x, y, 1, 1); })));
  return <i className="glyph" style={{ width: size, height: size, maskImage: u, WebkitMaskImage: u }} aria-hidden />;
}

/** Qué parte del cuadro se ve, en píxeles del mapa. */
const CROPS = { all: [0, 0, FRAME_W, FRAME_H], body: [4, 6, 26, 38], face: [10, 14, 14, 12] } as const;
export type Crop = keyof typeof CROPS;

/** Los dibujos se hacen de a poco, para que tocar una opción responda al instante. */
const waiting: (() => void)[] = []; let busy = false;
function later(job: () => void) {
  const all = { live: true }; waiting.push(() => { if (all.live) job(); });
  const run = () => { const end = performance.now() + 14; while (waiting.length && performance.now() < end) waiting.shift()!(); if (waiting.length) setTimeout(run); else busy = false; };
  if (!busy) { busy = true; setTimeout(run); }
  return () => { all.live = false; };
}
const cache = new Map<string, HTMLCanvasElement>();
function view(id: string, yaw: number, frame: number) {
  const key = `${id}|${yaw.toFixed(2)}|${frame}`; let c = cache.get(key);
  if (!c) { if (cache.size > 400) cache.clear(); cache.set(key, (c = characterView(id, yaw, 'idle', frame))); }
  return c;
}
/** El muñeco desde cualquier ángulo. Quieto, salvo con `live`; con `flat`, solo su silueta de ese color. */
export function Doll({ id, yaw = 0, crop = 'all', live = false, flat }: { id: string; yaw?: number; crop?: Crop; live?: boolean; flat?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), [x, y, w, h] = CROPS[crop].map((n) => n * DENSITY);
  useEffect(() => {
    let i = 0;
    const draw = () => {
      const g = ref.current?.getContext('2d'); if (!g) return; const v = view(id, yaw, i++ % framesOf('idle'));
      g.clearRect(0, 0, w, h); g.drawImage(v, x, y, w, h, 0, 0, w, h);
      if (flat) { g.globalCompositeOperation = 'source-in'; g.fillStyle = flat; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    };
    if (!live) return later(draw);
    draw(); const t = setInterval(draw, 200); return () => clearInterval(t);
  }, [id, yaw, live, flat, x, y, w, h]);
  return <canvas ref={ref} width={w} height={h} className="px" aria-hidden />;
}

const items = new Map<string, HTMLCanvasElement>();
/** Una prenda o un accesorio solo, al tamaño más grande que entre en el cuadrito sin deformar los píxeles. */
export function Thing({ id, what }: { id: string; what: Item }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => later(() => {
    const c = ref.current, key = `${id}|${what}`; if (!c) return;
    let v = items.get(key); if (!v) { if (items.size > 300) items.clear(); items.set(key, (v = itemView(id, what))); }
    const k = Math.max(1, Math.min(3, Math.floor(ITEM / Math.max(v.width, v.height)))); c.width = v.width; c.height = v.height; c.style.width = `${v.width * k}px`; c.style.height = `${v.height * k}px`; c.getContext('2d')!.drawImage(v, 0, 0);
  }), [id, what]);
  return <canvas ref={ref} width={1} height={1} className="px" aria-hidden />;
}
