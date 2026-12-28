import Phaser from 'phaser';
import { CITY, NPCS, type Npc, PITCH, ROAD } from '@la-ofi/core';
import { PlayerActor } from './PlayerActor';
import { ballFrames, boatCanvas, carSprite, pigeonFrames, scoreCanvas } from './art/city';
import type { RoomStore } from '../net/store';
import { iso } from './iso';
import { C } from './art/palette';

interface Car { x: number; v: number; dir: 1 | -1; lane: number; img: Phaser.GameObjects.Image; honk: number; bus: boolean }
interface Pigeon { x: number; y: number; img: Phaser.GameObjects.Image; fly: number; from: { x: number; y: number }; phase: number }
export interface Walker { x: number; y: number }
const SPOTS = [[33, 27], [38, 27], [32, 36], [39, 37], [36, 27], [33, 40], [28, 31], [43, 31], [60, 14], [30, 14], [12, 14]];
const depth = (x: number, y: number) => (x + y) * 8;

/** Lo que se mueve en la ciudad y no es una persona conectada. Salvo la pelota, cada navegador lo anima por su cuenta. */
export class CityLife {
  readonly npcs = new Map<string, { npc: Npc; actor: PlayerActor; until: number }>();
  private cars: Car[] = [];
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

  constructor(private scene: Phaser.Scene, private store: RoomStore, private onGoal: (score: [number, number]) => void, private onBoom: () => void) {
    const add = (k: string, c: HTMLCanvasElement) => { if (!scene.textures.exists(k)) scene.textures.addCanvas(k, c); };
    for (const n of NPCS) this.npcs.set(n.id, { npc: n, until: 0, actor: new PlayerActor(scene, { id: n.id, name: n.name, look: n.look, owner: '', x: n.x + 0.5, y: n.y + 0.8, facing: n.facing, moving: false, seat: null, emote: null, bubble: null, voice: null }) });
    const paints: [string, boolean][] = [[C.coral, false], [C.sky, false], [C.gold, false], [C.leaf, false], [C.blue, true]];
    paints.forEach(([c, bus], i) => { for (const dir of [1, -1] as const) { const s = carSprite(c, dir > 0, bus), k = `car-${i}-${dir}`; add(k, s.canvas); } });
    const make = (i: number, dir: 1 | -1, x: number) => { const s = carSprite(paints[i][0], dir > 0, paints[i][1]); this.cars.push({ x, v: 0, dir, lane: dir > 0 ? ROAD.lanes[1] : ROAD.lanes[0], honk: 0, bus: paints[i][1], img: scene.add.image(0, 0, `car-${i}-${dir}`).setOrigin(s.ox / s.canvas.width, s.oy / s.canvas.height) }); };
    make(0, 1, 5); make(4, 1, 45); make(3, 1, 75); make(1, -1, 30); make(2, -1, 66);
    pigeonFrames().forEach((c, i) => add(`pigeon-${i}`, c)); ballFrames().forEach((c, i) => add(`ball-${i}`, c)); add('boat', boatCanvas());
    for (let i = 0; i < 7; i++) { const [x, y] = SPOTS[i]; this.pigeons.push({ x: x + Math.random(), y: y + Math.random(), fly: 0, from: { x, y }, phase: Math.random() * 9, img: scene.add.image(0, 0, 'pigeon-0').setOrigin(0.5, 1) }); }
    this.ballShadow = scene.add.image(0, 0, 'shadow').setAlpha(0.28).setScale(0.6); this.ball = scene.add.image(0, 0, 'ball-0').setOrigin(0.5, 1);
    const b = iso(CITY + 12 + 1 / 16, 24 + 10 / 16, 45); this.board = scene.add.image(Math.round(b.x), Math.round(b.y), 'shadow').setOrigin(0).setDepth(8050).setVisible(false);
    this.boat = scene.add.image(0, 0, 'boat').setOrigin(0.5, 1).setDepth(-15);
    // Sombras de nubes que cruzan despacio.
    const c = document.createElement('canvas'); c.width = 340; c.height = 130; const g = c.getContext('2d')!; g.fillStyle = '#2b2140';
    for (let y = 0; y < 130; y += 2) for (let x = 0; x < 340; x += 2) if ([[90, 70, 80, 36], [170, 55, 90, 50], [245, 72, 85, 34], [200, 85, 110, 30]].some(([cx, cy, a, b]) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1 + Math.sin(x / 7 + y / 5) * 0.06)) g.fillRect(x, y, 2, 2);
    add('cloud', c); for (let i = 0; i < 4; i++) this.clouds.push(scene.add.image(0, 0, 'cloud').setAlpha(0.09).setDepth(7960).setFlipX(i % 2 > 0));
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
    for (const c of this.cars) this.drive(c, dt, now, people);
    for (const p of this.pigeons) this.peck(p, dt, now, people);
    this.clouds.forEach((c, i) => { const o = iso(CITY, 0), k = (now / 1000 / 170 + i / 4) % 1; c.setPosition(Math.round(o.x - 1000 + k * 2500), Math.round(o.y + 60 + ((i * 373) % 760))); });
    const sail = ((now / 1000) % 150) / 150, s = iso(CITY + 50 + sail * 60, 60 - sail * 14); this.boat.setPosition(Math.round(s.x), Math.round(s.y + Math.sin(now / 700) * 1.5));
  }

  /** Frena si hay alguien adelante, u otro auto. */
  private drive(c: Car, dt: number, now: number, people: Walker[]) {
    const long = c.bus ? 4.8 : 2.7, front = c.dir > 0 ? c.x + long : c.x, ahead = (x: number) => (x - front) * c.dir;
    const person = people.some((p) => Math.abs(p.y - c.lane - 0.6) < 1.2 && ahead(p.x - CITY) > -long && ahead(p.x - CITY) < 2.6);
    const car = this.cars.some((o) => o !== c && o.lane === c.lane && ahead(c.dir > 0 ? o.x : o.x + (o.bus ? 4.8 : 2.7)) > -0.5 && ahead(c.dir > 0 ? o.x : o.x + (o.bus ? 4.8 : 2.7)) < 2);
    const want = person || car ? 0 : c.bus ? 4.5 : 6;
    c.v += Math.max(-26 * dt, Math.min(5 * dt, want - c.v)); c.v = Math.max(0, c.v); c.x += c.v * c.dir * dt;
    if (c.dir > 0 && c.x > 100) c.x = -45; else if (c.dir < 0 && c.x < -45) c.x = 100;
    const o = iso(CITY, 0), x = o.x + (c.x - c.lane) * 16, y = o.y + (c.x + c.lane) * 8;
    c.img.setPosition(Math.round(x), Math.round(y)).setDepth(depth(c.x + long / 2, c.lane + 0.6));
    if (person && now > c.honk) { c.honk = now + 2500; const key = 'label-honk'; if (!this.scene.textures.exists(key)) return; const i = this.scene.add.image(x + 16, y - 26, key).setOrigin(0.5, 1).setDepth(9600).setScale(1 / this.scene.cameras.main.zoom); this.scene.tweens.add({ targets: i, alpha: { from: 1, to: 0 }, delay: 700, duration: 300, onComplete: () => i.destroy() }); }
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
      const base = iso(CITY + 44.5, 40.5), x = base.x + (Math.random() - 0.5) * 300, y = base.y - 170 - Math.random() * 150, r = this.scene.add.rectangle(base.x, base.y, 2, 8, 0xfbe28a).setDepth(8700);
      this.scene.tweens.add({ targets: r, x, y, ease: 'Quad.easeOut', duration: 650, onComplete: () => { r.destroy(); this.burst(x, y, 40, 78); this.onBoom(); } });
    });
  }
}
