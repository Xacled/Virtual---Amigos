import { useEffect, useState } from 'react';
import { CATCHES, COINS, GIFTS, INVITE, apart, homeAt, inDisco, placeName } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import { useEvery, useFrom, usePeople, useStore, useUi } from './hooks';
import { Portrait } from './icons';
import { Button, Window } from './kit';
import { Coins, useProfile } from './life';
import type { PanelProps } from './panels';
import { Emoji } from './shops';
import { play } from './sound';
import { ui } from './state';

type Gift = { item: string } | { coins: number };

/** El perfil de un amigo: quién es, dónde anda, y lo que se puede hacer con esa persona. */
export function FriendPanel({ look, go, enter }: PanelProps) {
  const { friend: id } = useUi(), store = useStore(), people = usePeople(), mine = useProfile(), card = useFrom((s) => s.card), room = useFrom((s) => s.state), muted = useFrom((s) => s.muted), [sure, setSure] = useState(false), [gift, setGift] = useState<Gift | null>(null);
  // Dónde está cada uno cambia sin avisar.
  useEvery(700);
  useEffect(() => { setSure(false); if (id) store.act({ type: 'player.card', id }); }, [id, store]);
  const who = people.find((p) => p.id === id), at = store.players.find((p) => p.id === id), me = store.players.find((p) => p.id === store.me);
  if (!who || !at || !me || !mine || !room) return <Window title="Perfil"><p className="empty">Esa persona ya se fue de la sala.</p></Window>;
  const known = card?.id === id ? card : null, desk = room.desks.find((d) => d.owner === who.owner), home = room.homes.find((h) => h.owner === who.owner), near = !apart(at, me) && Math.hypot(at.x - me.x, at.y - me.y) <= INVITE;
  const bag = CATCHES.filter((c) => mine.items[c.id]), left = COINS.gift - (mine.gifts?.day === mine.day ? mine.gifts.gave : 0);
  // Lo elegido puede acabarse: entonces ya no vale.
  const chosen = !gift ? null : 'item' in gift ? bag.find((c) => c.id === gift.item) && gift : gift.coins <= Math.min(mine.coins, left) ? gift : null, name = chosen && ('item' in chosen ? CATCHES.find((c) => c.id === chosen.item)!.a : `${chosen.coins} monedas`);
  const footer = !near ? <><p className="grow">Para regalar algo, acércate.</p><Button tone="main" onClick={() => { const h = homeAt(at.x); if (h && (at.home !== store.visit || homeAt(me.x) !== h)) enter(h.id, at.home ?? null); else go({ x: at.x, y: at.y }); }}>Ir con {who.name}</Button></>
    : chosen ? <Button tone="main" onClick={() => { play('coin'); store.act({ type: 'work.gift', to: who.id, ...chosen }); }}>Regalar {name}</Button> : undefined;
  return <Window title={who.name} footer={footer}>
    <div className="sheet"><div className="stage"><Portrait key={avatarKey(who.look)} id={avatarKey(who.look)} scale={3} /></div>
      <div className="grow"><p><b>{placeName(at.x, at.y)}</b></p>{at.away && <p>Ausente por ahora</p>}{known && <p className={known.bio ? '' : 'dim'}>{known.bio || 'Todavía no escribió su frase.'}</p>}
        {desk && <p className="dim">En la oficina: {desk.title || 'tiene un puesto'}</p>}</div></div>
    <div className="line pair">{near ? inDisco(me) && inDisco(at) && me.duo !== who.id ? <Button onClick={() => { ui.close(); store.act({ type: 'player.invite', id: who.id }); }}>Invitar a bailar</Button> : <Button onClick={() => { ui.close(); store.act({ type: 'player.five', id: who.id }); play('done'); }}>Chocar los cinco</Button> : null}
      <Button onClick={() => look({ player: who.id })}>Ver dónde está</Button></div>
    {home && <Button className="wide" disabled={home.locked} onClick={() => enter(home.home, home.owner)}>{home.locked ? 'Su casa está cerrada con llave' : 'Visitar su casa'}</Button>}
    <h3>Logros</h3>
    <div className="feats"><p className="slot"><b>{known?.order ?? '-'}</b><small>{known?.order === 1 ? 'pedido entregado' : 'pedidos entregados'}</small></p><p className="slot"><b>{known?.serve ?? '-'}</b><small>{known?.serve === 1 ? 'mesa servida' : 'mesas servidas'}</small></p><p className="slot"><b>{known?.fish ?? '-'}</b><small>{known?.fish === 1 ? 'pesca' : 'pescas'}</small></p><p className="slot"><b>{known?.office ?? '-'}</b><small>{known?.office === 1 ? 'tarea de oficina' : 'tareas de oficina'}</small></p></div>
    {near && <>
      <h3>Regalar <small>{left > 0 ? `hasta ${left} monedas más hoy` : 'monedas, de nuevo mañana'}</small></h3>
      <div className="goods gifts" role="group" aria-label="Qué regalar">
        {GIFTS.map((n) => <button key={n} type="button" className="box" disabled={n > mine.coins || n > left} aria-label={`${n} monedas`} aria-pressed={!!chosen && 'coins' in chosen && chosen.coins === n} onClick={() => { play('click'); setGift({ coins: n }); }}><Coins n={n} /></button>)}
        {bag.map((c) => <button key={c.id} type="button" className="box" aria-pressed={!!chosen && 'item' in chosen && chosen.item === c.id} onClick={() => { play('click'); setGift({ item: c.id }); }}><Emoji icon={c.icon} /><span>{c.name}</span><small>Tienes {mine.items[c.id]}</small></button>)}
      </div>
      {!bag.length && <p className="dim">Lo que pesques en el muelle también se puede regalar.</p>}
    </>}
    <h3>Si te molesta</h3>
    <Button className="wide" aria-pressed={muted.has(who.owner)} onClick={() => { play('click'); store.mute(who.owner); }}>{muted.has(who.owner) ? `Dejar de silenciar a ${who.name}` : `Silenciar a ${who.name}`}</Button>
    <p className="dim">{muted.has(who.owner) ? 'No ves lo que escribe ni escuchas su voz.' : 'No verás lo que escribe ni escucharás su voz. No se le avisa.'}</p>
    {store.isHost && (!sure ? <Button className="wide" onClick={() => { play('click'); setSure(true); }}>Sacar de la sala</Button>
      : <div className="slot form"><p>{who.name} no podrá volver a entrar hasta que se lo permitas en Ajustes.</p><div className="line pair"><Button tone="bad" onClick={() => { play('click'); store.act({ type: 'room.kick', id: who.id }); ui.close(); }}>Sacar</Button><Button onClick={() => setSure(false)}>Cancelar</Button></div></div>)}
  </Window>;
}
