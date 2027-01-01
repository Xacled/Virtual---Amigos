import type { OpenRoom } from '@la-ofi/core';
import dayPhoto from './assets/portada/dia.webp';
import nightPhoto from './assets/portada/noche.webp';
import film from './assets/portada/trailer.mp4';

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
/** El tráiler: arranca solo y sin sonido, pero recién cuando ya bajaron los dibujos del juego, para no demorarlo. Quien pidió menos movimiento o gastar menos datos lo pone si quiere. */
function trailer(ready: Promise<unknown>) {
  const v = page.querySelector<HTMLVideoElement>('.p-video video')!, pause = page.querySelector<HTMLButtonElement>('.p-pausa')!, sound = page.querySelector<HTMLButtonElement>('.p-sonido')!;
  /** La persona ya decidió si corre o no: manda ella. */
  let chosen = false, want = false, seen = true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const label = () => { v.parentElement!.classList.toggle('va', !v.paused); pause.textContent = v.paused ? 'Reproducir' : 'Pausar'; sound.textContent = v.muted ? 'Ver con sonido' : 'Quitar el sonido'; };
  const run = () => { if (!page.isConnected) return; want = true; if (!v.src) v.src = film; v.play().catch(label); }, stop = () => { want = false; v.pause(); };
  const toggle = () => { chosen = true; if (v.paused) run(); else stop(); };
  v.onplay = v.onpause = v.onvolumechange = label; v.onclick = pause.onclick = toggle;
  // Con sonido empieza de nuevo, para no escuchar la música por la mitad.
  sound.onclick = () => { chosen = true; v.muted = !v.muted; if (!v.muted) { if (v.src) v.currentTime = 0; run(); } };
  // Fuera de la vista se detiene, y sigue al volver.
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!want) return; if (seen) run(); else v.pause(); }).observe(v);
  if (!calm) void ready.then(() => { if (!chosen && seen) run(); else if (!chosen) want = true; });
  return () => { want = false; v.pause(); v.removeAttribute('src'); v.load(); };
}
/** Cuánta gente hay ahora en las salas que puede ver cualquiera. Si no hay nadie, no dice nada. */
async function crowd() {
  const r = await fetch('/api/rooms', { cache: 'no-store' }), { rooms } = (await r.json()) as { rooms: OpenRoom[] }, n = rooms.reduce((a, x) => a + x.people, 0);
  if (n) page.querySelector('.p-ahora')!.textContent = n === 1 ? 'Ahora hay 1 persona jugando.' : `Ahora hay ${n} personas jugando.`;
}

/** Muestra la página y avisa cuando alguien quiere jugar. ready = ya bajó lo que hace falta para el juego. */
export function welcome(play: () => void, ready: Promise<unknown>) {
  light(); crowd().catch(() => {}); const close = trailer(ready);
  for (const b of page.querySelectorAll<HTMLButtonElement>('.p-jugar')) b.onclick = () => { document.documentElement.classList.add('juego'); close(); page.remove(); play(); };
}
