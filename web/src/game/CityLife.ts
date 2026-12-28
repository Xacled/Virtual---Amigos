import Phaser from 'phaser';
import { type AvatarLook, CITY, NPCS, type Npc, PITCH, type Tile, findPath } from '@la-ofi/core';
import { PlayerActor } from './PlayerActor';
import { ballFrames, boatCanvas, carSprite, pigeonFrames, scoreCanvas } from './art/city';
import type { RoomStore } from '../net/store';
import { iso } from './iso';
import { C } from './art/palette';
import { COME, LEAVE, ROUTES, type Route, STAND, along } from './routes';

interface Car { id: number; paint: number; route: Route; s: number; v: number; long: number; at: ReturnType<typeof along>; img: Phaser.GameObjects.Image; honk: number; bus: boolean; trip?: boolean; stuck: number; free: number }
/** Un viaje del remis con alguien adentro. */
interface Trip { car: Car; kind: 'leave' | 'come'; until: number }
/** Tope por si el tránsito está muy trabado. */
const TRIP_MS = 9000;
/** Vecino que pasea: no es una persona conectada ni habla. */
interface Neighbor { actor: PlayerActor; route: Tile[]; rest: number }
interface Pigeon { x: number; y: number; img: Phaser.GameObjects.Image; fly: number; from: { x: number; y: number }; phase: number }
export interface Walker { id?: string; x: number; y: number }
const SPOTS = [[40, 27], [45, 27], [39, 36], [46, 37], [43, 27], [40, 40], [35, 31], [50, 31], [89, 14], [38, 13], [12, 14], [72, 40], [92, 36], [66, 57], [11, 32]];
/** Por dónde pasean los vecinos. */
const STROLL = [[9, 14], [30, 14], [38, 13], [48, 13], [71, 14], [90, 14], [102, 22], [55, 21], [43, 27], [35, 33], [50, 35], [43, 42], [72, 40], [81, 38], [92, 36], [101, 38], [11, 32], [21, 24], [3, 32], [15, 41], [12, 63], [5, 62], [43, 68], [36, 54], [62, 57], [78, 60], [93, 60], [69, 68], [63, 44], [88, 50], [23, 42], [31, 52]];
const NEIGHBORS: number[][] = [[0, 3, 4, 2, 3, 2, 0], [2, 1, 7, 7, 5, 1, 0], [3, 0, 2, 6, 7, 3, 1], [1, 5, 9, 3, 0, 4, 0], [4, 0, 5, 9, 4, 1, 4], [0, 4, 12, 5, 6, 5, 0], [2, 6, 3, 10, 1, 0, 3], [1, 2, 11, 1, 9, 2, 0]];
const depth = (x: number, y: number) => (x + y) * 8;

/** Lo que se mueve en la ciudad y no es una persona conectada. Salvo la pelota, cada navegador lo anima por su cuenta. */
export class CityLife {
  readonly npcs = new Map<string, { npc: Npc; actor: PlayerActor; until: number }>();
  private cars: Car[] = [];
  private neighbors: Neighbor[] = [];
  private trips = new Map<string, Trip>();
  private taxi!: Phaser.GameObjects.Image;
  private pigeons: Pigeon[] = [];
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

  private anchors = new Map<string, [number, number]>();

  constructor(private scene: Phaser.Scene, private store: RoomStore, private walk: boolean[][], private onGoal: (score: [number, number]) => void, private onBoom: () => void) {
    const add = (k: string, c: HTMLCanvasElement) => { if (!scene.textures.exists(k)) scene.textures.addCanvas(k, c); };
    for (const n of NPCS) this.npcs.set(n.id, { npc: n, until: 0, actor: new PlayerActor(scene, { id: n.id, name: n.name, look: n.look, owner: '', x: n.x + 0.5, y: n.y + 0.8, facing: n.facing, moving: false, seat: null, emote: null, bubble: null, voice: null }) });
    const paints: [string, boolean][] = [[C.coral, false], [C.sky, false], [C.gold, false], [C.leaf, false], [C.blue, true], [C.bone, false], [C.lilac, false], [C.red, true]];
    paints.forEach(([c, bus], i) => { for (const turned of [false, true]) for (const ahead of [true, false]) { const s = carSprite(c, ahead, turned, bus), k = `car-${i}-${+turned}${+ahead}`; add(k, s.canvas); this.anchors.set(k, [s.ox / s.canvas.width, s.oy / s.canvas.height]); } });
    // Dos por recorrido, repartidos; los colectivos van por las avenidas
    [[0, 0.45, 0], [0, 0.6, 4], [0, 0.85, 3], [1, 0.4, 1], [1, 0.65, 2], [2, 0.35, 5], [2, 0.7, 7], [3, 0.3, 6], [3, 0.65, 0], [4, 0.45, 2], [4, 0.75, 1], [5, 0.3, 3], [5, 0.62, 5], [6, 0.48, 6], [7, 0.4, 0], [7, 0.72, 2]].forEach(([r, k, paint], id) => {
      const route = ROUTES[r], bus = paints[paint][1], s = route.length * k;
      this.cars.push({ id, paint, route, s, v: 0, long: bus ? 4.8 : 2.7, at: along(route, s), honk: 0, bus, stuck: 0, free: 0, img: scene.add.image(0, 0, `car-${paint}-01`) });
    });
    const stand = iso(CITY + STAND.x, STAND.y); this.taxi = scene.add.image(Math.round(stand.x), Math.round(stand.y), 'car-2-00').setOrigin(...this.anchors.get('car-2-00')!).setDepth(depth(STAND.x, STAND.y) + 2);
    NEIGHBORS.forEach((l, i) => { const [x, y] = STROLL[(i * 4 + 1) % STROLL.length], look: AvatarLook = { skin: l[0], hair: l[1], style: l[2], outfit: l[3], color: l[4], pants: l[5], extra: l[6] }; this.neighbors.push({ route: [], rest: i * 0.7, actor: new PlayerActor(scene, { id: `vecino-${i}`, name: '', look, owner: '', x: CITY + x + 0.5, y: y + 0.8, facing: 'down', moving: false, seat: null, emote: null, bubble: null, voice: null }) }); });
    pigeonFrames().forEach((c, i) => add(`pigeon-${i}`, c)); ballFrames().forEach((c, i) => add(`ball-${i}`, c)); add('boat', boatCanvas());
    for (let i = 0; i < 7; i++) { const [x, y] = SPOTS[i]; this.pigeons.push({ x: x + Math.random(), y: y + Math.random(), fly: 0, from: { x, y }, phase: Math.random() * 9, img: scene.add.image(0, 0, 'pigeon-0').setOrigin(0.5, 1) }); }
    this.ballShadow = scene.add.image(0, 0, 'shadow').setAlpha(0.28).setScale(0.6); this.ball = scene.add.image(0, 0, 'ball-0').setOrigin(0.5, 1);
    const b = iso(CITY + 43 + 1 / 16, 53 + 10 / 16, 45); this.board = scene.add.image(Math.round(b.x), Math.round(b.y), 'shadow').setOrigin(0).setDepth(8050).setVisible(false);
    this.boat = scene.add.image(0, 0, 'boat').setOrigin(0.5, 1).setDepth(-15);
    // Sombras de nubes que cruzan despacio.
    const c = document.createElement('canvas'); c.width = 340; c.height = 130; const g = c.getContext('2d')!; g.fillStyle = '#2b2140';
    for (let y = 0; y < 130; y += 2) for (let x = 0; x < 340; x += 2) if ([[90, 70, 80, 36], [170, 55, 90, 50], [245, 72, 85, 34], [200, 85, 110, 30]].some(([cx, cy, a, b]) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1 + Math.sin(x / 7 + y / 5) * 0.06)) g.fillRect(x, y, 2, 2);
    add('cloud', c); for (let i = 0; i < 6; i++) this.clouds.push(scene.add.image(0, 0, 'cloud').setAlpha(0.09).setDepth(7960).setFlipX(i % 2 > 0));
    this.shows = store.shows;
  }

  /** Un personaje responde. Lo ve solo quien le habló. */
  talk(id: string) { const n = this.npcs.get(id); if (!n) return; const say = Phaser.Utils.Array.GetRandom(n.npc.says.filter((s) => s !== n.actor.data.bubble)); n.actor.data = { ...n.actor.data, bubble: say }; n.until = performance.now() + 3500 + say.length * 60; }

  update(dt: number, visible: boolean, music: boolean, people: Walker[]) {
    const now = performance.now();
    this.ballGame(dt, now);
    if (this.store.shows !== this.shows) { this.shows = this.store.shows; if (visible) this.fireworks(); }
    if (!visible) return;
    for (const n of this.npcs.values()) {
      if (n.actor.data.bubble && now > n.until) n.actor.data = { ...n.actor.data, bubble: null };
      if (n.npc.id === 'npc-dj') n.actor.data.emote = music && !n.actor.data.bubble ? 'dance' : null;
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
    const sail = ((now / 1000) % 150) / 150, s = iso(CITY + 52 + sail * 62, 92 - sail * 14); this.boat.setPosition(Math.round(s.x), Math.round(s.y + Math.sin(now / 700) * 1.5));
  }

  /** Alguien se sube al remis para irse, o llega en él. */
  ride(id: string, kind: Trip['kind']) {
    this.endTrip(id); const route = kind === 'leave' ? LEAVE : COME;
    const car: Car = { id: -1 - this.trips.size, paint: 2, route, s: 0, v: kind === 'come' ? 11 : 0, long: 2.7, at: along(route, 0), honk: 0, bus: false, stuck: 0, free: 0, trip: true, img: this.scene.add.image(0, 0, 'car-2-00') };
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
    if (c.img.texture.key !== key) c.img.setTexture(key).setOrigin(...this.anchors.get(key)!);
    c.img.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(depth(c.at.x, c.at.y) + 2);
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
    const at = this.place(c);
    if (person && now > c.honk) { c.honk = now + 4000; const honk = 'label-honk'; if (!this.scene.textures.exists(honk)) return; const i = this.scene.add.image(at.x, at.y - 26, honk).setOrigin(0.5, 1).setDepth(9600).setScale(1 / this.scene.cameras.main.zoom); this.scene.tweens.add({ targets: i, alpha: { from: 1, to: 0 }, delay: 700, duration: 300, onComplete: () => i.destroy() }); }
  }
  /** Picotea hasta que alguien se acerca; entonces vuela a otro lado. */
  private peck(p: Pigeon, dt: number, now: number, people: Walker[]) {
    if (!p.fly && people.some((q) => Math.hypot(q.x - CITY - p.x, q.y - p.y) < 1.9)) { const [x, y] = Phaser.Utils.Array.GetRandom(SPOTS.filter(([a, b]) => Math.hypot(a - p.x, b - p.y) > 5 && !people.some((q) => Math.hypot(q.x - CITY - a, q.y - b) < 3))) ?? SPOTS[0]; p.from = { x: p.x, y: p.y }; p.x = x + Math.random(); p.y = y + Math.random(); p.fly = 0.001; }
    let { x, y } = p, z = 0;
    if (p.fly) { p.fly += dt / 2.2; const k = Math.min(1, p.fly); x = p.from.x + (p.x - p.from.x) * k; y = p.from.y + (p.y - p.from.y) * k; z = Math.sin(k * Math.PI) * 70; if (k === 1) p.fly = 0; }
    const at = iso(CITY + x, y, z), t = Math.floor(now / 110 + p.phase * 5);
    p.img.setTexture(`pigeon-${p.fly ? 2 + (t % 2) : Math.sin(now / 400 + p.phase * 4) > 0.3 ? t % 2 : 0}`).setFlipX(p.x - p.y < p.from.x - p.from.y).setPosition(Math.round(at.x), Math.round(at.y)).setDepth(p.fly ? 7900 : depth(x, y));
  }

  private ballGame(dt: number, now: number) {
    const b = this.store.ball; if (!b) return;
    if (this.seen.state !== b) this.seen = { state: b, t: now };
    // Se adelanta un poco según la velocidad, para que no vaya a los saltos entre un aviso y otro.
    const lead = Math.min(0.15, (now - this.seen.t) / 1000), tx = b.x + b.vx * lead, ty = b.y + b.vy * lead, dx = tx - this.at.x, dy = ty - this.at.y, d = Math.hypot(dx, dy), k = d > 5 ? 1 : 1 - Math.exp(-dt * 16);
    this.at.x += dx * k; this.at.y += dy * k; this.roll += d * k * 2.2;
    const p = iso(this.at.x, this.at.y), z = depth(this.at.x - CITY, this.at.y);
    this.ball.setTexture(`ball-${Math.floor(this.roll) % 3}`).setPosition(Math.round(p.x), Math.round(p.y + 2)).setDepth(z); this.ballShadow.setPosition(Math.round(p.x), Math.round(p.y + 1)).setDepth(z - 0.5);
    const text = b.score.join('-');
    if (text !== this.boardText) { this.boardText = text; const old = this.board.texture.key, key = `score-${text}`; if (!this.scene.textures.exists(key)) this.scene.textures.addCanvas(key, scoreCanvas(b.score)); this.board.setTexture(key).setVisible(true); if (old.startsWith('score-') && old !== key) this.scene.textures.remove(old); }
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
      const base = iso(CITY + 43.5, 40.5), x = base.x + (Math.random() - 0.5) * 300, y = base.y - 170 - Math.random() * 150, r = this.scene.add.rectangle(base.x, base.y, 2, 8, 0xfbe28a).setDepth(8700);
      this.scene.tweens.add({ targets: r, x, y, ease: 'Quad.easeOut', duration: 650, onComplete: () => { r.destroy(); this.burst(x, y, 40, 78); this.onBoom(); } });
    });
  }
}
