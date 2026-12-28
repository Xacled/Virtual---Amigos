import { type FormEvent, useEffect, useRef, useState } from 'react';
import { DESKS, FLOORS, MAX, MAX_PLAYERS, ROOMS, TRACKS, roomOfDesk, youtubeId } from '@la-ofi/core';
import { useFrom, usePeople, useRoom, useStore, useUi, useVoice } from './hooks';
import { Creator } from './entry';
import { Button, Face, Tag, Window } from './kit';
import { play } from './sound';
import { type LightMode, ui } from './state';
import { inviteLink, isLocal, share } from './share';

export interface PanelProps { /** Lleva la cámara hasta ahí. */ look: (at: { player: string } | { desk: string }) => void }

export function FriendsPanel({ look }: PanelProps) {
  const people = usePeople(), store = useStore(), room = useRoom(), me = useFrom((s) => s.me);
  return <Window title="Amigos" icon="friends">
    <h3>Invitar</h3>
    <div className="slot form">
      <p>Pasales este link, o el código <b className="code">{room.code}</b></p>
      <input readOnly value={inviteLink(room.code)} aria-label="Link de la sala" onFocus={(e) => e.target.select()} />
      <Button tone="main" onClick={() => share(store)}>Copiar link</Button>
      {isLocal() && <p className="dim">Por ahora este link solo abre en esta computadora. Para que entren desde su casa, primero hay que publicar el juego.</p>}
    </div>
    <h3>En la sala ({people.length} de {MAX_PLAYERS})</h3>
    {people.map((p) => { const desk = room.desks.find((d) => d.owner === p.owner); return (
      <button key={p.id} type="button" className="slot agent-row" onClick={() => { play('click'); look({ player: p.id }); }}>
        <span className="face"><Face look={p.look} /></span><span className="grow"><b>{p.name}</b><small>{desk?.title ?? 'Sin puesto'}</small></span><Tag tone={p.id === me ? 'gold' : 'move'}>{p.id === me ? 'Vos' : FLOORS[p.floor - 1].name}</Tag>
      </button>); })}
  </Window>;
}

export function DesksPanel({ look }: PanelProps) {
  const room = useRoom(), owner = useFrom((s) => s.owner), mine = room.desks.find((d) => d.owner === owner);
  return <Window title="Puestos" icon="desks">
    <p className="dim">{mine ? `Tu puesto es «${mine.title}».` : 'Elegí un escritorio libre y ponele nombre a tu puesto.'}</p>
    {ROOMS.map((r) => <div key={r.id} className="group"><h3>{r.name}</h3>
      {DESKS.filter((d) => roomOfDesk(d.id).id === r.id).map((d, i) => { const c = room.desks.find((x) => x.desk === d.id); return (
        <button key={d.id} type="button" className="slot line" onClick={() => { play('click'); look({ desk: d.id }); ui.openDesk(d.id); }}>
          <span className="grow"><b>{c?.title ?? `Escritorio ${i + 1}`}</b>{c && <><br /><small>{c.name}</small></>}</span><Tag tone={!c ? 'good' : c.owner === owner ? 'gold' : 'calm'}>{!c ? 'Libre' : c.owner === owner ? 'Tuyo' : 'Ocupado'}</Tag>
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
  return <Window title={claim ? claim.title : 'Escritorio libre'} icon="desks">
    <p className="slot">{roomOfDesk(desk).name}: {roomOfDesk(desk).motto.toLowerCase()}</p>
    {claim && !own ? <p>Este es el puesto de {claim.name}.</p> : <form className="slot form" onSubmit={save}>
      <label htmlFor="d-title">¿Cómo se llama tu puesto?</label>
      <input id="d-title" value={title} maxLength={MAX.title} onChange={(e) => setTitle(e.target.value)} placeholder="Jefa del mate" autoComplete="off" />
      <Button tone="main" type="submit">{own ? 'Guardar nombre' : mine ? 'Mudarme acá' : 'Elegir este puesto'}</Button>
      {own && <Button onClick={() => { store.act({ type: 'desk.leave' }); ui.close(); }}>Dejar el puesto</Button>}
      {mine && !own && <p className="dim">Tenés un solo puesto: al mudarte, «{mine.title}» queda libre.</p>}
    </form>}
    <Button onClick={() => { play('click'); ui.open('desks'); }}>Ver todos los puestos</Button>
  </Window>;
}

export function MusicPanel() {
  const room = useRoom(), store = useStore(), u = useUi(), { track, video } = room.lounge;
  return <Window title="Música y videos" icon="music">
    <p className="dim">Lo que pongas lo ven y escuchan todos. La pantalla está en el Salón de Fiestas, en el piso 2, y en la Discoteca Bit, en la ciudad.</p>
    {video && <Button className="wide" onClick={() => store.act({ type: 'music.next', ...video })}>Pasar al siguiente video</Button>}
    {(track || video) && !u.music && <p className="note">Tenés la música silenciada en Ajustes.</p>}
    <h3>Videos de YouTube</h3>
    <AddVideo />
    {room.playlist.map((x) => { const on = video?.id === x.id; return (
      <div key={x.id} className={`slot track song ${on ? 'on' : ''}`}>
        <button type="button" className="grow" aria-pressed={on} onClick={() => { play('click'); if (!on) ui.set({ music: true }); store.act(on ? { type: 'music.set', track: null } : { type: 'music.video', id: x.id }); }}><Eq /><span className="grow"><b>{x.title}</b><small>{x.broken ? 'YouTube no deja reproducirlo acá' : on ? 'Sonando' : 'Poner'}</small></span></button>
        <button type="button" className="close" aria-label={`Quitar ${x.title}`} onClick={() => { play('click'); store.act({ type: 'playlist.remove', id: x.id }); }}>X</button>
      </div>); })}
    <h3>Temas de 8 bits</h3>
    {TRACKS.map((t) => <button key={t.id} type="button" className={`slot track ${track === t.id ? 'on' : ''}`} aria-pressed={track === t.id} onClick={() => { play('click'); if (track !== t.id) ui.set({ music: true }); store.act({ type: 'music.set', track: track === t.id ? null : t.id }); }}><Eq /><b className="grow">{t.name}</b><small>{track === t.id ? 'Sonando' : 'Poner'}</small></button>)}
  </Window>;
}

/** Suma un video a la lista de la sala, que comparten la música y el cine. */
/** Las barritas que se mueven en lo que está sonando. */
const Eq = () => <span className="eq" aria-hidden><i /><i /><i /></span>;
function AddVideo({ to = 'playlist.add' }: { to?: 'playlist.add' | 'film.add' }) {
  const store = useStore(), [url, setUrl] = useState(''), [bad, setBad] = useState(false);
  const add = (e: FormEvent) => { e.preventDefault(); if (!youtubeId(url)) { setBad(true); return; } store.act({ type: to, url }); setUrl(''); play('open'); };
  return <form className="slot form" onSubmit={add}>
    <label htmlFor="yt">Link de YouTube</label>
    <input id="yt" value={url} maxLength={500} onChange={(e) => { setUrl(e.target.value); setBad(false); }} placeholder="https://youtu.be/..." autoComplete="off" inputMode="url" aria-invalid={bad} aria-describedby={bad ? 'yt-bad' : undefined} />
    {bad && <p id="yt-bad" className="reason">Pegá el link de un video. Los links de listas completas no sirven.</p>}
    <Button tone="main" type="submit" disabled={!url.trim()}>Agregar a la lista</Button>
  </form>;
}
export function CinePanel() {
  const room = useRoom(), store = useStore(), u = useUi(), { cinema } = room;
  return <Window title="Cine Pixel" icon="music">
    <p className="dim">La película la ven y escuchan los que están adentro del cine. Tiene su propia lista, aparte de la música.</p>
    {!u.music && <p className="note">Tenés la música y los videos silenciados en Ajustes.</p>}
    {cinema && <Button tone="bad" className="wide" onClick={() => store.act({ type: 'cinema.stop' })}>Cortar la película</Button>}
    <h3>Elegí la película</h3>
    {!room.films.length && <p className="empty">Todavía no hay películas. Agregá una acá abajo.</p>}
    {room.films.map((x) => { const on = cinema?.id === x.id; return (
      <div key={x.id} className={`slot track song ${on ? 'on' : ''}`}>
        <button type="button" className="grow" aria-pressed={on} onClick={() => { play('click'); if (!on) ui.set({ music: true }); store.act(on ? { type: 'cinema.stop' } : { type: 'cinema.play', id: x.id }); }}><Eq /><span className="grow"><b>{x.title}</b><small>{x.broken ? 'YouTube no deja reproducirlo acá' : on ? 'En pantalla' : 'Proyectar'}</small></span></button>
        <button type="button" className="close" aria-label={`Quitar ${x.title}`} onClick={() => { play('click'); store.act({ type: 'film.remove', id: x.id }); }}>X</button>
      </div>); })}
    <h3>Agregar otra</h3>
    <AddVideo to="film.add" />
  </Window>;
}

export function ChatPanel() {
  const { chat } = useRoom(), store = useStore(), [text, setText] = useState(''), end = useRef<HTMLDivElement>(null), last = chat.at(-1)?.id ?? 0;
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); if (last !== ui.state.read) ui.set({ read: last }); }, [last]);
  const say = (e: FormEvent) => { e.preventDefault(); if (text.trim()) store.act({ type: 'player.say', text }); setText(''); };
  return <Window title="Chat" icon="chat" footer={<form className="line grow" onSubmit={say}><input className="grow" value={text} maxLength={MAX.say} onChange={(e) => setText(e.target.value)} placeholder="Escribile a la sala" aria-label="Mensaje" autoComplete="off" autoFocus /><Button tone="main" type="submit" disabled={!text.trim()}>Enviar</Button></form>}>
    {chat.length === 0 && <p className="empty">Nadie habló todavía.</p>}
    <ol className="lines" aria-live="polite">{chat.map((c) => <li key={c.id}><b>{c.name}</b> <time>{new Date(c.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</time><p>{c.text}</p></li>)}</ol>
    <div ref={end} />
  </Window>;
}

export function VoicePanel() {
  const { voice, status, muted, deaf, error, talking, failed, silenced } = useVoice(), people = usePeople(), me = useFrom((s) => s.me), inside = people.filter((p) => p.voice);
  return <Window title="Voz" icon="voice">
    {status !== 'on' ? <>
      <p>Hablá con los que tengas cerca. Cuanto más te alejás, más bajito se escuchan; en Reuniones y en el cine, solo se oyen los que están adentro.</p>
      <Button tone="main" className="wide" disabled={status === 'asking'} onClick={() => void voice.join()}>{status === 'asking' ? 'Esperando el permiso...' : 'Entrar a la voz'}</Button>
      <p className="dim">El navegador te va a pedir permiso para usar el micrófono. La voz va directo de una casa a la otra, así que quienes hablen con vos podrían averiguar tu dirección de internet (IP). Usala solo con gente de confianza.</p>
    </> : <>
      {error && <p className="note">{error}</p>}
      <div className="slot form">{deaf ? <Button tone="main" onClick={() => { voice.leave(); void voice.join(); }}>Probar el micrófono otra vez</Button> : <Button tone={muted ? 'main' : 'plain'} onClick={() => voice.mute(!muted)}>{muted ? 'Prender el micrófono' : 'Apagar el micrófono'}</Button>}<Button tone="bad" onClick={() => voice.leave()}>Salir de la voz</Button></div>
    </>}
    <h3>En la voz ({inside.length})</h3>
    {!inside.length && <p className="empty">Todavía no entró nadie.</p>}
    {inside.map((p) => <div key={p.id} className="slot agent-row">
      <span className="face"><Face look={p.look} /></span>
      <span className="grow"><b>{p.name}</b><small>{failed.has(p.id) ? 'No se pudo conectar' : talking.has(p.id) ? 'Hablando' : p.voice === 'muted' ? 'Micrófono apagado' : 'En silencio'}</small></span>
      {p.id === me ? <Tag tone="gold">Vos</Tag> : status === 'on' && <Button aria-pressed={silenced.has(p.id)} onClick={() => voice.silence(p.id)}>{silenced.has(p.id) ? 'Callado' : 'Callar'}</Button>}
    </div>)}
    {status === 'on' && failed.size > 0 && <><p className="dim">Algunas redes no dejan conectar la voz. Suele andar al cambiar de wifi a datos, o al revés.</p><Button onClick={() => voice.retry()}>Probar de nuevo</Button></>}
  </Window>;
}

export const AvatarPanel = () => <Window title="Tu muñeco" icon="friends"><Creator action="Guardar" onDone={() => { ui.close(); play('start'); }} /></Window>;

const Toggle = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={on} className="slot toggle" onClick={() => { play('click'); set(!on); }}><span className="grow">{label}</span><i className={on ? 'on' : ''}>{on ? 'SÍ' : 'NO'}</i></button>
);
export function SettingsPanel() {
  const room = useRoom(), store = useStore(), u = useUi(), [name, setName] = useState(room.name);
  return <Window title="Ajustes" icon="settings">
    <h3>Sala</h3>
    <form className="slot form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) store.act({ type: 'room.rename', name }); }}>
      <label htmlFor="c-name">Nombre de la sala</label>
      <div className="line"><input id="c-name" className="grow" value={name} maxLength={MAX.room} onChange={(e) => setName(e.target.value)} /><Button type="submit" disabled={!name.trim() || name.trim() === room.name}>Guardar</Button></div>
    </form>
    <h3>Solo para vos</h3>
    <fieldset className="slot"><legend>Iluminación</legend>{([['cycle', 'Según la hora'], ['day', 'Día'], ['night', 'Noche']] as [LightMode, string][]).map(([k, t]) => <Button key={k} aria-pressed={u.light === k} onClick={() => ui.set({ light: k })}>{t}</Button>)}</fieldset>
    <Toggle label="Música y videos" on={u.music} set={(music) => ui.set({ music })} />
    <Toggle label="Sonidos" on={u.sound} set={(sound) => ui.set({ sound })} />
    <h3>Teclas</h3>
    <dl className="keys">{[['WASD', 'Caminar, o un clic en el piso'], ['E', 'Usar, sentarte o levantarte'], ['Enter', 'Hablar'], ['B', 'Bailar'], ['F', 'Saludar'], ['G', 'Tirar un dado'], ['7 a 0', 'Reaccionar'], ['M', 'Micrófono'], ['P', 'Mirar otro mapa'], ['V', 'Ver el mapa entero'], ['H', 'Achicar el panel'], ['1 a 6', 'Abrir los menús'], ['Esc', 'Cerrar']].map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}</dl>
    <h3>Salir</h3>
    <Button onClick={() => { ui.set({ started: false, panel: null, target: null }); store.close(); }}>Salir de la sala</Button>
  </Window>;
}
