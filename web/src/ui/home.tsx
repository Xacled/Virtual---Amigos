import { useEffect, useRef, useState } from 'react';
import { type HomeId, homeAt, homeOf } from '@la-ofi/core';
import casas from '../assets/casas.json';
import casasUrl from '../assets/casas.png';
import { MODELS } from '../game/art/kenney';
import { useFrom, usePeople, useStore, useUi } from './hooks';
import { Button, Face, Window } from './kit';
import { useProfile } from './life';
import type { PanelProps } from './panels';
import { Have, Short } from './shops';
import { play } from './sound';
import { ui } from './state';

/** La casa vista desde la calle, sacada de la misma hoja que usa el mapa. */
function Front({ id }: { id: HomeId }) {
  const ref = useRef<HTMLCanvasElement>(null), [x, y, w, h] = (casas as unknown as Record<string, number[]>)[`${id}-0`];
  useEffect(() => { let on = true; const im = new Image(); im.onload = () => { if (on) ref.current?.getContext('2d')?.drawImage(im, x, y, w, h, 0, 0, w, h); }; im.src = casasUrl; return () => { on = false; }; }, [x, y, w, h]);
  return <canvas ref={ref} width={w} height={h} className="front" aria-hidden />;
}

/** Una casa del barrio. Por la misma puerta se entra a la de cada uno que la compró: aquí se elige a cuál, se compra, o se cierra y se vende si es tuya. */
export function HomePanel({ enter: visit, decorate }: PanelProps) {
  const { home } = useUi(), store = useStore(), p = useProfile(), owner = useFrom((s) => s.owner), homes = useFrom((s) => s.state?.homes), people = usePeople(), host = useFrom((s) => s.visit), inside = useFrom((s) => { const me = s.players.find((x) => x.id === s.me); return me ? homeAt(me.x)?.id ?? null : null; }), [sure, setSure] = useState(false);
  if (!home || !p || !homes) return null;
  const h = homeOf(home), own = p.house, claim = own?.home === home ? homes.find((x) => x.owner === owner) : undefined, others = homes.filter((x) => x.home === home && x.owner !== owner), look = MODELS[home].look!, within = inside === home, here = within && !!claim && host === owner, back = own?.paid ?? 0;
  const footer = claim ? undefined : own ? <p className="grow">Ya tienes la {homeOf(own.home).name}. Véndela para mudarte.</p>
    : p.coins < h.price ? <Short n={h.price - p.coins} /> : <Button tone="main" onClick={() => { play('coin'); store.act({ type: 'work.home', home }); }}>Comprar por {h.price}</Button>;
  return <Window title={claim ? 'Tu casa' : h.name} shop={{ color: look.base, awning: look.roof }} footer={footer}>
    <div className="slot house"><Front id={home} /></div>
    <p className="line spread"><b>{h.name}</b><span className="dim">{h.levels.length === 2 ? 'Dos pisos' : 'Un piso'}</span></p>
    {!claim && !own && <p className="dim">Va a ser tuya en todas las salas. Se entrega vacía, con los muebles en el baúl, para que la decores a tu gusto.</p>}
    {!claim && !own && <Have n={p.coins} />}
    {claim ? <>
      <div className="slot"><p><b>{claim.locked ? 'Cerrada con llave' : 'Abierta'}</b></p><p className="dim">{claim.locked ? 'Solo entras tú.' : 'Tus amigos pueden entrar a visitarte.'}</p>
        <Button tone="main" className="wide" onClick={() => store.act({ type: 'work.lock', locked: !claim.locked })}>{claim.locked ? 'Abrir a los amigos' : 'Cerrar con llave'}</Button></div>
      {here ? <Button tone="main" className="wide" onClick={() => { ui.close(); decorate(); }}>Decorar la casa</Button> : <Button tone="main" className="wide" onClick={() => visit(home, owner)}>Entrar a tu casa</Button>}
      {sure ? <div className="slot"><p>Te devuelven {back} monedas por la casa y todo lo que le compraste. La pierdes en todas las salas.</p><div className="line pair"><Button onClick={() => setSure(false)}>Cancelar</Button><Button tone="bad" onClick={() => { store.act({ type: 'work.unhome' }); ui.close(); }}>Vender</Button></div></div>
        : <Button className="wide" onClick={() => setSure(true)}>Vender la casa</Button>}
    </> : !within && !own && <Button className="wide" onClick={() => visit(home, null)}>Verla por dentro</Button>}
    {others.length > 0 && <><h3>De visita</h3>
      {others.map((c) => { const who = people.find((x) => x.owner === c.owner), in_ = within && host === c.owner; return <div key={c.owner} className="slot agent-row">
        {who && <span className="face"><Face look={who.look} /></span>}<span className="grow"><b>Casa de {c.name}</b><small>{in_ ? 'Estás aquí' : c.locked ? 'Cerrada con llave' : 'Abierta'}</small></span>{!in_ && !c.locked && <Button onClick={() => visit(home, c.owner)}>Entrar</Button>}
      </div>; })}</>}
  </Window>;
}
