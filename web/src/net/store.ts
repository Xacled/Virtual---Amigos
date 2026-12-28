import { type AvatarLook, type BallState, type ClientMessage, type FloorId, type Player, type RoomState, type ServerMessage, type VoiceMode, type VoiceSignal, cleanCode, floorAt } from '@la-ofi/core';

/** idle = todavía no elegiste sala. missing y full no se reintentan. */
export type Connection = 'idle' | 'connecting' | 'online' | 'offline' | 'missing' | 'full';
/** Quién está y en qué piso. Cambia mucho menos que las posiciones, así la interfaz no se redibuja a cada paso. */
export interface Person { id: string; name: string; look: AvatarLook; owner: string; floor: FloorId; seated: boolean; voice: VoiceMode | null }

/** Clave secreta de este navegador: con ella se recupera el puesto al volver. */
function ownToken(): string {
  const make = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('');
  try { let t = localStorage.getItem('la-ofi-clave'); if (!t) localStorage.setItem('la-ofi-clave', (t = make())); return t; } catch { return make(); }
}

/** La sala vista desde este navegador. La usan por igual React y Phaser. */
export class RoomStore {
  state: RoomState | null = null;
  connection: Connection = 'idle';
  code: string | null = null;
  players: Player[] = [];
  people: Person[] = [];
  /** Id de tu muñeco, cuando ya entraste. */
  me: string | null = null;
  /** Tu huella pública en esta sala. */
  owner: string | null = null;
  rejection: { text: string; n: number } | null = null;
  /** Avisos de otro navegador para conectarse por voz. */
  onSignal: ((from: string, data: VoiceSignal) => void) | null = null;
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

  /** La hora del servidor: los relojes de tus amigos pueden no coincidir. */
  now() { return Date.now() + this.skew; }
  get myDesk() { return this.state?.desks.find((d) => d.owner === this.owner) ?? null; }

  open(raw: string) {
    this.close();
    this.code = cleanCode(raw); this.connection = 'connecting';
    history.replaceState(null, '', `?sala=${this.code}`);
    this.dial(); this.ping();
  }
  /** Vuelve a la pantalla de inicio. */
  close() {
    clearTimeout(this.timer);
    const ws = this.ws; this.ws = null; ws?.close();
    Object.assign(this, { state: null, connection: 'idle', code: null, players: [], people: [], me: null, owner: null, wanted: null, spot: null, seat: null, rejection: null, retry: 500 });
    history.replaceState(null, '', location.pathname); this.ping();
  }
  private dial() {
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?sala=${this.code}`));
    ws.onmessage = (e) => { if (this.ws === ws) this.receive(JSON.parse(e.data)); };
    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.connection = e.code === 4404 ? 'missing' : e.code === 4429 ? 'full' : 'offline';
      if (this.connection === 'offline') { this.timer = window.setTimeout(() => this.dial(), this.retry); this.retry = Math.min(this.retry * 2, 8000); }
      this.ping();
    };
  }
  send(m: ClientMessage) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  join(name: string, look: AvatarLook) { this.wanted = { name, look }; this.send({ type: 'player.join', name, look, token: this.token }); }
  /** Lo que hace tu muñeco. Se recuerda dónde está para volver ahí tras un corte. */
  act(m: ClientMessage) {
    if (!this.me) return;
    if (m.type === 'player.move') { this.spot = { x: m.x, y: m.y }; this.seat = null; } else if (m.type === 'player.sit') this.seat = m.seat;
    this.send(m);
  }
  notice(text: string) { this.rejection = { text, n: ++this.n }; this.ping(); }

  private receive(m: ServerMessage) {
    switch (m.type) {
      case 'hello':
        this.you = m.you; this.skew = m.now - Date.now(); this.state = m.state; this.me = null; this.connection = 'online'; this.retry = 500; this.setPlayers(m.players);
        if (this.wanted) this.send({ type: 'player.join', ...this.wanted, token: this.token, ...this.spot });
        break;
      case 'joined': {
        const back = !this.me && this.seat !== null;
        this.me = this.you; this.owner = m.owner;
        if (back) this.send({ type: 'player.sit', seat: this.seat! });
        break;
      }
      case 'state': this.state = m.state; break;
      case 'players': this.setPlayers(m.players); break;
      case 'ball': this.ball = m.ball; return;
      case 'fireworks': this.shows++; return;
      case 'voice.signal': this.onSignal?.(m.from, m.data); return;
      case 'rejected': return this.notice(m.reason);
    }
    this.ping();
  }
  private setPlayers(players: Player[]) {
    this.players = players;
    const people = players.map(({ id, name, look, owner, x, seat, voice }): Person => ({ id, name, look, owner, floor: floorAt(x).id, seated: seat !== null, voice }));
    if (JSON.stringify(people) !== JSON.stringify(this.people)) this.people = people;
  }
}

/** Pide una sala nueva y devuelve su código. */
export async function createRoom(name: string): Promise<string> {
  let res: Response;
  try { res = await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) }); } catch { throw new Error('No hay conexión con el juego. Fijate que esté prendido.'); }
  const body = (await res.json().catch(() => ({}))) as { code?: string; error?: string };
  if (!body.code) throw new Error(body.error ?? 'No se pudo crear la sala. Probá de nuevo.');
  return body.code;
}
