import type { RoomStore } from '../net/store';

export const inviteLink = (code: string) => `${location.origin}/?sala=${code}`;
/** El juego corre en esta misma computadora: el link no sirve desde afuera. */
export const isLocal = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export async function share(store: RoomStore) {
  const link = inviteLink(store.code!);
  try { await navigator.clipboard.writeText(link); store.notice('Enlace copiado'); } catch { store.notice(`Copia este enlace: ${link}`); }
}
