import { Ball } from './ball';
import { CORRIDOR, DESKS, GRID_H, SEATS, buildWalkable, throughPortal } from './office';
import { MAX } from './messages';
import type { ClientMessage, Facing, Player, RoomCommand, RoomState } from './types';
import { youtubeId } from './youtube';

/** Un puesto por persona: entran tantos como escritorios. */
export const MAX_PLAYERS = DESKS.length;
const MAX_SONGS = 50, CHAT_LINES = 60, WAVE_MS = 1600;
const START = { x: CORRIDOR.x + CORRIDOR.w - 1.5, y: 16.6 };
/** Un mensaje largo queda más tiempo a la vista. */
const bubbleMs = (text: string) => 3500 + text.length * 60;
type Live = Player & { bubbleUntil: number; emoteUntil: number };
/** Las salas guardadas antes de que existiera el cine no traen `films`. */
export type SavedRoom = Pick<RoomState, 'code' | 'name' | 'desks' | 'playlist'> & Partial<Pick<RoomState, 'films'>>;
type Action = Exclude<ClientMessage, { type: 'player.join' | 'voice.signal' }>;

/** Una oficina compartida: quién está, qué puesto tiene cada uno y qué suena. */
export class Room {
  private players = new Map<string, Live>();
  private walk = buildWalkable();
  private moved = false;
  private changed = false;
  private line = 0;
  readonly ball = new Ball();
  private ballMoved = false;
  private show = false;
  private nextShow = 0;
  readonly state: RoomState;

  constructor(saved: SavedRoom) { this.state = { films: [], ...structuredClone(saved), lounge: { track: null, video: null }, cinema: null, chat: [] }; }
  static fresh(code: string, name: string): Room { return new Room({ code, name, desks: [], playlist: [] }); }
  save(): SavedRoom { const { code, name, desks, playlist, films } = this.state; return structuredClone({ code, name, desks, playlist, films }); }

  get size() { return this.players.size; }
  has(id: string) { return this.players.has(id); }
  list(): Player[] { return [...this.players.values()].map(({ bubbleUntil: _b, emoteUntil: _e, ...p }) => p); }
  /** La lista completa si alguien cambió. */
  drainPlayers(now: number): Player[] | null {
    for (const p of this.players.values()) {
      if (p.bubble && now > p.bubbleUntil) { p.bubble = null; this.moved = true; }
      if (p.emote && now > p.emoteUntil) { p.emote = null; this.moved = true; }
    }
    if (!this.moved) return null;
    this.moved = false;
    return this.list();
  }
  drainState(): RoomState | null { if (!this.changed) return null; this.changed = false; return this.state; }

  /** Avanza la pelota. Devuelve su estado si cambió. */
  tick(dt: number) { const moved = this.ball.step(dt) || this.ballMoved; this.ballMoved = false; return moved ? this.ball.state : null; }
  drainShow() { const s = this.show; this.show = false; return s; }

  private free(x: number, y: number) { return y >= 0 && y < GRID_H && x >= 0 && !!this.walk[Math.floor(y)][Math.floor(x)]; }
  private deskAt(owner: string) { return this.state.desks.find((d) => d.owner === owner); }

  /** Devuelve el motivo si no se pudo. Volver a entrar sirve para cambiar de aspecto sin moverse. */
  join(id: string, m: Extract<ClientMessage, { type: 'player.join' }>, owner: string, now: number): string | null {
    const old = this.players.get(id);
    if (!old && this.players.size >= MAX_PLAYERS) return 'La sala está llena';
    if (old) Object.assign(old, { name: m.name, look: m.look });
    else {
      const at = m.x !== undefined && m.y !== undefined && this.free(m.x, m.y) ? { x: m.x, y: m.y } : START;
      this.players.set(id, { id, name: m.name, look: m.look, owner, ...at, facing: 'down', moving: false, seat: null, emote: 'wave', bubble: null, voice: null, bubbleUntil: 0, emoteUntil: now + WAVE_MS });
    }
    const mine = this.deskAt(owner);
    if (mine && mine.name !== m.name) { mine.name = m.name; this.changed = true; }
    this.moved = true;
    return null;
  }
  /** Solo se conectan por voz dos personas que la prendieron. */
  canTalk(a: string, b: string) { return a !== b && !!this.players.get(a)?.voice && !!this.players.get(b)?.voice; }
  leave(id: string) { if (this.players.delete(id)) this.moved = true; }

  /** Aplica lo que hace alguien que ya entró. now es un reloj parejo; date, la hora real. */
  handle(id: string, m: Action, now: number, date: number): string | null {
    const p = this.players.get(id);
    if (!p) return 'Primero entrá con tu muñeco';
    if (!m.type.startsWith('player.')) return this.command(p, m as RoomCommand, date);
    switch (m.type) {
      case 'player.move': {
        // Un salto grande solo vale por el ascensor o la puerta de calle, y nunca a través de una pared.
        if (!this.free(m.x, m.y) || (Math.hypot(m.x - p.x, m.y - p.y) > 4 && !throughPortal(p, m))) return null;
        Object.assign(p, { x: m.x, y: m.y, facing: m.facing, moving: m.moving, seat: null });
        if (m.moving) { p.emote = null; if (this.ball.near(p.x, p.y, 0.8)) { this.ball.kick(p.x, p.y, 7); this.ballMoved = true; } }
        break;
      }
      case 'player.sit': {
        const s = SEATS[m.seat];
        if (Math.hypot(s.tile.x + 0.5 - p.x, s.tile.y + 0.8 - p.y) > 4) return null;
        if ([...this.players.values()].some((q) => q !== p && q.seat === m.seat)) return 'Ese lugar está ocupado';
        const claim = s.desk && this.state.desks.find((d) => d.desk === s.desk);
        if (claim && claim.owner !== p.owner) return `Ese es el puesto de ${claim.name}`;
        Object.assign(p, { x: s.tile.x + 0.5, y: s.tile.y + 0.8, facing: s.facing, moving: false, seat: m.seat, emote: null });
        break;
      }
      case 'player.emote':
        if (p.seat !== null && m.emote === 'dance') return null;
        p.emote = m.emote; p.emoteUntil = m.emote === 'dance' ? Infinity : now + WAVE_MS * (m.emote === 'sip' ? 2 : 1); break;
      case 'player.five': {
        const q = this.players.get(m.id);
        if (!q || q === p) return null;
        if (Math.hypot(q.x - p.x, q.y - p.y) > 3) return `${q.name} está lejos`;
        const dx = q.x - p.x, dy = q.y - p.y, [mine, yours]: [Facing, Facing] = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : dy > 0 ? ['down', 'up'] : ['up', 'down'];
        for (const [who, facing] of [[p, mine], [q, yours]] as const) { who.emote = 'five'; who.emoteUntil = now + WAVE_MS; if (who.seat === null) who.facing = facing; }
        break;
      }
      case 'player.roll': this.say(p, `🎲 Saqué un ${1 + Math.floor(Math.random() * 6)}`, now, date); break;
      case 'player.kick': if (!this.ball.near(p.x, p.y, 1.8)) return null; this.ball.kick(p.x, p.y, 14); this.ballMoved = true; return null;
      case 'player.score': this.ball.clear(); this.ballMoved = true; return null;
      case 'player.fireworks': if (now < this.nextShow) return 'Los fuegos se están recargando'; this.nextShow = now + 5000; this.show = true; return null;
      case 'player.voice': p.voice = m.voice; break;
      case 'player.say': this.say(p, m.text, now, date); break;
    }
    this.moved = true;
    return null;
  }

  private say(p: Live, text: string, now: number, date: number) {
    p.bubble = text; p.bubbleUntil = now + bubbleMs(text);
    this.state.chat = [...this.state.chat, { id: ++this.line, name: p.name, text, at: date }].slice(-CHAT_LINES); this.changed = true;
  }
  private command(p: Live, c: RoomCommand, date: number): string | null {
    const s = this.state;
    switch (c.type) {
      case 'room.rename': s.name = c.name; break;
      case 'desk.claim': {
        const taken = s.desks.find((d) => d.desk === c.desk);
        if (taken && taken.owner !== p.owner) return `Ese es el puesto de ${taken.name}`;
        const seat = SEATS.findIndex((x) => x.desk === c.desk);
        if ([...this.players.values()].some((q) => q !== p && q.seat === seat)) return 'Hay alguien sentado ahí';
        s.desks = [...s.desks.filter((d) => d.owner !== p.owner), { desk: c.desk, owner: p.owner, name: p.name, title: c.title || `Puesto de ${p.name}`.slice(0, MAX.title) }];
        break;
      }
      case 'desk.leave': if (!this.deskAt(p.owner)) return null; s.desks = s.desks.filter((d) => d.owner !== p.owner); break;
      case 'playlist.add': case 'film.add': {
        const list = c.type === 'film.add' ? 'films' : 'playlist', id = youtubeId(c.url), old = id && s[list].find((x) => x.id === id);
        if (!id) return 'Ese link no es de un video de YouTube';
        if (old && !old.broken) return 'Ese video ya está en la lista';
        if (!old && s[list].length >= MAX_SONGS) return `La lista está llena: entran ${MAX_SONGS} videos`;
        s[list] = [...s[list].filter((x) => x.id !== id), { id, title: `YouTube ${id}` }];
        break;
      }
      case 'playlist.remove':
        if (s.lounge.video?.id === c.id) this.next(c.id, date);
        s.playlist = s.playlist.filter((x) => x.id !== c.id);
        if (s.lounge.video?.id === c.id) s.lounge = { track: null, video: null };
        break;
      case 'music.set': s.lounge = { track: c.track, video: null }; break;
      case 'music.video':
        if (!s.playlist.some((x) => x.id === c.id)) return 'Ese video no está en la lista';
        s.lounge = { track: null, video: { id: c.id, startedAt: date } }; break;
      case 'music.next':
        if (s.lounge.video?.id !== c.id || s.lounge.video.startedAt !== c.startedAt) return null;
        this.next(c.id, date); break;
      case 'music.failed':
        if (s.lounge.video?.id !== c.id) return null;
        s.playlist = s.playlist.map((x) => (x.id === c.id ? { ...x, broken: true } : x));
        this.next(c.id, date); break;
      case 'film.remove':
        s.films = s.films.filter((x) => x.id !== c.id);
        if (s.cinema?.id === c.id) s.cinema = null;
        break;
      case 'cinema.play':
        if (!s.films.some((x) => x.id === c.id)) return 'Ese video no está en la lista';
        s.cinema = { id: c.id, startedAt: date }; break;
      case 'cinema.stop': if (!s.cinema || (c.startedAt !== undefined && c.startedAt !== s.cinema.startedAt)) return null; s.cinema = null; break;
      case 'cinema.failed':
        if (s.cinema?.id !== c.id) return null;
        s.films = s.films.map((x) => (x.id === c.id ? { ...x, broken: true } : x)); s.cinema = null; break;
    }
    this.changed = true;
    return null;
  }
  /** Sigue con el próximo video de la lista; si ninguno sirve, para. */
  private next(after: string, date: number) {
    const all = this.state.playlist, from = all.findIndex((x) => x.id === after);
    const n = [...all.slice(from + 1), ...all.slice(0, from + 1)].find((x) => !x.broken);
    this.state.lounge = { track: null, video: n ? { id: n.id, startedAt: date } : null };
  }
  /** El título llega después, cuando el servidor lo averigua. */
  renameSong(id: string, title: string) {
    const clean = title.replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!clean) return;
    for (const list of ['playlist', 'films'] as const) this.state[list] = this.state[list].map((x) => (x.id === id ? { ...x, title: clean } : x));
    this.changed = true;
  }
}
