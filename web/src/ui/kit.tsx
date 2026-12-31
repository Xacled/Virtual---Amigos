import { type ButtonHTMLAttributes, type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import type { AvatarLook } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import { Portrait } from './icons';
import { play } from './sound';
import { ui } from './state';

export function Button({ tone = 'plain', onClick, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'plain' | 'main' | 'bad' }) {
  return <button type="button" className={`btn ${tone} ${className}`} onClick={(e) => { play('click'); onClick?.(e); }} {...rest} />;
}
export const Toggle = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={on} className="slot toggle" onClick={() => { play('click'); set(!on); }}><span className="grow">{label}</span><i className={on ? 'on' : ''}>{on ? 'Sí' : 'No'}</i></button>
);
export const Tag = ({ tone, children }: { tone: string; children: ReactNode }) => <span className={`tag ${tone}`}>{children}</span>;
export const Face = ({ look, scale }: { look: AvatarLook; scale?: number }) => { const k = avatarKey(look); return <Portrait key={k} id={k} face scale={scale} />; };

/** Aspecto de un negocio: cabecera de su color y toldo a rayas, o de noche, con luces de neón. */
export interface ShopLook { color?: string; awning?: string; night?: boolean; wide?: boolean }
const awnings = new Map<string, string>();
/** Toldo a rayas, en píxeles: una franja del color y una crema. */
function awningUrl(color: string) {
  let u = awnings.get(color); if (u) return u;
  const c = document.createElement('canvas'); c.width = 32; c.height = 18; const g = c.getContext('2d')!, r = (f: string, x: number, y: number, w: number, h: number) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  for (const [x, tone] of [[0, color], [16, '#fff4e0']] as const) {
    r(tone, x, 0, 16, 13); r(tone, x + 1, 13, 14, 2); r(tone, x + 3, 15, 10, 1);
    const dark = 'rgba(27, 26, 51, .2)'; r(dark, x, 8, 16, 1); r(dark, x + 1, 13, 14, 1);
    const ink = '#1b1a33'; r(ink, x, 13, 1, 2); r(ink, x + 15, 13, 1, 2); r(ink, x + 1, 15, 2, 1); r(ink, x + 13, 15, 2, 1); r(ink, x + 3, 16, 10, 1);
  }
  awnings.set(color, (u = `url(${c.toDataURL()})`)); return u;
}

export function Window({ title, children, footer, shop }: { title: string; children: ReactNode; footer?: ReactNode; shop?: ShopLook }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true }); }, [title]);
  return (
    <section className={`window box ${shop ? 'store' : ''} ${shop?.wide ? 'wide-window' : ''} ${shop?.night ? 'night' : ''}`} style={shop?.color ? { '--shop': shop.color } as CSSProperties : undefined} role="dialog" aria-label={title} tabIndex={-1} ref={ref}>
      <header><h2>{title}</h2><button type="button" className="close" aria-label="Cerrar" onClick={() => { play('click'); ui.close(); }}>x</button></header>
      {shop?.awning && <div className="awning" style={{ backgroundImage: awningUrl(shop.awning) }} aria-hidden />}
      <div className="content">{children}</div>
      {footer && <footer>{footer}</footer>}
    </section>
  );
}
