import { type FormEvent, type ReactNode, useState } from 'react';
import { AVATAR_OPTIONS, type AvatarLook, MAX, cleanCode, isCode } from '@la-ofi/core';
import { avatarKey } from '../game/art/character';
import { createRoom } from '../net/store';
import { useFrom, usePeople, useRoom, useStore, useUi } from './hooks';
import { Portrait } from './icons';
import { Button } from './kit';
import { ui } from './state';

const PARTS: [keyof AvatarLook, string][] = [['skin', 'Piel'], ['style', 'Peinado'], ['hair', 'Color de pelo'], ['outfit', 'Ropa'], ['color', 'Color de ropa'], ['pants', 'Pantalón'], ['extra', 'Accesorio']];

/** Creador de muñecos. Se usa al entrar y para cambiarse después. */
export function Creator({ action, onDone }: { action: string; onDone: () => void }) {
  const store = useStore(), { avatar } = useUi();
  const [name, setName] = useState(avatar.name), [look, setLook] = useState(avatar.look);
  const turn = (k: keyof AvatarLook, d: number) => setLook((l) => ({ ...l, [k]: ((l[k] ?? 0) + d + AVATAR_OPTIONS[k]) % AVATAR_OPTIONS[k] }));
  const random = () => setLook(Object.fromEntries(Object.entries(AVATAR_OPTIONS).map(([k, n]) => [k, Math.floor(Math.random() * n)])) as unknown as AvatarLook);
  const submit = (e: FormEvent) => { e.preventDefault(); const n = name.trim(); if (!n) return; ui.set({ avatar: { name: n, look } }); store.join(n, look); onDone(); };
  return (
    <form onSubmit={submit} className="creator">
      <div className="stage big"><Portrait key={avatarKey(look)} id={avatarKey(look)} scale={5} /></div>
      <div className="parts">
        <label htmlFor="av-name">Tu nombre</label>
        <input id="av-name" value={name} maxLength={MAX.name} onChange={(e) => setName(e.target.value)} placeholder="Cómo te van a ver" autoComplete="off" autoFocus={!avatar.name} />
        {PARTS.map(([k, label]) => (
          <div key={k} className="slot picker" role="group" aria-label={label}>
            <Button aria-label={`${label}: anterior`} onClick={() => turn(k, -1)}>&lt;</Button><span>{label}</span><b>{(look[k] ?? 0) + 1}/{AVATAR_OPTIONS[k]}</b><Button aria-label={`${label}: siguiente`} onClick={() => turn(k, 1)}>&gt;</Button>
          </div>
        ))}
      </div>
      <div className="line pair"><Button onClick={random}>Al azar</Button><Button tone="main" type="submit" disabled={!name.trim()}>{action}</Button></div>
    </form>
  );
}

const Frame = ({ children }: { children: ReactNode }) => <div className="title"><h1><span>LA</span> <span>OFI</span></h1>{children}</div>;

export function Entry() {
  const store = useStore(), connection = useFrom((s) => s.connection), ready = useFrom((s) => !!s.state);
  if (connection === 'idle') return <Lobby />;
  if (ready && connection !== 'missing' && connection !== 'full') return <EnterRoom />;
  return <Frame><div className="box entry">
    <p>{{ missing: `No existe ninguna sala con el código ${store.code}.`, full: 'La sala está llena. Probá en un rato.', offline: 'No hay conexión con el juego. Probando de nuevo...', connecting: 'Abriendo la sala...', online: '' }[connection]}</p>
    <Button onClick={() => store.close()}>Volver al inicio</Button>
  </div></Frame>;
}

function Lobby() {
  const store = useStore(), { rooms } = useUi();
  const [name, setName] = useState(''), [code, setCode] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const create = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { store.open(await createRoom(name)); } catch (x) { setError((x as Error).message); setBusy(false); }
  };
  // También vale pegar el link entero.
  const typed = cleanCode(/[?&]sala=([^&#]+)/i.exec(code)?.[1] ?? code);
  return <Frame>
    <p>Tu oficina virtual con amigos</p>
    <div className="entries">
      <form className="box entry" onSubmit={create}>
        <h2>Armar una sala</h2>
        <label htmlFor="r-name">Nombre de la sala</label>
        <input id="r-name" value={name} maxLength={MAX.room} onChange={(e) => setName(e.target.value)} placeholder="La ofi de los pibes" autoComplete="off" />
        <Button tone="main" type="submit" disabled={!name.trim() || busy}>{busy ? 'Creando...' : 'Crear sala'}</Button>
        {error && <p className="reason" role="alert">{error}</p>}
      </form>
      <form className="box entry" onSubmit={(e) => { e.preventDefault(); if (isCode(typed)) store.open(typed); }}>
        <h2>Ir a la de un amigo</h2>
        <label htmlFor="r-code">Código o link</label>
        <input id="r-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="K7M2QX" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        <Button tone="main" type="submit" disabled={!isCode(typed)}>Entrar</Button>
      </form>
    </div>
    {rooms.length > 0 && <div className="recent"><span>Volver a</span>{rooms.map((r) => <Button key={r.code} onClick={() => store.open(r.code)}>{r.name}</Button>)}</div>}
  </Frame>;
}

function EnterRoom() {
  const store = useStore(), room = useRoom(), people = usePeople();
  return <div className="title"><div className="box entry wide">
    <div className="line"><div className="grow"><h2>{room.name}</h2><small>{people.length ? `Ahora están: ${people.map((p) => p.name).join(', ')}` : 'Todavía no hay nadie. Sos el primero en llegar.'}</small></div><Button onClick={() => store.close()}>Volver</Button></div>
    <Creator action="Entrar" onDone={() => {}} />
  </div></div>;
}
