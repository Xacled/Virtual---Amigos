import { type FormEvent, useEffect, useRef, useState } from 'react';
import { DESKS, type Emote, FLOORS, MAX, THINGS } from '@la-ofi/core';
import type { RoomStore } from '../net/store';
import type { OfficeScene } from '../game/OfficeScene';
import { createGame } from '../game/createGame';
import { StoreContext, useFrom, usePeople, useRoom, useStore, useUi } from './hooks';
import { type IconName, Icon } from './icons';
import { Button, Face } from './kit';
import { Entry } from './entry';
import { YoutubeTV } from './YoutubeTV';
import { musicBox } from './music';
import { AvatarPanel, ChatPanel, DeskPanel, DesksPanel, FriendsPanel, MusicPanel, type PanelProps, SettingsPanel } from './panels';
import { share } from './share';
import { play } from './sound';
import { type Panel, type Target, ui } from './state';

const MENU: { id: Panel & IconName; label: string }[] = [
  { id: 'friends', label: 'Amigos' }, { id: 'desks', label: 'Puestos' }, { id: 'music', label: 'Música' }, { id: 'chat', label: 'Chat' }, { id: 'settings', label: 'Ajustes' },
];
const PANELS = { friends: FriendsPanel, desks: DesksPanel, desk: DeskPanel, music: MusicPanel, chat: ChatPanel, settings: SettingsPanel, avatar: AvatarPanel };

/** Lo que pasa al usar algo que no es sentarse; de eso se ocupa el mapa. */
function onUse(store: RoomStore, t: Target) {
  if (t.type === 'desk') { play('open'); ui.openDesk(t.desk); return; }
  if (t.type === 'player') { const p = store.people.find((x) => x.id === t.id); if (p) { store.act({ type: 'player.emote', emote: 'wave' }); store.act({ type: 'player.say', text: `¡Hola, ${p.name}!` }); play('open'); } return; }
  if (t.type !== 'thing') return;
  const thing = THINGS[t.index];
  store.act({ type: 'player.say', text: thing.says });
  if (['coffee', 'water', 'snack', 'bar'].includes(thing.kind)) store.act({ type: 'player.emote', emote: 'sip' });
  if (thing.kind === 'music') ui.open('music');
  play(thing.kind === 'arcade' ? 'goal' : 'done');
}

export function App({ store }: { store: RoomStore }) { return <StoreContext.Provider value={store}><Game /></StoreContext.Provider>; }

function Game() {
  const store = useStore(), host = useRef<HTMLDivElement>(null), scene = useRef<OfficeScene | null>(null), u = useUi();
  const me = useFrom((s) => s.me), connection = useFrom((s) => s.connection), lounge = useFrom((s) => s.state?.lounge), name = useFrom((s) => s.state?.name);

  useEffect(() => {
    const g = createGame(host.current!, {
      store,
      view: () => ({ started: ui.state.started, floor: ui.state.floor, light: ui.state.light, inset: window.innerWidth > 760 && ui.state.panel ? 420 : 0, insetLeft: window.innerWidth > 760 && ui.state.panel && !ui.state.hudMin ? 270 : 0, insetTop: window.innerWidth <= 760 ? (ui.state.hudMin ? 60 : 250) : 0 }),
      onFloor: (floor) => { if (ui.state.floor !== floor) ui.set({ floor }); },
      onTarget: (target) => ui.set({ target }),
      onUse: (t) => onUse(store, t),
      onSit: () => play('click'),
      onLift: () => play('lift'),
      onEmpty: () => ui.close(),
    });
    scene.current = g.scene;
    if (import.meta.env.DEV) Object.assign(window, { __store: store, __scene: g.scene, __ui: ui });
    return () => g.destroy();
  }, [store]);

  // Entraste: arranca el juego. Tras un corte sigue como estaba.
  useEffect(() => {
    if (!me || ui.state.started) return;
    ui.set({ started: true, floor: 1, panel: null, read: store.state!.chat.at(-1)?.id ?? 0 }); play('start');
  }, [me, store]);
  useEffect(() => { if (me && name && store.code) ui.set({ rooms: [{ code: store.code, name }, ...ui.state.rooms.filter((r) => r.code !== store.code)].slice(0, 4) }); }, [me, name, store]);
  useEffect(() => { if (connection === 'missing' || connection === 'full') ui.set({ started: false, panel: null }); }, [connection]);
  useEffect(() => { document.title = name ? `${name} · LA OFI` : 'LA OFI'; }, [name]);

  const track = (u.started && u.music && lounge?.track) || null;
  useEffect(() => musicBox.update(track, u.floor === 2), [track, u.floor]);

  const switchFloor = (floor: 1 | 2) => { ui.set({ floor }); scene.current?.showFloor(floor); play('open'); };
  const showAll = () => { ui.close(); scene.current?.overview(); play('open'); };
  const emote = (e: Emote) => scene.current?.emote(e);
  const look: PanelProps['look'] = (at) => {
    if ('desk' in at) { const d = DESKS.find((x) => x.id === at.desk)!; scene.current?.goTo(d.x + 1.5, d.y + 0.5); return; }
    const p = store.players.find((x) => x.id === at.player); if (p) scene.current?.goTo(p.x, p.y);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement, key = e.key.toLowerCase();
      if (!ui.state.started) return;
      if (e.key === 'Escape') { el.blur(); ui.close(); return; }
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (key === '+' || key === '=') scene.current?.zoomBy(1);
      else if (key === '-') scene.current?.zoomBy(-1);
      else if (key === 'v') showAll();
      else if (key === 'p') switchFloor(ui.state.floor === 1 ? 2 : 1);
      // Sin esto, la letra terminaría escrita en el cuadro que se abre.
      else if (key === 'e') { e.preventDefault(); if (!e.repeat) scene.current?.use(); }
      else if (key === 'b') { if (!e.repeat) emote('dance'); }
      else if (key === 'f') { if (!e.repeat) emote('wave'); }
      else if (key === 'h') { play('click'); ui.set({ hudMin: !ui.state.hudMin }); }
      else if (e.key === 'Enter' && el.tagName !== 'BUTTON') { e.preventDefault(); if (ui.state.hudMin) ui.set({ hudMin: false }); requestAnimationFrame(() => document.getElementById('say')?.focus()); }
      else if (/^[1-5]$/.test(e.key)) { const p = MENU[+e.key - 1].id; e.preventDefault(); play('open'); ui.open(ui.state.panel === p ? null : p); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store]);

  const PanelView = u.panel ? PANELS[u.panel] : null;
  return <>
    <div ref={host} className="world" role="application" aria-label="Mapa de la oficina" />
    {u.started && lounge ? <>
      <Hud onZoom={(n) => scene.current?.zoomBy(n)} onAll={showAll} onFloor={switchFloor} onEmote={emote} onUse={() => scene.current?.use()} />
      {PanelView && <PanelView key={`${u.panel}-${u.desk}`} look={look} />}
      {lounge.video && u.music && <YoutubeTV />}
      {connection === 'offline' && <div className="offline box" role="alert">Se cortó la conexión. Volviendo a entrar...</div>}
    </> : <Entry />}
    <Toasts />
  </>;
}

function Hud({ onZoom, onAll, onFloor, onEmote, onUse }: { onZoom: (n: number) => void; onAll: () => void; onFloor: (f: 1 | 2) => void; onEmote: (e: Emote) => void; onUse: () => void }) {
  const room = useRoom(), store = useStore(), people = usePeople(), u = useUi(), me = useFrom((s) => s.me), [text, setText] = useState('');
  const seated = people.find((p) => p.id === me)?.seated ?? false, desk = useFrom((s) => s.myDesk), unread = room.chat.filter((c) => c.id > u.read && c.name !== u.avatar.name).length;
  const say = (e: FormEvent) => { e.preventDefault(); if (text.trim()) store.act({ type: 'player.say', text }); setText(''); (document.activeElement as HTMLElement | null)?.blur(); };
  const fold = <Button className="fold" aria-expanded={!u.hudMin} aria-label={u.hudMin ? 'Mostrar el panel' : 'Achicar el panel'} title={`${u.hudMin ? 'Mostrar' : 'Achicar'} (H)`} onClick={() => ui.set({ hudMin: !u.hudMin })}><i className={u.hudMin ? 'i-down' : 'i-up'} /></Button>;
  const others = ([1, 2] as const).map((f) => people.filter((p) => p.floor === f && p.id !== me).length);
  return <>
    {u.hudMin ? <div className="hud-col min"><div className="hud-min box">
      {fold}
      <Button aria-label={`Piso ${u.floor}. Mirar el otro piso`} title="Mirar el otro piso" onClick={() => onFloor(u.floor === 1 ? 2 : 1)}>P{u.floor}</Button>
      <Button className="chip" aria-label="Cambiar mi muñeco" title="Cambiar mi muñeco" onClick={() => ui.open('avatar')}><Face look={u.avatar.look} scale={1} /></Button>
      {u.target && <Button tone="main" className="use" onClick={onUse}><kbd>E</kbd> {u.target.label}</Button>}
    </div></div> : <div className="hud-col">
      <div className="hud box">
        <div className="plate"><strong>{room.name}</strong>{fold}</div>
        <div className="invite"><span>Código <b className="code">{room.code}</b></span><Button onClick={() => share(store)}>Invitar</Button></div>
        <div className="floors" role="group" aria-label="Piso">{FLOORS.map((f) => <Button key={f.id} aria-pressed={u.floor === f.id} title={others[f.id - 1] ? `Amigos en este piso: ${others[f.id - 1]}` : undefined} onClick={() => onFloor(f.id)}>{f.name}{others[f.id - 1] > 0 && <em>{others[f.id - 1]}</em>}</Button>)}</div>
      </div>
      <div className="avatar-bar box">
        <button type="button" className="me" onClick={() => ui.open('avatar')} aria-label="Cambiar mi muñeco"><span className="face"><Face look={u.avatar.look} /></span><span><b>{u.avatar.name}</b><small>{desk?.title ?? 'Sin puesto todavía'}</small></span></button>
        <Button tone="main" className="use" disabled={!u.target} onClick={onUse}>{u.target ? <><kbd>E</kbd> {u.target.label}</> : 'Acercate a alguien o a algo'}</Button>
        <div className="acts two"><Button disabled={seated} onClick={() => onEmote('dance')}>Bailar</Button><Button onClick={() => onEmote('wave')}>Saludar</Button></div>
        <form onSubmit={say}><input id="say" aria-label="Decir algo" value={text} maxLength={MAX.say} onChange={(e) => setText(e.target.value)} placeholder="Decir algo (Enter)" autoComplete="off" /></form>
      </div>
    </div>}
    <nav className="hotbar box" aria-label="Menú">
      <button type="button" className={!u.panel ? 'active' : ''} onClick={() => { play('click'); ui.close(); }}><Icon name="map" /><span>Mapa</span></button>
      {MENU.map((m, i) => (
        <button type="button" key={m.id} className={u.panel === m.id ? 'active' : ''} aria-label={m.label} onClick={() => { play('open'); ui.open(u.panel === m.id ? null : m.id); }}>
          <Icon name={m.id} /><span>{m.label}</span><kbd>{i + 1}</kbd>{m.id === 'chat' && unread > 0 && <em>{unread}</em>}
        </button>
      ))}
    </nav>
    <div className="zoom box" role="group" aria-label="Zoom"><Button aria-label="Acercar" onClick={() => onZoom(1)}>+</Button><Button aria-label="Alejar" onClick={() => onZoom(-1)}>-</Button><Button aria-label="Ver el piso entero" title="Ver el piso entero (V)" onClick={onAll}><i className="i-all" /></Button></div>
  </>;
}

/** Avisos breves: quién entra, quién se va y lo que no se pudo hacer. */
function Toasts() {
  const store = useStore(), people = usePeople(), me = useFrom((s) => s.me), u = useUi(), n = useFrom((s) => s.rejection?.n);
  const [shown, setShown] = useState<{ id: number; text: string }[]>([]), next = useRef(0), before = useRef<Map<string, string> | null>(null);
  const add = (text: string) => { const id = ++next.current; setShown((x) => [...x, { id, text }].slice(-3)); setTimeout(() => setShown((x) => x.filter((t) => t.id !== id)), 5000); };
  useEffect(() => {
    const old = before.current, now = new Map(people.map((p) => [p.id, p.name]));
    before.current = me ? now : null;
    if (!old || !me) return;
    const came = [...now].filter(([id]) => !old.has(id) && id !== me), left = [...old].filter(([id]) => !now.has(id));
    for (const [, name] of came) add(`${name} entró a la sala`);
    for (const [, name] of left) add(`${name} se fue`);
    if (came.length) play('done');
  }, [people, me]);
  useEffect(() => { if (n) add(store.rejection!.text); }, [n, store]);
  return <div className={`toasts ${u.panel ? 'beside' : ''}`} aria-live="polite">{shown.map((t) => <div key={t.id} className="toast box">{t.text}</div>)}</div>;
}
