import { COFFEE_MS, KINDS, LATE_MS, PRIZE, QUICK_MS, TASKS, TASK_MS, counts, grade, needFor, newProject, payOf, taskAt } from './oficina';
import { PETS } from './mascotas';
import { Ball } from './ball';
import { DESKS, GRID_H, GUESTS, SEATS, THINGS, buildWalkable, inDisco, playsMusic, roomAt, seatBy, throughPortal } from './office';
import { MAX, isDance } from './messages';
import { BARE, MAX_PIECES, STOCK, apart, cantPut, homeAt, homeOf, itemsOf, layoutOf, levelAt, nearest, refit } from './casas';
import { GROUNDS, PIECES, WALLS } from './muebles';
import { ANCHOA, BAG, CATCHES, CLOTHES, COINS, DROPS, FISHING, INVITE, STALLS, TANO, TITO, TREATS, TREAT_MS, bagSize, dayOf, noWork, makeOrder, makeTray, nextPlate, pickCatch, wearable } from './life';
import { People, slim } from './people';
import { CITY, CITY_THINGS } from './city';
import { DISCO_FLOOR, venueOpen } from './locales';
import type { Work, ClientMessage, Facing, HomeClaim, HomeId, House, Task, Order, Placed, Player, Outcast, Profile, Request, RoomCommand, RoomState, ServerMessage, WorkMessage } from './types';
import { youtubeId } from './youtube';
import { hearing } from './voice';

/** Un puesto por persona: entran tantos como escritorios. */
export const MAX_PLAYERS = DESKS.length;
const carries = (job: Player['job']) => job === 'order' || job === 'serve';
const FISH_SPOT = CITY_THINGS.find((t) => t.kind === 'fish')!, SHOP = CITY_THINGS.find((t) => t.kind === 'shop')!;
const MAX_SONGS = 50, /** A cuántos se recuerda que sacaron de una sala. */ MAX_OUTS = 200, WAVE_MS = 1600;
/** Cuántos pedidos puede tener cada uno en la cola, y hasta cuánta gente se salta sin votar. */
export const MAX_REQUESTS = 5, FREE_SKIP = 3;
/** Se empieza en la Plaza Central. */
/** Cuánto espera respuesta una invitación a bailar. */
export const DUO_MS = 20_000;
/** Entre la fuente y los faroles, sin nada adelante. */
const START = { x: CITY + 44.5, y: 40.8 };
/** Hasta cuántos mensajes seguidos se pueden mandar, y cada cuánto se recupera uno. */
const CHAT_BURST = 5, CHAT_MS = 1500;
/** Un mensaje largo queda más tiempo a la vista. */
const bubbleMs = (text: string) => 3500 + text.length * 60;
type Live = Player & { bubbleUntil: number; emoteUntil: number; /** Cuándo pica, o hasta cuándo se puede tirar. */ biteAt: number; treatUntil: number; /** La tarea que tiene en la pantalla, y desde cuándo. */ task: (Task & { from: number }) | null; /** Tomó café: la próxima tarea dura más. */ fresh: boolean; /** Clave de su ficha: secreta. */ card: string; /** A quiénes silenció, por su huella. */ mutes: Set<string>; /** Hasta qué cambio de su ficha sabe. */ rev: number };
/** Las salas guardadas antes de que existiera el cine no traen `films`. Las de antes traen `homes`: ahora la casa va con cada persona. */
export type SavedRoom = Pick<RoomState, 'code' | 'name' | 'desks' | 'playlist'> & Partial<Pick<RoomState, 'open' | 'films' | 'record' | 'homes' | 'project' | 'host' | 'guarded'>> & { outs?: Outcast[] };
const TOO_FAST = 'Espera un poco para volver a escribir';
type Action = Exclude<ClientMessage, { type: 'player.join' | 'player.recall' | 'voice.signal' }>;

/** El plano es el mismo para todas las salas y nadie lo cambia. */
const WALK = buildWalkable();
/** Una oficina compartida: quién está, qué puesto tiene cada uno y qué suena. */
export class Room {
  private players = new Map<string, Live>();
  private walk = WALK;
  private moved = false;
  private changed = false;
  private line = 0;
  /** El inicio del video por el que ya se avisó que hay votación. */
  private asked = 0;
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

  /** A quiénes sacó quien creó la sala: no vuelven a entrar hasta que los perdone. */
  private outs: Outcast[];
  /** Los recién sacados: falta cortarles la conexión. */
  private leaving: string[] = [];

  constructor(saved: SavedRoom, private people = new People()) {
    const { outs = [], ...rest } = structuredClone(saved); this.outs = outs;
    this.state = { films: [], record: null, ...rest, ...((saved.guarded || saved.open) && { guarded: true }), homes: [], lounge: { video: null, by: null, queue: [], votes: [], need: 1 }, cinema: null };
  }
  static fresh(code: string, name: string, people?: People, open = false, host?: string): Room { return new Room({ code, name, open, desks: [], playlist: [], ...(host && { host }) }, people); }
  save(): SavedRoom { const { code, name, open = false, desks, playlist, films, record, project, host, guarded } = this.state; return structuredClone({ code, name, open, desks, playlist, films, record, ...(project && { project }), ...(host && { host }), ...(guarded && { guarded }), ...(this.outs.length && { outs: this.outs }) }); }
  /** Lo sacaron y no puede volver a entrar. */
  isOut(owner: string) { return this.outs.some((o) => o.owner === owner); }
  /** Los que hay que desconectar porque los sacaron. */
  drainLeaving() { const all = this.leaving; this.leaving = []; return all; }
  private tellOuts() { for (const p of this.players.values()) if (p.owner === this.state.host) this.mail.push({ to: p.id, m: { type: 'outs', outs: this.outs } }); }

  get size() { return this.players.size; }
  has(id: string) { return this.players.has(id); }
  list(): Player[] { return [...this.players.values()].map(({ bubbleUntil: _b, emoteUntil: _e, biteAt: _t, treatUntil: _u, task: _k, fresh: _f, card: _c, rev: _r, mutes: _m, ...p }) => p); }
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
  drainState(date = Date.now()): RoomState | null { this.count(date); if (!this.changed) return null; this.changed = false; return this.state; }

  /** Avanza la pelota. Devuelve su estado si cambió. */
  tick(dt: number) { const moved = this.ball.step(dt) || this.ballMoved; this.ballMoved = false; return moved ? this.ball.state : null; }
  drainShow() { const s = this.show; this.show = false; return s; }

  /** Cartas para una sola persona: su ficha y sus novedades. */
  drainMail() {
    for (const p of this.players.values()) if (p.rev !== this.people.rev(p.card)) { p.rev = this.people.rev(p.card); this.mail.push({ to: p.id, m: { type: 'profile', profile: this.profile(p.card)!, order: this.orders.get(p.owner) ?? null } }); }
    const all = this.mail; this.mail = []; return all;
  }
  profile(card: string): Profile | null { const p = this.people.get(card); return p ? slim(p) : null; }
  private tell(p: Live, text: string, coins?: number) { this.mail.push({ to: p.id, m: { type: 'news', text, ...(coins !== undefined && { coins }) } }); }

  /** Con los muebles de la casa de ese dueño, si cae adentro de una. */
  private free(x: number, y: number, host: string | null = null) { const l = levelAt(x); if (l) return layoutOf(l.home, itemsOf(l.home, this.of(host))).open(x, y); const local = venueOpen(x, y); if (local !== null) return local; return y >= 0 && y < GRID_H && x >= 0 && !!this.walk[Math.floor(y)][Math.floor(x)]; }
  /** Una casa cerrada con llave es solo de su dueño. */
  private shut(home: HomeId, host: string | null, owner: string) { return host !== owner && this.of(host).some((h) => h.home === home && h.locked); }
  private of(host: string | null) { return this.state.homes.filter((h) => h.owner === host); }
  private hostIn(home: HomeId, host?: string | null) { return this.of(host ?? null).some((h) => h.home === home) ? host! : null; }
  /** De quién es cada casa a la vista: su clave, y lo último que se supo de ella. */
  private hosts = new Map<string, { card: string; house?: House; name?: string; claim?: HomeClaim }>();
  private rehomed = false;
  /** Las casas, si cambió alguna. */
  drainHomes(): HomeClaim[] | null { this.sync(); if (!this.rehomed) return null; this.rehomed = false; return this.state.homes; }
  /** Pone al día las casas de la sala: las de quienes están, y las de quienes se fueron mientras les quede una visita adentro. */
  private sync() {
    const all = [...this.players.values()]; for (const p of all) if (this.hosts.get(p.owner)?.card !== p.card) this.hosts.set(p.owner, { card: p.card });
    const list: HomeClaim[] = [], redone: HomeClaim[] = [];
    for (const [owner, h] of this.hosts) {
      if (!all.some((p) => p.owner === owner || p.home === owner)) { this.hosts.delete(owner); continue; }
      const me = this.people.get(h.card), house = me?.house; if (!me || !house) { delete h.claim; delete h.house; continue; }
      if (!h.claim || h.house !== house || h.name !== me.name) { const { paid: _p, ...rest } = house, old = h.claim; h.claim = { ...rest, owner, name: me.name }; h.house = house; h.name = me.name; if (old && old.items !== house.items) redone.push(h.claim); }
      list.push(h.claim);
    }
    if (list.length === this.state.homes.length && list.every((c, i) => c === this.state.homes[i])) return;
    this.state.homes = list; this.rehomed = true;
    for (const c of redone) this.reseat(c.home, c.owner);
    // La vendieron con visitas adentro: se quedan en la casa vacía.
    for (const p of all) { const at = p.home && homeAt(p.x); if (at && !this.hostIn(at.id, p.home)) { p.home = null; this.moved = true; this.reseat(at.id, null); } }
  }
  /** Cambia algo de su casa. Si con eso alguien se queda sin asiento, se para al lado. */
  private remodel(p: Live, change: Partial<House>) { const me = this.people.get(p.card)!; me.house = { ...me.house!, ...change }; this.people.touch(p.card); this.sync(); }
  private reseat(home: HomeId, host: string | null) {
    const items = itemsOf(home, this.of(host)), { seats } = layoutOf(home, items);
    for (const q of this.players.values()) {
      if (homeAt(q.x)?.id !== home || (q.home ?? null) !== host) continue; const s = q.seat === null ? undefined : seats.get(q.seat);
      if (s && Math.hypot(s.tile.x + 0.5 - q.x, s.tile.y + 0.8 - q.y) < 0.1) { if (q.facing !== s.facing) { q.facing = s.facing; this.moved = true; } continue; }
      if (q.seat === null && this.free(q.x, q.y, host)) continue;
      const t = nearest(home, items, q.x, q.y); Object.assign(q, { seat: null, x: t.x + 0.5, y: t.y + 0.8, moving: false }); this.moved = true;
    }
  }
  private deskAt(owner: string) { return this.state.desks.find((d) => d.owner === owner); }

  /** Sus otras conexiones en esta sala: otra pestaña, o una que se cortó y todavía no se enteró. */
  twins(id: string, owner: string) { return [...this.players.values()].filter((p) => p.owner === owner && p.id !== id).map((p) => p.id); }
  /** Devuelve el motivo si no se pudo. Volver a entrar sirve para cambiar de aspecto sin moverse. owner es su huella en esta sala; key, la clave de su ficha. */
  join(id: string, m: Extract<ClientMessage, { type: 'player.join' }>, owner: string, now: number, date = Date.now(), key = owner): string | null {
    const old = this.players.get(id);
    if (this.isOut(owner)) return 'Quien creó la sala te sacó de ella';
    if (!old && this.players.size >= MAX_PLAYERS) return 'La sala está llena';
    const card = this.people.ensure(key, m.name, m.look, date), born = !card.day;
    const look = wearable(m.look, card.wardrobe);
    Object.assign(card, { name: m.name, look, seen: date }); this.people.touch(key);
    if (old && old.card !== key) return 'Vuelve a entrar a la sala';
    if (old) Object.assign(old, { name: m.name, look });
    else {
      this.people.enter(key); if (card.house?.items) { const items = refit(card.house.home, card.house.items.filter((i) => PIECES[i.kind])); if (items.length !== card.house.items.length || items.some((i, n) => i !== card.house!.items![n])) card.house = { ...card.house, items }; }
      // Primero entra, para que su propia casa ya cuente si tiene que volver a aparecer adentro.
      this.players.set(id, { id, name: m.name, look, owner, ...START, home: null, facing: 'down', moving: false, seat: null, emote: 'wave', bubble: null, voice: null, job: this.carried(owner), bubbleUntil: 0, emoteUntil: now + WAVE_MS, biteAt: 0, treat: null, treatUntil: 0, task: null, fresh: false, card: key, rev: -1, mutes: new Set() }); if (owner === this.state.host) this.tellOuts();
      this.sync(); const inside = homeAt(m.x ?? 0), host = inside ? this.hostIn(inside.id, m.home) : null;
      if (m.x !== undefined && m.y !== undefined && this.free(m.x, m.y, host) && !(inside && this.shut(inside.id, host, owner))) Object.assign(this.players.get(id)!, { x: m.x, y: m.y, home: host });
    }
    if (this.newDay(card, date)) { if (!born) card.coins += COINS.daily; const p = this.players.get(id)!, all = born ? card.coins : COINS.daily; this.tell(p, born ? `Recibiste ${all} monedas para empezar` : `Premio del día: ${all} monedas`, all); }
    if (this.plan(date).done) this.prize(this.players.get(id)!);
    const desk = this.deskAt(owner); if (desk && desk.name !== m.name) { desk.name = m.name; this.changed = true; }
    this.sync();
    this.moved = true;
    return null;
  }
  /** Lo que lleva en las manos por su trabajo. */
  private carried(owner: string) { const o = this.orders.get(owner); return !o ? null : DROPS[o.to].table ? 'serve' : 'order'; }
  /** Al cambiar el día se puede volver a trabajar. */
  private newDay(p: Profile, date: number) { const day = dayOf(date); if (p.day === day) return false; p.day = day; p.earned = noWork(); return true; }
  /** El proyecto de hoy. Hasta que alguien termina la primera tarea, se ajusta a cuánta gente hay. */
  private plan(date: number) {
    const s = this.state, n = new Set([...this.players.values()].map((p) => p.owner)).size;
    if (s.project?.day !== dayOf(date)) { s.project = newProject(date, n); this.changed = true; }
    else if (!s.project.crew.length && s.project.need !== needFor(n)) { s.project = { ...s.project, need: needFor(n) }; this.changed = true; }
    return s.project;
  }
  /** El premio del proyecto, una vez por día. Quien ayudó y ya se fue lo cobra al volver. */
  private prize(p: Live) {
    const j = this.state.project, me = this.people.get(p.card)!; if (!j?.done || !j.crew.includes(p.owner) || me.prize === j.day) return;
    me.prize = j.day; me.coins += PRIZE; this.people.touch(p.card); this.tell(p, `¡Proyecto terminado! ${j.name}: ${PRIZE} monedas para ti`, PRIZE);
  }
  /** Solo se conectan por voz dos personas que la prendieron. */
  canTalk(a: string, b: string) { return a !== b && !!this.players.get(a)?.voice && !!this.players.get(b)?.voice; }
  /** Pueden hablarse directo, de un navegador al otro. Así cada uno puede ver la dirección del otro: donde puede haber desconocidos, no. */
  canCall(a: string, b: string) { return !this.state.guarded && this.canTalk(a, b); }
  /** La voz que pasa por el servidor solo le llega a quien la escucharía y no silenció a esa persona. */
  hears(from: string, to: string) { return this.canTalk(from, to) && !this.players.get(to)!.mutes.has(this.players.get(from)!.owner) && hearing(this.players.get(from)!, this.players.get(to)!) > 0; }
  leave(id: string) { const p = this.players.get(id); if (!p) return; this.part(p); this.invites.delete(id); this.chatty.delete(id); this.players.delete(id); this.people.exit(p.card); this.moved = true; this.sync(); }

  /** Aplica lo que hace alguien que ya entró. now es un reloj parejo; date, la hora real. */
  handle(id: string, m: Action, now: number, date: number): string | null {
    const p = this.players.get(id);
    if (!p) return 'Primero entra a la sala';
    if (m.type.startsWith('work.')) return this.work(p, m as WorkMessage, now, date);
    if (!m.type.startsWith('player.')) return this.command(p, m as RoomCommand, date);
    switch (m.type) {
      case 'player.move': {
        // Un salto grande solo vale por el ascensor o la puerta de calle, y nunca a través de una pared.
        const into = homeAt(m.x), was = homeAt(p.x), host = !into ? null : into === was ? p.home ?? null : this.hostIn(into.id, m.home);
        if (!this.free(m.x, m.y, host) || (Math.hypot(m.x - p.x, m.y - p.y) > 4 && !throughPortal(p, m))) return null;
        if (into && into !== was && this.shut(into.id, host, p.owner)) return 'La casa está cerrada con llave';
        if ((p.job === 'fish' || p.job === 'bite') && Math.hypot(m.x - p.x, m.y - p.y) > 0.05) p.job = null;
        Object.assign(p, { x: m.x, y: m.y, home: host, facing: m.facing, moving: m.moving, run: m.moving && !!m.run && !carries(p.job), seat: null });
        if (m.moving) { if (isDance(p.emote)) this.part(p); p.emote = null; if (this.ball.near(p.x, p.y, 0.8)) { this.ball.kick(p.x, p.y, 7); this.ballMoved = true; } }
        break;
      }
      case 'player.sit': {
        const s = seatBy(m.seat, this.of(p.home ?? null)); if (!s) return null;
        if (Math.hypot(s.tile.x + 0.5 - p.x, s.tile.y + 0.8 - p.y) > 4) return null;
        if (GUESTS.has(m.seat) || [...this.players.values()].some((q) => q !== p && q.seat === m.seat && !apart(p, q))) return 'Ese lugar está ocupado';
        const claim = s.desk && this.state.desks.find((d) => d.desk === s.desk);
        if (claim && claim.owner !== p.owner) return `Ese es el puesto de ${claim.name}`;
        if (!carries(p.job)) p.job = null;
        this.part(p);
        Object.assign(p, { x: s.tile.x + 0.5, y: s.tile.y + 0.8, facing: s.facing, moving: false, seat: m.seat, emote: null });
        break;
      }
      case 'player.emote':
        if (p.seat !== null && isDance(m.emote)) return null;
        p.emote = m.emote; p.emoteUntil = isDance(m.emote) || m.emote === 'laptop' ? Infinity : now + WAVE_MS * (m.emote === 'sip' ? 2 : 1);
        if (m.item === 'cafe') p.fresh = true;
        if (m.emote === 'sip' && m.item && !p.job) { p.treat = m.item; p.treatUntil = now + TREAT_MS; }
        if (!isDance(m.emote)) this.part(p);
        // En pareja, si uno cambia de baile el otro lo sigue.
        else { const q = p.duo && this.players.get(p.duo); if (q && isDance(q.emote)) q.emote = m.emote; }
        break;
      case 'player.mute': p.mutes = new Set(m.owners); p.mutes.delete(p.owner); return null;
      case 'player.away': p.away = m.away; break;
      case 'player.pet': {
        const q = m.pet && [...this.players.values()].find((x) => x !== p && x.pet === m.pet); if (q) return `${PETS.find((x) => x.id === m.pet)!.name} ya está siguiendo a ${q.name}`;
        p.pet = m.pet; break;
      }
      case 'player.five': {
        const q = this.players.get(m.id);
        if (!q || q === p) return null;
        if (apart(p, q) || Math.hypot(q.x - p.x, q.y - p.y) > 3) return `${q.name} está lejos`;
        const dx = q.x - p.x, dy = q.y - p.y, [mine, yours]: [Facing, Facing] = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : dy > 0 ? ['down', 'up'] : ['up', 'down'];
        // Al otro no se le corta lo que está haciendo: solo se entera.
        const quiet = q.mutes.has(p.owner), busy = quiet || !!q.duo || isDance(q.emote) || q.emote === 'laptop' || q.moving || q.job === 'fish' || q.job === 'bite';
        if (busy && !quiet) this.tell(q, `${p.name} te quiso chocar los cinco`);
        this.part(p);
        for (const [who, facing] of busy ? [[p, mine]] as const : [[p, mine], [q, yours]] as const) { who.emote = 'five'; who.emoteUntil = now + WAVE_MS; if (who.seat === null) who.facing = facing; }
        break;
      }
      case 'player.invite': {
        const q = this.players.get(m.id), old = this.invites.get(m.id), mine = this.invites.get(p.id);
        if (!q || q === p || p.duo === q.id) return null;
        if (!inDisco(p) || !inDisco(q)) return 'Para bailar juntos tienen que estar en la discoteca';
        // Quien te silenció no se entera, y desde acá parece un no cualquiera.
        if (q.mutes.has(p.owner)) return `${q.name} ahora no quiere bailar`;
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
      case 'player.bio': { const me = this.people.get(p.card)!; if ((me.bio ?? '') !== m.text) { if (m.text) me.bio = m.text; else delete me.bio; this.people.touch(p.card); } return null; }
      case 'player.card': { const q = this.players.get(m.id), c = q && this.people.get(q.card); if (c) this.mail.push({ to: p.id, m: { type: 'card', id: m.id, card: { bio: c.bio ?? '', ...c.done } } }); return null; }
      case 'player.roll': if (!this.mayTalk(p, now)) return TOO_FAST; this.say(p, `🎲 Saqué un ${1 + Math.floor(Math.random() * 6)}`, now, date); break;
      case 'player.kick': if (!this.ball.near(p.x, p.y, 1.8)) return null; this.ball.kick(p.x, p.y, 14); this.ballMoved = true; return null;
      case 'player.score': this.ball.clear(); this.ballMoved = true; return null;
      case 'player.fireworks': if (now < this.nextShow) return 'Espera unos segundos'; this.nextShow = now + 5000; this.show = true; return null;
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
    const earn = (job: keyof Work, n: number) => { me.coins += n; me.earned[job] += n; this.people.touch(p.card); };
    const carry = (job: 'order' | 'serve' | null) => { for (const q of this.players.values()) if (q.owner === p.owner) q.job = job; this.moved = true; this.people.touch(p.card); };
    switch (m.type) {
      case 'work.order': {
        if (!near(TANO)) return 'Los pedidos se los da Toni, en su puesto';
        if (order) return 'Primero entrega lo que llevas';
        if (me.earned.order >= COINS.cap) return 'Por hoy Toni no tiene más pedidos. Vuelve mañana';
        const o = makeOrder(this.random(), this.random(), date, this.lastDrop.get(p.owner));
        this.lastDrop.set(p.owner, o.to); this.orders.set(p.owner, o); carry('order'); return null;
      }
      case 'work.serve':
        if (!near(TITO)) return 'Las bandejas las da Tito, en el restaurante';
        if (order) return 'Primero entrega lo que llevas';
        if (me.earned.serve >= COINS.cap) return 'Por hoy Tito no necesita más ayuda. Vuelve mañana';
        this.orders.set(p.owner, makeTray(this.random, date)); carry('serve'); return null;
      case 'work.leave': if (order) { this.orders.delete(p.owner); carry(null); } return null;
      case 'work.deliver': {
        if (!order) return 'No tienes ningún pedido';
        const to = DROPS[order.to]; if (!near(to, to.table ? 2.8 : undefined)) return `Este pedido es para ${to.name}`;
        const quick = date <= order.until, all = order.pay + (quick ? order.tip : 0);
        if (to.table) {
          const next = nextPlate(order, date); if (next) this.orders.set(p.owner, next); else this.orders.delete(p.owner);
          me.done.serve++; earn('serve', all); carry(next && 'serve'); this.tell(p, next ? `Mesa servida: ${all} monedas` : `Bandeja lista: ${all} monedas. Tito tiene más`, all); return null;
        }
        this.orders.delete(p.owner); me.done.order++; earn('order', all); carry(null);
        this.tell(p, quick ? `Entregado: ${order.pay} monedas y ${order.tip} de propina` : `Entregado: ${order.pay} monedas`, all); return null;
      }
      case 'work.task': {
        const desk = p.seat === null ? undefined : SEATS[p.seat]?.desk; if (!desk) return 'Siéntate en un escritorio de la oficina para trabajar';
        if (order) return 'Primero entrega lo que llevas';
        this.plan(date); const coffee = p.fresh; p.fresh = false;
        const task: Task = { kind: taskAt(desk), seed: Math.floor(this.random() * 2 ** 31), until: date + TASK_MS + (coffee ? COFFEE_MS : 0), coffee };
        p.task = { ...task, from: date }; this.mail.push({ to: p.id, m: { type: 'task', task } }); return null;
      }
      case 'work.finish': {
        const t = p.task; p.task = null; if (!t) return null;
        if (p.seat === null || !SEATS[p.seat]?.desk) return 'Te levantaste antes de terminar la tarea';
        if (date > t.until + LATE_MS) return 'Se acabó el tiempo de esa tarea';
        if (date - t.from < m.answers.length * QUICK_MS) return 'Tómate tu tiempo: así no se puede trabajar';
        const right = grade(t.kind, t.seed, m.answers), full = payOf(t.kind, right), pay = Math.min(full, Math.max(0, COINS.cap - me.earned.office));
        if (full) { me.done.office++; earn('office', pay); }
        this.tell(p, pay ? `Tarea lista: ${pay} ${pay === 1 ? 'moneda' : 'monedas'}` : full ? 'Tarea lista. Hoy ya ganaste el máximo en la oficina' : 'Esa tarea no salió. Prueba otra', pay || undefined);
        if (counts(t.kind, right)) this.advance(p, t.kind, date); return null;
      }
      case 'work.cast':
        if (!near(FISH_SPOT)) return 'Para pescar, ve a la punta del muelle';
        if (carries(p.job)) return 'Primero entrega lo que llevas';
        if (p.job) return null;
        if (bagSize(me) >= BAG) return 'Tienes la mochila llena. Véndele a Don Anchoa';
        p.job = 'fish'; p.facing = 'down'; p.moving = false; p.emote = null; p.biteAt = now + FISHING.min + this.random() * (FISHING.max - FISHING.min); this.moved = true; return null;
      case 'work.pull': {
        if (p.job !== 'fish' && p.job !== 'bite') return null;
        const early = p.job === 'fish'; p.job = null; this.moved = true;
        if (early) { this.tell(p, 'Tiraste antes de tiempo'); return null; }
        const c = pickCatch(this.random()); me.items[c.id] = (me.items[c.id] ?? 0) + 1; me.done.fish++; this.people.touch(p.card);
        this.tell(p, `${c.icon} Pescaste ${c.a}`); return null;
      }
      case 'work.sell': {
        if (!near(ANCHOA)) return 'La pesca se la vendes a Don Anchoa, en el muelle';
        if (!CATCHES.some((c) => me.items[c.id])) return 'No tienes nada para vender';
        if (me.earned.fish >= COINS.cap) return 'Don Anchoa ya compró bastante por hoy. Vuelve mañana';
        let sum = 0, n = 0;
        for (const c of [...CATCHES].sort((a, b) => b.price - a.price)) while (me.items[c.id] && me.earned.fish + sum < COINS.cap) { sum += c.price; n++; if (!--me.items[c.id]) delete me.items[c.id]; }
        earn('fish', sum); this.tell(p, `Vendiste ${n} ${n === 1 ? 'cosa' : 'cosas'} por ${sum} ${sum === 1 ? 'moneda' : 'monedas'}`, sum); return null;
      }
      case 'work.treat': {
        const c = TREATS.find((x) => x.id === m.item)!, q = m.to && m.to !== p.id ? this.players.get(m.to) : p;
        if (!THINGS.some((t) => t.stall && STALLS[t.stall].items.includes(c.id) && near(t))) return 'Eso se compra en su puesto';
        if (!q) return 'Esa persona ya se fue';
        if (q !== p && (apart(p, q) || Math.hypot(q.x - p.x, q.y - p.y) > INVITE)) return `${q.name} está lejos`;
        if (me.coins < c.price) return `Te faltan ${c.price - me.coins} ${c.price - me.coins === 1 ? 'moneda' : 'monedas'}`;
        me.coins -= c.price; this.people.touch(p.card); this.moved = true;
        if (c.id === 'ficha') {
          // Los puntajes altos salen poco
          const score = 100 + Math.floor(this.random() ** 2.2 * 990) * 10, old = this.state.record;
          if (!old || score > old.score) { this.state.record = { name: q.name, score }; for (const x of this.players.values()) this.tell(x, `Nuevo récord de ${q.name}: ${score} puntos`); }
          else { this.tell(q, `Hiciste ${score} puntos. Récord: ${old.score}, de ${old.name}`); }
        } else {
          if (c.id === 'cafe') q.fresh = true;
          q.treat = c.id; q.treatUntil = now + TREAT_MS;
          if (c.eat && !q.job && !isDance(q.emote)) { q.emote = 'sip'; q.emoteUntil = now + WAVE_MS * 2; }
        }
        if (q !== p) { this.tell(q, `${p.name} te invitó ${c.a}`); this.tell(p, `Le invitaste ${c.a} a ${q.name}`); }
        return null;
      }
      case 'work.gift': {
        const q = this.players.get(m.to), you = q && this.people.get(q.card); if (!q || !you) return 'Esa persona ya se fue';
        if (you === me) return null;
        if (apart(p, q) || Math.hypot(q.x - p.x, q.y - p.y) > INVITE) return `${q.name} está lejos`;
        if ('item' in m) {
          const c = CATCHES.find((x) => x.id === m.item)!; if (!me.items[c.id]) return 'Eso ya no lo tienes';
          if (bagSize(you) >= BAG) return `${q.name} tiene la mochila llena`;
          if (!--me.items[c.id]) delete me.items[c.id]; you.items[c.id] = (you.items[c.id] ?? 0) + 1;
          this.tell(q, `${c.icon} ${p.name} te regaló ${c.a}`); this.tell(p, `${c.icon} Le regalaste ${c.a} a ${q.name}`);
        } else {
          const day = dayOf(date), today = (c: Profile) => (c.gifts?.day === day ? c.gifts : (c.gifts = { day, gave: 0, got: 0 })), mine = today(me), yours = today(you), left = COINS.gift - mine.gave;
          if (me.coins < m.coins) return `Te faltan ${m.coins - me.coins} ${m.coins - me.coins === 1 ? 'moneda' : 'monedas'}`;
          if (m.coins > left) return left > 0 ? `Hoy puedes regalar ${left} monedas más` : `Ya regalaste ${COINS.gift} monedas hoy. Vuelve mañana`;
          if (yours.got + m.coins > COINS.gift) return `${q.name} ya recibió muchas monedas hoy`;
          me.coins -= m.coins; mine.gave += m.coins; you.coins += m.coins; yours.got += m.coins;
          this.tell(q, `${p.name} te regaló ${m.coins} monedas`, m.coins); this.tell(p, `Le regalaste ${m.coins} monedas a ${q.name}`);
        }
        this.people.touch(p.card); this.people.touch(q.card); return null;
      }
      case 'work.home': {
        const h = homeOf(m.home);
        if (homeAt(p.x) !== h && !near(h.door)) return 'Para comprarla, acércate a la casa';
        if (me.house) return me.house.home === h.id ? 'Esta casa ya es tuya' : 'Ya tienes una casa. Véndela para mudarte';
        if (me.coins < h.price) return `Te faltan ${h.price - me.coins} ${h.price - me.coins === 1 ? 'moneda' : 'monedas'}`;
        me.coins -= h.price; me.house = { home: h.id, paid: h.price, locked: false, items: BARE[h.id] }; this.people.touch(p.card); this.sync();
        // Si la estaba mirando por dentro, ya está en la suya: viene igual de vacía.
        if (homeAt(p.x) === h && !p.home) { p.home = p.owner; this.moved = true; }
        for (const q of this.players.values()) this.tell(q, q.owner === p.owner ? `¡Es tuya! ${h.name}. Los muebles están en el baúl` : `${p.name} compró la ${h.name}`); return null;
      }
      case 'work.unhome': {
        if (!me.house) return 'No tienes ninguna casa';
        const back = me.house.paid; me.coins += back; delete me.house; this.people.touch(p.card); this.sync(); this.tell(p, `Vendiste la casa por ${back} monedas`, back); return null;
      }
      case 'work.put': case 'work.store': case 'work.resell': case 'work.paint': case 'work.tidy': {
        const mine = me.house; if (!mine) return 'No tienes ninguna casa';
        if (homeAt(p.x)?.id !== mine.home || p.home !== p.owner) return 'Para cambiar algo, entra a tu casa';
        const items = mine.items ?? STOCK[mine.home], short = (n: number) => (me.coins < n ? `Te faltan ${n - me.coins} ${n - me.coins === 1 ? 'moneda' : 'monedas'}` : null);
        // Lo que se gasta en la casa se anota junto con ella: vuelve al venderla.
        const pay = (n: number) => { me.coins -= n; me.house = { ...me.house!, paid: me.house!.paid + n }; this.people.touch(p.card); };
        if (m.type === 'work.paint') {
          const key = m.part === 'wall' ? 'walls' : 'floors', f = (m.part === 'wall' ? WALLS : GROUNDS).find((x) => x.id === m.style), have = mine.have ?? [], now = [mine[key]?.[0] ?? null, mine[key]?.[1] ?? null];
          if (m.level > homeOf(mine.home).levels.length || now[m.level - 1] === m.style) return null;
          const fresh = !!f && !have.includes(f.id), no = fresh ? short(f.price) : null; if (no) return no; if (fresh) pay(f.price);
          now[m.level - 1] = m.style; this.remodel(p, { [key]: now, ...(fresh && { have: [...have, f.id] }) }); return null;
        }
        if (m.type === 'work.tidy') {
          const bought = items.filter((i) => !i.free).map(({ at: _at, ...i }) => i as Placed);
          if (m.how === 'empty') { this.remodel(p, { items: items.map(({ at: _at, ...i }) => i as Placed) }); return null; }
          // Los que vinieron con la casa vuelven a su lugar con su número; los comprados toman los que quedan.
          const stock = STOCK[mine.home]; this.remodel(p, { items: [...stock, ...bought.map((i, n) => ({ ...i, id: stock.length + 1 + n }))] }); return null;
        }
        const old = m.id === undefined ? undefined : items.find((i) => i.id === m.id); if (!old && (m.type !== 'work.put' || m.kind === undefined)) return null;
        if (m.type === 'work.store') { if (old!.at) this.remodel(p, { items: items.map((i) => { if (i !== old) return i; const { at: _at, ...rest } = i; return rest; }) }); return null; }
        if (m.type === 'work.resell') {
          if (old!.free) return 'Eso vino con la casa: se puede guardar, pero no vender';
          const { price, name } = PIECES[old!.kind]; pay(-price); this.remodel(p, { items: items.filter((i) => i !== old) }); this.tell(p, `Vendiste: ${name}`, price); return null;
        }
        const kind = old?.kind ?? m.kind!, no = cantPut(mine.home, items, kind, m.at, old?.id); if (no) return no;
        if (old) { this.remodel(p, { items: items.map((i) => (i === old ? { ...i, at: m.at } : i)) }); return null; }
        if (items.length >= MAX_PIECES) return `En una casa entran ${MAX_PIECES} muebles. Vende alguno`;
        const { price } = PIECES[kind], poor = short(price); if (poor) return poor; pay(price);
        let id = 1; while (items.some((i) => i.id === id)) id++;
        this.remodel(p, { items: [...items, { id, kind, at: m.at }] }); return null;
      }
      case 'work.lock': {
        if (!me.house) return 'No tienes ninguna casa';
        if (me.house.locked === m.locked) return null;
        this.remodel(p, { locked: m.locked }); this.tell(p, m.locked ? 'Cerraste con llave: solo entras tú' : 'Tu casa quedó abierta para todos'); return null;
      }
      case 'work.buy': {
        const c = CLOTHES.find((x) => x.id === m.item)!;
        if (!near(SHOP)) return 'La ropa se compra en La Moda, en el centro comercial';
        if (me.wardrobe.includes(c.id)) return 'Eso ya lo tienes';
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
    for (let y = DISCO_FLOOR.y + 0.8; y < DISCO_FLOOR.y + DISCO_FLOOR.h - 1; y++) for (let x = DISCO_FLOOR.x + 0.5; x < DISCO_FLOOR.x + DISCO_FLOOR.w - 1; x++) { const d = Math.hypot(x - p.x, y - p.y); if (d < near && ok(x, y + 1) && ok(x + 1, y)) { near = d; at = { x, y }; } }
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
    for (const [to, q] of this.players) if (!q.mutes.has(p.owner)) this.mail.push({ to, m: { type: 'chat', line } });
    this.moved = true;
  }
  private hearsMusic(p: Live) { return playsMusic(roomAt(p.x, p.y)?.id); }
  /** Cuenta a los que están en la música: solo valen sus votos. Si con los que quedan alcanza, salta. */
  private count(date: number) {
    const l = this.state.lounge, here = new Set([...this.players.values()].filter((p) => this.hearsMusic(p)).map((p) => p.owner));
    const need = here.size <= FREE_SKIP ? 1 : Math.floor(here.size / 2) + 1, votes = l.votes.filter((o) => here.has(o));
    if (need !== l.need || votes.length !== l.votes.length) { this.state.lounge = { ...l, need, votes }; this.changed = true; }
    if (l.video && votes.length >= need) { this.next(l.video.id, date, true); this.changed = true; }
  }
  /** Pone un pedido en la cola por turnos: nadie suena dos veces mientras otro espera su primera. */
  private enqueue(r: Request) {
    const l = this.state.lounge, turns = new Map<string, number>(l.by ? [[l.by.owner, 1]] : []);
    const turn = (owner: string) => { const n = turns.get(owner) ?? 0; turns.set(owner, n + 1); return n; };
    const rounds = l.queue.map((q) => turn(q.owner)), mine = turn(r.owner), at = rounds.findIndex((n) => n > mine);
    l.queue = at < 0 ? [...l.queue, r] : [...l.queue.slice(0, at), r, ...l.queue.slice(at)];
  }
  /** Suma una tarea al proyecto. Cuando están todas, cobran los que ayudaron. */
  private advance(p: Live, kind: Task['kind'], date: number) {
    const j = this.plan(date); if (j.done || j.have[kind] >= j.need) return;
    const have = { ...j.have, [kind]: j.have[kind] + 1 }, done = KINDS.every((k) => have[k] >= j.need), crew = j.crew.includes(p.owner) ? j.crew : [...j.crew, p.owner];
    this.state.project = { ...j, have, crew, done }; this.changed = true;
    if (done) for (const q of this.players.values()) this.prize(q); else if (have[kind] === j.need) for (const q of this.players.values()) this.tell(q, `${j.name}: ya está listo "${TASKS[kind].name}"`);
  }
  private command(p: Live, c: RoomCommand, date: number): string | null {
    const s = this.state;
    if ((c.type === 'music.request' || c.type === 'music.cancel' || c.type === 'music.skip') && !this.hearsMusic(p)) return 'Entra a la discoteca o al Salón de Fiestas para manejar la música';
    const boss = s.host === p.owner;
    if ((c.type === 'room.rename' || c.type === 'room.open') && s.host && !boss) return 'Solo quien creó la sala puede cambiar eso';
    if ((c.type === 'room.kick' || c.type === 'room.pardon') && !boss) return 'Solo quien creó la sala puede hacer eso';
    switch (c.type) {
      case 'room.rename': s.name = c.name; break;
      // Una vez que estuvo en la lista, puede haber quedado cualquiera adentro: la voz sigue protegida.
      case 'room.open': s.open = c.open; if (c.open) s.guarded = true; break;
      case 'room.kick': {
        const q = this.players.get(c.id); if (!q || q.owner === p.owner) return null; const { owner, name } = q;
        this.outs = [...this.outs.filter((o) => o.owner !== owner), { owner, name }].slice(-MAX_OUTS);
        for (const x of [...this.players.values()]) if (x.owner === owner) { this.leaving.push(x.id); this.leave(x.id); }
        s.desks = s.desks.filter((d) => d.owner !== owner); s.lounge = { ...s.lounge, queue: s.lounge.queue.filter((r) => r.owner !== owner) };
        this.tell(p, `Sacaste a ${name} de la sala`); this.tellOuts(); break;
      }
      case 'room.pardon': this.outs = this.outs.filter((o) => o.owner !== c.owner); this.tellOuts(); break;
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
        if (!id) return 'Ese enlace no es de YouTube';
        if (old && !old.broken) return 'Eso ya está en la lista';
        if (!old && s[list].length >= MAX_SONGS) return `La lista está llena: entran ${MAX_SONGS}`;
        s[list] = [...s[list].filter((x) => x.id !== id), { id, title: `YouTube ${id}`, by: p.owner }];
        break;
      }
      case 'playlist.remove': {
        const song = s.playlist.find((x) => x.id === c.id); if (!song) return null;
        // Si quien lo guardó no está, lo puede quitar cualquiera.
        if (song.by !== undefined && song.by !== p.owner && this.present(song.by)) return 'Solo puede quitarlo quien lo guardó';
        if (s.lounge.video?.id === c.id || s.lounge.queue.some((q) => q.id === c.id)) return 'Esa canción está sonando o en la cola';
        s.playlist = s.playlist.filter((x) => x.id !== c.id); break;
      }
      case 'music.request': {
        const mine = { id: c.id, owner: p.owner, name: p.name }, old = s.playlist.find((x) => x.id === c.id);
        if (s.lounge.queue.some((q) => q.id === c.id)) return 'Esa canción ya está en la cola';
        if (s.lounge.queue.filter((q) => q.owner === p.owner).length >= MAX_REQUESTS) return `Puedes tener hasta ${MAX_REQUESTS} pedidos en la cola`;
        if (!old && s.playlist.length >= MAX_SONGS) return `La lista está llena: entran ${MAX_SONGS} canciones`;
        if (!old) s.playlist = [...s.playlist, { id: c.id, title: `YouTube ${c.id}`, by: p.owner }];
        else if (old.broken) s.playlist = s.playlist.map((x) => { const { broken: _b, ...ok } = x; return x === old ? ok : x; });
        if (s.lounge.video) this.enqueue(mine); else this.play(mine, date);
        break;
      }
      case 'music.cancel': {
        const q = s.lounge.queue.find((x) => x.id === c.id); if (!q) return null;
        if (q.owner !== p.owner && this.present(q.owner)) return `Ese pedido es de ${q.name}`;
        s.lounge.queue = s.lounge.queue.filter((x) => x !== q); break;
      }
      case 'music.skip': {
        this.count(date);
        const l = s.lounge; if (l.video?.id !== c.id || l.video.startedAt !== c.startedAt) return null;
        if (c.yes && l.by?.owner === p.owner) { this.next(c.id, date, true); break; }
        if (c.yes === l.votes.includes(p.owner)) return null;
        l.votes = c.yes ? [...l.votes, p.owner] : l.votes.filter((o) => o !== p.owner);
        // Se avisa una sola vez por video, aunque alguien vote y se arrepienta.
        if (c.yes && l.need > 1 && this.asked !== c.startedAt) { this.asked = c.startedAt; for (const q of this.players.values()) if (q !== p && this.hearsMusic(q)) this.tell(q, `${p.name} quiere saltar la canción. Vota en Música`); }
        this.count(date); break;
      }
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
        if (!s.films.some((x) => x.id === c.id)) return 'Esa película no está en la lista';
        s.cinema = { id: c.id, startedAt: date }; break;
      case 'cinema.stop': if (!s.cinema || (c.startedAt !== undefined && c.startedAt !== s.cinema.startedAt)) return null; s.cinema = null; break;
      case 'cinema.failed':
        if (s.cinema?.id !== c.id) return null;
        s.films = s.films.map((x) => (x.id === c.id ? { ...x, broken: true } : x)); s.cinema = null; break;
    }
    this.changed = true;
    return null;
  }
  private present(owner: string) { return [...this.players.values()].some((p) => p.owner === owner); }
  private play(r: { id: string; owner?: string; name?: string } | null, date: number) {
    this.state.lounge = { ...this.state.lounge, video: r && { id: r.id, startedAt: date }, by: r?.owner !== undefined ? { owner: r.owner, name: r.name! } : null, votes: [] };
  }
  /** Sigue con la cola; si está vacía, con el próximo de los guardados. Si ninguno sirve, para. skipped = la saltaron: si es la única, no vuelve a empezar. */
  private next(after: string, date: number, skipped = false) {
    const all = this.state.playlist, l = this.state.lounge, i = l.queue.findIndex((q) => all.some((x) => x.id === q.id && !x.broken));
    if (i >= 0) { const r = l.queue[i]; l.queue = l.queue.slice(i + 1); return this.play(r, date); }
    l.queue = []; const from = all.findIndex((x) => x.id === after);
    const n = [...all.slice(from + 1), ...all.slice(0, from + 1)].find((x) => !x.broken && !(skipped && x.id === after));
    this.play(n ? { id: n.id } : null, date);
  }
  /** Los videos que suenan o esperan y todavía no tienen ritmo, primero el que suena. */
  unmeasured(): string[] {
    const { video, queue } = this.state.lounge, ids = [...(video ? [video.id] : []), ...queue.map((q) => q.id)];
    return ids.filter((id) => this.state.playlist.some((x) => x.id === id && !x.beat && !x.broken));
  }
  /** El ritmo también llega después. */
  setBeat(id: string, bpm: number) { this.state.playlist = this.state.playlist.map((x) => (x.id === id ? { ...x, beat: { bpm, at: 0 } } : x)); this.changed = true; }
  /** El título llega después, cuando el servidor lo averigua. */
  renameSong(id: string, title: string) {
    const clean = title.replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!clean) return;
    for (const list of ['playlist', 'films'] as const) this.state[list] = this.state[list].map((x) => (x.id === id ? { ...x, title: clean } : x));
    this.changed = true;
  }
}
