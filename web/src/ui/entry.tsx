import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { MAX, type OpenRoom, cleanCode, isCode } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import { createRoom, openRooms } from '../net/store';
import { useFrom, usePeople, useRoom, useStore, useUi } from './hooks';
import { Portrait } from './icons';
import { Account, SignIn } from './cuenta';
import { Coins } from './life';
import { Creator } from './creator';
import { play } from './sound';
import { Button, Face, Toggle } from './kit';

const Frame = ({ children }: { children: ReactNode }) => <div className="title skin"><h1><span>LA</span> <span>OFI</span></h1>{children}</div>;

export function Entry() {
  const store = useStore(), connection = useFrom((s) => s.connection), known = useFrom((s) => s.recalled), profile = useFrom((s) => s.profile), here = useFrom((s) => !!s.state && !s.me), [edit, setEdit] = useState(false), [guest, setGuest] = useState(false), choose = useFrom((s) => s.doors.length > 0 && !s.link);
  if (!known) return <Frame><p>Conectando...</p></Frame>;
  if (!profile && choose && !guest) return <Frame><SignIn onGuest={() => setGuest(true)} /></Frame>;
  // Primero el personaje, que es uno solo; después, la sala.
  if (!profile || edit) return <Character onDone={() => setEdit(false)} />;
  if (connection === 'idle') return <Lobby onEdit={() => setEdit(true)} />;
  if (here && connection === 'online' && !store.entering) return <EnterRoom onEdit={() => setEdit(true)} />;
  return <Frame><div className="box entry">
    <p>{{ missing: `No existe ninguna sala con el código ${store.code}.`, full: 'La sala está llena. Prueba en un rato.', out: 'Quien creó esta sala te sacó de ella.', moved: 'Entraste a esta sala desde otra pestaña u otro dispositivo.', offline: 'Sin conexión. Reconectando...', connecting: 'Abriendo la sala...', online: 'Entrando...' }[connection]}</p>
    {connection === 'moved' && <Button tone="main" onClick={() => store.resume()}>Seguir aquí</Button>}
    <Button onClick={() => store.close()}>Volver al inicio</Button>
  </div></Frame>;
}

/** Crear el personaje, o cambiarlo, sin estar en ninguna sala. */
function Character({ onDone }: { onDone: () => void }) {
  const profile = useFrom((s) => s.profile), key = useFrom((s) => s.key);
  return <div className="title skin"><Creator key={key} recover title={profile ? 'Tu personaje' : 'Crea tu personaje'} action={profile ? 'Guardar' : 'Continuar'} onDone={onDone} onClose={profile ? onDone : undefined} /></div>;
}
/** Quién sos, arriba de las salas. */
function Mine({ onEdit }: { onEdit: () => void }) {
  const p = useFrom((s) => s.profile)!;
  return <div className="mine line"><span className="face"><Face look={p.look} /></span><b className="grow">{p.name}</b><Coins n={p.coins} /><Button onClick={onEdit}>Cambiar</Button></div>;
}

/** Cada cuánto se pregunta de nuevo qué salas hay, mientras se mira la pantalla. */
const AGAIN_MS = 10_000;
/** Las salas donde puede entrar cualquiera, con cuánta gente hay. */
function OpenRooms() {
  const store = useStore(), [rooms, setRooms] = useState<OpenRoom[] | null>(null), [lost, setLost] = useState(false), [code, setCode] = useState('');
  // También vale pegar el link entero.
  const typed = cleanCode(/[?&]sala=([^&#]+)/i.exec(code)?.[1] ?? code);
  useEffect(() => {
    let on = true; const ask = async () => { if (document.hidden) return; const r = await openRooms(); if (!on) return; setLost(!r); if (r) setRooms(r); };
    void ask(); const t = setInterval(ask, AGAIN_MS); document.addEventListener('visibilitychange', ask);
    return () => { on = false; clearInterval(t); document.removeEventListener('visibilitychange', ask); };
  }, []);
  return <section className="box entry">
    <h2>Salas disponibles</h2>
    {rooms?.length ? <ul className="rooms">{rooms.map((r) => <li key={r.code}><button type="button" className="slot" disabled={r.full} onClick={() => { play('click'); store.open(r.code, true); }}>
      <span className="grow"><b>{r.name}</b><small>{r.people === 0 ? 'Vacía' : r.people === 1 ? '1 persona' : `${r.people} personas`}</small></span><span className="go">{r.full ? 'Llena' : 'Entrar'}</span></button></li>)}</ul>
      : <p>{lost ? 'No se pudo cargar la lista. Probando de nuevo...' : rooms ? 'Todavía no hay salas abiertas. Crea la primera.' : 'Buscando salas...'}</p>}
    <form className="by-code" onSubmit={(e) => { e.preventDefault(); if (isCode(typed)) store.open(typed, true); }}>
      <label htmlFor="r-code">¿Tienes un código o un enlace?</label>
      <div className="line"><input id="r-code" className="grow" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" autoComplete="off" autoCapitalize="characters" spellCheck={false} /><Button tone="main" type="submit" disabled={!isCode(typed)}>Entrar</Button></div>
    </form>
  </section>;
}
function Lobby({ onEdit }: { onEdit: () => void }) {
  const store = useStore(), { rooms } = useUi();
  const [name, setName] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [open, setOpen] = useState(true);
  const create = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { store.open(await createRoom(name, open, store.key), true); } catch (x) { setError((x as Error).message); setBusy(false); }
  };
  return <Frame>
    <div className="box who-am-i"><Mine onEdit={onEdit} /><Account /></div>
    <div className="entries">
      <OpenRooms />
      <form className="box entry" onSubmit={create}>
        <h2>Crear una sala</h2>
        <label htmlFor="r-name">Nombre de la sala</label>
        <input id="r-name" value={name} maxLength={MAX.room} onChange={(e) => setName(e.target.value)} placeholder="Mi sala" autoComplete="off" />
        <Toggle label="Mostrar en la lista" on={open} set={setOpen} />
        <small>{open ? 'Cualquiera puede verla y entrar.' : 'Solo entra quien tenga el código o el enlace.'}</small>
        <Button tone="main" type="submit" disabled={!name.trim() || busy}>{busy ? 'Creando...' : 'Crear sala'}</Button>
        {error && <p className="reason" role="alert">{error}</p>}
      </form>
    </div>
    {rooms.length > 0 && <div className="recent"><span>Recientes</span>{rooms.map((r) => <Button key={r.code} onClick={() => store.open(r.code, true)}>{r.name}<small>{r.code}</small></Button>)}</div>}
  </Frame>;
}

/** Al llegar por un link: quién está, y a entrar. */
function EnterRoom({ onEdit }: { onEdit: () => void }) {
  const store = useStore(), room = useRoom(), people = usePeople(), profile = useFrom((s) => s.profile)!;
  return <div className="title skin"><div className="box entry">
    <div className="line"><div className="grow"><h2>{room.name}</h2><small>{people.length ? `En la sala: ${people.map((p) => p.name).join(', ')}` : 'No hay nadie todavía'}</small></div><Button onClick={() => store.close()}>Volver</Button></div>
    <div className="stage big"><Portrait key={avatarKey(profile.look)} id={avatarKey(profile.look)} scale={5} /></div>
    <Mine onEdit={onEdit} />
    <Button tone="main" autoFocus onClick={() => store.join(profile.name, profile.look)}>Entrar</Button>
  </div></div>;
}
