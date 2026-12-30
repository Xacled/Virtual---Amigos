import { type FormEvent, useEffect, useRef, useState } from 'react';
import { DESKS, type Tile, MAX, MAX_PLAYERS, ROOMS, placeName, TAPS, TRACKS, roomOfDesk, tempoOf, youtubeId } from '@la-ofi/core';
import { beat } from '../game/beat';
import { FPS, pace } from '../game/pace';
import { useFrom, usePeople, useRoom, useStore, useUi, useVoice } from './hooks';
import { Creator } from './creator';
import { Button, Face, Tag, Window } from './kit';
import { MyCode } from './life';
import { CINE } from './shops';
import { play } from './sound';
import { type LightMode, SIZES, hearsMusic, ui } from './state';
import { isLocal, share } from './share';

export interface PanelProps { /** Lleva la cámara hasta ahí. */ look: (at: { player: string } | { desk: string } | { spot: { x: number; y: number } }) => void; /** Manda a tu muñeco hasta ahí. */ go: (at: Tile) => void; /** Empieza a acomodar tu casa. */ decorate: () => void }

export function FriendsPanel({ look }: PanelProps) {
  const people = usePeople(), where = (id: string) => { const p = store.players.find((x) => x.id === id); return p ? placeName(p.x, p.y) : ''; }, store = useStore(), room = useRoom(), me = useFrom((s) => s.me);
  return <Window title={room.name}>
    <h3>En la sala <small>{people.length} de {MAX_PLAYERS}</small></h3>
    {people.map((p) => { const desk = room.desks.find((d) => d.owner === p.owner); return (
      <button key={p.id} type="button" className="slot agent-row" onClick={() => { play('click'); look({ player: p.id }); }}>
        <span className="face"><Face look={p.look} /></span><span className="grow"><b>{p.name}</b><small>{where(p.id)}{desk && `. ${desk.title}`}</small></span>{p.id === me && <Tag tone="gold">Tú</Tag>}
      </button>); })}
    <Button className="wide" onClick={() => { play('click'); ui.open('voice'); }}>Opciones de voz</Button>
    <h3>Invitar</h3>
    <div className="slot form">
      <p className="line spread"><span className="dim">Código</span><b className="code">{room.code}</b></p>
      <Button tone="main" onClick={() => share(store)}>Copiar enlace</Button>
      {isLocal() && <p className="dim">Este enlace solo funciona en esta computadora.</p>}
    </div>
  </Window>;
}

export function DesksPanel({ look }: PanelProps) {
  const room = useRoom(), owner = useFrom((s) => s.owner), mine = room.desks.find((d) => d.owner === owner);
  return <Window title="Puestos">
    {mine && <p className="dim">Tu puesto: {mine.title}</p>}
    {ROOMS.map((r) => <div key={r.id} className="group"><h3>{r.name}</h3>
      {DESKS.filter((d) => roomOfDesk(d.id).id === r.id).map((d, i) => { const c = room.desks.find((x) => x.desk === d.id); return (
        <button key={d.id} type="button" className="slot line" onClick={() => { play('click'); look({ desk: d.id }); ui.openDesk(d.id); }}>
          <span className="grow"><b>{c?.title ?? `Escritorio ${i + 1}`}</b>{c && <small>{c.name}</small>}</span><Tag tone={!c ? 'good' : c.owner === owner ? 'gold' : 'calm'}>{!c ? 'Libre' : c.owner === owner ? 'Tuyo' : 'Ocupado'}</Tag>
        </button>); })}
    </div>)}
  </Window>;
}

export function DeskPanel() {
  const { desk } = useUi(), store = useStore(), room = useRoom(), owner = useFrom((s) => s.owner);
  const claim = room.desks.find((d) => d.desk === desk), mine = room.desks.find((d) => d.owner === owner), own = !!claim && claim.owner === owner;
  const [title, setTitle] = useState(own ? claim.title : mine?.title ?? '');
  if (!desk) return null;
  const save = (e: FormEvent) => { e.preventDefault(); store.act({ type: 'desk.claim', desk, title }); play('done'); if (!own) ui.close(); };
  return <Window title={claim ? claim.title : 'Escritorio libre'}>
    <p className="dim">{roomOfDesk(desk).name}</p>
    {claim && !own ? <p>Puesto de {claim.name}</p> : <form className="slot form" onSubmit={save}>
      <label htmlFor="d-title">Nombre de tu puesto</label>
      <input id="d-title" value={title} maxLength={MAX.title} onChange={(e) => setTitle(e.target.value)} placeholder="Por ejemplo, Diseño" autoComplete="off" />
      <Button tone="main" type="submit">{own ? 'Guardar nombre' : mine ? 'Mudarme aquí' : 'Elegir este puesto'}</Button>
      {own && <Button onClick={() => { store.act({ type: 'desk.leave' }); ui.close(); }}>Dejar el puesto</Button>}
      {mine && !own && <p className="dim">Vas a dejar libre tu puesto actual.</p>}
    </form>}
    <Button onClick={() => { play('click'); ui.open('desks'); }}>Ver todos los puestos</Button>
  </Window>;
}

export function MusicPanel() {
  const room = useRoom(), store = useStore(), u = useUi(), { track, video } = room.lounge;
  return <Window title={u.place.room === 'disco' ? 'Discoteca Bit' : 'Música y videos'} shop={hearsMusic(u.place) ? { night: true } : undefined}>
    {hearsMusic(u.place) && <NowPlaying />}
    {video && <Button className="wide" onClick={() => store.act({ type: 'music.next', ...video })}>Siguiente video</Button>}
    {video && u.music && hearsMusic(u.place) && <TapBeat key={video.id} id={video.id} />}
    {(track || video) && !u.music && <p className="note">La música está apagada en Ajustes.</p>}
    {!hearsMusic(u.place) && <p className="note">Se escucha adentro de la discoteca y del Salón de Fiestas.</p>}
    <h3>Videos de YouTube</h3>
    {room.playlist.map((x) => { const on = video?.id === x.id; return (
      <div key={x.id} className={`slot track song ${on ? 'on' : ''}`}>
        <button type="button" className="grow" aria-pressed={on} onClick={() => { play('click'); if (!on) ui.set({ music: true }); store.act(on ? { type: 'music.set', track: null } : { type: 'music.video', id: x.id }); }}><Eq /><span className="grow"><b>{x.title}</b><small>{x.broken ? 'No disponible' : on ? 'Sonando' : 'Poner'}</small></span></button>
        <button type="button" className="close" aria-label={`Quitar ${x.title}`} onClick={() => { play('click'); store.act({ type: 'playlist.remove', id: x.id }); }}>X</button>
      </div>); })}
    <AddVideo />
    <h3>Temas de 8 bits</h3>
    {TRACKS.map((t) => <button key={t.id} type="button" className={`slot track ${track === t.id ? 'on' : ''}`} aria-pressed={track === t.id} onClick={() => { play('click'); if (track !== t.id) ui.set({ music: true }); store.act({ type: 'music.set', track: track === t.id ? null : t.id }); }}><Eq /><b className="grow">{t.name}</b><small>{track === t.id ? 'Sonando' : 'Poner'}</small></button>)}
  </Window>;
}

/** Para que las luces y el baile sigan un video: YouTube no deja escuchar su sonido, así que el compás lo marca una persona y queda para todos. */
function TapBeat({ id }: { id: string }) {
  const store = useStore(), song = useRoom().playlist.find((x) => x.id === id), [n, setN] = useState(0), taps = useRef<number[]>([]);
  if (!song) return null;
  const tap = () => {
    const t = beat.videoTime(); if (t === null) return;
    const last = taps.current.at(-1); if (last !== undefined && (t - last > 2.5 || t <= last)) taps.current = [];
    taps.current = [...taps.current, t].slice(-32); setN(taps.current.length);
    const found = tempoOf(taps.current, song.beat); if (found) store.act({ type: 'music.beat', id, ...found });
  };
  return <div className="slot tap"><p>{song.beat ? 'Las luces siguen esta canción.' : 'Marca el ritmo para que las luces y el baile sigan esta canción.'}</p>
    <button type="button" className={`btn wide ${song.beat ? 'plain' : 'main'}`} onPointerDown={tap} onKeyDown={(e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) tap(); }}>{n === 0 ? (song.beat ? 'Corregir el ritmo' : 'Toca aquí al compás') : n < TAPS ? `Sigue: ${n} de ${TAPS}` : 'Listo. Si sigues, queda más exacto'}</button></div>;
}

/** En la pista: lo que suena, con sus barras. */
function NowPlaying() {
  const { lounge: { track, video }, playlist } = useRoom(), on = useUi().music && !!(track || video);
  return <div className={`playing ${on ? 'on' : ''}`}><div className="bars" aria-hidden>{[0, 5, 2, 7, 3, 1, 6, 2, 8, 4, 1, 5].map((d, i) => <i key={i} style={{ height: `${on ? 20 + d * 9 : 8}%`, animationDelay: `-${d / 10}s` }} />)}</div>
    <h4>{playlist.find((x) => x.id === video?.id)?.title ?? TRACKS.find((t) => t.id === track)?.name ?? 'Sin música'}</h4><p className="dim">{on ? 'Suena para todos los que están en la pista' : 'Elige algo para que empiece la fiesta'}</p></div>;
}

/** Las barritas que se mueven en lo que está sonando. */
const Eq = () => <span className="eq" aria-hidden><i /><i /><i /></span>;
function AddVideo({ to = 'playlist.add' }: { to?: 'playlist.add' | 'film.add' }) {
  const store = useStore(), [url, setUrl] = useState(''), [bad, setBad] = useState(false);
  const add = (e: FormEvent) => { e.preventDefault(); if (!youtubeId(url)) { setBad(true); return; } store.act({ type: to, url }); setUrl(''); play('open'); };
  return <form className="slot form" onSubmit={add}>
    <label htmlFor="yt">Agregar un video</label>
    <input id="yt" value={url} maxLength={500} onChange={(e) => { setUrl(e.target.value); setBad(false); }} placeholder="Enlace de YouTube" autoComplete="off" inputMode="url" aria-invalid={bad} aria-describedby={bad ? 'yt-bad' : undefined} />
    {bad && <p id="yt-bad" className="reason">Ese enlace no es de un video.</p>}
    <Button tone="main" type="submit" disabled={!url.trim()}>Agregar</Button>
  </form>;
}
export function CinePanel() {
  const room = useRoom(), store = useStore(), u = useUi(), { cinema } = room;
  return <Window title="Cine Pixel" shop={CINE}>
    {!u.music && <p className="note">La música y los videos están apagados en Ajustes.</p>}
    {cinema && <Button tone="bad" className="wide" onClick={() => store.act({ type: 'cinema.stop' })}>Detener la película</Button>}
    <h3>Películas</h3>
    {!room.films.length && <p className="empty">La lista está vacía.</p>}
    {room.films.map((x) => { const on = cinema?.id === x.id; return (
      <div key={x.id} className={`slot track song ${on ? 'on' : ''}`}>
        <button type="button" className="grow" aria-pressed={on} onClick={() => { play('click'); if (!on) ui.set({ music: true }); store.act(on ? { type: 'cinema.stop' } : { type: 'cinema.play', id: x.id }); }}><Eq /><span className="grow"><b>{x.title}</b><small>{x.broken ? 'No disponible' : on ? 'En pantalla' : 'Proyectar'}</small></span></button>
        <button type="button" className="close" aria-label={`Quitar ${x.title}`} onClick={() => { play('click'); store.act({ type: 'film.remove', id: x.id }); }}>X</button>
      </div>); })}
    <AddVideo to="film.add" />
  </Window>;
}

export function ChatPanel() {
  const chat = useFrom((s) => s.chat), store = useStore(), [text, setText] = useState(''), end = useRef<HTMLDivElement>(null), last = chat.at(-1)?.id ?? 0, first = useRef(true);
  // Si subiste a leer lo de antes, un mensaje nuevo no te lleva abajo.
  useEffect(() => { const box = end.current?.parentElement; if (box && (first.current || box.scrollHeight - box.scrollTop - box.clientHeight < 140)) box.scrollTop = box.scrollHeight; first.current = false; }, [last]);
  const say = (e: FormEvent) => { e.preventDefault(); if (text.trim()) store.act({ type: 'player.say', text }); setText(''); };
  return <Window title="Chat" footer={<form className="line grow" onSubmit={say}><input className="grow" value={text} maxLength={MAX.say} onChange={(e) => setText(e.target.value)} placeholder="Escribir mensaje" aria-label="Mensaje" autoComplete="off" autoFocus /><Button tone="main" type="submit" disabled={!text.trim()}>Enviar</Button></form>}>
    {chat.length === 0 && <p className="empty">Aquí queda lo que se hable desde que entraste.</p>}
    <ol className="lines" aria-live="polite">{chat.map((c) => <li key={c.id}><b>{c.name}</b> <time>{new Date(c.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</time><p>{c.text}</p></li>)}</ol>
    <div ref={end} />
  </Window>;
}

export function VoicePanel() {
  const { voice, status, muted, deaf, error, talking, silenced } = useVoice(), people = usePeople(), me = useFrom((s) => s.me), inside = people.filter((p) => p.voice);
  return <Window title="Voz">
    {status !== 'on' ? <>
      <p>Se escucha a los que están cerca.</p>
      <Button tone="main" className="wide" disabled={status === 'asking'} onClick={() => void voice.join()}>{status === 'asking' ? 'Esperando el permiso...' : 'Entrar a la voz'}</Button>
      <p className="dim">Quienes hablen contigo podrían ver tu dirección de internet (IP). Úsala solo con gente de confianza.</p>
    </> : <>
      {error && <p className="note">{error}</p>}
      <div className="slot form">{deaf ? <Button tone="main" onClick={() => { voice.leave(); void voice.join(); }}>Probar el micrófono otra vez</Button> : <Button tone={muted ? 'main' : 'plain'} onClick={() => voice.mute(!muted)}>{muted ? 'Encender el micrófono' : 'Apagar el micrófono'}</Button>}<Button tone="bad" onClick={() => voice.leave()}>Salir de la voz</Button></div>
    </>}
    <h3>En la voz ({inside.length})</h3>
    {!inside.length && <p className="empty">No hay nadie.</p>}
    {inside.map((p) => <div key={p.id} className="slot agent-row">
      <span className="face"><Face look={p.look} /></span>
      <span className="grow"><b>{p.name}</b><small>{talking.has(p.id) ? 'Hablando' : p.voice === 'muted' ? 'Micrófono apagado' : 'En silencio'}</small></span>
      {p.id === me ? <Tag tone="gold">Tú</Tag> : status === 'on' && <Button aria-pressed={silenced.has(p.id)} onClick={() => voice.silence(p.id)}>{silenced.has(p.id) ? 'Callado' : 'Callar'}</Button>}
    </div>)}
    {status === 'on' && inside.length < 2 && <p className="dim">Tus amigos también tienen que entrar a la voz.</p>}
  </Window>;
}

export const AvatarPanel = () => <div className="title over skin"><Creator title="Tu personaje" action="Guardar" onClose={() => ui.close()} onDone={() => { ui.close(); play('start'); }} /></div>;

const Toggle = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={on} className="slot toggle" onClick={() => { play('click'); set(!on); }}><span className="grow">{label}</span><i className={on ? 'on' : ''}>{on ? 'Sí' : 'No'}</i></button>
);
/** A cuánto va de verdad ahora. */
function Pace() { const [n, set] = useState(pace.now); useEffect(() => { const t = setInterval(() => set(pace.now), 1000); return () => clearInterval(t); }, []); return n ? <small>Ahora va a {n}. Con 30 se ve menos suave, pero gasta menos batería.</small> : null; }
export function SettingsPanel() {
  const room = useRoom(), store = useStore(), u = useUi(), [name, setName] = useState(room.name), step = SIZES.indexOf(u.size);
  const resize = (n: number) => { play('click'); ui.set({ size: SIZES[step + n] }); };
  return <Window title="Ajustes">
    <h3>Tamaño de la interfaz</h3>
    <div className="slot line sizes" role="group" aria-label="Tamaño de la interfaz"><Button aria-label="Más pequeña" disabled={step === 0} onClick={() => resize(-1)}>-</Button><output className="grow">{Math.round(u.size * 100)} %</output><Button aria-label="Más grande" disabled={step === SIZES.length - 1} onClick={() => resize(1)}>+</Button></div>
    <h3>Gráficos</h3>
    <fieldset className="slot"><legend>Cuadros por segundo</legend>{FPS.map((n) => <Button key={n} aria-pressed={u.fps === n} onClick={() => { play('click'); ui.set({ fps: n }); }}>{n}</Button>)}<Pace /></fieldset>
    <Toggle label="Sombras y reflejos" on={u.fx} set={(fx) => ui.set({ fx })} />
    <fieldset className="slot"><legend>Iluminación</legend>{([['cycle', 'Según la hora'], ['day', 'Día'], ['night', 'Noche']] as [LightMode, string][]).map(([k, t]) => <Button key={k} aria-pressed={u.light === k} onClick={() => ui.set({ light: k })}>{t}</Button>)}</fieldset>
    <h3>Sala</h3>
    <form className="slot form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) store.act({ type: 'room.rename', name }); }}>
      <label htmlFor="c-name">Nombre de la sala</label>
      <div className="line"><input id="c-name" className="grow" value={name} maxLength={MAX.room} onChange={(e) => setName(e.target.value)} /><Button type="submit" disabled={!name.trim() || name.trim() === room.name}>Guardar</Button></div>
    </form>
    <h3>Sonido</h3>
    <Toggle label="Música y videos" on={u.music} set={(music) => ui.set({ music })} />
    <Toggle label="Sonidos" on={u.sound} set={(sound) => ui.set({ sound })} />
    <MyCode />
    <h3>Teclas</h3>
    <dl className="keys">{[['WASD', 'Caminar'], ['Shift', 'Correr'], ['Clic', 'Ir hasta ahí'], ['Clic en alguien', 'Saludar o bailar'], ['E', 'Usar o sentarse'], ['Enter', 'Escribir'], ['B', 'Bailes'], ['F', 'Saludar'], ['L', 'Laptop'], ['M', 'Micrófono'], ['C', 'Decorar tu casa'], ['R', 'Girar un mueble'], ['+ -', 'Zoom'], ['1 a 4', 'Menú'], ['Esc', 'Cerrar']].map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}</dl>
    <Button className="wide" onClick={() => { ui.set({ started: false, panel: null, target: null }); store.close(); }}>Salir de la sala</Button>
  </Window>;
}
