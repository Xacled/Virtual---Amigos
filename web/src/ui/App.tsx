import { useEffect, useRef, useState } from 'react';
import { DESKS, DROPS, type Emote, REACTIONS, THINGS, floorAt, freebie, roomAt } from '@la-ofi/core';
import type { RoomStore } from '../net/store';
import type { VoiceChat } from '../net/voice';
import type { OfficeScene } from '../game/OfficeScene';
import { settle } from '../carga';
import { createGame } from '../game/createGame';
import { setTextSize } from '../game/art/overlays';
import { StoreContext, VoiceContext, useFrom, usePeople, useStore, useUi, useVoice } from './hooks';
import { CityMap, Hud, menuOf, press, roll, toggleMic } from './hud';
import { Button } from './kit';
import { Entry } from './entry';
import { TaskPanel } from './oficina';
import { HomePanel } from './home';
import { BuildPanel } from './build';
import { BagPanel, OrderCard } from './life';
import { DancesPanel } from './dances';
import { DeliveryPanel, FishPanel, JobsPanel, ShopPanel, StallPanel } from './shops';
import { YoutubeTV } from './YoutubeTV';
import { AvatarPanel, ChatPanel, CinePanel, DeskPanel, DesksPanel, FriendsPanel, MusicPanel, type PanelProps, SettingsPanel, VoicePanel } from './panels';
import { play } from './sound';
import { type Target, hearsMusic, ui } from './state';
import { toggleWheel } from './wheel';
import { FriendPanel } from './friend';

const PANELS = { friends: FriendsPanel, desks: DesksPanel, desk: DeskPanel, music: MusicPanel, chat: ChatPanel, voice: VoicePanel, cine: CinePanel, settings: SettingsPanel, bag: BagPanel, dances: DancesPanel, delivery: DeliveryPanel, fish: FishPanel, jobs: JobsPanel, shop: ShopPanel, stall: StallPanel, home: HomePanel, friend: FriendPanel, task: TaskPanel };
/** Quien atiende un puesto muestra lo que vende. */
const SELLERS: Record<string, string> = { 'npc-helado': 'helado', 'npc-kiosco': 'kiosco', 'npc-barra': 'playa', 'npc-mozo': 'resto', 'npc-tragos': 'disco', ...Object.fromEntries(['mercado', 'ramen', 'regalos', 'burger', 'paletas'].map((id) => [`npc-${id}`, id])) };

/** Lo que pasa al usar algo que no es sentarse; de eso se ocupa el mapa. */
function onUse(store: RoomStore, t: Target) {
  if (t.type === 'desk') { play('open'); ui.openDesk(t.desk); return; }
  if (t.type === 'work') { if (ui.state.panel !== 'task') { play('open'); ui.open('task'); } return; }
  if (t.type === 'player') { const p = store.people.find((x) => x.id === t.id); if (p) { store.act({ type: t.dance ? 'player.invite' : 'player.five', id: p.id }); play(t.dance ? 'click' : 'done'); } return; }
  if (t.type === 'pull') { store.act({ type: 'work.pull' }); play('click'); return; }
  if (t.type === 'drop') { store.act({ type: 'work.deliver' }); return; }
  if (t.type !== 'thing') return;
  const thing = t.own ?? THINGS[t.index];
  if (thing.kind === 'fish') { store.act({ type: 'work.cast' }); play('open'); return; }
  if (thing.home) { play('open'); ui.openHome(thing.home); return; }
  if (thing.stall === 'chori') { play('open'); ui.open('delivery'); return; }
  if (thing.stall) { play('open'); ui.openStall(thing.stall); return; }
  if (thing.kind === 'shop' || thing.kind === 'atm') { play('open'); ui.open(thing.kind === 'shop' ? 'shop' : 'bag'); return; }
  if (thing.kind === 'fireworks') { store.act({ type: 'player.fireworks' }); return; }
  if (thing.kind === 'score') store.act({ type: 'player.score' });
  if (thing.kind === 'film') ui.open('cine');
  if (['coffee', 'water', 'snack', 'bar'].includes(thing.kind)) store.act({ type: 'player.emote', emote: 'sip', item: freebie(thing.kind, thing.label) });
  if (thing.kind === 'music') ui.open('music');
  play('done');
}

const AWAY_MS = 5 * 60_000;
export function App({ store, voice }: { store: RoomStore; voice: VoiceChat }) { return <StoreContext.Provider value={store}><VoiceContext.Provider value={voice}><Game /></VoiceContext.Provider></StoreContext.Provider>; }

function Game() {
  const store = useStore(), { voice } = useVoice(), host = useRef<HTMLDivElement>(null), scene = useRef<OfficeScene | null>(null), u = useUi();
  const me = useFrom((s) => s.me), connection = useFrom((s) => s.connection), lounge = useFrom((s) => s.state?.lounge), cinema = useFrom((s) => s.state?.cinema), name = useFrom((s) => s.state?.name);

  useEffect(() => {
    const g = createGame(host.current!, {
      store,
      view: () => ({ started: ui.state.started, floor: ui.state.floor, light: ui.state.light, fx: ui.state.fx, map: ui.state.started && ui.state.panel === 'map', inset: window.innerWidth > 760 && ui.state.panel && ui.state.panel !== 'map' ? Math.min(ui.state.panel === 'shop' ? 612 : 376, window.innerWidth / ui.state.size - 180) * ui.state.size : 0, insetLeft: 0, insetTop: window.innerWidth <= 760 && ui.state.panel !== 'map' ? 60 : 0 }),
      voice: (id) => { const p = store.players.find((x) => x.id === id); return p ? voice.markOf(p) : ''; },
      channel: () => (!ui.state.music ? null : ui.state.place.room === 'cine' ? (store.state?.cinema ? 'cine' : null) : store.state?.lounge.video ? 'lounge' : null),
      onPlace: (floor, room, name) => ui.set({ place: { floor, room, name } }),
      onGoal: ([a, b]) => { if (ui.state.place.floor === 3) { play('goal'); store.notice(`¡Gooool! ${a} a ${b}`); } },
      onBoom: () => play('boom'),
      onTalk: (id) => { if (id === 'npc-cine') ui.open('cine'); else if (id === 'npc-dj') ui.open('music'); else if (id === 'npc-chori') ui.open('delivery'); else if (id === 'npc-pesca') ui.open('fish'); else if (id === 'npc-muni') ui.open('desks'); else if (id === 'npc-terminal') ui.open('map'); else if (SELLERS[id]) ui.openStall(SELLERS[id]); },
      onFloor: (floor) => { if (ui.state.floor !== floor) ui.set({ floor }); },
      onTarget: (target) => ui.set({ target }),
      onUse: (t) => onUse(store, t),
      onSit: () => play('click'),
      onLift: (home) => play(home ? 'open' : 'lift'),
      onEmpty: () => ui.close(),
      onBuild: (building) => ui.set({ building, held: null, wheel: false, tab: store.myHome?.items?.every((i) => !i.at) ? 'chest' : 'buy', panel: building && window.innerWidth > 760 ? 'build' : null }),
      onHeld: (held) => ui.set({ held }),
    }, () => ui.state.fps);
    scene.current = g.scene; void settle(g.scene, store);
    if (import.meta.env.DEV) Object.assign(window, { __store: store, __voice: voice, __scene: g.scene, __ui: ui });
    store.onDuo = (at) => { ui.close(); play('start'); g.scene.duo(at); };
    return () => { store.onDuo = null; g.destroy(); };
  }, [store, voice]);

  // Ausente a los minutos de no tocar nada, salvo mirando el cine o con el micrófono abierto. Cualquier toque lo trae de vuelta.
  useEffect(() => {
    let last = Date.now(); const back = () => { last = Date.now(); store.setAway(false); }, events = ['pointerdown', 'keydown', 'wheel'];
    for (const e of events) addEventListener(e, back, true);
    const t = setInterval(() => { const p = store.players.find((x) => x.id === store.me); if (p && Date.now() - last > AWAY_MS && p.voice !== 'open' && roomAt(p.x, p.y)?.id !== 'cine') store.setAway(true); }, 5000);
    return () => { for (const e of events) removeEventListener(e, back, true); clearInterval(t); };
  }, [store]);

  // Entraste: arranca el juego. Tras un corte sigue como estaba.
  useEffect(() => {
    if (!me || ui.state.started) return;
    const p = store.players.find((x) => x.id === me); ui.set({ started: true, floor: p ? floorAt(p.x).id : 3, panel: null, ...(p && { avatar: { name: p.name, look: p.look } }) }); play('start');
  }, [me, store]);
  useEffect(() => { if (me && name && store.code) ui.set({ rooms: [{ code: store.code, name }, ...ui.state.rooms.filter((r) => r.code !== store.code)].slice(0, 4) }); }, [me, name, store]);
  useEffect(() => { if (connection === 'missing' || connection === 'full' || connection === 'moved' || connection === 'out') ui.set({ started: false, panel: null }); }, [connection]);
  useEffect(() => { document.title = name ? `${name} · LA OFI` : 'LA OFI'; }, [name]);

  const inside = hearsMusic(u.place);
  // Al salir, el panel de la música se cierra solo.
  useEffect(() => { if (!inside && ui.state.panel === 'music') ui.close(); }, [inside]);
  const film = u.place.room === 'cine' ? cinema : lounge?.video;

  useEffect(() => { document.documentElement.style.setProperty('--ui', `${u.size}`); setTextSize(u.size); scene.current?.relabel(); }, [u.size]);

  const emote = (e: Emote) => scene.current?.emote(e);
  const go: PanelProps['go'] = (at) => { play('click'); ui.close(); scene.current?.walkTo(at); };
  const enter: PanelProps['enter'] = (home, owner) => { play('click'); ui.close(); scene.current?.enterHome(home, owner); };
  const look: PanelProps['look'] = (at) => {
    if ('desk' in at) { const d = DESKS.find((x) => x.id === at.desk)!; scene.current?.goTo(d.x + 1.5, d.y + 0.5); return; }
    if ('spot' in at) { scene.current?.goTo(at.spot.x + 0.5, at.spot.y + 0.5); return; }
    const p = store.players.find((x) => x.id === at.player); if (p) { store.peek = p.home ?? null; scene.current?.goTo(p.x, p.y); }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement, key = e.key.toLowerCase();
      if (!ui.state.started) return;
      if (e.key === 'Escape') { el.blur(); const d = scene.current?.decor; if (d?.building) { if (d.held) d.drop(); else if (ui.state.panel) ui.close(); else d.stop(); return; } ui.close(); scene.current?.unpick(); return; }
      // Con el mapa abierto, caminar lo cierra.
      if (ui.state.panel === 'map' && /^([wasd]|arrow.+)$/.test(key)) ui.close();
      // Sin nada escrito, las flechas salen del chat y ya caminan.
      if (el.id === 'say' && !(el as HTMLInputElement).value && /^arrow/.test(key)) { el.blur(); return; }
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (ui.state.building) { if (key === '+' || key === '=') scene.current?.zoomBy(1); else if (key === '-') scene.current?.zoomBy(-1); else if (key === 'c' && !e.repeat) scene.current?.decor.stop(); else if (!(key === 'enter' && el.tagName === 'BUTTON') && scene.current?.decor.key(key)) e.preventDefault(); return; }
      if (key === 'c') { if (!e.repeat) scene.current?.decor.start(); return; }
      // Con la rueda abierta, los números eligen baile y la B de nuevo es al azar.
      if (ui.state.wheel) {
        const pick = key === 'b' ? 'mix' : ui.state.dances[+e.key - 1];
        if (pick) { e.preventDefault(); if (!e.repeat) { ui.set({ wheel: false }); play('click'); emote(pick); } return; }
        if (/^([wasd]|arrow.+)$/.test(key)) ui.set({ wheel: false });
      }
      if (key === '+' || key === '=') scene.current?.zoomBy(1);
      else if (key === '-') scene.current?.zoomBy(-1);
      // Sin esto, la letra terminaría escrita en el cuadro que se abre.
      else if (key === 'e') { e.preventDefault(); if (e.repeat) return; if (store.invite) store.answer(true); else scene.current?.use(); }
      else if (key === 'b') { if (!e.repeat) toggleWheel(store.people.find((p) => p.id === store.me)?.seated ?? false, (t) => store.notice(t)); }
      else if (key === 'f') { if (!e.repeat) emote('wave'); }
      else if (key === 'l') { if (!e.repeat) emote('laptop'); }
      else if (key === 'g') { if (!e.repeat) roll(store); }
      else if (key === 'm') { if (!e.repeat) toggleMic(voice); }
      else if (/^[7890]$/.test(e.key)) { if (!e.repeat) emote(REACTIONS['7890'.indexOf(e.key)].id); }
      else if (e.key === 'Enter' && el.tagName !== 'BUTTON') { e.preventDefault(); document.getElementById('say')?.focus(); }
      else if (key === 'i') { play('open'); ui.open(ui.state.panel === 'bag' ? null : 'bag'); }
      else if (/^[1-6]$/.test(e.key) && ui.state.panel !== 'task') { const p = menuOf(ui.state.place.room, !!store.myHome).find((m) => m.key === e.key)?.id; e.preventDefault(); if (p) press(p, store); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store, voice]);

  const gain = useFrom((s) => s.gain), job = useFrom((s) => s.players.find((p) => p.id === s.me)?.job ?? null);
  useEffect(() => { if (gain) { play('coin'); scene.current?.gain(gain.coins); } }, [gain]);
  const invite = useFrom((s) => s.invite); useEffect(() => { if (invite) play('done'); }, [invite]);
  useEffect(() => { if (job === 'bite') play('bite'); }, [job]);
  const lookOrder = () => { const o = store.order; if (o) { ui.close(); look({ spot: DROPS[o.to] }); } };

  const PanelView = u.panel && u.panel !== 'map' && u.panel !== 'avatar' && u.panel !== 'build' ? PANELS[u.panel] : null;
  return <>
    <div ref={host} className="world" role="application" aria-label="Mapa de la oficina" />
    {u.started && lounge ? <>
      <div className="hud skin">
      <Hud scene={scene} onEmote={emote} onUse={() => scene.current?.use()} />
      {u.panel === 'map' ? <CityMap scene={scene} go={go} /> : !u.building && <OrderCard onLook={lookOrder} />}
      {PanelView && <PanelView key={`${u.panel}-${u.desk}-${u.stall}-${u.home}`} look={look} go={go} enter={enter} decorate={() => scene.current?.decor.start()} emote={emote} />}
      {u.building && u.panel === 'build' && <BuildPanel scene={scene} />}
      {u.panel !== 'map' && u.place.room === 'cine' && !(cinema && u.music) && <section className="tv box" aria-label="Cine">
        <div className="bar-row"><b>{cinema ? 'Película en curso' : 'Cine Pixel'}</b><Button tone="main" onClick={() => (cinema ? ui.set({ music: true }) : ui.open('cine'))}>{cinema ? 'Ver' : 'Elegir película'}</Button></div>
      </section>}
      {connection === 'offline' && <div className="offline box" role="alert">Sin conexión. Reconectando...</div>}
      </div>
      {u.panel === 'avatar' && <AvatarPanel />}
      {film && u.music && <YoutubeTV channel={film === cinema ? 'cine' : 'lounge'} video={film} />}
    </> : <Entry />}
    <Toasts />
  </>;
}

/** Avisos breves: quién entra, quién se va y lo que no se pudo hacer. */
function Toasts() {
  const store = useStore(), people = usePeople(), me = useFrom((s) => s.me), n = useFrom((s) => s.rejection?.n);
  const [shown, setShown] = useState<{ id: number; text: string }[]>([]), next = useRef(0), before = useRef<Map<string, string> | null>(null);
  const add = (text: string) => { const id = ++next.current; setShown((x) => [...x.filter((t) => t.text !== text), { id, text }].slice(-3)); setTimeout(() => setShown((x) => x.filter((t) => t.id !== id)), 5000); };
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
  return <div className="hud skin"><div className="toasts" aria-live="polite">{shown.map((t) => <div key={t.id} className="toast box">{t.text}</div>)}</div></div>;
}
