import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/jersey-15/latin-400.css';
import '@fontsource/jersey-25/latin-400.css';
import atlas from './assets/atlas.png';
import casas from './assets/casas.png';
import { art, failed, show } from './carga';
import { invited, welcome } from './portada';

/* Lo primero que corre, y pesa muy poco: baja lo demás mientras se mira la página de inicio, y al tocar Jugar muestra cuánto falta. Las dos pantallas ya están escritas en index.html. */

/** Los dibujos, con su peso aproximado por si el servidor no lo dice. */
const ART: [string, number][] = [[atlas, 1_225_000], [casas, 109_000]];
/** Lo que pesa el código del juego, comprimido: el navegador no cuenta cuánto lleva bajado. */
const CODE = 580_000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function download(url: string, size: number, step: (part: number) => void) {
  for (let turn = 0; ; turn++) {
    try {
      const r = await fetch(url); if (!r.ok || !r.body) throw new Error(String(r.status));
      const total = (!r.headers.get('content-encoding') && +(r.headers.get('content-length') ?? 0)) || size, reader = r.body.getReader(), all: Uint8Array<ArrayBuffer>[] = [];
      for (let got = 0; ;) { const { done, value } = await reader.read(); if (done) break; all.push(value); got += value.length; step(Math.min(1, got / total)); }
      art.set(url, URL.createObjectURL(new Blob(all, { type: 'image/png' }))); step(1); return;
    } catch (e) { if (turn === 3) throw e; step(0); await wait(1000 * 2 ** turn); }
  }
}

const parts = ART.map(() => 0), all = ART.reduce((n, [, size]) => n + size, CODE);
let code = 0;
/** La bajada ocupa las tres cuartas partes de la barra; el resto es armar la ciudad. */
const tell = () => { const drawn = ART.reduce((n, [, size], i) => n + size * parts[i], 0); show(((drawn + CODE * (code || 0.9 * (drawn / (all - CODE)))) / all) * 0.75, 'Descargando la ciudad'); };

show(0, 'Descargando la ciudad');
const game = Promise.all([import('./start').then((m) => { code = 1; tell(); return m; }), ...ART.map(([url, size], i) => download(url, size, (p) => { parts[i] = p; tell(); }))])
  .then(([m]) => m);
const play = () => game.then((m) => m.start()).catch((e) => { console.error(e); failed(); });
if (invited) play(); else { game.catch(() => {}); welcome(play, game.catch(() => {})); }
