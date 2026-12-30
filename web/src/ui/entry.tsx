import { type FormEvent, type ReactNode, useState } from 'react';
import { MAX, cleanCode, isCode } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import { createRoom } from '../net/store';
import { useFrom, usePeople, useRoom, useStore, useUi } from './hooks';
import { Portrait } from './icons';
import { Coins } from './life';
import { Creator } from './creator';
import { Button, Face } from './kit';

const Frame = ({ children }: { children: ReactNode }) => <div className="title skin"><h1><span>LA</span> <span>OFI</span></h1>{children}</div>;

export function Entry() {
  const store = useStore(), connection = useFrom((s) => s.connection), known = useFrom((s) => s.recalled), profile = useFrom((s) => s.profile), here = useFrom((s) => !!s.state && !s.me), [edit, setEdit] = useState(false);
  if (!known) return <Frame><p>Conectando...</p></Frame>;
  // Primero el personaje, que es uno solo; después, la sala.
  if (!profile || edit) return <Character onDone={() => setEdit(false)} />;
  if (connection === 'idle') return <Lobby onEdit={() => setEdit(true)} />;
  if (here && connection === 'online' && !store.entering) return <EnterRoom onEdit={() => setEdit(true)} />;
  return <Frame><div className="box entry">
    <p>{{ missing: `No existe ninguna sala con el código ${store.code}.`, full: 'La sala está llena. Prueba en un rato.', moved: 'Entraste a esta sala desde otra pestaña u otro aparato.', offline: 'Sin conexión. Reconectando...', connecting: 'Abriendo la sala...', online: 'Entrando...' }[connection]}</p>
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

function Lobby({ onEdit }: { onEdit: () => void }) {
  const store = useStore(), { rooms } = useUi();
  const [name, setName] = useState(''), [code, setCode] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const create = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { store.open(await createRoom(name), true); } catch (x) { setError((x as Error).message); setBusy(false); }
  };
  // También vale pegar el link entero.
  const typed = cleanCode(/[?&]sala=([^&#]+)/i.exec(code)?.[1] ?? code);
  return <Frame>
    <div className="box who-am-i"><Mine onEdit={onEdit} /></div>
    <div className="entries">
      <form className="box entry" onSubmit={create}>
        <h2>Crear una sala</h2>
        <label htmlFor="r-name">Nombre de la sala</label>
        <input id="r-name" value={name} maxLength={MAX.room} onChange={(e) => setName(e.target.value)} placeholder="Mi sala" autoComplete="off" />
        <Button tone="main" type="submit" disabled={!name.trim() || busy}>{busy ? 'Creando...' : 'Crear sala'}</Button>
        {error && <p className="reason" role="alert">{error}</p>}
      </form>
      <form className="box entry" onSubmit={(e) => { e.preventDefault(); if (isCode(typed)) store.open(typed, true); }}>
        <h2>Entrar a una sala</h2>
        <label htmlFor="r-code">Código o enlace</label>
        <input id="r-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        <Button tone="main" type="submit" disabled={!isCode(typed)}>Entrar</Button>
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
