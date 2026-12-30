import Phaser from 'phaser';
import { type AvatarLook, NEW, NEW_AVENUES, NEW_NPCS, NEW_ROAD, NEW_SHOPS, NEW_STREET, type Npc, type Tile, findPath } from '@la-ofi/core';
import { PlayerActor } from './PlayerActor';
import { ATLAS } from './art/furniture';
import { shopSign } from './art/nueva';
import { depthAt, iso } from './iso';
import { aim } from './sprites';

interface Car { id: number; paint: string; x: number; y: number; dx: number; dy: number; v: number; img: Phaser.GameObjects.Image }
/** Alto del cartel de los locales, en píxeles del mapa. */
const SIGN_Z = 38;
const LANE = 1.25, MID = NEW_ROAD / 2, FROM = -45, TO = 110;
/** Hacia dónde mira cada dibujo del auto: abajo, derecha, arriba, izquierda. */
const VIEW = (dx: number, dy: number) => (dy > 0 ? 0 : dx > 0 ? 1 : dy < 0 ? 2 : 3);
const PAINTS = ['rojo', 'azul', 'taxi', 'verde', 'crema', 'reparto', 'violeta', 'policia', 'ambulancia', 'taxi'];
const STROLL: [number, number][] = [[6, 13], [22, 13], [37, 13], [50, 13], [60, 13], [4, 20], [22, 20], [45, 20], [12, 27], [23, 27], [4, 27], [39, 27], [44, 28], [47, 31], [60, 30], [10, 34], [45, 35], [6, 42], [38, 43], [58, 43], [46, 46]];
const LOOKS: number[][] = [[1, 2, 5, 4, 2, 1, 0], [3, 0, 2, 7, 5, 0, 0], [0, 4, 9, 2, 3, 2, 0], [2, 1, 4, 5, 6, 3, 1], [4, 0, 7, 3, 1, 4, 0], [1, 5, 11, 6, 4, 0, 3]];

/** El tránsito y los vecinos de la ciudad nueva. Cada navegador los anima por su cuenta. */
export class NewTown {
  private cars: Car[] = [];
  private people: { actor: PlayerActor; route: Tile[]; rest: number }[] = [];
  readonly npcs = new Map<string, { npc: Npc; actor: PlayerActor; line: number; until: number }>();
  constructor(scene: Phaser.Scene, private walk: boolean[][]) {
    const lanes: [number, number, number, number][] = [...NEW_AVENUES.flatMap((a): [number, number, number, number][] => [[0, a + MID + LANE, 1, 0], [0, a + MID - LANE, -1, 0]]), [NEW_STREET + MID - LANE, 0, 0, 1], [NEW_STREET + MID + LANE, 0, 0, -1]];
    PAINTS.forEach((paint, id) => { const [x, y, dx, dy] = lanes[id % lanes.length], s = FROM + ((id * 53) % (TO - FROM)); this.cars.push({ id, paint, dx, dy, v: 0, x: dx ? s : x, y: dy ? s : y, img: aim(scene.add.image(0, 0, ATLAS), `kAuto_${paint}-${VIEW(dx, dy)}`) }); });
    LOOKS.forEach((l, i) => { const [x, y] = STROLL[(i * 5 + 2) % STROLL.length], look: AvatarLook = { skin: l[0], hair: l[1], style: l[2], outfit: l[3], color: l[4], pants: l[5], extra: l[6] }; this.people.push({ route: [], rest: i * 0.8, actor: new PlayerActor(scene, { id: `vecino-n${i}`, name: '', look, owner: '', x: NEW + x + 0.5, y: y + 0.8, facing: 'down', moving: false, seat: null, emote: null, bubble: null, voice: null, job: null, treat: null }) }); });
    for (const n of NEW_NPCS) this.npcs.set(n.id, { npc: n, line: 0, until: 0, actor: new PlayerActor(scene, { id: n.id, name: n.name, look: n.look, owner: '', x: n.x + 0.5, y: n.y + 0.8, facing: n.facing, moving: false, seat: null, emote: null, bubble: null, voice: null, job: null, treat: null }) });
    for (const s of NEW_SHOPS) { const c = shopSign(s.name, s.color), key = `cartel-${s.stall}`; scene.textures.addCanvas(key, c); const at = iso(NEW + s.x, 12, SIGN_Z); scene.add.image(Math.round(at.x), Math.round(at.y), key).setScale(1 / 3).setDepth(depthAt(NEW + s.x + 3, 12)); }
  }
  /** Dice su próxima frase, mirando a quien le habla. Lo ve solo esa persona. */
  talk(id: string, to: { x: number; y: number }) {
    const n = this.npcs.get(id); if (!n?.npc.says) return; const d = n.actor.data, dx = to.x - d.x, dy = to.y - d.y;
    d.bubble = n.npc.says[n.line++ % n.npc.says.length]; n.until = performance.now() + 6500; n.actor.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }
  get moving(): Phaser.GameObjects.Image[] { return [...[...this.npcs.values()].flatMap((n) => n.actor.parts), ...this.people.flatMap((n) => n.actor.parts), ...this.cars.map((c) => c.img)]; }
  update(dt: number, players: { x: number; y: number }[]) {
    for (const p of this.people) this.stroll(p, dt);
    for (const n of this.npcs.values()) { if (n.until && performance.now() > n.until) { n.until = 0; n.actor.data.bubble = null; n.actor.facing = n.npc.facing; } n.actor.render(dt, 'npc'); }
    const all = [...players, ...this.people.map((p) => p.actor)]; for (const c of this.cars) this.drive(c, dt, all);
  }
  /** Va de un lugar a otro, descansa un rato y sigue. */
  private stroll(n: (typeof this.people)[number], dt: number) {
    const a = n.actor, to = n.route[0]; a.moving = !!to;
    if (to) {
      const dx = to.x + 0.5 - a.x, dy = to.y + 0.8 - a.y, d = Math.hypot(dx, dy), step = 2.3 * dt;
      if (d > 0.01) a.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      if (d <= step) { a.x = to.x + 0.5; a.y = to.y + 0.8; n.route.shift(); if (!n.route.length) n.rest = 2 + Math.random() * 8; } else { a.x += (dx / d) * step; a.y += (dy / d) * step; }
    } else if ((n.rest -= dt) < 0) { const [x, y] = Phaser.Utils.Array.GetRandom(STROLL); n.route = findPath(this.walk, { x: Math.floor(a.x), y: Math.floor(a.y) }, { x: NEW + x, y })?.slice(1) ?? []; n.rest = 2; }
    a.render(dt, 'npc');
  }
  /** Frena si hay alguien adelante, u otro auto. En el cruce pasa primero el de número más bajo. */
  private drive(c: Car, dt: number, people: { x: number; y: number }[]) {
    const ahead = (px: number, py: number, reach: number, wide: number) => { const u = px - c.x, v = py - c.y, f = u * c.dx + v * c.dy; return f > 0 && f < reach && Math.abs(u * c.dy - v * c.dx) < wide; };
    const stop = people.some((p) => ahead(p.x - NEW, p.y - 0.3, 3.8, 1.1)) || this.cars.some((o) => { if (o === c) return false; const same = o.dx === c.dx && o.dy === c.dy; return (same || (o.id < c.id && !!o.dx !== !!c.dx)) && ahead(o.x, o.y, same ? 4.2 : 4.6, same ? 1 : 2.4); });
    c.v = Math.max(0, c.v + Math.max(-26 * dt, Math.min(5 * dt, (stop ? 0 : 6) - c.v)));
    const wrap = (v: number) => (v > TO ? FROM : v < FROM ? TO : v); c.x = wrap(c.x + c.dx * c.v * dt); c.y = wrap(c.y + c.dy * c.v * dt);
    const at = iso(NEW + c.x, c.y); c.img.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(c.y < 0 || c.x < -1 ? -17 : depthAt(NEW + c.x, c.y) + 2).setVisible(c.x > -40 && c.x < 100);
  }
}
