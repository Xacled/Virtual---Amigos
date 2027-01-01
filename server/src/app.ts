import { randomUUID } from 'node:crypto';
import { open, readFile, stat } from 'node:fs/promises';
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { MAX, MAX_PLAYERS, type Me, type Room, type RoomState, type ServerMessage, cleanCode, cleanText, isCode, parseMessage, slim, wearable, youtubeId } from '@la-ofi/core';
import { WebSocket, WebSocketServer } from 'ws';
import { Crowd } from './crowd';
import { Accounts, type Doors } from './cuentas';
import { type Check, Limit, isHuman, visitorOf } from './guardia';
import { type Rooms, ownerIn } from './rooms';
import { findTempo } from './tempo';

const TICK_MS = 80, HOUR = 3_600_000, MINUTE = 60_000, ROOMS_PER_HOUR = 12, PEOPLE_PER_HOUR = 40, TRIPS_PER_HOUR = 60, ASKS_PER_MINUTE = 300, DIALS_PER_MINUTE = 60,
  /** Conexiones a la vez: desde un mismo lugar, y en total. */ SOCKETS_PER_VISITOR = 20, MAX_SOCKETS = 600, SOCKETS_PER_ROOM = MAX_PLAYERS * 2, /** Largo de los ids. */ ID = 8;
const MIME: Record<string, string> = { '.webp': 'image/webp', '.mp4': 'video/mp4',
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json',
};
export interface AppOptions { rooms: Rooms; /** Con qué cuentas se puede entrar, y la dirección del juego: Google y Discord la necesitan para volver. */ doors?: Doors; base?: string; /** El control antibots de Cloudflare. */ check?: Check; webDir?: string; allowedOrigins?: string[]; /** Detrás de un servicio que agrega la dirección real de cada visitante. */ behindProxy?: boolean; songTitle?: (id: string) => Promise<string | null>; songTempo?: (id: string) => Promise<number | null> }

/** Los videos se entregan por partes, a medida que se miran: los navegadores de Apple no los reproducen de otra forma. */
async function film(file: string, range: string | undefined, head: Record<string, string>, res: ServerResponse) {
  const { size } = await stat(file), ask = /^bytes=(\d*)-(\d*)$/.exec(range ?? ''), part = ask && (ask[1] || ask[2]) ? ask : null;
  const from = part ? (part[1] ? +part[1] : Math.max(0, size - +part[2])) : 0, to = part?.[1] && part[2] ? Math.min(+part[2], size - 1) : size - 1;
  if (from > to) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return void res.end(); }
  const f = await open(file);
  res.writeHead(part ? 206 : 200, { ...head, 'accept-ranges': 'bytes', 'content-length': String(to - from + 1), ...(part && { 'content-range': `bytes ${from}-${to}/${size}` }) });
  f.createReadStream({ start: from, end: to }).on('error', () => res.destroy()).pipe(res);
}

/** Pregunta a YouTube cómo se llama un video. El id ya viene validado. */
async function askYoutube(id: string): Promise<string | null> {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const title = res.ok ? ((await res.json()) as { title?: unknown }).title : null;
  return typeof title === 'string' ? title : null;
}

/** Une las salas con el mundo exterior: páginas, conexiones y guardado. */
/** El chat ya no va en la sala, pero una pestaña que quedó abierta con la versión anterior lo espera: sin esto se le cae el juego. Las casas van en su propio mensaje. */
const forAll = (state: RoomState): RoomState => Object.assign({ ...state }, { chat: [], homes: [] });

export async function createApp({ rooms, doors = {}, base = '', check, webDir, allowedOrigins = [], behindProxy = false, songTitle = askYoutube, songTempo = findTempo }: AppOptions) {
  await rooms.start();
  const accounts = new Accounts(rooms.dir, doors, base, (token) => !!rooms.people.get(rooms.cardOf(token))); await accounts.start();
  const live = new Map<Room, Map<string, WebSocket>>(), crowds = new WeakMap<Room, Crowd>();
  /** Pestañas que quedaron abiertas con la versión anterior: esperan siempre la lista entera. */
  const dated = new WeakSet<WebSocket>();
  const created = new Limit(ROOMS_PER_HOUR, HOUR), born = new Limit(PEOPLE_PER_HOUR, HOUR), leaving = new Limit(TRIPS_PER_HOUR, HOUR), asks = new Limit(ASKS_PER_MINUTE, MINUTE), dials = new Limit(DIALS_PER_MINUTE, MINUTE), limits = [created, born, leaving, asks, dials];
  /** De quién es cada conexión, y desde dónde sacaron a alguien hace poco: por sala y lugar, hasta cuándo no se entra. Si no, volvería enseguida con otro personaje. */
  const from = new WeakMap<WebSocket, string>(), shut = new Map<string, number>();
  /** Cuántas conexiones abiertas tiene cada visitante. */
  const lines = new Map<string, number>();

  /* Un sitio ajeno abierto en el navegador no debe poder usar las salas. */
  const trusted = (req: IncomingMessage) => {
    const { origin } = req.headers;
    if (!origin || allowedOrigins.includes(origin)) return true;
    try { const u = new URL(origin); return u.host === req.headers.host || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname); } catch { return false; }
  };
  const visitor = (req: IncomingMessage) => visitorOf(req, behindProxy);
  const NOT_HUMAN = { error: 'No se pudo comprobar que eres una persona. Recarga la página y prueba de nuevo' };

  const http = createServer((req, res) => {
    handle(req, res).catch((e) => { console.error('[http]', e); if (!res.headersSent) res.writeHead(500); res.end(); });
  });
  const json = (res: ServerResponse, code: number, body: unknown) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };

  /** El personaje, sin estar en ninguna sala: con solo el código lo consulta; con nombre y aspecto, lo crea o lo cambia. */
  async function me(raw: { human?: unknown } | null, req: IncomingMessage, res: ServerResponse) {
    const ask = parseMessage({ ...raw, type: raw && 'name' in raw ? 'player.join' : 'player.recall' });
    if (ask?.type !== 'player.join' && ask?.type !== 'player.recall') return json(res, 400, { error: 'Revisa el nombre' });
    const key = rooms.cardOf(ask.token), { people } = rooms;
    if (ask.type === 'player.join') {
      if (!people.get(key)) {
        if (!born.ok(visitor(req))) return json(res, 429, { error: 'Prueba de nuevo en un rato' });
        if (check && !(await isHuman(check, raw?.human, visitor(req)))) return json(res, 403, NOT_HUMAN);
      }
      const p = people.ensure(key, ask.name, ask.look, Date.now());
      Object.assign(p, { name: ask.name, look: wearable(ask.look, p.wardrobe), seen: Date.now() }); people.touch(key);
    }
    const mine = people.get(key);
    return json(res, 200, { profile: mine && slim(mine), doors: accounts.open, link: accounts.of(ask.token), check: check?.site ?? null } satisfies Me);
  }
  /** Entrar con una cuenta: salir hacia Google o Discord, y al volver retirar el código personal. */
  function account(path: string, raw: { door?: unknown; token?: unknown; room?: unknown } | null, req: IncomingMessage, res: ServerResponse) {
    if (path === '/api/cuenta/recibir') { const got = accounts.collect(req.headers.cookie); res.setHeader('set-cookie', accounts.cookie('', 0)); return json(res, got ? 200 : 404, got ?? { error: 'Prueba de nuevo' }); }
    const me = parseMessage({ type: 'player.recall', token: raw?.token }), room = typeof raw?.room === 'string' && isCode(raw.room) ? raw.room : null;
    if (me?.type !== 'player.recall') return json(res, 400, { error: 'Prueba de nuevo' });
    if (!leaving.ok(visitor(req))) return json(res, 429, { error: 'Prueba de nuevo en un rato' });
    const go = accounts.leave(raw?.door, me.token, room); if (!go) return json(res, 400, { error: 'Esa cuenta no está disponible' });
    res.setHeader('set-cookie', go.cookie); return json(res, 200, { url: go.url });
  }

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const { pathname: path, searchParams } = new URL(req.url ?? '/', 'http://x'), door = /^\/api\/cuenta\/(google|discord)$/.exec(path)?.[1];
    if (path.startsWith('/api/') && path !== '/api/health' && !asks.ok(visitor(req))) return json(res, 429, { error: 'Demasiados pedidos. Espera un minuto' });
    // Otra página no puede mostrar el juego adentro suyo para robar clics.
    res.setHeader('content-security-policy', "frame-ancestors 'self'"); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
    if (door && req.method === 'GET') { res.writeHead(302, { location: await accounts.arrive(door, searchParams, req.headers.cookie), 'cache-control': 'no-store' }); return void res.end(); }
    if (path === '/api/health') return json(res, 200, { ok: true });
    if (path === '/api/rooms' && req.method === 'GET') { const here = new Map([...live.keys()].map((r) => [r.state.code, r.size])); return json(res, 200, { rooms: rooms.list((code) => here.get(code) ?? 0, MAX_PLAYERS) }); }
    if (['/api/rooms', '/api/me', '/api/cuenta/salir', '/api/cuenta/recibir'].includes(path) && req.method === 'POST') {
      if (!trusted(req) || !req.headers['content-type']?.startsWith('application/json')) return json(res, 403, { error: 'Origen no permitido' });
      let body = '';
      for await (const c of req) { body += c; if (body.length > 4000) return json(res, 413, { error: 'Demasiado grande' }); }
      let raw: { name?: unknown; open?: unknown; door?: unknown; token?: unknown; room?: unknown; human?: unknown } | null; try { raw = JSON.parse(body); } catch { raw = null; }
      if (path === '/api/me') return me(raw, req, res);
      if (path.startsWith('/api/cuenta')) return account(path, raw, req, res);
      const name = cleanText(raw?.name, MAX.room);
      if (!name) return json(res, 400, { error: 'Escribe un nombre para la sala' });
      if (!created.ok(visitor(req))) return json(res, 429, { error: 'Creaste muchas salas seguidas. Prueba en un rato' });
      if (check && !(await isHuman(check, raw?.human, visitor(req)))) return json(res, 403, NOT_HUMAN);
      const maker = parseMessage({ type: 'player.recall', token: raw?.token }), room = await rooms.create(name, raw?.open === true, maker?.type === 'player.recall' ? maker.token : undefined);
      return room ? json(res, 201, { code: room.state.code }) : json(res, 503, { error: 'No entran más salas por ahora' });
    }
    if (!webDir || path.startsWith('/api')) return json(res, 404, { error: 'No existe' });
    let rel: string; try { rel = normalize(decodeURIComponent(path)).replace(/^[/\\]+/, '') || 'index.html'; } catch { return json(res, 400, { error: 'Dirección no válida' }); }
    const file = join(webDir, rel);
    if (!file.startsWith(webDir + sep)) return json(res, 404, { error: 'No existe' });
    try {
      const head = { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': rel.startsWith('assets') ? 'public, max-age=31536000, immutable' : 'no-cache' };
      if (extname(file) === '.mp4') return await film(file, req.headers.range, head, res);
      const data = await readFile(file); res.writeHead(200, head); res.end(data);
    } catch { json(res, 404, { error: 'No existe' }); }
  }

  const wss: WebSocketServer = new WebSocketServer({ server: http, path: '/ws', maxPayload: 20_000, verifyClient: ({ req }: { req: IncomingMessage }) => trusted(req) && wss.clients.size < MAX_SOCKETS && (lines.get(visitor(req)) ?? 0) < SOCKETS_PER_VISITOR && dials.ok(visitor(req)) });
  const send = (ws: WebSocket, m: ServerMessage) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
  const bye = (ws: WebSocket, code: number, reason: string) => { send(ws, { type: 'bye', code }); ws.close(code, reason); };
  const broadcast = (all: Map<string, WebSocket>, m: ServerMessage) => { const s = JSON.stringify(m); for (const c of all.values()) if (c.readyState === WebSocket.OPEN) c.send(s); };
  const post = (room: Room, all: Map<string, WebSocket>) => { for (const { to, m } of room.drainMail()) { const ws = all.get(to); if (ws) send(ws, m); } };
  const alive = new WeakSet<WebSocket>();

  wss.on('connection', async (ws, req) => {
    ws.on('error', () => {});
    const who = visitor(req); from.set(ws, who); lines.set(who, (lines.get(who) ?? 0) + 1);
    ws.on('close', () => { const n = lines.get(who)! - 1; if (n) lines.set(who, n); else lines.delete(who); });
    const asked = new URL(req.url ?? '/', 'http://x').searchParams, code = cleanCode(asked.get('sala') ?? '').slice(0, 12);
    if (!asked.has('pasos')) dated.add(ws);
    const early: unknown[] = []; let ready: ((data: unknown) => void) | null = null, voice: ((data: Buffer) => void) | null = null;
    ws.on('message', (d, binary) => { if (binary) voice?.(d as Buffer); else if (ready) ready(d); else if (early.length < 5) early.push(d); });
    const room = await rooms.get(code);
    if (!room) return bye(ws, 4404, 'No existe esa sala');
    if (ws.readyState !== WebSocket.OPEN) { if (!live.has(room)) void rooms.close(room); return; }
    const all = live.get(room) ?? new Map<string, WebSocket>();
    if (all.size >= SOCKETS_PER_ROOM) return bye(ws, 4429, 'La sala está llena');
    const id = randomUUID().slice(0, ID);
    live.set(room, all.set(id, ws)); alive.add(ws);
    ws.on('pong', () => alive.add(ws));
    ws.on('close', () => {
      all.delete(id); room.leave(id);
      if (!all.size && live.get(room) === all) { live.delete(room); void rooms.close(room); }
    });
    send(ws, { type: 'hello', you: id, now: Date.now(), state: forAll(room.state), players: room.list() });
    send(ws, { type: 'homes', homes: room.state.homes }); send(ws, { type: 'ball', ball: room.ball.state });

    // La voz: a cuántos, sus ids y el sonido. No se guarda.
    let packets = 60, heard = performance.now();
    voice = (d) => {
      const now = performance.now(); packets = Math.min(60, packets + ((now - heard) / 1000) * 35); heard = now;
      const n = d[0] ?? 0, start = 1 + n * ID; if (packets < 1 || n < 1 || n > MAX_PLAYERS || d.length <= start || d.length > start + 1000) return; packets--;
      const out = Buffer.concat([Buffer.from(id, 'latin1'), d.subarray(start)]);
      for (let i = 0; i < n; i++) { const to = d.toString('latin1', 1 + i * ID, 1 + (i + 1) * ID), c = all.get(to); if (c?.readyState === WebSocket.OPEN && c.bufferedAmount < 60_000 && room.hears(id, to)) c.send(out); }
    };

    // Cuota de mensajes: alcanza de sobra para jugar y frena a quien quiera saturar.
    let quota = 120, last = performance.now();
    ready = (data) => {
      const now = performance.now();
      quota = Math.min(120, quota + ((now - last) / 1000) * 40); last = now;
      if (quota < 1) return; quota--;
      let raw: unknown; try { raw = JSON.parse(String(data)); } catch { raw = null; }
      const m = parseMessage(raw);
      if (!m) return send(ws, { type: 'rejected', reason: 'Mensaje no válido' });
      if (m.type === 'player.recall') return;
      if (m.type === 'player.join') {
        const owner = ownerIn(code, m.token), card = rooms.cardOf(m.token);
        if (room.isOut(owner) || ((shut.get(`${code}:${who}`) ?? 0) > Date.now() && owner !== room.state.host)) return bye(ws, 4403, 'Te sacaron de la sala');
        // El personaje se crea antes, en su pantalla. Por acá, sin tope, un bot haría miles.
        if (!rooms.people.get(card) && (check || !born.ok(who))) return send(ws, { type: 'rejected', reason: 'Crea tu personaje primero. Recarga la página' });
        // Una persona, un muñeco: la conexión nueva reemplaza a la anterior.
        for (const twin of room.twins(id, owner)) { room.leave(twin); const old = all.get(twin); if (old) bye(old, 4409, 'Entraste desde otro lado'); }
        const no = room.join(id, m, owner, now, Date.now(), card); if (!no) rooms.used(code);
        send(ws, no ? { type: 'rejected', reason: no } : { type: 'joined', owner }); return post(room, all);
      }
      if (m.type === 'voice.signal') return;
      const no = room.handle(id, m, now, Date.now());
      for (const out of room.drainLeaving()) {
        const old = all.get(out); if (!old) continue; const where = from.get(old)!; bye(old, 4403, 'Te sacaron de la sala');
        // Si viven en la misma casa, comparten la dirección: esa no se cierra.
        if (where !== who) shut.set(`${code}:${where}`, Date.now() + HOUR);
      }
      if (m.type === 'room.pardon' && !no) for (const k of shut.keys()) if (k.startsWith(`${code}:`)) shut.delete(k);
      post(room, all);
      if (no) return send(ws, { type: 'rejected', reason: no });
      const asked = m.type === 'music.request' && room.state.playlist.some((x) => x.id === m.id && x.title === `YouTube ${m.id}`) ? m.id : null;
      if (asked || m.type === 'playlist.add' || m.type === 'film.add') { const v = asked ?? youtubeId((m as { url: string }).url)!; songTitle(v).then((t) => { if (t) room.renameSong(v, t); }).catch(() => {}); }
    };
    early.forEach(ready);
  });

  /** Lo ya averiguado, para no preguntar dos veces por el mismo video. Si falló, se reintenta a los diez minutos. */
  const tempos = new Map<string, { at: number; bpm: Promise<number | null> }>();
  const measure = (room: Room) => {
    for (const id of room.unmeasured()) {
      let known = tempos.get(id);
      if (known && Date.now() - known.at < 600_000) continue;
      if (tempos.size >= 500) tempos.delete(tempos.keys().next().value!);
      tempos.set(id, (known = { at: Date.now(), bpm: songTempo(id).catch(() => null) }));
      // La canción puede estar esperando en más de una sala.
      void known.bpm.then((bpm) => { if (bpm) for (const r of live.keys()) if (r.unmeasured().includes(id)) r.setBeat(id, bpm); });
    }
  };
  const dirty = new Set<Room>();
  let before = performance.now();
  const ticker = setInterval(() => {
    const now = performance.now(), dt = Math.min((now - before) / 1000, 0.5); before = now;
    for (const [room, all] of live) {
      const state = room.drainState(), players = room.drainPlayers(now);
      if (state) { broadcast(all, { type: 'state', state: forAll(state) }); dirty.add(room); measure(room); }
      const homes = room.drainHomes(); if (homes) broadcast(all, { type: 'homes', homes });
      let crowd = crowds.get(room); if (!crowd) crowds.set(room, (crowd = new Crowd()));
      const news = crowd.next(players, all.keys(), now), whole = news.all && JSON.stringify(news.all), list = players && [...all.values()].some((c) => dated.has(c)) ? JSON.stringify({ type: 'players', players }) : null;
      for (const [id, c] of all) {
        if (c.readyState !== WebSocket.OPEN) continue;
        if (dated.has(c)) { if (list) c.send(list); continue; }
        if (whole) c.send(whole);
        const moves = news.moves.get(id); if (moves) send(c, { type: 'moves', moves });
      }
      post(room, all);
      const ball = room.tick(dt); if (ball) broadcast(all, { type: 'ball', ball });
      if (room.drainShow()) broadcast(all, { type: 'fireworks' });
    }
  }, TICK_MS);
  const saver = setInterval(() => { for (const r of dirty) void rooms.save(r); dirty.clear(); void rooms.savePeople(); }, 2000);
  const sweeper = setInterval(() => { for (const l of limits) l.sweep(); for (const [k, until] of shut) if (until < Date.now()) shut.delete(k); void rooms.sweep((code) => [...live.keys()].some((r) => r.state.code === code)); }, 10 * MINUTE);
  // Quien perdió la conexión sin avisar no debe quedar como un fantasma.
  const pinger = setInterval(() => { for (const c of wss.clients) { if (!alive.has(c)) { c.terminate(); continue; } alive.delete(c); c.ping(); } }, 15_000);

  return {
    http,
    /** Cuántas personas hay conectadas. */
    get online() { return wss.clients.size; },
    async close() {
      clearInterval(ticker); clearInterval(saver); clearInterval(pinger); clearInterval(sweeper);
      const open = [...live.keys()];
      live.clear(); // Las despedidas que lleguen ahora ya no tienen que guardar nada.
      await Promise.all([rooms.savePeople(), ...open.map((r) => rooms.save(r))]);
      for (const c of wss.clients) c.terminate();
      wss.close();
      await new Promise((r) => http.close(r));
    },
  };
}
