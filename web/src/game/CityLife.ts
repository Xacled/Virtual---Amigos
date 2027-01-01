import Phaser from 'phaser';
import { type AvatarLook, CITY, NPCS, type Npc, PITCH, SEATS, type Tile, findPath, floorAt, onRoad } from '@la-ofi/core';
import { PlayerActor } from './PlayerActor';
import { Pet } from './Pet';
import { ATLAS } from './art/furniture';
import { aim } from './sprites';
import { scoreCanvas } from './art/carteles';
import { K } from './art/texturas';
import type { RoomStore } from '../net/store';
import { iso } from './iso';
import { COME, LEAVE, ROUTES, type Route, STAND, along } from './routes';

interface Car { id: number; paint: number; route: Route; s: number; v: number; long: number; at: ReturnType<typeof along>; img: Phaser.GameObjects.Image; bus: boolean; trip?: boolean; stuck: number; free: number }
/** Un viaje del remis con alguien adentro. */
interface Trip { car: Car; kind: 'leave' | 'come'; until: number }
/** Tope por si el tránsito está muy trabado. */
const TRIP_MS = 9000;
/** Vecino que pasea: no es una persona conectada ni habla. */
interface Neighbor { actor: PlayerActor; route: Tile[]; rest: number }
interface Pigeon { x: number; y: number; img: Phaser.GameObjects.Image; fly: number; from: { x: number; y: number }; phase: number; kind: string }
export interface Walker { id?: string; x: number; y: number }
const SPOTS = [[40, 32], [47, 32], [40, 40], [47, 40], [44, 30], [38, 36], [50, 36], [44, 42], [70, 42], [44, 13], [28, 64], [83, 42], [12, 67], [45, 79], [12, 34], [76, 63]];
/** Por dónde pasean los vecinos. */
const STROLL = [[7, 9], [18, 9], [12, 17], [37, 10], [44, 13], [50, 12], [43, 18], [73, 13], [80, 13], [68, 18], [44, 27], [40, 36], [48, 36], [44, 42], [33, 35], [54, 35], [70, 41], [83, 41], [75, 44], [62, 40], [11, 34], [4, 34], [14, 44], [23, 45], [27, 58], [28, 68], [60, 64], [37, 62], [46, 64], [51, 63], [71, 62], [81, 63], [76, 66], [20, 73], [47, 73], [70, 73], [24, 80], [56, 79], [71, 79], [12, 53]];
const NEIGHBORS: number[][] = [[0, 3, 4, 2, 3, 2, 0], [2, 1, 7, 7, 5, 1, 0], [3, 0, 2, 6, 7, 3, 1], [1, 5, 9, 3, 0, 4, 0], [4, 0, 5, 9, 4, 1, 4], [0, 4, 12, 5, 6, 5, 0], [2, 6, 3, 10, 1, 0, 3], [1, 2, 11, 1, 9, 2, 0]];
/** Gatos de la ciudad: quién es y por dónde anda. Nunca bajan a la calle. */
const CATS: [string, number, number][] = [['canela', 11, 34], ['nieve', 73, 42], ['manchas', 40, 36], ['sombra', 44, 13], ['plata', 56, 79], ['domino', 40, 62], ['tigre', 76, 63]];
const depth = (x: number, y: number) => (x + y) * 8;

/** Lo que se mueve en la ciudad y no es una persona conectada. Salvo la pelota, cada navegador lo anima por su cuenta. */
export class CityLife {
  readonly npcs = new Map<string, { npc: Npc; actor: PlayerActor }>();
  private cars: Car[] = [];
  private neighbors: Neighbor[] = [];
  private trips = new Map<string, Trip>();
  private taxi!: Phaser.GameObjects.Image;
  private pigeons: Pigeon[] = [];
  /** Los gatos de la calle: los mueve la escena, como a las demás mascotas. */
  readonly cats: Pet[] = [];
  private ball: Phaser.GameObjects.Image;
  private ballShadow: Phaser.GameObjects.Image;
  private roll = 0;
  /** Dónde se dibuja la pelota: persigue a la del servidor. */
  private at = { x: PITCH.x, y: PITCH.y };
  private seen: { state: object | null; t: number } = { state: null, t: 0 };
  private goals: number | null = null;
  private shows: number;
  private board: Phaser.GameObjects.Image;
  private boardText = '';
  private clouds: Phaser.GameObjects.Image[] = [];
  private boat: Phaser.GameObjects.Image;

  private model(key: string) { return aim(this.scene.add.image(0, 0, ATLAS), key); }

  constructor(private scene: Phaser.Scene, private store: RoomStore, private walk: boolean[][], private onGoal: (score: [number, number]) => void, private onBoom: () => void) {
    const add = (k: string, c: HTMLCanvasElement) => { if (!scene.textures.exists(k)) scene.textures.addCanvas(k, c); };
    for (const n of NPCS) if (floorAt(n.x).id === 3) this.npcs.set(n.id, { npc: n, actor: new PlayerActor(scene, { id: n.id, name: n.name, look: n.look, owner: '', x: n.x + 0.5, y: n.y + 0.8, facing: n.facing, moving: false, seat: null, emote: null, bubble: null, voice: null, job: null, treat: null }) });
    // Uno o dos por recorrido; los colectivos van por las avenidas. Ninguno es taxi (2): el único es el remis.
    [[0, 0.3, 0], [0, 0.75, 4], [1, 0.2, 7], [1, 0.6, 3], [2, 0.35, 5], [3, 0.6, 6], [4, 0.5, 1], [5, 0.4, 3], [6, 0.5, 6], [7, 0.65, 0]].forEach(([r, k, paint], id) => {
      const route = ROUTES[r], bus = paint === 4 || paint === 7, s = route.length * k;
      this.cars.push({ id, paint, route, s, v: 0, long: bus ? 4.8 : 2.7, at: along(route, s), bus, stuck: 0, free: 0, img: this.model(`car-${paint}-01`) });
    });
    const stand = iso(CITY + STAND.x, STAND.y); this.taxi = this.model('car-2-00').setPosition(Math.round(stand.x), Math.round(stand.y)).setDepth(depth(STAND.x, STAND.y) + 2);
    NEIGHBORS.forEach((l, i) => { const [x, y] = STROLL[(i * 4 + 1) % STROLL.length], look: AvatarLook = { skin: l[0], hair: l[1], style: l[2], outfit: l[3], color: l[4], pants: l[5], extra: l[6] }; this.neighbors.push({ route: [], rest: i * 0.7, actor: new PlayerActor(scene, { id: `vecino-${i}`, name: '', look, owner: '', x: CITY + x + 0.5, y: y + 0.8, facing: 'down', moving: false, seat: null, emote: null, bubble: null, voice: null, job: null, treat: null }) }); });
    for (const [id, x, y] of CATS) {
      const mine = walk.map((row, b) => row.map((ok, a) => ok && Math.hypot(a - CITY - x, b - y) < 6 && !onRoad(a - CITY + 0.5, b + 0.5) && !SEATS.some((s) => s.tile.x === a && s.tile.y === b))), home = { x: CITY + x, y }, spots: Tile[] = [home];
      for (let b = y - 6; b < y + 6; b++) for (let a = home.x - 6; a < home.x + 6; a++) if (mine[b]?.[a] && findPath(mine, home, { x: a, y: b })) spots.push({ x: a, y: b });
      this.cats.push(new Pet(scene, id, mine, walk, spots));
    }
    for (let i = 0; i < 7; i++) { const [x, y] = SPOTS[i]; this.pigeons.push({ x: x + Math.random(), y: y + Math.random(), fly: 0, from: { x, y }, phase: Math.random() * 9, kind: i % 4 === 2 ? 'torcaza' : 'paloma', img: this.model('paloma-0') }); }
    this.ballShadow = scene.add.image(0, 0, 'shadow').setAlpha(0.32).setScale(0.2); this.ball = this.model('pelota-0');
    const b = iso(CITY + 10 + 1 / 16, 55 + 10 / 16, 45); this.board = scene.add.image(Math.round(b.x), Math.round(b.y), 'shadow').setOrigin(0).setDepth(8050).setVisible(false);
    this.boat = this.model('velero').setDepth(-15);
    // Sombras de nubes que cruzan despacio.
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 340; c.height = 130;
    for (const [x, y, a, b] of [[90, 70, 88, 44], [170, 58, 98, 56], [245, 72, 93, 42], [200, 85, 118, 40]]) { const f = g.createRadialGradient(0, 0, 0.55, 0, 0, 1); f.addColorStop(0, '#2b2140'); f.addColorStop(1, '#2b214000'); g.setTransform(a, 0, 0, b, x, y); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); }
    add('cloud', c); for (let i = 0; i < 6; i++) this.clouds.push(scene.add.image(0, 0, 'cloud').setAlpha(0.09).setDepth(7960).setFlipX(i % 2 > 0));
    this.shows = store.shows;
  }

  /** Un personaje devuelve el saludo. Lo ve solo quien lo saludó. */
  greet(id: string) { const n = this.npcs.get(id); if (!n) return; n.actor.data.emote = 'wave'; this.scene.time.delayedCall(2600, () => { if (n.actor.data.emote === 'wave') n.actor.data.emote = null; }); }

  /** Todo lo que anda por la calle. */
  get moving(): Phaser.GameObjects.Image[] { return [...[...this.npcs.values()].flatMap((n) => n.actor.parts), ...this.neighbors.flatMap((n) => n.actor.parts), ...this.cars.map((c) => c.img), this.taxi]; }

  update(dt: number, visible: boolean, people: Walker[]) {
    const now = performance.now();
    this.ballGame(dt, now);
    if (this.store.shows !== this.shows) { this.shows = this.store.shows; if (visible) this.fireworks(); }
    if (!visible) return;
    for (const n of this.npcs.values()) {
      n.actor.render(dt, 'npc');
    }
    for (const n of this.neighbors) this.stroll(n, dt);
    const all = [...people.filter((p) => !this.trips.has(p.id ?? "")), ...this.neighbors.map((n) => n.actor)];
    for (const [id, t] of this.trips) if (now > t.until || t.car.s >= t.car.route.length - 0.05) this.endTrip(id);
    for (const c of this.cars) this.drive(c, dt, now, all);
    // El remis estacionado aparece solo cuando no hay otro entrando o saliendo
    const using = [...this.trips.values()].some((t) => t.kind === 'come' || t.car.s < 12); this.taxi.setAlpha(using ? 0 : Math.min(1, this.taxi.alpha + dt * 3));
    for (const p of this.pigeons) this.peck(p, dt, now, people);
    this.clouds.forEach((c, i) => { const o = iso(CITY, 0), k = (now / 1000 / 240 + i / 6) % 1; c.setPosition(Math.round(o.x - 1500 + k * 3600), Math.round(o.y + 60 + ((i * 373) % 1250))); });
    // Va por el agua que hay, y se pierde de vista antes de llegar al borde.
    const sail = ((now / 1000) % 110) / 110, s = iso(CITY + 50 + sail * 36, 88.5); this.boat.setAlpha(Math.min(1, sail * 12, (1 - sail) * 12)).setPosition(Math.round(s.x), Math.round(s.y + Math.sin(now / 700) * 1.5));
  }

  /** Alguien se sube al remis para irse, o llega en él. */
  ride(id: string, kind: Trip['kind']) {
    this.endTrip(id); const route = kind === 'leave' ? LEAVE : COME;
    const car: Car = { id: -1 - this.trips.size, paint: 2, route, s: 0, v: kind === 'come' ? 11 : 0, long: 2.7, at: along(route, 0), bus: false, stuck: 0, free: 0, trip: true, img: this.model('car-2-00') };
    this.cars.push(car); this.trips.set(id, { car, kind, until: performance.now() + TRIP_MS }); this.taxi.setAlpha(0); this.place(car);
  }
  /** Dónde va el remis de alguien, o null si no está viajando. */
  riding(id: string | null) { const t = id === null ? undefined : this.trips.get(id); if (!t) return null; if (performance.now() > t.until + 500) { this.endTrip(id!); return null; } return { x: CITY + t.car.at.x, y: t.car.at.y, left: t.car.route.length - t.car.s, kind: t.kind }; }
  private endTrip(id: string) { const t = this.trips.get(id); if (!t) return; t.car.img.destroy(); this.cars.splice(this.cars.indexOf(t.car), 1); this.trips.delete(id); if (t.kind === 'come' && !this.trips.size) this.taxi.setAlpha(1); }

  /** Va de un lugar a otro, descansa un rato y sigue. */
  private stroll(n: Neighbor, dt: number) {
    const a = n.actor, to = n.route[0]; a.moving = !!to;
    if (to) {
      const dx = to.x + 0.5 - a.x, dy = to.y + 0.8 - a.y, d = Math.hypot(dx, dy), step = 2.3 * dt;
      if (d > 0.01) a.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      if (d <= step) { a.x = to.x + 0.5; a.y = to.y + 0.8; n.route.shift(); if (!n.route.length) n.rest = 2 + Math.random() * 8; } else { a.x += (dx / d) * step; a.y += (dy / d) * step; }
    } else if ((n.rest -= dt) < 0) {
      const [x, y] = Phaser.Utils.Array.GetRandom(STROLL); n.route = findPath(this.walk, { x: Math.floor(a.x), y: Math.floor(a.y) }, { x: CITY + x, y })?.slice(1) ?? []; n.rest = 2;
    }
    a.render(dt, 'npc');
  }
  private place(c: Car) {
    c.at = along(c.route, c.s);
    const turned = Math.abs(c.at.dy) > Math.abs(c.at.dx), key = `car-${c.paint}-${+turned}${+((turned ? c.at.dy : c.at.dx) > 0)}`, at = iso(CITY + c.at.x, c.at.y);
    if (c.img.frame.name !== key) aim(c.img, key);
    // Aparece y se va de a poco contra el borde del cuadrado: del otro lado no hay nada. El remis solo, donde no está la parada.
    const s = c.s, left = c.route.length - s, room = c.route === COME ? s : c.route === LEAVE ? left : Math.min(s, left);
    c.img.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(depth(c.at.x, c.at.y) + 2).setAlpha(Math.max(0, Math.min(1, (room - c.long / 2) / 2.5)));
    return at;
  }
  /** Frena si hay alguien adelante, u otro auto. En los cruces pasa primero el de número más bajo. */
  private drive(c: Car, dt: number, now: number, people: Walker[]) {
    const { x, y, dx, dy } = c.at, half = c.long / 2;
    const ahead = (px: number, py: number, reach: number, wide: number) => { const u = px - x, v = py - y, f = u * dx + v * dy; return f > 0 && f < half + reach && Math.abs(u * dy - v * dx) < wide; };
    const person = people.some((p) => ahead(p.x - CITY, p.y - 0.3, 2.4, c.trip ? 0.7 : 1.15));
    const car = now > c.free && this.cars.some((o) => { if (o === c) return false; const same = o.at.dx * dx + o.at.dy * dy > 0.5; return (same || o.id < c.id) && ahead(o.at.x, o.at.y, same ? o.long / 2 + 1.1 : o.long / 2 + 1.6, same ? 1 : 1.9); });
    // Si dos se esperan entre sí, a los pocos segundos uno se anima.
    c.stuck = car && c.v < 0.1 ? c.stuck + dt : 0; if (c.stuck > (c.trip ? 1 : 4)) { c.stuck = 0; c.free = now + 1800; }
    const left = c.route.length - c.s, want = person || car ? 0 : c.trip ? (c.route === COME ? Math.min(12, 1.2 + left * 1.6) : Math.min(12, 3 + c.s * 1.5)) : c.bus ? 4.5 : 6;
    c.v = Math.max(0, c.v + Math.max(-26 * dt, Math.min((c.trip ? 9 : 5) * dt, want - c.v))); c.s = c.trip ? Math.min(c.route.length, c.s + c.v * dt) : (c.s + c.v * dt) % c.route.length;
    this.place(c);
  }
  /** Picotea hasta que alguien se acerca; entonces vuela a otro lado. */
  private peck(p: Pigeon, dt: number, now: number, people: Walker[]) {
    if (!p.fly && people.some((q) => Math.hypot(q.x - CITY - p.x, q.y - p.y) < 1.9)) { const [x, y] = Phaser.Utils.Array.GetRandom(SPOTS.filter(([a, b]) => Math.hypot(a - p.x, b - p.y) > 5 && !people.some((q) => Math.hypot(q.x - CITY - a, q.y - b) < 3))) ?? SPOTS[0]; p.from = { x: p.x, y: p.y }; p.x = x + Math.random(); p.y = y + Math.random(); p.fly = 0.001; }
    let { x, y } = p, z = 0;
    if (p.fly) { p.fly += dt / 2.2; const k = Math.min(1, p.fly); x = p.from.x + (p.x - p.from.x) * k; y = p.from.y + (p.y - p.from.y) * k; z = Math.sin(k * Math.PI) * 70; if (k === 1) p.fly = 0; }
    const at = iso(CITY + x, y, z), t = Math.floor(now / 110 + p.phase * 5);
    aim(p.img, `${p.kind}-${p.fly ? 2 + (t % 2) : Math.sin(now / 400 + p.phase * 4) > 0.3 ? t % 2 : 0}`, p.x - p.y < p.from.x - p.from.y).setPosition(Math.round(at.x), Math.round(at.y)).setDepth(p.fly ? 7900 : depth(x, y));
  }

  private ballGame(dt: number, now: number) {
    const b = this.store.ball; if (!b) return;
    if (this.seen.state !== b) this.seen = { state: b, t: now };
    // Se adelanta un poco según la velocidad, para que no vaya a los saltos entre un aviso y otro.
    const lead = Math.min(0.15, (now - this.seen.t) / 1000), tx = b.x + b.vx * lead, ty = b.y + b.vy * lead, dx = tx - this.at.x, dy = ty - this.at.y, d = Math.hypot(dx, dy), k = d > 5 ? 1 : 1 - Math.exp(-dt * 16);
    this.at.x += dx * k; this.at.y += dy * k; this.roll += d * k * 2.2;
    const p = iso(this.at.x, this.at.y), z = depth(this.at.x - CITY, this.at.y);
    aim(this.ball, `pelota-${Math.floor(this.roll) % 3}`).setPosition(Math.round(p.x), Math.round(p.y)).setDepth(z); this.ballShadow.setPosition(Math.round(p.x), Math.round(p.y + 1)).setDepth(z - 0.5);
    const text = b.score.join('-');
    if (text !== this.boardText) { this.boardText = text; const old = this.board.texture.key, key = `cartel-gol-${text}`; if (!this.scene.textures.exists(key)) this.scene.textures.addCanvas(key, scoreCanvas(b.score))!.setFilter(Phaser.Textures.FilterMode.LINEAR); this.board.setTexture(key).setScale(1 / K).setVisible(true); if (old.startsWith('cartel-gol-') && old !== key) this.scene.textures.remove(old); }
    if (this.goals !== null && b.goals > this.goals) { this.burst(p.x, p.y - 20, 36, 60); this.onGoal(b.score); }
    this.goals = b.goals;
  }
  get ballAt() { return this.at; }

  private burst(x: number, y: number, n: number, r: number) {
    const colors = Phaser.Utils.Array.Shuffle([0xf5bf45, 0xe8685a, 0x8fd0ff, 0xa7d46a, 0xff9ac0, 0xd7b5ec]).slice(0, 2);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = r * (0.45 + Math.random() * 0.55), s = this.scene.add.rectangle(x, y, 3, 3, i % 5 ? colors[i % 2] : 0xffffff).setDepth(8700); this.scene.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.9 + 16, alpha: { from: 1, to: 0 }, ease: 'Quad.easeOut', duration: 1100 + Math.random() * 500, onComplete: () => s.destroy() }); }
  }
  private fireworks() {
    for (let i = 0; i < 9; i++) this.scene.time.delayedCall(i * 380 + Math.random() * 150, () => {
      const base = iso(CITY + 39.5, 80.5), x = base.x + (Math.random() - 0.5) * 300, y = base.y - 170 - Math.random() * 150, r = this.scene.add.rectangle(base.x, base.y, 2, 8, 0xfbe28a).setDepth(8700);
      this.scene.tweens.add({ targets: r, x, y, ease: 'Quad.easeOut', duration: 650, onComplete: () => { r.destroy(); this.burst(x, y, 40, 78); this.onBoom(); } });
    });
  }
}
