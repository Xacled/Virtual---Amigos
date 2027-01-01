import { useState } from 'react';
import type { DoorId } from '@la-ofi/core';
import { useFrom, useStore } from './hooks';
import { Button } from './kit';
import { play } from './sound';

const NAMES: Record<DoorId, string> = { google: 'Google', discord: 'Discord' };
const MARKS = {
  google: <svg viewBox="0 0 18 18" aria-hidden><path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" /><path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" /><path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" /><path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" /></svg>,
  discord: null,
};

/** Los botones para entrar con una cuenta: una u otra. */
function DoorButtons() {
  const store = useStore(), doors = useFrom((s) => s.doors), [busy, setBusy] = useState(false);
  const go = async (d: DoorId) => { play('click'); setBusy(true); await store.leaveFor(d); setBusy(false); };
  return <div className="doors">{doors.map((d) => <button type="button" key={d} className={`door ${d}`} disabled={busy} onClick={() => void go(d)}>{MARKS[d]}<span>Continuar con {NAMES[d]}</span></button>)}</div>;
}
/** Cómo salió la última vez que se quiso entrar. */
const DoorNote = () => { const note = useFrom((s) => s.doorNote); return note && <p className={note.ok ? 'door-ok' : 'reason'} role="status">{note.text}</p>; };

/** Guardar el progreso en una cuenta, o ver en cuál está. Si el juego no tiene cuentas configuradas, no se ve. */
export function Account() {
  const store = useStore(), doors = useFrom((s) => s.doors), link = useFrom((s) => s.link);
  if (!doors.length && !link) return null;
  return <div className="account"><DoorNote />
    <p>{link ? `Tu progreso está guardado en tu cuenta de ${NAMES[link]}.` : 'Conecta una cuenta para no perder tu progreso y seguir desde cualquier dispositivo.'}</p>
    {link ? <Button onClick={() => store.signOut()}>Cerrar sesión</Button> : <DoorButtons />}
  </div>;
}

/** Lo primero que ve quien todavía no tiene personaje en este navegador. */
export function SignIn({ onGuest }: { onGuest: () => void }) {
  return <section className="box entry"><h2>Entrar</h2><DoorNote /><DoorButtons />
    <Button onClick={onGuest}>Jugar sin cuenta</Button>
    <small>Sin cuenta, tu progreso queda solo en este navegador. Puedes conectar una después.</small>
  </section>;
}
