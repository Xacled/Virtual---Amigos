import { type FormEvent, useEffect, useRef, useState } from 'react';
import { DESKS, DROPS, type Emote, MAX, REACTIONS, THINGS, floorAt } from '@la-ofi/core';
import type { RoomStore } from '../net/store';
import type { VoiceChat } from '../net/voice';
import type { OfficeScene } from '../game/OfficeScene';
import { createGame } from '../game/createGame';
import { StoreContext, VoiceContext, useFrom, usePeople, useRoom, useStore, useUi, useVoice } from './hooks';
import { type IconName, Icon } from './icons';
import { Button, Face } from './kit';
import { Entry } from './entry';
import { BagPanel, Coins, DeliveryPanel, FishPanel, OrderCard, ShopPanel, StallPanel } from './life';
import { YoutubeTV } from './YoutubeTV';
import { musicBox } from './music';
import { AvatarPanel, ChatPanel, CinePanel, DeskPanel, DesksPanel, FriendsPanel, MapPanel, MusicPanel, type PanelProps, SettingsPanel, VoicePanel } from './panels';
import { share } from './share';
import { play } from './sound';
import { type Panel, type Target, hearsMusic, ui } from './state';

const MENU: { id: Panel & IconName; label: string }[] = [
  { id: 'map', label: 'Mapa' }, { id: 'friends', label: 'Amigos' }, { id: 'chat', label: 'Chat' }, { id: 'music', label: 'Música' }, { id: 'bag', label: 'Personaje' }, { id: 'settings', label: 'Ajustes' },
];
const PANELS = { map: MapPanel, friends: FriendsPanel, desks: DesksPanel, desk: DeskPanel, music: MusicPanel, chat: ChatPanel, voice: VoicePanel, cine: CinePanel, settings: SettingsPanel, avatar: AvatarPanel, bag: BagPanel, delivery: DeliveryPanel, fish: FishPanel, shop: ShopPanel, stall: StallPanel };
/** Quien atiende un puesto muestra lo que vende. */
const SELLERS: Record<string, string> = { 'npc-helado': 'helado', 'npc-kiosco': 'kiosco', 'npc-barra': 'playa' };

/** Lo que pasa al usar algo que no es sentarse; de eso se ocupa el mapa. */
function onUse(store: RoomStore, t: Target) {
  if (t.type === 'desk') { play('open'); ui.openDesk(t.desk); return; }
  if (t.type === 'player') { const p = store.people.find((x) => x.id === t.id); if (p) { store.act({ type: 'player.five', id: p.id }); play('done'); } return; }
  if (t.type === 'pull') { store.act({ type: 'work.pull' }); play('click'); return; }
  if (t.type === 'drop') { store.act({ type: 'work.deliver' }); return; }
  if (t.type !== 'thing') return;
  const thing = THINGS[t.index];
  if (thing.kind === 'fish') { store.act({ type: 'work.cast' }); play('open'); return; }
  if (thing.stall === 'chori') { play('open'); ui.open('delivery'); return; }
  if (thing.stall) { play('open'); ui.openStall(thing.stall); return; }
  if (thing.kind === 'shop' || thing.kind === 'atm') { play('open'); ui.open(thing.kind === 'shop' ? 'shop' : 'bag'); return; }
  if (thing.kind === 'fireworks') { store.act({ type: 'player.fireworks' }); return; }
  if (thing.kind === 'score') store.act({ type: 'player.score' });
  if (thing.kind === 'film') ui.open('cine');
  if (['coffee', 'water', 'snack', 'bar'].includes(thing.kind)) store.act({ type: 'player.emote', emote: 'sip' });
  if (thing.kind === 'music') ui.open('music');
  play('done');
}

const roll = (store: RoomStore) => { play('open'); store.act({ type: 'player.roll' }); };
/** La primera vez abre el panel, que explica de qué se trata. */
const toggleMic = (voice: VoiceChat) => { if (voice.state.status !== 'on' || voice.state.deaf) ui.open('voice'); else { voice.mute(!voice.state.muted); play('click'); } };

export function App({ store, voice }: { store: RoomStore; voice: VoiceChat }) { return <StoreContext.Provider value={store}><VoiceContext.Provider value={voice}><Game /></VoiceContext.Provider></StoreContext.Provider>; }

function Game() {
  const store = useStore(), { voice } = useVoice(), host = useRef<HTMLDivElement>(null), scene = useRef<OfficeScene | null>(null), u = useUi();
  const me = useFrom((s) => s.me), connection = useFrom((s) => s.connection), lounge = useFrom((s) => s.state?.lounge), cinema = useFrom((s) => s.state?.cinema), name = useFrom((s) => s.state?.name);

  useEffect(() => {
    const g = createGame(host.current!, {
      store,
      view: () => ({ started: ui.state.started, floor: ui.state.floor, light: ui.state.light, fx: ui.state.fx, inset: window.innerWidth > 760 && ui.state.panel ? 400 : 0, insetLeft: 0, insetTop: window.innerWidth <= 760 ? 60 : 0 }),
      voice: (id) => { const p = store.players.find((x) => x.id === id); return p ? voice.markOf(p) : ''; },
      channel: () => (!ui.state.music ? null : ui.state.place.room === 'cine' ? (store.state?.cinema ? 'cine' : null) : store.state?.lounge.video ? 'lounge' : null),
      onPlace: (floor, room) => ui.set({ place: { floor, room } }),
      onGoal: ([a, b]) => { if (ui.state.place.floor === 3) { play('goal'); store.notice(`¡Gooool! ${a} a ${b}`); } },
      onBoom: () => play('boom'),
      onTalk: (id) => { if (id === 'npc-cine') ui.open('cine'); else if (id === 'npc-dj') ui.open('music'); else if (id === 'npc-chori') ui.open('delivery'); else if (id === 'npc-pesca') ui.open('fish'); else if (SELLERS[id]) ui.openStall(SELLERS[id]); },
      onFloor: (floor) => { if (ui.state.floor !== floor) ui.set({ floor }); },
      onTarget: (target) => ui.set({ target }),
      onUse: (t) => onUse(store, t),
      onSit: () => play('click'),
      onLift: () => play('lift'),
      onEmpty: () => ui.close(),
    });
    scene.current = g.scene;
    if (import.meta.env.DEV) Object.assign(window, { __store: store, __voice: voice, __scene: g.scene, __ui: ui });
    return () => g.destroy();
  }, [store, voice]);

  // Entraste: arranca el juego. Tras un corte sigue como estaba.
  useEffect(() => {
    if (!me || ui.state.started) return;
    const p = store.players.find((x) => x.id === me); ui.set({ started: true, floor: p ? floorAt(p.x).id : 3, panel: null, read: store.state!.chat.at(-1)?.id ?? 0, ...(p && { avatar: { name: p.name, look: p.look } }) }); play('start');
  }, [me, store]);
  useEffect(() => { if (me && name && store.code) ui.set({ rooms: [{ code: store.code, name }, ...ui.state.rooms.filter((r) => r.code !== store.code)].slice(0, 4) }); }, [me, name, store]);
  useEffect(() => { if (connection === 'missing' || connection === 'full') ui.set({ started: false, panel: null }); }, [connection]);
  useEffect(() => { document.title = name ? `${name} · LA OFI` : 'LA OFI'; }, [name]);

  const track = (u.started && u.music && lounge?.track) || null;
  const inside = hearsMusic(u.place);
  useEffect(() => musicBox.update(track, inside), [track, inside]);
  const film = u.place.room === 'cine' ? cinema : lounge?.video;

  const emote = (e: Emote) => scene.current?.emote(e);
  const go: PanelProps['go'] = (at) => { play('click'); ui.close(); scene.current?.walkTo(at); };
  const look: PanelProps['look'] = (at) => {
    if ('desk' in at) { const d = DESKS.find((x) => x.id === at.desk)!; scene.current?.goTo(d.x + 1.5, d.y + 0.5); return; }
    if ('spot' in at) { scene.current?.goTo(at.spot.x + 0.5, at.spot.y + 0.5); return; }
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
      // Sin esto, la letra terminaría escrita en el cuadro que se abre.
      else if (key === 'e') { e.preventDefault(); if (!e.repeat) scene.current?.use(); }
      else if (key === 'b') { if (!e.repeat) emote('dance'); }
      else if (key === 'f') { if (!e.repeat) emote('wave'); }
      else if (key === 'l') { if (!e.repeat) emote('laptop'); }
      else if (key === 'g') { if (!e.repeat) roll(store); }
      else if (key === 'm') { if (!e.repeat) toggleMic(voice); }
      else if (/^[7890]$/.test(e.key)) { if (!e.repeat) emote(REACTIONS['7890'.indexOf(e.key)].id); }
      else if (e.key === 'Enter' && el.tagName !== 'BUTTON') { e.preventDefault(); document.getElementById('say')?.focus(); }
      else if (key === 'i') { play('open'); ui.open(ui.state.panel === 'bag' ? null : 'bag'); }
      else if (/^[1-6]$/.test(e.key)) { const p = MENU[+e.key - 1].id; e.preventDefault(); play('open'); ui.open(ui.state.panel === p ? null : p); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store, voice]);

  const gain = useFrom((s) => s.gain), job = useFrom((s) => s.players.find((p) => p.id === s.me)?.job ?? null);
  useEffect(() => { if (gain) { play('coin'); scene.current?.gain(gain.coins); } }, [gain]);
  useEffect(() => { if (job === 'bite') play('bite'); }, [job]);
  const lookOrder = () => { const o = store.order; if (o) { ui.close(); look({ spot: DROPS[o.to] }); } };

  const PanelView = u.panel ? PANELS[u.panel] : null;
  return <>
    <div ref={host} className="world" role="application" aria-label="Mapa de la oficina" />
    {u.started && lounge ? <>
      <Hud onZoom={(n) => scene.current?.zoomBy(n)} onEmote={emote} onUse={() => scene.current?.use()} />
      <OrderCard onLook={lookOrder} />
      {PanelView && <PanelView key={`${u.panel}-${u.desk}-${u.stall}`} look={look} go={go} />}
      {u.place.room === 'cine' && !(cinema && u.music) && <section className={`tv box ${u.panel ? 'beside' : ''}`} aria-label="Cine">
        <div className="bar-row"><b>{cinema ? 'Película en curso' : 'Cine Pixel'}</b><Button tone="main" onClick={() => (cinema ? ui.set({ music: true }) : ui.open('cine'))}>{cinema ? 'Ver' : 'Elegir película'}</Button></div>
      </section>}
      {film && u.music && <YoutubeTV channel={film === cinema ? 'cine' : 'lounge'} video={film} />}
      {connection === 'offline' && <div className="offline box" role="alert">Sin conexión. Reconectando...</div>}
    </> : <Entry />}
    <Toasts />
  </>;
}

function Hud({ onZoom, onEmote, onUse }: { onZoom: (n: number) => void; onEmote: (e: Emote) => void; onUse: () => void }) {
  const room = useRoom(), store = useStore(), people = usePeople(), u = useUi(), me = useFrom((s) => s.me), [text, setText] = useState(''), [open, setOpen] = useState(false);
  const seated = people.find((p) => p.id === me)?.seated ?? false, unread = room.chat.filter((c) => c.id > u.read && c.name !== u.avatar.name).length, coins = useFrom((s) => s.profile?.coins ?? 0);
  const { voice, status, muted } = useVoice(), freeDesk = u.target?.type === 'stand' ? u.target.desk : undefined, gestures = useRef<HTMLDivElement>(null);
  const say = (e: FormEvent) => { e.preventDefault(); if (text.trim()) store.act({ type: 'player.say', text }); setText(''); (document.activeElement as HTMLElement | null)?.blur(); };
  const toggle = (p: Panel) => { play('open'); ui.open(u.panel === p ? null : p); };
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!gestures.current?.contains(e.target as Node)) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('pointerdown', away, true); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc); };
  }, [open]);
  const act = (f: () => void) => () => { f(); setOpen(false); };
  const micLabel = status !== 'on' ? 'Hablar por voz' : muted ? 'Prender el micrófono' : 'Apagar el micrófono';
  return <>
    <div className="topbar">
      <button type="button" className="me box" onClick={() => toggle('bag')} aria-label={`${u.avatar.name}, ${coins} monedas. Abrir mi personaje`}><Face look={u.avatar.look} scale={2} /><b>{u.avatar.name}</b><Coins n={coins} /></button>
      <button type="button" className={`tool box ${status !== 'on' ? '' : muted ? 'off' : 'on'}`} aria-label={micLabel} title={micLabel} onClick={() => toggleMic(voice)}><Icon name="voice" size={24} /></button>
      {status === 'on' && <button type="button" className="tool box text" onClick={() => toggle('voice')}>Voz</button>}
      <button type="button" className="tool box text" onClick={() => { play('click'); void share(store); }}>Invitar</button>
    </div>
    <div className="saybar" ref={gestures}>
      {open && <div className="gestures box" role="group" aria-label="Gestos">
        {REACTIONS.map((r, i) => <Button key={r.id} aria-label={r.name} title={i < 4 ? `${r.name} (${'7890'[i]})` : r.name} onClick={act(() => onEmote(r.id))}>{r.icon}</Button>)}
        <Button className="half" onClick={act(() => onEmote('wave'))}>Saludar</Button><Button className="half" disabled={seated} onClick={act(() => onEmote('dance'))}>Bailar</Button><Button className="half" onClick={act(() => onEmote('laptop'))}>Notebook</Button><Button className="half" onClick={act(() => roll(store))} aria-label="Tirar un dado">Dado</Button>
      </div>}
      <form className="box" onSubmit={say}>
        <button type="button" className="smile" aria-label="Gestos" title="Gestos" aria-expanded={open} onClick={() => { play('click'); setOpen(!open); }}>🙂</button>
        <input id="say" aria-label="Mensaje" value={text} maxLength={MAX.say} onChange={(e) => setText(e.target.value)} placeholder="Escribir mensaje" autoComplete="off" />
      </form>
    </div>
    {u.target && (!u.panel || u.target.type === 'pull') && <div className={`prompt ${u.panel ? 'beside' : ''}`}><Button tone={u.target.type === 'pull' && !u.target.now ? 'plain' : 'main'} onClick={onUse}><kbd>E</kbd><span>{u.target.label}</span></Button>{freeDesk && <Button onClick={() => ui.openDesk(freeDesk)}>Elegir este puesto</Button>}</div>}
    <nav className="hotbar box" aria-label="Menú">
      {MENU.map((m, i) => (
        <button type="button" key={m.id} className={u.panel === m.id ? 'active' : ''} aria-label={m.label} title={`${m.label} (${i + 1})`} onClick={() => toggle(m.id)}>
          <Icon name={m.id} size={30} /><span>{m.label}</span>{m.id === 'chat' && unread > 0 && <em>{unread}</em>}
        </button>
      ))}
    </nav>
    <div className="zoom box" role="group" aria-label="Zoom"><button type="button" aria-label="Acercar" onClick={() => onZoom(1)}>+</button><button type="button" aria-label="Alejar" onClick={() => onZoom(-1)}>-</button></div>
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
    for (const [, name] of came) add(`${name} entró`);
    for (const [, name] of left) add(`${name} se fue`);
    if (came.length) play('done');
  }, [people, me]);
  useEffect(() => { if (n) add(store.rejection!.text); }, [n, store]);
  return <div className={`toasts ${u.panel ? 'beside' : ''}`} aria-live="polite">{shown.map((t) => <div key={t.id} className="toast box">{t.text}</div>)}</div>;
}
