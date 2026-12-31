import { useEffect, useState } from 'react';
import { DANCES, DANCE_STYLES, type Dance } from '@la-ofi/core';
import { useFrom, useStore, useUi } from './hooks';
import { Button, Window } from './kit';
import type { PanelProps } from './panels';
import { play } from './sound';
import { WHEEL, ui } from './state';
import { Dancer } from './wheel';

/** Todos los bailes por estilo: se miran, se bailan y se elige cuáles van en la rueda. */
export function DancesPanel({ emote }: PanelProps) {
  const store = useStore(), { avatar, dances } = useUi(), me = useFrom((s) => s.players.find((p) => p.id === s.me)), now = me?.emote ?? null;
  const [on, setOn] = useState<Dance>(() => DANCES.find((d) => d.id === now)?.id ?? dances[0]), look = me?.look ?? avatar.look, name = DANCES.find((d) => d.id === on)!.name, seated = me?.seat != null, inWheel = dances.includes(on);
  // Los dibujos quietos se hacen de a uno, para que abrir el catálogo no trabe nada.
  const [ready, setReady] = useState(0);
  useEffect(() => { if (ready >= DANCES.length) return; const id = requestAnimationFrame(() => setReady(ready + 1)); return () => cancelAnimationFrame(id); }, [ready]);
  const toWheel = () => {
    if (inWheel) { if (dances.length <= WHEEL.min) return store.notice(`En la rueda quedan al menos ${WHEEL.min} bailes`); ui.set({ dances: dances.filter((d) => d !== on) }); }
    else if (dances.length >= WHEEL.max) store.notice('La rueda está llena: saca un baile primero'); else ui.set({ dances: [...dances, on] });
  };
  let i = 0;
  return <Window title="Bailes">
    <div className="show">
      <div className="stage"><Dancer key={on} look={look} move={on} live /></div>
      <div className="grow"><h4>{name}</h4><p className="dim">Rueda: {dances.length} de {WHEEL.max}</p><Button tone="main" disabled={seated} onClick={() => emote(on)}>{seated ? 'Levántate' : now === on ? 'Parar' : 'Bailar'}</Button><Button onClick={toWheel}>{inWheel ? 'Sacar de la rueda' : 'Poner en la rueda'}</Button></div>
    </div>
    {DANCE_STYLES.map((s) => <section key={s.name}><h3>{s.name} <small>{s.dances.length}</small></h3>
      <div className="dances">{s.dances.map((d) => { const at = dances.indexOf(d.id), drawn = i++ < ready; return <button type="button" key={d.id} aria-pressed={on === d.id} title={at < 0 ? d.name : `${d.name}: ${at + 1} en la rueda`} onClick={() => { play('click'); setOn(d.id); }}>
        {drawn ? <Dancer look={look} move={d.id} live={false} /> : <canvas width={1} height={1} aria-hidden />}{at >= 0 && <i>{at + 1}</i>}<span>{d.name}</span></button>; })}</div></section>)}
    <Button className="wide" onClick={() => ui.open('bag')}>Volver a la mochila</Button>
  </Window>;
}
