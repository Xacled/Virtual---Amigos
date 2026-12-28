import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { MAX, MAX_PLAYERS, type Room, type ServerMessage, cleanCode, cleanText, parseMessage, youtubeId } from '@la-ofi/core';
import { WebSocket, WebSocketServer } from 'ws';
import type { Rooms } from './rooms';

const TICK_MS = 80, HOUR = 3_600_000, ROOMS_PER_HOUR = 12, SOCKETS_PER_ROOM = MAX_PLAYERS * 2;
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json',
};
export interface AppOptions { rooms: Rooms; webDir?: string; allowedOrigins?: string[]; /** Detrás de un servicio que agrega la dirección real de cada visitante. */ behindProxy?: boolean; songTitle?: (id: string) => Promise<string | null> }

/** Pregunta a YouTube cómo se llama un video. El id ya viene validado. */
async function askYoutube(id: string): Promise<string | null> {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const title = res.ok ? ((await res.json()) as { title?: unknown }).title : null;
  return typeof title === 'string' ? title : null;
}

/** Une las salas con el mundo exterior: páginas, conexiones y guardado. */
export async function createApp({ rooms, webDir, allowedOrigins = [], behindProxy = false, songTitle = askYoutube }: AppOptions) {
  await rooms.start();
  const live = new Map<Room, Map<string, WebSocket>>();
  const created = new Map<string, number[]>();

  /* Un sitio ajeno abierto en el navegador no debe poder usar las salas. */
  const trusted = (req: IncomingMessage) => {
    const { origin } = req.headers;
    if (!origin || allowedOrigins.includes(origin)) return true;
    try { const u = new URL(origin); return u.host === req.headers.host || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname); } catch { return false; }
  };
  const visitor = (req: IncomingMessage) => (behindProxy && String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim()) || req.socket.remoteAddress || '';
  const mayCreate = (who: string) => {
    const now = Date.now();
    for (const [k, v] of created) if (now - v.at(-1)! > HOUR) created.delete(k);
    const recent = (created.get(who) ?? []).filter((t) => now - t < HOUR);
    if (recent.length >= ROOMS_PER_HOUR) return false;
    created.set(who, [...recent, now]);
    return true;
  };

  const http = createServer((req, res) => {
    handle(req, res).catch((e) => { console.error('[http]', e); if (!res.headersSent) res.writeHead(500); res.end(); });
  });
  const json = (res: ServerResponse, code: number, body: unknown) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    if (path === '/api/health') return json(res, 200, { ok: true });
    if (path === '/api/rooms' && req.method === 'POST') {
      if (!trusted(req) || !req.headers['content-type']?.startsWith('application/json')) return json(res, 403, { error: 'Origen no permitido' });
      let body = '';
      for await (const c of req) { body += c; if (body.length > 1000) return json(res, 413, { error: 'Demasiado grande' }); }
      let raw: { name?: unknown } | null; try { raw = JSON.parse(body); } catch { raw = null; }
      const name = cleanText(raw?.name, MAX.room);
      if (!name) return json(res, 400, { error: 'Poné un nombre para la sala' });
      if (!mayCreate(visitor(req))) return json(res, 429, { error: 'Creaste muchas salas seguidas. Probá en un rato' });
      const room = await rooms.create(name);
      return room ? json(res, 201, { code: room.state.code }) : json(res, 503, { error: 'No entran más salas por ahora' });
    }
    if (!webDir || path.startsWith('/api')) return json(res, 404, { error: 'No existe' });
    let rel: string; try { rel = normalize(decodeURIComponent(path)).replace(/^[/\\]+/, '') || 'index.html'; } catch { return json(res, 400, { error: 'Dirección no válida' }); }
    const file = join(webDir, rel);
    if (!file.startsWith(webDir + sep)) return json(res, 404, { error: 'No existe' });
    try {
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': rel.startsWith('assets') ? 'public, max-age=31536000, immutable' : 'no-cache' }); res.end(data);
    } catch { json(res, 404, { error: 'No existe' }); }
  }

  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 20_000, verifyClient: ({ req }: { req: IncomingMessage }) => trusted(req) });
  const send = (ws: WebSocket, m: ServerMessage) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
  const broadcast = (all: Map<string, WebSocket>, m: ServerMessage) => { const s = JSON.stringify(m); for (const c of all.values()) if (c.readyState === WebSocket.OPEN) c.send(s); };
  const alive = new WeakSet<WebSocket>();

  wss.on('connection', async (ws, req) => {
    ws.on('error', () => {});
    const code = cleanCode(new URL(req.url ?? '/', 'http://x').searchParams.get('sala') ?? '').slice(0, 12);
    const early: unknown[] = []; let ready: ((data: unknown) => void) | null = null;
    ws.on('message', (d) => { if (ready) ready(d); else if (early.length < 5) early.push(d); });
    const room = await rooms.get(code);
    if (!room) return ws.close(4404, 'No existe esa sala');
    if (ws.readyState !== WebSocket.OPEN) { if (!live.has(room)) void rooms.close(room); return; }
    const all = live.get(room) ?? new Map<string, WebSocket>();
    if (all.size >= SOCKETS_PER_ROOM) return ws.close(4429, 'La sala está llena');
    const id = randomUUID().slice(0, 8);
    live.set(room, all.set(id, ws)); alive.add(ws);
    ws.on('pong', () => alive.add(ws));
    ws.on('close', () => {
      all.delete(id); room.leave(id);
      if (!all.size && live.get(room) === all) { live.delete(room); void rooms.close(room); }
    });
    send(ws, { type: 'hello', you: id, now: Date.now(), state: room.state, players: room.list() });
    send(ws, { type: 'ball', ball: room.ball.state });

    // Cuota de mensajes: alcanza de sobra para jugar y frena a quien quiera saturar.
    let quota = 120, last = performance.now();
    ready = (data) => {
      const now = performance.now();
      quota = Math.min(120, quota + ((now - last) / 1000) * 40); last = now;
      if (quota < 1) return; quota--;
      let raw: unknown; try { raw = JSON.parse(String(data)); } catch { raw = null; }
      const m = parseMessage(raw);
      if (!m) return send(ws, { type: 'rejected', reason: 'Mensaje no válido' });
      if (m.type === 'player.join') {
        const owner = createHash('sha256').update(`${code}:${m.token}`).digest('hex').slice(0, 16), no = room.join(id, m, owner, now);
        return send(ws, no ? { type: 'rejected', reason: no } : { type: 'joined', owner });
      }
      if (m.type === 'voice.signal') { const to = all.get(m.to); if (to && room.canTalk(id, m.to)) send(to, { type: 'voice.signal', from: id, data: m.data }); return; }
      const no = room.handle(id, m, now, Date.now());
      if (no) return send(ws, { type: 'rejected', reason: no });
      if (m.type === 'playlist.add' || m.type === 'film.add') { const v = youtubeId(m.url)!; songTitle(v).then((t) => { if (t) room.renameSong(v, t); }).catch(() => {}); }
    };
    early.forEach(ready);
  });

  const dirty = new Set<Room>();
  let before = performance.now();
  const ticker = setInterval(() => {
    const now = performance.now(), dt = Math.min((now - before) / 1000, 0.5); before = now;
    for (const [room, all] of live) {
      const state = room.drainState(), players = room.drainPlayers(now);
      if (state) { broadcast(all, { type: 'state', state }); dirty.add(room); }
      if (players) broadcast(all, { type: 'players', players });
      const ball = room.tick(dt); if (ball) broadcast(all, { type: 'ball', ball });
      if (room.drainShow()) broadcast(all, { type: 'fireworks' });
    }
  }, TICK_MS);
  const saver = setInterval(() => { for (const r of dirty) void rooms.save(r); dirty.clear(); }, 2000);
  // Quien perdió la conexión sin avisar no debe quedar como un fantasma.
  const pinger = setInterval(() => { for (const c of wss.clients) { if (!alive.has(c)) { c.terminate(); continue; } alive.delete(c); c.ping(); } }, 15_000);

  return {
    http,
    async close() {
      clearInterval(ticker); clearInterval(saver); clearInterval(pinger);
      const open = [...live.keys()];
      live.clear(); // Las despedidas que lleguen ahora ya no tienen que guardar nada.
      await Promise.all(open.map((r) => rooms.save(r)));
      for (const c of wss.clients) c.terminate();
      wss.close();
      await new Promise((r) => http.close(r));
    },
  };
}
