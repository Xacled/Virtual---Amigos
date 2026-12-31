import type { OfficeScene } from './game/OfficeScene';
import type { RoomStore } from './net/store';

/** La pantalla de carga que viene en index.html. Cuando termina, se va. */
const box = document.getElementById('carga');
/** Los dibujos ya descargados, por dirección: el juego los toma de acá y no los pide otra vez. */
export const art = new Map<string, string>();
let top = 0;
/** `part` = cuánto va, de 0 a 1. La barra nunca vuelve atrás. */
export function show(part: number, text: string) {
  if (!box) return;
  top = Math.max(top, Math.min(1, part)); const n = Math.round(top * 100);
  const bar = box.querySelector<HTMLElement>('[role=progressbar]')!; bar.setAttribute('aria-valuenow', String(n)); (bar.firstElementChild as HTMLElement).style.width = `${n}%`;
  box.querySelector('b')!.textContent = `${n} %`; const p = box.querySelector('p')!; if (p.textContent !== text) p.textContent = text;
}
export function failed() {
  if (!box) return;
  box.classList.add('mal'); box.querySelector('p')!.textContent = 'No se pudo descargar el juego. Revisa tu conexión.';
  const again = box.querySelector('button')!; again.hidden = false; again.onclick = () => location.reload();
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Con todo descargado: espera a que la ciudad esté armada y deja listos los pasos del personaje, así no se traba al empezar a caminar. */
export async function settle(scene: OfficeScene, store: RoomStore) {
  if (!box?.isConnected) return;
  const from = performance.now(), late = (ms: number) => performance.now() - from > ms;
  show(0.76, 'Armando la ciudad');
  // Si algo tarda de más, se entra igual: lo que falte aparece solo.
  while (!(scene.ready && store.recalled) && !late(20_000)) { await wait(60); show(0.76 + 0.14 * (1 - Math.exp((from - performance.now()) / 3000)), 'Armando la ciudad'); }
  if (store.profile && scene.ready) await scene.rehearse(store.profile.look, (p) => show(0.9 + p * 0.1, 'Preparando tu personaje'));
  show(1, 'Todo listo'); await wait(120); box.classList.add('fuera'); setTimeout(() => box.remove(), 300);
}
