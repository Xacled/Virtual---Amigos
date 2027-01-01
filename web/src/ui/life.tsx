import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ANCHOA, BAG, CATCHES, COINS, DROPS, HOME_LIST, MAX, TANO, TITO, type Work, bagSize } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import type { PanelProps } from './panels';
import { useFrom, useStore } from './hooks';
import { Portrait } from './icons';
import { Button, Window } from './kit';
import { ui } from './state';

export const useProfile = () => useFrom((s) => s.profile);
export const Coins = ({ n }: { n: number }) => <span className="coins"><i aria-hidden />{n}<span className="sr"> monedas</span></span>;

/** Lo que ya ganó hoy en un trabajo. */
export function Today({ job }: { job: keyof Work }) {
  const n = useProfile()?.earned[job] ?? 0, k = Math.min(20, Math.round((n / COINS.cap) * 20));
  return <div className="slot"><div className="line"><span className="grow dim">Ganado hoy</span><b>{n} de {COINS.cap}</b></div><div className="bar" aria-hidden>{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < k ? 'gold' : ''} />)}</div></div>;
}
export function Catches() {
  const p = useProfile(), mine = CATCHES.filter((c) => p?.items[c.id]);
  if (!mine.length) return <p className="empty">Vacía.</p>;
  return <div className="bag">{mine.map((c) => <div key={c.id} className="slot"><span className="big-icon" aria-hidden>{c.icon}</span><b>{c.name}</b><small>{p!.items[c.id]} × {c.price}</small></div>)}</div>;
}

/** Lo que cuentas de ti: lo leen tus amigos en tu perfil. */
function Bio({ bio }: { bio: string }) {
  const store = useStore(), [text, setText] = useState(bio), clean = text.replace(/\s+/g, ' ').trim();
  return <form className="slot form" onSubmit={(e: FormEvent) => { e.preventDefault(); store.act({ type: 'player.bio', text: clean }); store.notice(clean ? 'Tu frase quedó guardada' : 'Borraste tu frase'); }}>
    <label htmlFor="bio">Tu frase, para tu perfil</label>
    <input id="bio" value={text} maxLength={MAX.bio} onChange={(e) => setText(e.target.value)} placeholder="Cuenta algo de ti" autoComplete="off" />
    <Button tone="main" type="submit" disabled={clean === bio}>Guardar</Button></form>;
}

export function BagPanel({ go, enter }: PanelProps) {
  const p = useProfile(), desk = useFrom((s) => s.myDesk), home = useFrom((s) => s.myHome);
  if (!p) return null;
  return <Window title="Tu mochila">
    <div className="sheet"><div className="stage"><Portrait key={avatarKey(p.look)} id={avatarKey(p.look)} scale={3} /></div>
      <div className="grow"><h4>{p.name}</h4><p><Coins n={p.coins} /></p><p className="dim">{desk?.title ?? 'Sin puesto'}</p></div></div>
    <div className="line pair"><Button onClick={() => ui.open('avatar')}>Cambiar aspecto</Button><Button onClick={() => ui.open('desks')}>{desk ? 'Mi puesto' : 'Elegir puesto'}</Button></div>
    <Button className="wide" onClick={() => ui.open('dances')}>Catálogo de bailes</Button>
    <Bio bio={p.bio ?? ''} />
    <Button className="wide" onClick={() => (home ? enter(home.home, home.owner) : go(HOME_LIST[5].door))}>{home ? 'Ir a mi casa' : 'Ver casas en venta'}</Button>
    <h3>Mochila <small>{bagSize(p)} de {BAG}</small></h3><Catches />
    <h3>Trabajos <small>ganado hoy</small></h3>
    {([['Reparto', 'order', TANO], ['Mesero', 'serve', TITO], ['Pesca', 'fish', ANCHOA]] as const).map(([name, job, at]) => <button key={job} type="button" className="slot line" onClick={() => go(at)}><span className="grow"><b>{name}</b><small>{p.earned[job]} de {COINS.cap} monedas</small></span><span className="go">Ir</span></button>)}
  </Window>;
}
/** En Ajustes: el código para volver con este personaje desde otro lado. */
export function MyCode() {
  const store = useStore(), [shown, setShown] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(store.key); store.notice('Código copiado'); } catch { setShown(true); } };
  return <><h3>Código personal</h3>
    <div className="slot form"><p className="dim">Recupera tu personaje en otro navegador. No lo compartas.</p>
      {shown && <input readOnly value={store.key} aria-label="Tu código personal" onFocus={(e) => e.target.select()} />}
      <div className="line pair"><Button tone="main" onClick={() => void copy()}>Copiar</Button><Button aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? 'Ocultar' : 'Mostrar'}</Button></div></div></>;
}

/** El pedido en curso, siempre a la vista. */
export function OrderCard({ onLook }: { onLook: () => void }) {
  const store = useStore(), order = useFrom((s) => s.order), [, tick] = useState(0), whole = useRef({ until: 0, s: 1 });
  useEffect(() => { if (!order) return; const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, [order]);
  if (!order) return null;
  const to = DROPS[order.to], left = Math.max(0, Math.ceil((order.until - store.now()) / 1000));
  if (whole.current.until !== order.until) whole.current = { until: order.until, s: Math.max(1, left) };
  return <div className="ticket"><section className="order" aria-label="Pedido en curso">
    <div className="line"><p className="grow"><b>{to.name[0].toUpperCase() + to.name.slice(1)}</b><small>{to.table ? order.what : to.where}</small></p><p className="pay"><Coins n={left ? order.pay + order.tip : order.pay} /></p></div>
    <div className="left" aria-hidden><i style={{ width: `${(left / whole.current.s) * 100}%` }} /></div>
    {to.table && <small>{order.rest?.length ? `${order.rest.length === 1 ? "Queda 1 plato" : "Quedan 2 platos"} más` : 'Es el último plato'}</small>}
    <small>{left ? `Quedan ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} para la propina` : 'Se acabó el tiempo de propina'}</small>
    <div className="line"><Button onClick={onLook}>Ver destino</Button><Button onClick={() => store.act({ type: 'work.leave' })}>Cancelar</Button></div>
  </section></div>;
}

/** Para volver con el personaje de siempre desde otro navegador. */
export function Recover({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const store = useStore(), current = useProfile(), error = useFrom((s) => s.recoverError), [code, setCode] = useState('');
  return <form className="recover" onSubmit={(e: FormEvent) => { e.preventDefault(); void store.recover(code).then((ok) => { if (ok) onDone(); }); }}>
    <label htmlFor="r-key">Tu código personal</label>
    <input id="r-key" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" spellCheck={false} autoFocus />
    {error && <p className="reason" role="alert">{error}</p>}
    {current && <p className="dim">Va a reemplazar a {current.name} en este navegador. Para conservarlo, antes copia su código en Ajustes.</p>}
    <p className="hint">Trae tu personaje de otra computadora o de otro navegador. El código está en Ajustes.</p>
    <div className="line pair"><Button onClick={onBack}>Volver</Button><Button tone="main" type="submit" disabled={!code.trim()}>Recuperar</Button></div>
  </form>;
}
