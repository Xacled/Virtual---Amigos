import { type FormEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { homeAt, type CityPlace, DESKS, DROPS, type Emote, MAX, PLACES, REACTIONS, type Tile, cityAt, inDisco, placeName } from '@la-ofi/core';
import type { OfficeScene } from '../game/OfficeScene';
import type { RoomStore } from '../net/store';
import type { VoiceChat } from '../net/voice';
import { useFrom, useNarrow, usePeople, useStore, useUi, useVoice } from './hooks';
import { type IconName, Icon } from './icons';
import { Button, Face } from './kit';
import { Coins } from './life';
import { BuildBar, useAtHome } from './build';
import { play } from './sound';
import { type Panel, type UiState, ui } from './state';
import { DanceWheel, toggleWheel } from './wheel';

/** Los botones de abajo; cada uno tiene siempre el mismo número. */
const MENU: { id: Panel & IconName; label: string }[] = [{ id: 'map', label: 'Mapa' }, { id: 'friends', label: 'Amigos' }, { id: 'bag', label: 'Mochila' }, { id: 'music', label: 'Música' }, { id: 'settings', label: 'Ajustes' }];
/** El de música está solo adentro de la discoteca. */
export const menuOf = (room: UiState['place']['room']) => MENU.map((m, i) => ({ ...m, key: String(i + 1) })).filter((m) => m.id !== 'music' || room === 'disco');
export const roll = (store: RoomStore) => { play('open'); store.act({ type: 'player.roll' }); };
/** La primera vez abre el panel, que explica de qué se trata. */
export const toggleMic = (voice: VoiceChat) => { if (voice.state.status !== 'on' || voice.state.deaf) ui.open('voice'); else { voice.mute(!voice.state.muted); play('click'); } };
const toggle = (p: Panel) => { play('open'); ui.open(ui.state.panel === p ? null : p); };

type Scene = RefObject<OfficeScene | null>;
/** Sigue a la cámara cuadro por cuadro, sin redibujar la interfaz. */
export function useFollow(step: () => void) {
  const last = useRef(step); last.current = step;
  useEffect(() => { let id = 0; const run = () => { last.current(); id = requestAnimationFrame(run); }; run(); return () => cancelAnimationFrame(id); }, []);
}
/** Vuelve a mirar algo que cambia solo, como dónde está cada uno. */
function useEvery(ms: number) { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(t); }, [ms]); }

/** El cartel de la calle donde estás, con la hora. Abre el mapa. */
function PlaceSign() {
  const { place, light } = useUi(); useEvery(10000);
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60, time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const sky = light === 'day' ? 'Siempre de día' : light === 'night' ? 'Siempre de noche' : `${time}, ${h < 5.5 || h >= 20.5 ? 'de noche' : h < 8 ? 'amanece' : h < 18 ? 'de día' : 'atardece'}`;
  return <button type="button" className="place chapa" onClick={() => toggle('map')} title="Abrir el mapa (1)"><b>{place.name}</b><span>{sky}</span></button>;
}

/** Las caras de tus amigos: quién está, quién habla, y tocar una para ir o callarla. */
function Friends({ walkTo }: { walkTo: (at: Tile) => void }) {
  const store = useStore(), people = usePeople(), me = useFrom((s) => s.me), { voice, status, muted, talking, silenced } = useVoice(), narrow = useNarrow();
  const [open, setOpen] = useState<string | null>(null), box = useRef<HTMLDivElement>(null); useEvery(700);
  const others = people.filter((p) => p.id !== me), shown = others.slice(0, narrow ? 1 : 5), more = others.length - shown.length, friend = others.find((p) => p.id === open), mine = store.players.find((p) => p.id === me), at = store.players.find((p) => p.id === open);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(null); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    addEventListener('pointerdown', away, true); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc); };
  }, [open]);
  const mic = status !== 'on' ? 'Hablar por voz' : muted ? 'Encender el micrófono' : 'Apagar el micrófono', all = `Ver a todos, ${more} más`;
  return <div className="friends" ref={box}>
    <button type="button" className={`tile box mic ${status !== 'on' ? '' : muted ? 'off' : 'on'}`} aria-label={mic} title={`${mic} (M)`} onClick={() => toggleMic(voice)}><Icon name="voice" size={24} /></button>
    {shown.map((p) => <button type="button" key={p.id} className={`tile box face ${talking.has(p.id) ? 'talks' : ''}`} aria-expanded={open === p.id} aria-label={talking.has(p.id) ? `${p.name}, hablando` : p.name} title={p.name} onClick={() => { play('click'); setOpen(open === p.id ? null : p.id); }}><Face look={p.look} /></button>)}
    {more > 0 && <button type="button" className="tile box more" aria-label={all} title={all} onClick={() => { setOpen(null); toggle('friends'); }}>+{more}</button>}
    {friend && at && <section className="card box" aria-label={friend.name}>
      <div className="line"><span className="face"><Face look={friend.look} /></span><p className="grow"><b>{friend.name}</b><small>{placeName(at.x, at.y)}</small></p></div>
      <Button tone="main" onClick={() => { setOpen(null); walkTo({ x: at.x, y: at.y }); }}>Ir con {friend.name}</Button>
      {mine && inDisco(mine) && inDisco(at) && mine.duo !== friend.id && <Button onClick={() => { setOpen(null); play('click'); store.act({ type: 'player.invite', id: friend.id }); }}>Invitar a bailar</Button>}
      {status === 'on' && friend.voice && <Button onClick={() => voice.silence(friend.id)}>{silenced.has(friend.id) ? 'Volver a escuchar' : 'Silenciar su voz'}</Button>}
    </section>}
  </div>;
}

/** Los últimos mensajes, siempre a la vista, y el cuadro para escribir. */
function Talk({ onEmote }: { onEmote: (e: Emote) => void }) {
  const store = useStore(), { panel } = useUi(), chat = useFrom((s) => s.chat), seated = usePeople().find((p) => p.id === store.me)?.seated ?? false, [text, setText] = useState(''), [open, setOpen] = useState(false), [writing, setWriting] = useState(false), box = useRef<HTMLDivElement>(null);
  const say = (e: FormEvent) => { e.preventDefault(); if (text.trim()) store.act({ type: 'player.say', text }); setText(''); (document.activeElement as HTMLElement | null)?.blur(); };
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('pointerdown', away, true); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc); };
  }, [open]);
  const act = (f: () => void) => () => { f(); setOpen(false); };
  return <div className="talk" ref={box}>
    {open ? <div className="gestures box" role="group" aria-label="Gestos">
      {REACTIONS.map((r, i) => <Button key={r.id} aria-label={r.name} title={i < 4 ? `${r.name} (${'7890'[i]})` : r.name} onClick={act(() => onEmote(r.id))}>{r.icon}</Button>)}
      <Button className="half" onClick={act(() => onEmote('wave'))}>Saludar</Button><Button className="half" disabled={seated} onClick={act(() => toggleWheel(seated, (t) => store.notice(t)))}>Bailar</Button><Button className="half" onClick={act(() => onEmote('laptop'))}>Laptop</Button><Button className="half" onClick={act(() => roll(store))} aria-label="Lanzar un dado">Dado</Button>
    </div> : chat.length > 0 && panel !== 'chat' && <button type="button" className="said" title="Ver todo el chat" onClick={() => toggle('chat')}><span className="sr">Ver todo el chat</span><span aria-live="polite">{chat.slice(-3).map((c) => <span key={c.id} className="said-line"><b>{c.name}</b> {c.text}</span>)}</span></button>}
    <form className="box" onSubmit={say}>
      <button type="button" className="smile" aria-label="Gestos" title="Gestos" aria-expanded={open} onClick={() => { play('click'); setOpen(!open); }}>🙂</button>
      <input id="say" aria-label="Mensaje" value={text} maxLength={MAX.say} onChange={(e) => setText(e.target.value)} placeholder="Escribe algo" autoComplete="off" onFocus={() => setWriting(true)} onBlur={() => setWriting(false)} />
      {writing ? <button type="button" className="past out" aria-label="Salir del chat" title="Salir del chat (Esc)" onMouseDown={(e) => e.preventDefault()} onClick={() => { play('click'); setText(''); document.getElementById('say')?.blur(); }}>X</button>
        : <button type="button" className="past" title="Ver todo lo que se habló" aria-expanded={panel === 'chat'} onClick={() => toggle('chat')}>Historial</button>}
    </form>
  </div>;
}

/** El botón de lo que tenés al alcance, pegado a la cosa. */
function Prompt({ scene, onUse }: { scene: Scene; onUse: () => void }) {
  const { target, size } = useUi(), el = useRef<HTMLDivElement>(null);
  useFollow(() => {
    const at = scene.current?.promptAt(), e = el.current; if (!e) return;
    e.classList.toggle('low', !at); if (!at) { e.style.transform = ''; return; }
    // Siempre entero adentro de la pantalla.
    const w = e.offsetWidth, h = e.offsetHeight, x = Math.min(Math.max(at.x / size, w / 2 + 10), innerWidth / size - w / 2 - 10), y = Math.max(at.y / size - 8, h + 10);
    e.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y - h)}px)`;
  });
  if (!target) return null;
  const desk = target.type === 'stand' ? target.desk : undefined, friend = target.type === 'player' && target.dance ? target.id : null;
  return <div className="prompt" ref={el}><Button tone={target.type === 'pull' && !target.now ? 'plain' : 'main'} onClick={onUse}><kbd>E</kbd><span>{target.label}</span></Button>{desk && <Button onClick={() => ui.openDesk(desk)}>Elegir este puesto</Button>}{friend && <Button onClick={() => scene.current?.use({ type: 'player', id: friend, label: '' })}>Chocar los cinco</Button>}</div>;
}
/** Alguien te invita a bailar. Mientras esperás, la E es para decir que sí. */
function Invitation() {
  const store = useStore(), invite = useFrom((s) => s.invite), look = usePeople().find((p) => p.id === invite?.from)?.look;
  if (!invite) return null;
  return <section className="invitation box" role="alert"><div className="line">{look && <span className="face"><Face look={look} /></span>}<p className="grow"><b>{invite.name}</b><small>Te invita a bailar</small></p></div>
    <div className="line"><Button tone="main" onClick={() => store.answer(true)}><kbd>E</kbd> Bailar</Button><Button onClick={() => { play('click'); store.answer(false); }}>Ahora no</Button></div></section>;
}

export function Hud({ scene, onEmote, onUse, walkTo }: { scene: Scene; onEmote: (e: Emote) => void; onUse: () => void; walkTo: (at: Tile) => void }) {
  const { panel, place, target, wheel } = useUi(), coins = useFrom((s) => s.profile?.coins ?? 0), invited = useFrom((s) => !!s.invite), { building } = useUi(), atHome = useAtHome();
  if (building) return <><PlaceSign /><BuildBar scene={scene} /></>;
  if (panel === 'map') return null;
  return <>
    <PlaceSign />
    {!panel && <Friends walkTo={walkTo} />}
    <Talk onEmote={onEmote} />
    {wheel && <DanceWheel onEmote={onEmote} />}
    <Invitation />
    {!wheel && !invited && (!panel || target?.type === 'pull') && <Prompt scene={scene} onUse={onUse} />}
    <div className="corner">
      {atHome && <Button className="decorate" title="Mover, comprar y guardar muebles (C)" onClick={() => scene.current?.decor.start()}>Decorar</Button>}
      <div className="purse"><Coins n={coins} /></div>
      <nav className="menu box" aria-label="Menú">{menuOf(place.room).map((m) => <button type="button" key={m.id} className={panel === m.id ? 'active' : ''} aria-label={m.label} title={`${m.label} (${m.key})`} onClick={() => toggle(m.id)}><Icon name={m.id} size={24} /><span>{m.label}</span></button>)}</nav>
    </div>
  </>;
}

/** El mapa es la ciudad en vivo: los carteles y las caras siguen a la cámara. */
export function CityMap({ scene, go }: { scene: Scene; go: (at: Tile) => void }) {
  const store = useStore(), { size } = useUi(), desk = useFrom((s) => s.myDesk), order = useFrom((s) => s.order), signs = useRef(new Map<string, HTMLDivElement>()), [chosen, setChosen] = useState<CityPlace | null>(null); useEvery(700);
  useFollow(() => { for (const p of PLACES) { const e = signs.current.get(p.id), at = scene.current?.signAt(p.sign); if (e && at) e.style.transform = `translate(${Math.round(at.x / size)}px, ${Math.round(at.y / size)}px)`; } });
  // Los que están en la oficina se ven en el cartel del remis, que es por donde se llega.
  const where = (at: Tile) => (homeAt(at.x) ? 'barrio' : cityAt(at.x, at.y)?.id ?? 'remis'), here = (id: string) => store.players.filter((p) => where(p) === id), goal = order && where(DROPS[order.to]);
  const mine = desk && DESKS.find((d) => d.id === desk.desk), stops = chosen ? [...chosen.stops, ...(chosen.id === 'remis' && mine ? [{ name: 'Mi puesto', at: { x: mine.x + 1, y: mine.y } }] : [])] : [], friends = chosen ? here(chosen.id).filter((p) => p.id !== store.me) : [];
  return <section className="map" aria-label="Mapa">
    {PLACES.map((p) => { const who = here(p.id); return <div key={p.id} className={`spot ${chosen === p ? 'on' : ''}`} ref={(e) => { if (e) signs.current.set(p.id, e); else signs.current.delete(p.id); }}>
      {who.length > 0 && <div className={`pins ${p.id === 'remis' ? 'under' : ''}`} aria-hidden>{who.slice(0, 4).map((x) => <span key={x.id} className={`face ${x.id === store.me ? 'mine' : ''}`}><Face look={x.look} scale={1.5} /></span>)}{who.length > 4 && <span className="face count">+{who.length - 4}</span>}</div>}
      <button type="button" className={`sign ${goal === p.id ? 'goal' : ''}`} aria-pressed={chosen === p} onClick={() => { play('click'); setChosen(chosen === p ? null : p); }}>{p.name}{who.length > 0 && <span className="sr">, {who.map((x) => (x.id === store.me ? 'vos' : x.name)).join(', ')}</span>}</button>
    </div>; })}
    <button type="button" className="tile box shut" aria-label="Cerrar el mapa" title="Cerrar (Esc)" onClick={() => { play('click'); ui.close(); }}>x</button>
    <div className="bound box" aria-live="polite">
      {chosen ? <><p className="grow"><b>{chosen.name}</b><small>{chosen.about}{friends.length > 0 && `. ${friends.length === 1 ? 'Está' : 'Están'} ${friends.map((p) => p.name).join(', ')}`}</small></p><div className="stops">{stops.map((s) => <Button key={s.name} tone="main" onClick={() => go(s.at)}>{s.name}</Button>)}</div></>
        : <p className="grow"><b>¿A dónde vamos?</b><small>{goal ? `Tu pedido va para ${PLACES.find((p) => p.id === goal)!.name}` : 'Toca un cartel'}</small></p>}
    </div>
  </section>;
}
