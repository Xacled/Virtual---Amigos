import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { ANCHOA, type AvatarLook, CATCHES, CLOTHES, COINS, type Cloth, DESKS, DROPS, INVITE, NPCS, STALLS, TANO, TITO, TREATS, apart, wearable } from '@la-ofi/core';
import { avatarKey, coversLegs } from '../game/art/character';
import { Doll, Glyph, Thing } from './creatorArt';
import { useFrom, useStore, useUi } from './hooks';
import { Button, Face, type ShopLook, Tag, Window } from './kit';
import { Catches, Coins, Today, useProfile } from './life';
import { fits } from './fits';
import { ProjectCard } from './oficina';
import type { PanelProps } from './panels';
import { play } from './sound';
import { ui } from './state';

const npc = (id: string) => NPCS.find((n) => n.id === `npc-${id}`)!.look;
/** Cómo es cada negocio: su color, su toldo y quién atiende. Los colores son los del local en el mapa. */
interface Stand extends ShopLook { look: AvatarLook; says: string }
const STANDS: Record<string, Stand> = {
  cafe: { color: '#8a4b34', awning: '#c4643c', look: npc('mozo'), says: '¿Un café para empezar?' },
  resto: { color: '#8f2f38', awning: '#b8323f', look: npc('mozo'), says: '¿Qué te sirvo hoy?' },
  cine: { color: '#7d2433', awning: '#b8323f', look: npc('cine'), says: 'No hay película sin palomitas.' },
  disco: { night: true, look: { skin: 3, hair: 6, style: 0, outfit: 4, color: 9, pants: 7, extra: 0 }, says: '¿Algo fresco para seguir bailando?' },
  kiosco: { color: '#2d7f5c', awning: '#e8685a', look: npc('kiosco'), says: '¿Qué te llevas?' },
  helado: { color: '#b0486f', awning: '#ee8fb1', look: npc('helado'), says: '¡Recién hechos! ¿De qué sabor?' },
  chori: { color: '#b8323f', awning: '#d9504f', look: npc('chori'), says: '¿Tienes hambre?' },
  playa: { color: '#1f6f7d', awning: '#2f9aa3', look: npc('barra'), says: '¿Algo frío para el calor?' },
  pan: { color: '#a24d2c', awning: '#c4643c', look: { skin: 1, hair: 1, style: 3, outfit: 3, color: 7, pants: 2, extra: 0 }, says: 'Todo recién salido del horno.' },
  flores: { color: '#24664b', awning: '#2f7a5b', look: { skin: 2, hair: 0, style: 11, outfit: 8, color: 3, pants: 0, extra: 7 }, says: '¿Para quién son las flores?' },
  juegos: { color: '#553a80', awning: '#6a4a9c', look: { skin: 4, hair: 0, style: 4, outfit: 1, color: 8, pants: 0, extra: 3 }, says: '¿Te animas a batir el récord?' },
  mercado: { color: '#24664b', awning: '#2f7a5b', look: npc('mercado'), says: 'Todo llegó fresco esta mañana.' },
  ramen: { color: '#8f2f38', awning: '#b8323f', look: npc('ramen'), says: 'El caldo lleva doce horas al fuego.' },
  regalos: { color: '#553a80', awning: '#6a4a9c', look: npc('regalos'), says: '¿A quién vas a sorprender hoy?' },
  burger: { color: '#8a4b34', awning: '#c4643c', look: npc('burger'), says: '¿Con papas o sin papas?' },
  paletas: { color: '#b0486f', awning: '#ee8fb1', look: npc('paletas'), says: 'La paleta es la favorita del parque.' },
  pesca: { color: '#23566f', awning: '#3f86a0', look: npc('pesca'), says: '¿Qué me trajiste hoy?' },
  moda: { color: '#1b315f', awning: '#243f73', wide: true, look: npc('kiosco'), says: '' },
};
export const CINE: ShopLook = { color: '#7d2433', awning: '#b8323f' };

const missing = (n: number) => (n === 1 ? 'Te falta 1 moneda' : `Te faltan ${n} monedas`);
/** Un emoji pasado a píxeles, para que quede como el resto del dibujo. */
export function Emoji({ icon }: { icon: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const g = ref.current!.getContext('2d')!; g.clearRect(0, 0, 20, 20); g.font = '15px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 10, 11); }, [icon]);
  return <canvas ref={ref} width={20} height={20} className="px emoji" aria-hidden />;
}
/** Quien atiende, y lo que dice. */
const Says = ({ look, children }: { look: AvatarLook; children: ReactNode }) => <div className="says"><span className="face"><Face look={look} scale={2.6} /></span><p>{children}</p></div>;
export const Have = ({ n }: { n: number }) => <p className="line spread have"><span className="dim">Tienes</span><Coins n={n} /></p>;
/** El pie de un negocio cuando no alcanza: cuánto falta y cómo juntarlo. */
export const Short = ({ n }: { n: number }) => <><p className="grow">{missing(n)}</p><Button tone="main" onClick={() => ui.open('jobs')}>Ganar monedas</Button></>;

/** Elegir algo de un puesto y comprarlo, para uno mismo o para invitar a alguien que esté al lado. */
function useBuy(stall: string) {
  const store = useStore(), p = useProfile(), [to, setTo] = useState(''), [id, setId] = useState(() => TREATS.find((x) => STALLS[stall].items.includes(x.id))!.id), [thanks, setThanks] = useState(false), coins = p?.coins ?? 0, before = useRef(coins);
  // Quiénes están cerca cambia al caminar: alcanza con la lista de ids para no redibujar a cada paso.
  const ids = useFrom((s) => { const me = s.players.find((x) => x.id === s.me); return me ? s.players.filter((x) => x !== me && !apart(x, me) && Math.hypot(x.x - me.x, x.y - me.y) <= INVITE).map((x) => x.id).join() : ''; });
  const near = ids ? store.people.filter((x) => ids.split(',').includes(x.id)) : [], friend = near.find((x) => x.id === to), treat = TREATS.find((x) => x.id === id)!;
  useEffect(() => { if (coins < before.current) setThanks(true); before.current = coins; }, [coins]);
  const body = <>
    <div className="goods" role="group" aria-label="Qué comprar">{TREATS.filter((x) => STALLS[stall].items.includes(x.id)).map((x) => <button key={x.id} type="button" className="box" aria-pressed={x.id === id} onClick={() => { play('click'); setId(x.id); setThanks(false); }}><Emoji icon={x.icon} /><span>{x.name}</span><Coins n={x.price} /></button>)}</div>
    {near.length > 0 && <div className="who" role="group" aria-label="Para quién"><Button aria-pressed={!friend} onClick={() => setTo('')}>Para mí</Button>{near.map((x) => <Button key={x.id} aria-pressed={x === friend} onClick={() => setTo(x.id)}>Para {x.name}</Button>)}</div>}
  </>;
  const verb = friend ? `Invitar a ${friend.name}` : stall === 'juegos' ? 'Jugar' : 'Comprar';
  const buy = coins < treat.price ? <Short n={treat.price - coins} /> : <Button tone="main" onClick={() => { play('coin'); store.act({ type: 'work.treat', item: id, ...(friend && { to: friend.id }) }); }}>{verb} por {treat.price}</Button>;
  return { body, buy, thanks, coins };
}

export function StallPanel() {
  const { stall } = useUi(), p = useProfile();
  return p && stall ? <Stall stall={stall} name={p.name} /> : null;
}
function Stall({ stall, name }: { stall: string; name: string }) {
  const s = STANDS[stall], { body, buy, thanks, coins } = useBuy(stall), record = useFrom((x) => x.state?.record);
  return <Window title={STALLS[stall].name} shop={s} footer={buy}>
    <Says look={s.look}>{thanks ? (stall === 'juegos' ? '¡Buena partida! ¿Otra?' : '¡Que lo disfrutes!') : `¡Hola, ${name}! ${s.says}`}</Says>
    {stall === 'juegos' && <p className="line spread have"><span className="dim">Récord</span><b>{record ? `${record.score}, de ${record.name}` : 'Sin récord'}</b></p>}
    {stall === 'resto' && <Waiter />}
    {body}<Have n={coins} />
  </Window>;
}
/** El trabajo de Tito: llevar una bandeja a tres mesas. */
function Waiter() {
  const store = useStore(), p = useProfile(), order = useFrom((s) => s.order); if (!p) return null;
  const why = order ? 'Primero entrega lo que llevas.' : p.earned.serve >= COINS.cap ? 'Por hoy no hace falta más ayuda. Vuelve mañana.' : null;
  return <div className="slot waiter"><p><b>¿Me ayudas a servir?</b></p><p className="dim">{why ?? 'Lleva tres platos a sus mesas. Si llegas a tiempo, hay propina.'}</p><Today job="serve" />
    {!why && <Button tone="main" className="wide" onClick={() => { store.act({ type: 'work.serve' }); ui.close(); }}>Llevar una bandeja</Button>}</div>;
}

/** Toni: primero el reparto, y también la comida. */
export function DeliveryPanel() {
  const store = useStore(), p = useProfile(), order = useFrom((s) => s.order), { body, buy, thanks, coins } = useBuy('chori'), [eat, setEat] = useState(false), s = STANDS.chori;
  if (!p) return null;
  const done = p.earned.order >= COINS.cap, to = order && DROPS[order.to];
  const footer = eat ? <><Button onClick={() => setEat(false)}>Volver</Button>{buy}</>
    : <><Button onClick={() => setEat(true)}>Comer algo</Button>{!order && !done && <Button tone="main" onClick={() => { store.act({ type: 'work.order' }); ui.close(); }}>Llevar un pedido</Button>}</>;
  return <Window title={STALLS.chori.name} shop={s} footer={footer}>
    <Says look={s.look}>{eat ? (thanks ? '¡Que lo disfrutes!' : s.says) : order ? 'Ese pedido se enfría. ¡Rápido!' : done ? 'Por hoy no hay más pedidos. Vuelve mañana.' : `¡Hola, ${p.name}! ¿Me ayudas con un pedido?`}</Says>
    {eat ? <>{body}<Have n={coins} /></> : <>
      <div className="slip"><div>{order && to ? <><p className="line spread"><b>{order.what}</b><Coins n={order.pay} /></p><hr /><p><span className="dim">Para</span> {to.name}</p><p><span className="dim">En</span> {to.where}</p></>
        : <><b>Cómo se reparte</b><hr /><p>Sigue la flecha hasta el destino.</p><p>Si llegas a tiempo, hay propina.</p></>}</div></div>
      <Today job="order" /></>}
  </Window>;
}

export function FishPanel() {
  const store = useStore(), p = useProfile(), sum = CATCHES.reduce((n, c) => n + c.price * (p?.items[c.id] ?? 0), 0), s = STANDS.pesca;
  return <Window title="Don Anchoa" shop={s} footer={sum > 0 ? <Button tone="main" onClick={() => { play('coin'); store.act({ type: 'work.sell' }); }}>Vender todo por {sum}</Button> : undefined}>
    <Says look={s.look}>{sum > 0 ? s.says : 'Pesca en la punta del muelle y te compro lo que saques.'}</Says>
    <Today job="fish" />
    <h3>Tu pesca</h3><Catches />
    <h3>Lo que pago</h3>
    <div className="bag pays">{CATCHES.map((c) => <div key={c.id} className="slot"><Emoji icon={c.icon} /><span>{c.name}</span><Coins n={c.price} /></div>)}</div>
  </Window>;
}

const RACKS: Record<Cloth['part'], string> = { outfit: 'Ropa', pants: 'Pantalones y faldas', shoes: 'Calzado', extra: 'Accesorios' };
export function ShopPanel() {
  const store = useStore(), p = useProfile(), [pick, setPick] = useState<Cloth>(CLOTHES[0]), [turn, setTurn] = useState(0);
  if (!p) return null;
  const base = wearable(p.look, p.wardrobe), worn = (c: Cloth) => (base[c.part] ?? 0) === c.index, /** Con un vestido no se vería el pantalón: para probarlo, una camiseta. */ on = { ...base, ...(pick.part === 'pants' && coversLegs(base.outfit) && { outfit: 6 }), [pick.part]: pick.index }, mine = p.wardrobe.includes(pick.id);
  const wear = () => { const look = { ...base, [pick.part]: worn(pick) ? 0 : pick.index }; ui.set({ avatar: { name: p.name, look } }); store.join(p.name, look); };
  const footer = mine ? <><p className="grow">{worn(pick) ? 'Lo llevas puesto' : 'Ya es tuyo'}</p><Button tone="main" onClick={wear}>{worn(pick) ? 'Quitármelo' : 'Ponérmelo'}</Button></>
    : p.coins < pick.price ? <Short n={pick.price - p.coins} /> : <><p className="grow">{pick.name}</p><Button tone="main" onClick={() => { play('coin'); store.act({ type: 'work.buy', item: pick.id }); }}>Comprar por {pick.price}</Button></>;
  return <Window title="La Moda" shop={STANDS.moda} footer={footer}>
    <div className="fitting">
      <div className="mirror"><div className="box"><Doll id={avatarKey(on)} yaw={(turn * Math.PI) / 2} live /><button type="button" className="at br" aria-label="Girar" title="Girar" onClick={() => { play('click'); setTurn(turn + 1); }}><Glyph name="right" /></button></div>
        <h3>{pick.name}</h3><Have n={p.coins} />{base.gender !== undefined && base.gender < 2 && <p className="hint">Ves la ropa {base.gender ? 'femenina' : 'masculina'} y la de todos. En Personalizado aparece toda.</p>}</div>
      <div className="goods" role="group" aria-label="Ropa, calzado y accesorios">{(['outfit', 'pants', 'shoes', 'extra'] as const).map((part) => <Fragment key={part}><h3 className="rack">{RACKS[part]}</h3>{CLOTHES.filter((c) => c.part === part && (fits(c.part, c.index, base.gender) || p.wardrobe.includes(c.id))).map((c) => <button key={c.id} type="button" className="box" aria-pressed={pick === c} onClick={() => { play('click'); setPick(c); }}><span className="shelf"><Thing what={c.part} id={avatarKey({ ...base, ...(c.part === 'pants' && { outfit: 6 }), [c.part]: c.index })} /></span><span>{c.name}</span>{p.wardrobe.includes(c.id) ? <Tag tone={worn(c) ? 'gold' : 'good'}>{worn(c) ? 'Puesto' : 'Tuyo'}</Tag> : <Coins n={c.price} />}</button>)}</Fragment>)}</div>
    </div>
  </Window>;
}

/** Cómo juntar monedas, y el camino a cada trabajo. */
export function JobsPanel({ go }: PanelProps) {
  const p = useProfile(), desk = useFrom((s) => s.myDesk?.desk); if (!p) return null;
  return <Window title="Ganar monedas">{([['Reparto', 'Lleva pedidos de Toni por la ciudad.', 'order', TANO, 'chori'], ['Mesero', 'Sirve las mesas de El Buen Sabor.', 'serve', TITO, 'resto'], ['Pesca', 'Pesca en el muelle y véndele a Don Anchoa.', 'fish', ANCHOA, 'pesca']] as const).map(([name, about, job, at, stand]) => <section key={job} className="job">
    <Says look={STANDS[stand].look}><b>{name}</b><small>{about}</small></Says><Today job={job} /><Button tone="main" className="wide" onClick={() => { play('click'); go(at); }}>Ir caminando</Button></section>)}
    <section className="job"><Says look={p.look}><b>Oficina</b><small>Siéntate en cualquier escritorio libre y haz tareas cortas.</small></Says><ProjectCard /><Today job="office" /><Button tone="main" className="wide" onClick={() => { play('click'); const d = DESKS.find((x) => x.id === desk) ?? DESKS[2]; go({ x: d.x + 1, y: d.facing === 'up' ? d.y + 2 : d.y - 2 }); }}>Ir caminando</Button></section>
    <p className="dim">Además, cada día que entras recibes {COINS.daily} monedas.</p>
  </Window>;
}
