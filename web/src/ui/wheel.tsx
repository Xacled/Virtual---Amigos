import { useEffect, useRef, useState } from 'react';
import { type AvatarLook, DANCES, type Dance, type Emote } from '@la-ofi/core';
import { FRAME_H, FRAME_W, DENSITY, avatarKey, characterFrame, framesOf } from '../game/art/character';
import { DANCE_POSE } from '../game/art/dances';
import { useFrom, useStore, useUi } from './hooks';
import { Button } from './kit';
import { play } from './sound';
import { ui } from './state';

/** Abre o cierra la rueda. Sentado no se puede bailar. */
export const toggleWheel = (seated: boolean, notice: (text: string) => void) => {
  if (seated) { notice('Levántate para bailar'); return; }
  play('open'); ui.set({ panel: null, wheel: !ui.state.wheel });
};

/** Una porción de la rueda, entre dos radios. Las medidas son porcentajes del dibujo entero. */
const slice = (i: number, of: number) => {
  const half = 180 / of, mid = (i / of) * 360, dot = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${(50 + Math.sin(a) * r).toFixed(2)}% ${(50 - Math.cos(a) * r).toFixed(2)}%`; }, arc = (r: number, gap: number) => Array.from({ length: 9 }, (_, k) => dot(mid - gap + (k / 8) * gap * 2, r));
  return `polygon(${[...arc(48.6, half - 0.8), ...arc(16.8, half - 2.3).reverse()].join(', ')})`;
};
const spot = (i: number, of: number) => { const a = (i / of) * Math.PI * 2; return { left: `${50 + Math.sin(a) * 35.5}%`, top: `${50 - Math.cos(a) * 34}%` }; };

/** Arriba, el nombre va del lado de afuera: es donde la porción es más ancha. */
const high = (i: number, of: number) => Math.cos((i / of) * Math.PI * 2) > 0.3;

/** Tu muñeco haciendo el baile: quieto, y se mueve cuando se lo señala. */
export function Dancer({ look, move, live }: { look: AvatarLook; move: Dance; live: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), id = avatarKey(look);
  useEffect(() => {
    const g = ref.current!.getContext('2d')!, n = framesOf(move), made = new Map<number, HTMLCanvasElement>(); let raf = 0, last = -1; const from = performance.now();
    const show = (i: number) => { let c = made.get(i); if (!c) made.set(i, (c = characterFrame(id, 'down', move, i))); g.clearRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0); };
    const run = () => { const i = (DANCE_POSE[move] + Math.floor(((performance.now() - from) / 1000) * 7.2)) % n; if (i !== last) show((last = i)); if (live && !matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(run); };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [id, move, live]);
  return <canvas ref={ref} width={FRAME_W * DENSITY} height={FRAME_H * DENSITY} aria-hidden />;
}

export function DanceWheel({ onEmote }: { onEmote: (e: Emote) => void }) {
  const store = useStore(), { avatar, dances } = useUi(), n = dances.length, now = useFrom((s) => s.players.find((p) => p.id === s.me)?.emote ?? null), [over, setOver] = useState<Dance | null>(null), box = useRef<HTMLDivElement>(null);
  const look = store.players.find((p) => p.id === store.me)?.look ?? avatar.look;
  useEffect(() => {
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) ui.set({ wheel: false }); };
    addEventListener('pointerdown', away, true); return () => removeEventListener('pointerdown', away, true);
  }, []);
  const pick = (e: Dance | 'mix') => { play('click'); ui.set({ wheel: false }); onEmote(e); };
  return <div className="wheel" ref={box} role="group" aria-label="Bailes">
    {dances.map((id) => DANCES.find((d) => d.id === id)!).map((d, i) => <button type="button" key={d.id} style={{ clipPath: slice(i, n) }} aria-pressed={now === d.id} aria-label={now === d.id ? `Dejar de bailar ${d.name}` : d.name} title={`${d.name} (${i + 1})`} onPointerEnter={() => setOver(d.id)} onPointerLeave={() => setOver(null)} onFocus={() => setOver(d.id)} onBlur={() => setOver(null)} onClick={() => pick(d.id)}>
      <span className={`dancer ${high(i, n) ? 'high' : ''} ${d.name.length > 7 ? 'long' : ''}`} style={spot(i, n)}><Dancer look={look} move={d.id} live={over === d.id} /><b>{now === d.id ? 'Parar' : d.name}</b></span>
    </button>)}
    <button type="button" className="any" aria-pressed={now === 'mix'} title="Un baile distinto cada vez (B)" onClick={() => pick('mix')}><b>{now === 'mix' ? 'Parar' : 'Al azar'}</b><kbd>B</kbd></button>
    <Button className="all" onClick={() => ui.open('dances')}>Ver todos los bailes</Button>
  </div>;
}
