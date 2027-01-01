import type { OpenRoom } from '@la-ofi/core';
import dayPhoto from './assets/portada/dia.webp';
import nightPhoto from './assets/portada/noche.webp';

/** La página de inicio. Quien llega con el enlace de una sala no la ve: va directo a entrar. */
const page = document.getElementById('portada')!;
export const invited = document.documentElement.classList.contains('juego');

/** La luz de la ciudad: arranca según la hora de quien mira, y se cambia con la perilla. */
function light() {
  const knob = page.querySelector<HTMLButtonElement>('.p-luz')!, [day, night] = page.querySelectorAll<HTMLImageElement>('.p-ciudad img');
  const set = (dark: boolean) => { page.classList.toggle('noche', dark); knob.setAttribute('aria-checked', String(dark)); };
  const load = async (dark: boolean) => { const img = dark ? night : day; if (!img.src) img.src = dark ? nightPhoto : dayPhoto; await img.decode().catch(() => {}); };
  const h = new Date().getHours(), dark = h < 7 || h >= 19; let want = dark;
  set(dark); void load(dark);
  // La otra foto se pide recién cuando hace falta.
  knob.onclick = async () => { const to = (want = !want); knob.setAttribute('aria-checked', String(to)); await load(to); if (want === to) set(to); };
}
/** Cuánta gente hay ahora en las salas que puede ver cualquiera. Si no hay nadie, no dice nada. */
async function crowd() {
  const r = await fetch('/api/rooms', { cache: 'no-store' }), { rooms } = (await r.json()) as { rooms: OpenRoom[] }, n = rooms.reduce((a, x) => a + x.people, 0);
  if (n) page.querySelector('.p-ahora')!.textContent = n === 1 ? 'Ahora hay 1 persona jugando.' : `Ahora hay ${n} personas jugando.`;
}

/** Muestra la página y avisa cuando alguien quiere jugar. */
export function welcome(play: () => void) {
  light(); crowd().catch(() => {});
  for (const b of page.querySelectorAll<HTMLButtonElement>('.p-jugar')) b.onclick = () => { document.documentElement.classList.add('juego'); page.remove(); play(); };
}
