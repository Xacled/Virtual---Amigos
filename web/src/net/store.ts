import { type Card, type AvatarLook, type BallState, CODE_CHARS, type ChatLine, type ClientMessage, type Facing, type DoorId, type FloorId, type Me, type OpenRoom, type Order, type Task, type Player, type Profile, type RoomState, type ServerMessage, type VoiceMode, type VoiceSignal, type HomeClaim, MAX, type Outcast, cleanCode, floorAt, homeAt } from '@la-ofi/core';
import { human, useCheck } from './humano';

/** idle = todavía no elegiste sala. missing y full no se reintentan. */
export type Connection = 'idle' | 'connecting' | 'online' | 'offline' | 'missing' | 'full' | 'moved' | 'out';
/** Quién está y en qué piso. Cambia mucho menos que las posiciones, así la interfaz no se redibuja a cada paso. */
export interface Person { id: string; name: string; look: AvatarLook; owner: string; floor: FloorId; seated: boolean; voice: VoiceMode | null; away: boolean }

const KEY = 'la-ofi-clave', /** El código de quien jugaba acá antes de entrar con una cuenta. */ BEFORE = 'la-ofi-clave-antes', /** Está cuando entró con una cuenta. */ SESSION = 'la-ofi-sesion', grouped = (v: string) => v.match(/.{4}/g)!.join('-');
/** Clave secreta de este navegador: es el código personal con el que se recuperan el personaje y el puesto. */
function ownToken(): string {
  // Los bytes de 248 para arriba se descartan: así todas las letras salen igual de seguido.
  const make = () => { let out = ''; while (out.length < 16) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && out.length < 16) out += CODE_CHARS[b % 31]; return grouped(out); };
  try { let t = localStorage.getItem(KEY); if (!t) localStorage.setItem(KEY, (t = make())); return t; } catch { return make(); }
}

/** El código como lo escribió alguien, en su forma exacta. Los primeros navegadores tienen uno de 36 letras y números. */
function typedKey(raw: string): string | null {
  const v = raw.replace(/[^a-z0-9]/gi, '');
  return /^[0-9a-f]{36}$/i.test(v) ? v.toLowerCase() : v.length === 16 ? grouped(v.toUpperCase()) : null;
}

const MUTED = 'la-ofi-callados';
const savedMuted = (): string[] => { try { const s = JSON.parse(localStorage.getItem(MUTED) ?? '[]'); return Array.isArray(s) ? s : []; } catch { return []; } };
const CHAT = 'la-ofi-chat', CHAT_LINES = 300;
function savedChat(code: string): ChatLine[] {
  try { const s = JSON.parse(sessionStorage.getItem(CHAT) ?? 'null'); return s?.code === code && Array.isArray(s.lines) ? s.lines : []; } catch { return []; }
}

/** La sala vista desde este navegador. La usan por igual React y Phaser. */
/** Cada cuánto avisa que sigue ahí. */
const HERE_MS = 4 * 60_000;
export class RoomStore {
  state: RoomState | null = null;
  /** Lo que se habló desde que entraste. Lo guarda esta pestaña, para no perderlo al recargar. */
  chat: ChatLine[] = [];
  connection: Connection = 'idle';
  code: string | null = null;
  players: Player[] = [];
  people: Person[] = [];
  /** Id de tu muñeco, cuando ya entraste. */
  me: string | null = null;
  /** Tu huella pública en esta sala. */
  owner: string | null = null;
  /** A quiénes silenciaste, por su huella. Cada sala da otras, así que alcanza con una lista. */
  muted: ReadonlySet<string> = new Set(savedMuted());
  /** A quiénes sacaste de esta sala, si la creaste tú. */
  outs: Outcast[] = [];
  rejection: { text: string; n: number } | null = null;
  /** Tu personaje, el mismo en todas las salas, y el pedido que llevás en esta. */
  profile: Profile | null = null;
  order: Order | null = null;
  /** La última tarea de la oficina que te dieron. */
  task: Task | null = null;
  away = false;
  /** El servidor ya dijo si tenés un personaje. */
  recalled = false;
  recoverError = '';
  /** Alguien espera que le contestes si querés bailar. */
  invite: { from: string; name: string } | null = null;
  private inviteTimer = 0;
  /** Aceptaron bailar: hay que ir a ese lugar de la pista. */
  onDuo: ((at: { x: number; y: number; facing: Facing }) => void) | null = null;
  gain: { coins: number; n: number } | null = null;
  /** El último perfil que se pidió. */
  card: (Card & { id: string }) | null = null;
  /** Avisos de otro navegador para conectarse por voz. */
  onSignal: ((from: string, data: VoiceSignal) => void) | null = null;
  /** Voz que llega por el servidor. */
  onVoice: ((from: string, sound: Uint8Array<ArrayBuffer>) => void) | null = null;
  /** Cambian muy seguido: las mira el mapa en cada cuadro, sin avisarle a la interfaz. */
  ball: BallState | null = null;
  shows = 0;
  private you = '';
  private skew = 0;
  private wanted: { name: string; look: AvatarLook } | null = null;
  private spot: { x: number; y: number } | null = null;
  private seat: number | null = null;
  private token = ownToken();
  private ws: WebSocket | null = null;
  private retry = 500;
  private timer = 0;
  private n = 0;
  private listeners = new Set<() => void>();
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  private ping() { for (const f of this.listeners) f(); }

  get key() { return this.token; }
  /** Con qué cuentas se puede entrar, y con cuál entró. */
  doors: DoorId[] = []; link: DoorId | null = null;
  /** Cómo salió la última vez que se quiso entrar con una cuenta. */
  doorNote: { ok: boolean; text: string } | null = null;
  /** Se va a Google o a Discord. Al volver, la página se carga de nuevo. */
  async leaveFor(door: DoorId) {
    const r = await post<{ url?: string; error?: string }>('/api/cuenta/salir', { door, token: this.token, room: this.code }).catch(() => null);
    if (r?.url) { location.href = r.url; await new Promise((ok) => setTimeout(ok, 4000)); return; }
    this.doorNote = { ok: false, text: r?.error ?? 'Sin conexión. Prueba de nuevo' }; this.ping();
  }
  /** Volvió de Google o Discord: toma el código personal de esa cuenta. El que había acá se guarda, por si cierra sesión. */
  async comeBack(how: string) {
    const r = how === 'si' ? await post<{ token?: string; keep?: boolean }>('/api/cuenta/recibir', {}).catch(() => null) : null;
    if (!r?.token) { this.doorNote = { ok: false, text: 'No se pudo entrar con esa cuenta. Prueba de nuevo.' }; return; }
    try { if (r.keep) localStorage.setItem(BEFORE, this.token); localStorage.setItem(KEY, r.token); } catch { /* sin almacenamiento */ }
    this.token = r.token; this.doorNote = { ok: true, text: 'Listo, ya entraste con tu cuenta.' };
  }
  /** Este navegador deja de usar la cuenta. Vuelve a quien jugaba antes acá, o empieza de cero. El progreso queda en la cuenta. */
  signOut() {
    try { const old = localStorage.getItem(BEFORE); localStorage.removeItem(BEFORE); localStorage.removeItem(SESSION); if (old) localStorage.setItem(KEY, old); else localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ }
    location.href = '/';
  }
  private take(m: Me) { this.profile = m.profile; this.doors = m.doors ?? []; this.link = m.link ?? null; useCheck(m.check ?? null);
    // index.html lo mira para saltear la página de inicio.
    try { if (this.link) localStorage.setItem(SESSION, '1'); else localStorage.removeItem(SESSION); } catch { /* sin almacenamiento */ }
  }
  /** Ya pidió entrar y espera la respuesta. */
  get entering() { return !!this.wanted; }
  /** Pregunta por tu personaje; insiste hasta que el juego responda. */
  async start(wait = 500): Promise<void> {
    try { this.take(await askMe({ token: this.token })); this.recalled = true; this.ping(); } catch { setTimeout(() => void this.start(Math.min(wait * 2, 8000)), wait); }
  }
  /** Crea tu personaje o lo cambia. Devuelve el motivo si no se pudo. */
  async saveMe(name: string, look: AvatarLook): Promise<string | null> {
    try { const pass = this.profile ? undefined : await human().catch((e: Error) => e); if (pass instanceof Error) return pass.message;
      const r = await askMe({ token: this.token, name, look, human: pass }); if (!r.profile) return r.error ?? 'No se pudo guardar'; this.take(r); this.ping(); return null; } catch { return 'Sin conexión. Prueba de nuevo'; }
  }
  /** Cambia al personaje de ese código, si existe. */
  async recover(raw: string): Promise<boolean> {
    const c = typedKey(raw), fail = (why: string) => { this.recoverError = why; this.ping(); return false; };
    if (!c) return fail('Ese código no está completo');
    let found: Me; try { found = await askMe({ token: c }); } catch { return fail('Sin conexión. Prueba de nuevo'); }
    if (!found.profile) return fail('No hay ningún personaje con ese código');
    this.token = c; try { localStorage.setItem(KEY, c); } catch { /* sin almacenamiento */ }
    this.take(found); this.recoverError = ''; this.ping(); return true;
  }

  /** La hora del servidor: los relojes de tus amigos pueden no coincidir. */
  now() { return Date.now() + this.skew; }
  /** De quién es la casa donde estás, o null si es la que está en venta. Y de quién es la próxima en la que vas a entrar. */
  visit: string | null = null; wish: string | null = null;
  /** La casa que se está mirando desde afuera, con la cámara. */
  peek: string | null = null;
  /** Qué casa de ese modelo se ve por dentro: la que visitas, o la que miras de lejos. */
  private shown(home: string) { return this.spot && homeAt(this.spot.x)?.id === home ? this.visit : this.peek; }
  private seen: { from: unknown[]; homes: HomeClaim[]; near: Player[] } | null = null;
  private get sight() {
    const from = [this.state?.homes, this.players, this.visit, this.peek, this.spot && homeAt(this.spot.x)], old = this.seen; if (old && from.every((x, i) => x === old.from[i])) return old;
    const homes = (this.state?.homes ?? []).filter((h) => h.owner === this.shown(h.home)), near = this.players.filter((p) => { const h = homeAt(p.x); return !h || p.id === this.me || (p.home ?? null) === this.shown(h.id); });
    return (this.seen = { from, near, homes: old && old.homes.length === homes.length && homes.every((h, i) => h === old.homes[i]) ? old.homes : homes });
  }
  /** Las casas como se ven por dentro: a lo sumo una de cada modelo. */
  get homes() { return this.sight.homes; }
  /** Los que se pueden ver: no están quienes están adentro de la misma casa, pero de otro dueño. */
  get near() { return this.sight.near; }
  homesAt(home: string) { return this.state?.homes.filter((h) => h.home === home) ?? []; }
  get myHome() { return this.state?.homes.find((h) => h.owner === this.owner) ?? null; }
  get myDesk() { return this.state?.desks.find((d) => d.owner === this.owner) ?? null; }

  /** Con enter, entra apenas abre. Sin eso, primero muestra quién está. */
  open(raw: string, enter = false) {
    this.close(); if (enter && this.profile) this.wanted = { name: this.profile.name, look: this.profile.look };
    this.code = cleanCode(raw); this.connection = 'connecting'; this.chat = savedChat(this.code);
    history.replaceState(null, '', `?sala=${this.code}`);
    this.dial(); this.ping();
  }
  /** Trae a tu muñeco de vuelta a esta pestaña, donde estaba. */
  resume() { if (this.connection !== 'moved') return; this.connection = 'connecting'; this.dial(); this.ping(); }
  /** Vuelve a la pantalla de inicio. */
  close() {
    clearTimeout(this.timer);
    const ws = this.ws; this.ws = null; ws?.close();
    Object.assign(this, { state: null, chat: [], connection: 'idle', code: null, players: [], people: [], me: null, owner: null, wanted: null, spot: null, visit: null, wish: null, peek: null, seat: null, rejection: null, retry: 500, order: null, task: null, away: false, recoverError: '', gain: null, invite: null, card: null, outs: [] });
    history.replaceState(null, '', location.pathname); this.ping();
  }
  private dial() {
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?sala=${this.code}&pasos`));
    ws.binaryType = 'arraybuffer';
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      if (typeof e.data === 'string') this.receive(JSON.parse(e.data));
      else { const b = new Uint8Array(e.data as ArrayBuffer); this.onVoice?.(String.fromCharCode(...b.subarray(0, 8)), b.slice(8)); }
    };
    // Estar quieto no manda nada, y el alojamiento gratis se duerme a los 15 minutos sin pedidos: mientras haya alguien en la sala, se le avisa.
    const here = window.setInterval(() => { if (ws.readyState === WebSocket.OPEN) void fetch('/api/health', { cache: 'no-store' }).catch(() => {}); }, HERE_MS);
    ws.onclose = (e) => { clearInterval(here); if (this.ws === ws) this.ended(e.code); };
  }
  private ended(code: number) {
    this.connection = code === 4404 ? 'missing' : code === 4429 ? 'full' : code === 4409 ? 'moved' : code === 4403 ? 'out' : 'offline'; if (this.connection === 'moved' || this.connection === 'out') this.me = null;
    if (this.connection === 'offline') { this.timer = window.setTimeout(() => this.dial(), this.retry); this.retry = Math.min(this.retry * 2, 8000); }
    this.ping();
  }
  send(m: ClientMessage) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  /** Manda un pedacito de voz a esas personas. Si la conexión viene atrasada, se saltea. */
  sendVoice(to: string[], sound: Uint8Array) {
    if (this.ws?.readyState !== WebSocket.OPEN || this.ws.bufferedAmount > 20_000) return;
    const b = new Uint8Array(1 + to.length * 8 + sound.length); b[0] = to.length;
    to.forEach((id, i) => { for (let k = 0; k < 8; k++) b[1 + i * 8 + k] = id.charCodeAt(k); });
    b.set(sound, 1 + to.length * 8); this.ws.send(b);
  }
  join(name: string, look: AvatarLook) { this.wanted = { name, look }; this.send({ type: 'player.join', name, look, token: this.token }); }
  /** Lo que hace tu muñeco. Se recuerda dónde está para volver ahí tras un corte. */
  act(m: ClientMessage) {
    if (!this.me) return;
    if (m.type === 'player.move') {
      const into = homeAt(m.x); if (into && into !== (this.spot && homeAt(this.spot.x))) this.visit = this.homesAt(into.id).some((h) => h.owner === this.wish) ? this.wish : null; if (into && this.visit) m = { ...m, home: this.visit };
      this.spot = { x: m.x, y: m.y }; this.seat = null; } else if (m.type === 'player.sit') this.seat = m.seat;
    this.send(m);
  }
  answer(yes: boolean) { const i = this.invite; if (!i) return; this.invite = null; clearTimeout(this.inviteTimer); this.act({ type: 'player.answer', id: i.from, yes }); this.ping(); }
  get isHost() { return !!this.owner && this.state?.host === this.owner; }
  /** Deja de ver lo que escribe y de escuchar a esa persona, o la vuelve a escuchar. */
  mute(owner: string) {
    const s = new Set(this.muted); if (!s.delete(owner)) s.add(owner); this.muted = new Set([...s].slice(-MAX.muted));
    try { localStorage.setItem(MUTED, JSON.stringify([...this.muted])); } catch { /* sin almacenamiento */ }
    this.sendMuted(); this.setPlayers(this.players); this.ping();
  }
  private sendMuted() { this.send({ type: 'player.mute', owners: [...this.muted] }); }
  /** Ausente: el personaje se queda donde está, con el 💤, y la sala sigue abierta. */
  setAway(away: boolean) { if (away === this.away || !this.me) return; this.away = away; this.send({ type: 'player.away', away }); this.ping(); }
  notice(text: string) { this.rejection = { text, n: ++this.n }; this.ping(); }

  private receive(m: ServerMessage) {
    switch (m.type) {
      case 'hello':
        this.you = m.you; this.skew = m.now - Date.now(); this.state = m.state; this.me = null; this.connection = 'online'; this.retry = 500; this.setPlayers(m.players);
        if (this.wanted) this.send({ type: 'player.join', ...this.wanted, token: this.token, ...this.spot, ...(this.visit && { home: this.visit }) });
        break;
      case 'profile': this.recalled = true; this.profile = m.profile; this.order = m.order; break;
      case 'chat':
        this.chat = [...this.chat, { ...m.line, id: (this.chat.at(-1)?.id ?? 0) + 1 }].slice(-CHAT_LINES);
        try { sessionStorage.setItem(CHAT, JSON.stringify({ code: this.code, lines: this.chat })); } catch { /* sin almacenamiento */ }
        break;
      case 'news': if (m.coins) this.gain = { coins: m.coins, n: ++this.n }; return this.notice(m.text);
      case 'joined': {
        const back = !this.me && this.seat !== null;
        this.me = this.you; this.owner = m.owner;
        if (back) this.send({ type: 'player.sit', seat: this.seat! });
        if (this.muted.size) this.sendMuted();
        if (this.away) this.send({ type: 'player.away', away: true });
        break;
      }
      // Las casas llegan aparte.
      case 'state': this.state = { ...m.state, homes: this.state?.homes ?? [] }; break;
      case 'homes': {
        if (!this.state) return; const had = this.myHome; this.state = { ...this.state, homes: m.homes }; const mine = this.myHome, at = this.spot && homeAt(this.spot.x);
        // La vendieron mientras estabas adentro, o compraste la que estabas mirando.
        if (this.visit && at && !m.homes.some((h) => h.owner === this.visit && h.home === at.id)) this.visit = null; else if (!had && mine && !this.visit && at?.id === mine.home) this.visit = mine.owner;
        break;
      }
      case 'outs': this.outs = m.outs; break;
      case 'players': this.setPlayers(m.players); break;
      case 'some': { const by = new Map(m.players.map((p) => [p.id, p])); this.setPlayers(this.players.map((p) => by.get(p.id) ?? p)); break; }
      case 'moves': { const by = new Map(m.moves.map((s) => [s[0], s])); this.setPlayers(this.players.map((p) => { const s = by.get(p.id); return s ? { ...p, x: s[1], y: s[2], facing: s[3], moving: s[4] > 0, run: s[4] > 1 } : p; })); break; }
      case 'task': this.task = m.task; break;
      case 'card': this.card = { id: m.id, ...m.card }; break;
      case 'ball': this.ball = m.ball; return;
      case 'fireworks': this.shows++; return;
      case 'invite': clearTimeout(this.inviteTimer); this.invite = { from: m.from, name: this.players.find((p) => p.id === m.from)?.name ?? 'Alguien' }; this.inviteTimer = window.setTimeout(() => { this.invite = null; this.ping(); }, m.ms); break;
      case 'duo': clearTimeout(this.inviteTimer); this.invite = null; this.onDuo?.(m); break;
      case 'voice.signal': this.onSignal?.(m.from, m.data); return;
      case 'bye': { const ws = this.ws; this.ws = null; ws?.close(); return this.ended(m.code); }
      case 'rejected': if (!this.me) this.wanted = null; return this.notice(m.reason);
    }
    this.ping();
  }
  private setPlayers(players: Player[]) {
    this.players = players = this.muted.size ? players.map((p) => (p.bubble && this.muted.has(p.owner) ? { ...p, bubble: null } : p)) : players;
    const people = players.map(({ id, name, look, owner, x, seat, voice, away }): Person => ({ id, name, look, owner, floor: floorAt(x).id, seated: seat !== null, voice, away: !!away }));
    if (this.invite && !players.some((p) => p.id === this.invite!.from)) this.invite = null;
    if (JSON.stringify(people) !== JSON.stringify(this.people)) this.people = people;
  }
}

async function post<T>(path: string, body: object): Promise<T & { error?: string }> {
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), r = (await res.json()) as T & { error?: string };
  if (res.status >= 500) throw new Error(r.error);
  return r;
}
const askMe = async (body: object) => { const r = await post<Me>('/api/me', body); return { ...r, profile: r.profile ?? null }; };

/** Las salas que cualquiera puede ver, o null si no se pudo preguntar. */
export async function openRooms(): Promise<OpenRoom[] | null> {
  try { const res = await fetch('/api/rooms', { cache: 'no-store' }); return res.ok ? ((await res.json()) as { rooms: OpenRoom[] }).rooms : null; } catch { return null; }
}
/** Pide una sala nueva y devuelve su código. */
export async function createRoom(name: string, open: boolean, token: string): Promise<string> {
  const pass = await human(); let res: Response;
  try { res = await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, open, token, human: pass }) }); } catch { throw new Error('No hay conexión con el juego. Revisa que esté encendido.'); }
  const body = (await res.json().catch(() => ({}))) as { code?: string; error?: string };
  if (!body.code) throw new Error(body.error ?? 'No se pudo crear la sala. Prueba de nuevo.');
  return body.code;
}
