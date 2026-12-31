import { useEffect, useRef, useState } from 'react';
import { type HomeId, homeAt, homeOf } from '@la-ofi/core';
import casas from '../assets/casas.json';
import casasUrl from '../assets/casas.png';
import { MODELS } from '../game/art/kenney';
import { useFrom, useStore, useUi } from './hooks';
import { Button, Window } from './kit';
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

/** Una casa del barrio: comprarla, o cerrarla y venderla si es tuya. */
export function HomePanel({ go, decorate }: PanelProps) {
  const { home } = useUi(), store = useStore(), p = useProfile(), owner = useFrom((s) => s.owner), homes = useFrom((s) => s.state?.homes), inside = useFrom((s) => { const me = s.players.find((x) => x.id === s.me); return me ? homeAt(me.x)?.id ?? null : null; }), [sure, setSure] = useState(false);
  if (!home || !p || !homes) return null;
  const h = homeOf(home), claim = homes.find((x) => x.home === home), mine = claim?.owner === owner, other = !claim ? homes.find((x) => x.owner === owner) : undefined, look = MODELS[home].look!, here = inside === home;
  const enter = !here && <Button onClick={() => go(h.inside)}>{mine ? 'Ir a tu casa' : claim ? 'Entrar' : 'Entrar a verla'}</Button>, back = store.code ? p.homes?.[store.code]?.paid ?? 0 : 0;
  const footer = claim ? undefined : other ? <p className="grow">Ya tienes la {homeOf(other.home).name}. Véndela para mudarte.</p>
    : p.coins < h.price ? <Short n={h.price - p.coins} /> : <Button tone="main" onClick={() => { play('coin'); store.act({ type: 'work.home', home }); }}>Comprar por {h.price}</Button>;
  return <Window title={claim ? (mine ? 'Tu casa' : `Casa de ${claim.name}`) : h.name} shop={{ color: look.base, awning: look.roof }} footer={footer}>
    <div className="slot house"><Front id={home} /></div>
    <p className="line spread"><b>{h.name}</b><span className="dim">{h.levels.length === 2 ? 'Dos pisos' : 'Un piso'}</span></p>
    {!claim && <p className="dim">Se entrega vacía, para que la decores a tu gusto. Los muebles vienen en el baúl.</p>}
    {!claim && <Have n={p.coins} />}
    {mine ? <>
      <div className="slot"><p><b>{claim.locked ? 'Cerrada con llave' : 'Abierta'}</b></p><p className="dim">{claim.locked ? 'Solo entras tú.' : 'Tus amigos pueden entrar a visitarte.'}</p>
        <Button tone="main" className="wide" onClick={() => store.act({ type: 'work.lock', locked: !claim.locked })}>{claim.locked ? 'Abrir a los amigos' : 'Cerrar con llave'}</Button></div>
      {here ? <Button tone="main" className="wide" onClick={() => { ui.close(); decorate(); }}>Decorar la casa</Button> : enter}
      {sure ? <div className="slot"><p>Te devuelven {back} monedas y la casa queda en venta.</p><div className="line pair"><Button onClick={() => setSure(false)}>Cancelar</Button><Button tone="bad" onClick={() => { store.act({ type: 'work.unhome' }); ui.close(); }}>Vender</Button></div></div>
        : <Button className="wide" onClick={() => setSure(true)}>Vender la casa</Button>}
    </> : enter}
  </Window>;
}
