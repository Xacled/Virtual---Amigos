import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { doorsFrom } from './cuentas';
import { checkFrom } from './guardia';
import { Rooms } from './rooms';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
if (existsSync(resolve(root, '.env'))) process.loadEnvFile(resolve(root, '.env'));
const { RENDER, HOST = RENDER ? '0.0.0.0' : '127.0.0.1', PORT = '8790', ALLOWED_ORIGINS = '', BEHIND_PROXY = RENDER, ROOMS_DIR, PUBLIC_URL, RENDER_EXTERNAL_URL } = process.env;

const webDir = resolve(root, 'web/dist');
const app = await createApp({
  rooms: new Rooms(ROOMS_DIR ? resolve(ROOMS_DIR) : resolve(root, 'server/salas')),
  check: checkFrom(process.env), doors: doorsFrom(process.env), base: (PUBLIC_URL || RENDER_EXTERNAL_URL || `http://localhost:${PORT}`).replace(/\/+$/, ''),
  webDir: existsSync(webDir) ? webDir : undefined, behindProxy: !!BEHIND_PROXY,
  allowedOrigins: ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
});
app.http.on('error', (e: NodeJS.ErrnoException) => {
  console.error(e.code === 'EADDRINUSE' ? `El puerto ${PORT} ya está en uso. Cámbialo con PORT en .env` : e.message); process.exit(1);
});
app.http.listen(Number(PORT), HOST, () => console.log(`LA OFI  http://${HOST === '127.0.0.1' ? 'localhost' : HOST}:${PORT}`));

/** Cómo está el juego: hora, cuánto lleva prendido, cuánta gente hay y cuánta memoria usa. Sirve para saber por qué se cortó. */
const note = (what: string) => console.log(`[${new Date().toISOString()}] ${what} · prendido ${Math.round(process.uptime() / 60)} min · ${app.online} conectados · ${Math.round(process.memoryUsage().rss / 1048576)} MB`);
if (RENDER) { note('Prendido'); setInterval(() => { if (app.online) note('Sigue'); }, 10 * 60_000).unref(); }
process.on('uncaughtExceptionMonitor', (e) => { note('Se cae por un error'); console.error(e); });

let closing = false;
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, async () => {
  if (closing) return; closing = true; if (RENDER) note(`Pidieron apagarlo (${s})`);
  await app.close(); process.exit(0);
});
