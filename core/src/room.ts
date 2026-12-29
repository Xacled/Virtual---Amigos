import { Ball } from './ball';
import { DESKS, GRID_H, SEATS, THINGS, buildWalkable, inDisco, throughPortal } from './office';
import { MAX, isDance } from './messages';
import { ANCHOA, BAG, CATCHES, CLOTHES, COINS, DROPS, FISHING, INVITE, STALLS, TANO, TREATS, TREAT_MS, bagSize, dayOf, makeOrder, pickCatch, wearable } from './life';
import { People } from './people';
import { CITY, CITY_DANCE, CITY_THINGS } from './city';
import type { ClientMessage, Facing, Order, Player, Profile, RoomCommand, RoomState, ServerMessage, WorkMessage } from './types';
import { youtubeId } from './youtube';
import { hearing } from './voice';

/** Un puesto por persona: entran tantos como escritorios. */
export const MAX_PLAYERS = DESKS.length;
const FISH_SPOT = CITY_THINGS.find((t) => t.kind === 'fish')!, SHOP = CITY_THINGS.find((t) => t.kind === 'shop')!;
const MAX_SONGS = 50, WAVE_MS = 1600;
/** Se empieza en la Plaza Central. */
/** Cuánto espera respuesta una invitación a bailar. */
export const DUO_MS = 20_000;
/** Entre la fuente y los faroles, sin nada adelante. */
const START = { x: CITY + 42.5, y: 37.8 };
/** Hasta cuántos mensajes seguidos se pueden mandar, y cada cuánto se recupera uno. */
const CHAT_BURST = 5, CHAT_MS = 1500;
/** Un mensaje largo queda más tiempo a la vista. */
const bubbleMs = (text: string) => 3500 + text.length * 60;
type Live = Player & { bubbleUntil: number; emoteUntil: number; /** Cuándo pica, o hasta cuándo se puede tirar. */ biteAt: number; treatUntil: number; /** Clave de su ficha: secreta. */ card: string; /** Hasta qué cambio de su ficha sabe. */ rev: number };
/** Las salas guardadas antes de que existiera el cine no traen `films`. */
export type SavedRoom = Pick<RoomState, 'code' | 'name' | 'desks' | 'playlist'> & Partial<Pick<RoomState, 'films' | 'record'>>;
const TOO_FAST = 'Esperá un poquito para volver a escribir';
type Action = Exclude<ClientMessage, { type: 'player.join' | 'player.recall' | 'voice.signal' }>;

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
  private orders = new Map<string, Order>();
  private lastDrop = new Map<string, number>();
  /** Invitaciones a bailar, por invitado. no = ya dijo que no, y por un rato no se le insiste. */
  private invites = new Map<string, { from: string; until: number; no?: boolean }>();
  /** El lugar en la pista de quien baila en pareja. */
  private spots = new Map<string, { x: number; y: number }>();
  private chatty = new Map<string, { left: number; at: number }>();
  private mail: { to: string; m: ServerMessage }[] = [];
  /** Se cambia en las pruebas. */
  random = Math.random;

  constructor(saved: SavedRoom, private people = new People()) { this.state = { films: [], record: null, ...structuredClone(saved), lounge: { track: null, video: null }, cinema: null }; }
  static fresh(code: string, name: string, people?: People): Room { return new Room({ code, name, desks: [], playlist: [] }, people); }
  save(): SavedRoom { const { code, name, desks, playlist, films, record } = this.state; return structuredClone({ code, name, desks, playlist, films, record }); }

  get size() { return this.players.size; }
  has(id: string) { return this.players.has(id); }
  list(): Player[] { return [...this.players.values()].map(({ bubbleUntil: _b, emoteUntil: _e, biteAt: _t, treatUntil: _u, card: _c, rev: _r, ...p }) => p); }
  /** La lista completa si alguien cambió. */
  drainPlayers(now: number): Player[] | null {
    for (const p of this.players.values()) {
      if (p.bubble && now > p.bubbleUntil) { p.bubble = null; this.moved = true; }
      if (p.emote && now > p.emoteUntil) { p.emote = null; this.moved = true; }
      if (p.treat && now > p.treatUntil) { p.treat = null; this.moved = true; }
      if (p.job === 'fish' && now >= p.biteAt) { p.job = 'bite'; p.biteAt = now + FISHING.window; this.moved = true; }
      else if (p.job === 'bite' && now > p.biteAt) { p.job = null; this.moved = true; this.tell(p, 'Se escapó'); }
    }
    if (!this.moved) return null;
    this.moved = false;
    return this.list();
  }
  drainState(): RoomState | null { if (!this.changed) return null; this.changed = false; return this.state; }

  /** Avanza la pelota. Devuelve su estado si cambió. */
  tick(dt: number) { const moved = this.ball.step(dt) || this.ballMoved; this.ballMoved = false; return moved ? this.ball.state : null; }
  drainShow() { const s = this.show; this.show = false; return s; }

  /** Cartas para una sola persona: su ficha y sus novedades. */
  drainMail() {
    for (const p of this.players.values()) if (p.rev !== this.people.rev(p.card)) { p.rev = this.people.rev(p.card); this.mail.push({ to: p.id, m: { type: 'profile', profile: this.profile(p.card)!, order: this.orders.get(p.owner) ?? null } }); }
    const all = this.mail; this.mail = []; return all;
  }
  profile(card: string): Profile | null { const p = this.people.get(card); return p ? structuredClone(p) : null; }
  private tell(p: Live, text: string, coins?: number) { this.mail.push({ to: p.id, m: { type: 'news', text, ...(coins !== undefined && { coins }) } }); }

  private free(x: number, y: number) { return y >= 0 && y < GRID_H && x >= 0 && !!this.walk[Math.floor(y)][Math.floor(x)]; }
  private deskAt(owner: string) { return this.state.desks.find((d) => d.owner === owner); }

  /** Sus otras conexiones en esta sala: otra pestaña, o una que se cortó y todavía no se enteró. */
  twins(id: string, owner: string) { return [...this.players.values()].filter((p) => p.owner === owner && p.id !== id).map((p) => p.id); }
  /** Devuelve el motivo si no se pudo. Volver a entrar sirve para cambiar de aspecto sin moverse. owner es su huella en esta sala; key, la clave de su ficha. */
  join(id: string, m: Extract<ClientMessage, { type: 'player.join' }>, owner: string, now: number, date = Date.now(), key = owner): string | null {
    const old = this.players.get(id);
    if (!old && this.players.size >= MAX_PLAYERS) return 'La sala está llena';
    const card = this.people.ensure(key, m.name, m.look, date), born = !card.day;
    const look = wearable(m.look, card.wardrobe);
    Object.assign(card, { name: m.name, look, seen: date }); this.people.touch(key);
    if (old && old.card !== key) return 'Volvé a entrar a la sala';
    if (old) Object.assign(old, { name: m.name, look });
    else {
      this.people.enter(key);
      const at = m.x !== undefined && m.y !== undefined && this.free(m.x, m.y) ? { x: m.x, y: m.y } : START;
      this.players.set(id, { id, name: m.name, look, owner, ...at, facing: 'down', moving: false, seat: null, emote: 'wave', bubble: null, voice: null, job: this.orders.has(owner) ? 'order' : null, bubbleUntil: 0, emoteUntil: now + WAVE_MS, biteAt: 0, treat: null, treatUntil: 0, card: key, rev: -1 });
    }
    if (this.newDay(card, date)) { card.coins += COINS.daily; const p = this.players.get(id)!, all = born ? card.coins : COINS.daily; this.tell(p, born ? `Recibiste ${all} monedas para empezar` : `Premio del día: ${all} monedas`, all); }
    const mine = this.deskAt(owner);
    if (mine && mine.name !== m.name) { mine.name = m.name; this.changed = true; }
    this.moved = true;
    return null;
  }
  /** Al cambiar el día se puede volver a trabajar. */
  private newDay(p: Profile, date: number) { const day = dayOf(date); if (p.day === day) return false; p.day = day; p.earned = { order: 0, fish: 0 }; return true; }
  /** Solo se conectan por voz dos personas que la prendieron. */
  canTalk(a: string, b: string) { return a !== b && !!this.players.get(a)?.voice && !!this.players.get(b)?.voice; }
  /** La voz que pasa por el servidor solo le llega a quien la escucharía. */
  hears(from: string, to: string) { return this.canTalk(from, to) && hearing(this.players.get(from)!, this.players.get(to)!) > 0; }
  leave(id: string) { const p = this.players.get(id); if (!p) return; this.part(p); this.invites.delete(id); this.chatty.delete(id); this.players.delete(id); this.people.exit(p.card); this.moved = true; }

  /** Aplica lo que hace alguien que ya entró. now es un reloj parejo; date, la hora real. */
  handle(id: string, m: Action, now: number, date: number): string | null {
    const p = this.players.get(id);
    if (!p) return 'Primero entrá a la sala';
    if (m.type.startsWith('work.')) return this.work(p, m as WorkMessage, now, date);
    if (!m.type.startsWith('player.')) return this.command(p, m as RoomCommand, date);
    switch (m.type) {
      case 'player.move': {
        // Un salto grande solo vale por el ascensor o la puerta de calle, y nunca a través de una pared.
        if (!this.free(m.x, m.y) || (Math.hypot(m.x - p.x, m.y - p.y) > 4 && !throughPortal(p, m))) return null;
        if ((p.job === 'fish' || p.job === 'bite') && Math.hypot(m.x - p.x, m.y - p.y) > 0.05) p.job = null;
        Object.assign(p, { x: m.x, y: m.y, facing: m.facing, moving: m.moving, run: m.moving && !!m.run && p.job !== 'order', seat: null });
        if (m.moving) { if (isDance(p.emote)) this.part(p); p.emote = null; if (this.ball.near(p.x, p.y, 0.8)) { this.ball.kick(p.x, p.y, 7); this.ballMoved = true; } }
        break;
      }
      case 'player.sit': {
        const s = SEATS[m.seat];
        if (Math.hypot(s.tile.x + 0.5 - p.x, s.tile.y + 0.8 - p.y) > 4) return null;
        if ([...this.players.values()].some((q) => q !== p && q.seat === m.seat)) return 'Ese lugar está ocupado';
        const claim = s.desk && this.state.desks.find((d) => d.desk === s.desk);
        if (claim && claim.owner !== p.owner) return `Ese es el puesto de ${claim.name}`;
        if (p.job !== 'order') p.job = null;
        this.part(p);
        Object.assign(p, { x: s.tile.x + 0.5, y: s.tile.y + 0.8, facing: s.facing, moving: false, seat: m.seat, emote: null });
        break;
      }
      case 'player.emote':
        if (p.seat !== null && isDance(m.emote)) return null;
        p.emote = m.emote; p.emoteUntil = isDance(m.emote) || m.emote === 'laptop' ? Infinity : now + WAVE_MS * (m.emote === 'sip' ? 2 : 1);
        if (!isDance(m.emote)) this.part(p);
        // En pareja, si uno cambia de baile el otro lo sigue.
        else { const q = p.duo && this.players.get(p.duo); if (q && isDance(q.emote)) q.emote = m.emote; }
        break;
      case 'player.five': {
        const q = this.players.get(m.id);
        if (!q || q === p) return null;
        if (Math.hypot(q.x - p.x, q.y - p.y) > 3) return `${q.name} está lejos`;
        const dx = q.x - p.x, dy = q.y - p.y, [mine, yours]: [Facing, Facing] = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : dy > 0 ? ['down', 'up'] : ['up', 'down'];
        // Al otro no se le corta lo que está haciendo: solo se entera.
        const busy = !!q.duo || isDance(q.emote) || q.emote === 'laptop' || q.moving || q.job === 'fish' || q.job === 'bite';
        if (busy) this.tell(q, `${p.name} te quiso chocar los cinco`);
        this.part(p);
        for (const [who, facing] of busy ? [[p, mine]] as const : [[p, mine], [q, yours]] as const) { who.emote = 'five'; who.emoteUntil = now + WAVE_MS; if (who.seat === null) who.facing = facing; }
        break;
      }
      case 'player.invite': {
        const q = this.players.get(m.id), old = this.invites.get(m.id), mine = this.invites.get(p.id);
        if (!q || q === p || p.duo === q.id) return null;
        if (!inDisco(p) || !inDisco(q)) return 'Para bailar juntos tienen que estar en la discoteca';
        // Si justo te había invitado, es un sí.
        if (mine?.from === q.id && !mine.no && now <= mine.until) { this.invites.delete(p.id); return this.pair(q, p); }
        if (old && now <= old.until) return old.no ? `${q.name} ahora no quiere bailar` : old.from === p.id ? `Ya invitaste a ${q.name}` : `A ${q.name} ya lo están invitando`;
        this.invites.set(q.id, { from: p.id, until: now + DUO_MS }); this.mail.push({ to: q.id, m: { type: 'invite', from: p.id, ms: DUO_MS } }); this.tell(p, `Invitaste a bailar a ${q.name}`);
        return null;
      }
      case 'player.answer': {
        const i = this.invites.get(p.id), q = this.players.get(m.id);
        if (!i || i.from !== m.id || i.no || now > i.until || !q) return m.yes ? 'La invitación ya venció' : null;
        if (!m.yes) { this.invites.set(p.id, { from: m.id, until: now + DUO_MS, no: true }); this.tell(q, `${p.name} ahora no quiere bailar`); return null; }
        this.invites.delete(p.id);
        return inDisco(p) && inDisco(q) ? this.pair(q, p) : 'Para bailar juntos tienen que estar en la discoteca';
      }
      case 'player.roll': if (!this.mayTalk(p, now)) return TOO_FAST; this.say(p, `🎲 Saqué un ${1 + Math.floor(Math.random() * 6)}`, now, date); break;
      case 'player.kick': if (!this.ball.near(p.x, p.y, 1.8)) return null; this.ball.kick(p.x, p.y, 14); this.ballMoved = true; return null;
      case 'player.score': this.ball.clear(); this.ballMoved = true; return null;
      case 'player.fireworks': if (now < this.nextShow) return 'Esperá unos segundos'; this.nextShow = now + 5000; this.show = true; return null;
      case 'player.voice': p.voice = m.voice; break;
      case 'player.say': if (!this.mayTalk(p, now)) return TOO_FAST; this.say(p, m.text, now, date); break;
    }
    this.moved = true;
    return null;
  }

  /** Trabajos y compras. La plata sale siempre de acá, nunca de lo que diga el navegador. */
  private work(p: Live, m: WorkMessage, now: number, date: number): string | null {
    const me = this.people.get(p.card)!, near = (t: { x: number; y: number }, reach = 3.5) => Math.hypot(t.x + 0.5 - p.x, t.y + 0.8 - p.y) <= reach, order = this.orders.get(p.owner);
    this.newDay(me, date);
    const earn = (job: 'order' | 'fish', n: number) => { me.coins += n; me.earned[job] += n; this.people.touch(p.card); };
    const carry = (job: 'order' | null) => { for (const q of this.players.values()) if (q.owner === p.owner) q.job = job; this.moved = true; this.people.touch(p.card); };
    switch (m.type) {
      case 'work.order': {
        if (!near(TANO)) return 'Los pedidos se los da el Tano, en su puesto';
        if (order) return 'Primero entregá el pedido que tenés';
        if (me.earned.order >= COINS.cap) return 'Por hoy el Tano no tiene más pedidos. Volvé mañana';
        const o = makeOrder(this.random(), this.random(), date, this.lastDrop.get(p.owner));
        this.lastDrop.set(p.owner, o.to); this.orders.set(p.owner, o); carry('order'); return null;
      }
      case 'work.leave': if (order) { this.orders.delete(p.owner); carry(null); } return null;
      case 'work.deliver': {
        if (!order) return 'No tenés ningún pedido';
        const to = DROPS[order.to]; if (!near(to)) return `Este pedido es para ${to.name}`;
        const quick = date <= order.until, all = order.pay + (quick ? order.tip : 0);
        this.orders.delete(p.owner); me.done.order++; earn('order', all); carry(null);
        this.tell(p, quick ? `Entregado: ${order.pay} monedas y ${order.tip} de propina` : `Entregado: ${order.pay} monedas`, all); return null;
      }
      case 'work.cast':
        if (!near(FISH_SPOT)) return 'Para pescar, andá a la punta del muelle';
        if (p.job === 'order') return 'Primero entregá el pedido que tenés';
        if (p.job) return null;
        if (bagSize(me) >= BAG) return 'Tenés la mochila llena. Vendele a Don Anchoa';
        p.job = 'fish'; p.facing = 'down'; p.moving = false; p.emote = null; p.biteAt = now + FISHING.min + this.random() * (FISHING.max - FISHING.min); this.moved = true; return null;
      case 'work.pull': {
        if (p.job !== 'fish' && p.job !== 'bite') return null;
        const early = p.job === 'fish'; p.job = null; this.moved = true;
        if (early) { this.tell(p, 'Tiraste antes de tiempo'); return null; }
        const c = pickCatch(this.random()); me.items[c.id] = (me.items[c.id] ?? 0) + 1; me.done.fish++; this.people.touch(p.card);
        this.tell(p, `${c.icon} Pescaste ${c.a}`); return null;
      }
      case 'work.sell': {
        if (!near(ANCHOA)) return 'La pesca se la vendés a Don Anchoa, en el muelle';
        if (!CATCHES.some((c) => me.items[c.id])) return 'No tenés nada para vender';
        if (me.earned.fish >= COINS.cap) return 'Don Anchoa ya compró bastante por hoy. Volvé mañana';
        let sum = 0, n = 0;
        for (const c of [...CATCHES].sort((a, b) => b.price - a.price)) while (me.items[c.id] && me.earned.fish + sum < COINS.cap) { sum += c.price; n++; if (!--me.items[c.id]) delete me.items[c.id]; }
        earn('fish', sum); this.tell(p, `Vendiste ${n} ${n === 1 ? 'cosa' : 'cosas'} por ${sum} ${sum === 1 ? 'moneda' : 'monedas'}`, sum); return null;
      }
      case 'work.treat': {
        const c = TREATS.find((x) => x.id === m.item)!, q = m.to && m.to !== p.id ? this.players.get(m.to) : p;
        if (!THINGS.some((t) => t.stall && STALLS[t.stall].items.includes(c.id) && near(t))) return 'Eso se compra en su puesto';
        if (!q) return 'Esa persona ya se fue';
        if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) > INVITE) return `${q.name} está lejos`;
        if (me.coins < c.price) return `Te faltan ${c.price - me.coins} ${c.price - me.coins === 1 ? 'moneda' : 'monedas'}`;
        me.coins -= c.price; this.people.touch(p.card); this.moved = true;
        if (c.id === 'ficha') {
          // Los puntajes altos salen poco
          const score = 100 + Math.floor(this.random() ** 2.2 * 990) * 10, old = this.state.record;
          if (!old || score > old.score) { this.state.record = { name: q.name, score }; for (const x of this.players.values()) this.tell(x, `Nuevo récord de ${q.name}: ${score} puntos`); }
          else { this.tell(q, `Hiciste ${score} puntos. Récord: ${old.score}, de ${old.name}`); }
        } else {
          q.treat = c.id; q.treatUntil = now + TREAT_MS;
          if (c.eat && !q.job && !isDance(q.emote)) { q.emote = 'sip'; q.emoteUntil = now + WAVE_MS * 2; }
        }
        if (q !== p) { this.tell(q, `${p.name} te invitó ${c.a}`); this.tell(p, `Le invitaste ${c.a} a ${q.name}`); }
        return null;
      }
      case 'work.buy': {
        const c = CLOTHES.find((x) => x.id === m.item)!;
        if (!near(SHOP)) return 'La ropa se compra en La Moda, en el centro comercial';
        if (me.wardrobe.includes(c.id)) return 'Eso ya lo tenés';
        if (me.coins < c.price) return `Te faltan ${c.price - me.coins} monedas`;
        me.coins -= c.price; me.wardrobe.push(c.id); this.people.touch(p.card); this.tell(p, `¡Es tuyo! ${c.name}`); return null;
      }
    }
  }
  /** Deja de bailar en pareja. El otro puede seguir solo. */
  private part(p: Live) {
    const q = p.duo && this.players.get(p.duo); this.spots.delete(p.id);
    if (q && q.duo === p.id) { q.duo = null; this.spots.delete(q.id); }
    p.duo = null;
  }
  /** Les da dos lugares enfrentados, los más cercanos a quien invitó. Cada uno camina por su cuenta. */
  private pair(p: Live, q: Live): string | null {
    this.part(p); this.part(q);
    const others = [...this.players.values()].filter((o) => o !== p && o !== q).flatMap((o) => [o, ...(this.spots.has(o.id) ? [this.spots.get(o.id)!] : [])]);
    const ok = (x: number, y: number) => this.free(x, y) && !others.some((o) => Math.hypot(o.x - x, o.y - y) < 0.9);
    let at: { x: number; y: number } | null = null, near = Infinity;
    for (let y = CITY_DANCE.y + 0.8; y < CITY_DANCE.y + CITY_DANCE.h - 1; y++) for (let x = CITY_DANCE.x + 0.5; x < CITY_DANCE.x + CITY_DANCE.w - 1; x++) { const d = Math.hypot(x - p.x, y - p.y); if (d < near && ok(x, y + 1) && ok(x + 1, y)) { near = d; at = { x, y }; } }
    if (!at) return 'La pista está llena';
    // En diagonal: en pantalla quedan uno al lado del otro y se les ve la cara a los dos.
    for (const [who, other, x, y, facing] of [[p, q, at.x, at.y + 1, 'right'], [q, p, at.x + 1, at.y, 'down']] as const) { who.duo = other.id; if (isDance(who.emote)) who.emote = null; this.spots.set(who.id, { x, y }); this.mail.push({ to: who.id, m: { type: 'duo', x, y, facing } }); }
    this.moved = true; return null;
  }
  /** Freno para que nadie llene el chat. */
  private mayTalk(p: Live, now: number) {
    const c = this.chatty.get(p.id) ?? { left: CHAT_BURST, at: now }, left = Math.min(CHAT_BURST, c.left + (now - c.at) / CHAT_MS), ok = left >= 1;
    this.chatty.set(p.id, { left: ok ? left - 1 : left, at: now }); return ok;
  }
  private say(p: Live, text: string, now: number, date: number) {
    p.bubble = text; p.bubbleUntil = now + bubbleMs(text);
    const line = { id: ++this.line, name: p.name, text, at: date };
    for (const to of this.players.keys()) this.mail.push({ to, m: { type: 'chat', line } });
    this.moved = true;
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
      case 'music.beat':
        if (!s.playlist.some((x) => x.id === c.id)) return null;
        s.playlist = s.playlist.map((x) => (x.id === c.id ? { ...x, beat: { bpm: c.bpm, at: c.at } } : x)); break;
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
