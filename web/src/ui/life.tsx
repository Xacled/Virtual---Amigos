import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ANCHOA, BAG, CATCHES, CLOTHES, COINS, type Cloth, DROPS, INVITE, STALLS, TANO, TREATS, bagSize, wearable } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import type { PanelProps } from './panels';
import { useFrom, useStore, useUi } from './hooks';
import { Portrait } from './icons';
import { Thing } from './creatorArt';
import { Button, Tag, Window } from './kit';
import { play } from './sound';
import { ui } from './state';

const useProfile = () => useFrom((s) => s.profile);
export const Coins = ({ n }: { n: number }) => <span className="coins"><i aria-hidden />{n}<span className="sr"> monedas</span></span>;

/** Lo que ya ganó hoy en un trabajo. */
function Today({ job }: { job: 'order' | 'fish' }) {
  const n = useProfile()?.earned[job] ?? 0, k = Math.min(20, Math.round((n / COINS.cap) * 20));
  return <div className="slot"><div className="line"><span className="grow dim">Ganado hoy</span><b>{n} de {COINS.cap}</b></div><div className="bar" aria-hidden>{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < k ? 'gold' : ''} />)}</div></div>;
}
function Catches() {
  const p = useProfile(), mine = CATCHES.filter((c) => p?.items[c.id]);
  if (!mine.length) return <p className="empty">Vacía.</p>;
  return <div className="bag">{mine.map((c) => <div key={c.id} className="slot"><span className="big-icon" aria-hidden>{c.icon}</span><b>{c.name}</b><small>{p!.items[c.id]} × {c.price}</small></div>)}</div>;
}

export function BagPanel({ go }: PanelProps) {
  const p = useProfile(), desk = useFrom((s) => s.myDesk);
  if (!p) return null;
  return <Window title="Tu mochila">
    <div className="sheet"><div className="stage"><Portrait key={avatarKey(p.look)} id={avatarKey(p.look)} scale={3} /></div>
      <div className="grow"><h4>{p.name}</h4><p><Coins n={p.coins} /></p><p className="dim">{desk?.title ?? 'Sin puesto'}</p></div></div>
    <div className="line pair"><Button onClick={() => ui.open('avatar')}>Cambiar aspecto</Button><Button onClick={() => ui.open('desks')}>{desk ? 'Mi puesto' : 'Elegir puesto'}</Button></div>
    <h3>Mochila <small>{bagSize(p)} de {BAG}</small></h3><Catches />
    <h3>Trabajos <small>ganado hoy</small></h3>
    {([['Reparto', 'order', TANO], ['Pesca', 'fish', ANCHOA]] as const).map(([name, job, at]) => <button key={job} type="button" className="slot line" onClick={() => go(at)}><span className="grow"><b>{name}</b><small>{p.earned[job]} de {COINS.cap} monedas</small></span><span className="go">Ir</span></button>)}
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

export function DeliveryPanel() {
  const store = useStore(), order = useFrom((s) => s.order);
  return <Window title="Puesto del Tano">
    <h3>Reparto</h3>
    <p className="dim">Seguí la flecha hasta el destino. Si llegás a tiempo, hay propina.</p>
    <Today job="order" />
    {order ? <p className="note">Pedido en curso: {DROPS[order.to].name}</p> : <Button tone="main" className="wide" onClick={() => { store.act({ type: 'work.order' }); ui.close(); }}>Llevar un pedido</Button>}
    <Buy stall="chori" />
  </Window>;
}
export function FishPanel() {
  const store = useStore(), p = useProfile(), sum = CATCHES.reduce((n, c) => n + c.price * (p?.items[c.id] ?? 0), 0);
  return <Window title="Don Anchoa">
    <p className="dim">Pescá en la punta del muelle y vendé acá lo que saques.</p>
    <Today job="fish" />
    <h3>Tu pesca</h3><Catches />
    {sum > 0 && <Button tone="main" className="wide" onClick={() => store.act({ type: 'work.sell' })}>Vender todo por {sum}</Button>}
    <h3>Precios</h3>
    <dl className="prices">{CATCHES.map((c) => <div key={c.id}><dt>{c.icon} {c.name}</dt><dd><Coins n={c.price} /></dd></div>)}</dl>
  </Window>;
}

export function ShopPanel() {
  const store = useStore(), p = useProfile(), [pick, setPick] = useState<Cloth | null>(null);
  if (!p) return null;
  const base = wearable(p.look, p.wardrobe), worn = (c: Cloth) => (base[c.part] ?? 0) === c.index, on = pick ? { ...base, [pick.part]: pick.index } : base, mine = !!pick && p.wardrobe.includes(pick.id);
  const wear = (c: Cloth) => { const look = { ...base, [c.part]: worn(c) ? 0 : c.index }; ui.set({ avatar: { name: p.name, look } }); store.join(p.name, look); };
  return <Window title="La Moda" footer={pick ? <>{mine ? <Button tone="main" onClick={() => wear(pick)}>{worn(pick) ? 'Sacármelo' : 'Ponérmelo'}</Button> : <Button tone="main" disabled={p.coins < pick.price} onClick={() => store.act({ type: 'work.buy', item: pick.id })}>{p.coins < pick.price ? `Te faltan ${pick.price - p.coins}` : `Comprar por ${pick.price}`}</Button>}</> : undefined}>
    <div className="sheet"><div className="stage"><Portrait key={avatarKey(on)} id={avatarKey(on)} scale={3} /></div>
      <div className="grow"><p><Coins n={p.coins} /></p><p>{pick ? pick.name : 'Elegí una prenda'}</p></div></div>
    {(['outfit', 'extra'] as const).map((part) => <div key={part} className="group"><h3>{part === 'outfit' ? 'Ropa' : 'Accesorios'}</h3>
      <div className="tiles">{CLOTHES.filter((c) => c.part === part).map((c) => <button key={c.id} type="button" aria-pressed={pick === c} onClick={() => setPick(c)}><span className="shelf"><Thing what={part} id={avatarKey({ ...base, [part]: c.index })} /></span><span className="grow">{c.name}</span>{p.wardrobe.includes(c.id) ? <Tag tone={worn(c) ? 'gold' : 'good'}>{worn(c) ? 'Puesto' : 'Tuyo'}</Tag> : <Coins n={c.price} />}</button>)}</div></div>)}
  </Window>;
}

export function StallPanel() {
  const p = useProfile(), { stall } = useUi(), record = useFrom((s) => s.state?.record);
  if (!p || !stall) return null;
  return <Window title={STALLS[stall].name}>
    <p className="line spread"><span className="dim">Tus monedas</span><Coins n={p.coins} /></p>
    {stall === 'juegos' && <p className="line spread"><span className="dim">Récord</span><b>{record ? `${record.score}, de ${record.name}` : 'Sin récord'}</b></p>}
    <Buy stall={stall} />
  </Window>;
}
/** Lo que vende un puesto, para uno mismo o para invitar a alguien que esté al lado. */
function Buy({ stall }: { stall: string }) {
  const store = useStore(), p = useProfile(), [to, setTo] = useState('');
  // Quiénes están cerca cambia al caminar: alcanza con la lista de ids para no redibujar a cada paso.
  const ids = useFrom((s) => { const me = s.players.find((x) => x.id === s.me); return me ? s.players.filter((x) => x !== me && Math.hypot(x.x - me.x, x.y - me.y) <= INVITE).map((x) => x.id).join() : ''; });
  const near = ids ? store.people.filter((x) => ids.split(',').includes(x.id)) : [], friend = near.find((x) => x.id === to);
  if (!p) return null;
  return <>
    <h3>{stall === 'juegos' ? 'Jugar' : 'Comprar'}</h3>
    {near.length > 0 && <div className="who" role="group" aria-label="Para quién"><Button aria-pressed={!friend} onClick={() => setTo('')}>Para mí</Button>{near.map((x) => <Button key={x.id} aria-pressed={x === friend} onClick={() => setTo(x.id)}>Para {x.name}</Button>)}</div>}
    {TREATS.filter((x) => STALLS[stall].items.includes(x.id)).map((x) => <button key={x.id} type="button" className="slot track" disabled={p.coins < x.price} onClick={() => { play('coin'); store.act({ type: 'work.treat', item: x.id, ...(friend && { to: friend.id }) }); }}><span className="big-icon" aria-hidden>{x.icon}</span><b className="grow">{x.name}</b><Coins n={x.price} /></button>)}
  </>;
}

/** El pedido en curso, siempre a la vista. */
export function OrderCard({ onLook }: { onLook: () => void }) {
  const store = useStore(), order = useFrom((s) => s.order), [, tick] = useState(0), whole = useRef({ until: 0, s: 1 });
  useEffect(() => { if (!order) return; const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, [order]);
  if (!order) return null;
  const to = DROPS[order.to], left = Math.max(0, Math.ceil((order.until - store.now()) / 1000));
  if (whole.current.until !== order.until) whole.current = { until: order.until, s: Math.max(1, left) };
  return <div className="ticket"><section className="order" aria-label="Pedido en curso">
    <div className="line"><p className="grow"><b>{to.name[0].toUpperCase() + to.name.slice(1)}</b><small>{to.where}</small></p><p className="pay"><Coins n={left ? order.pay + order.tip : order.pay} /></p></div>
    <div className="left" aria-hidden><i style={{ width: `${(left / whole.current.s) * 100}%` }} /></div>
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
    {current && <p className="dim">Va a reemplazar a {current.name} en este navegador. Para conservarlo, antes copiá su código en Ajustes.</p>}
    <p className="hint">Trae tu personaje de otra compu o de otro navegador. El código está en Ajustes.</p>
    <div className="line pair"><Button onClick={onBack}>Volver</Button><Button tone="main" type="submit" disabled={!code.trim()}>Recuperar</Button></div>
  </form>;
}
