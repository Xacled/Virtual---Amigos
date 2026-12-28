import { type ButtonHTMLAttributes, type ReactNode, useEffect, useRef } from 'react';
import type { AvatarLook } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import { type IconName, Icon, Portrait } from './icons';
import { play } from './sound';
import { ui } from './state';

export function Button({ tone = 'plain', onClick, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'plain' | 'main' | 'bad' }) {
  return <button type="button" className={`btn ${tone} ${className}`} onClick={(e) => { play('click'); onClick?.(e); }} {...rest} />;
}
export const Tag = ({ tone, children }: { tone: string; children: ReactNode }) => <span className={`tag ${tone}`}>{children}</span>;
export const Face = ({ look, scale }: { look: AvatarLook; scale?: number }) => { const k = avatarKey(look); return <Portrait key={k} id={k} face scale={scale} />; };

export function Window({ title, icon, children, footer }: { title: string; icon?: IconName; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true }); }, [title]);
  return (
    <section className="window box" role="dialog" aria-label={title} tabIndex={-1} ref={ref}>
      <header>{icon && <Icon name={icon} size={24} />}<h2>{title}</h2><button type="button" className="close" aria-label="Cerrar" onClick={() => { play('click'); ui.close(); }}>X</button></header>
      <div className="content">{children}</div>
      {footer && <footer>{footer}</footer>}
    </section>
  );
}
