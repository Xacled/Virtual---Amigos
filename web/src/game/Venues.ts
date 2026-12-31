import type Phaser from 'phaser';
import { type AvatarLook, type FloorId, GUESTS, DROPS, SEATS, STALLS, type Npc, PIECES, VENUE_NPCS, type Venue, floorAt } from '@la-ofi/core';
import { K } from './art/texturas';
import { paintVenue, venueWalls } from './art/locales';
import type { Decor } from './Decor';
import type { OfficeScene } from './OfficeScene';
import { PlayerActor } from './PlayerActor';
import { iso, venueIn } from './iso';

/** Los clientes del restaurante, uno por mesa: piel, pelo, peinado, ropa, color, pantalón y accesorio. */
const DINERS = [[1, 2, 3, 6, 5, 1, 0], [3, 0, 7, 3, 2, 4, 0], [0, 4, 6, 5, 8, 3, 0], [4, 0, 2, 8, 6, 2, 2], [2, 1, 11, 4, 9, 5, 0], [1, 5, 1, 1, 3, 0, 1], [5, 0, 8, 9, 7, 6, 0], [0, 3, 4, 2, 10, 7, 0]];
const THANKS = ['¡Gracias!', '¡Qué rico huele!', '¡Justo a tiempo!', '¡Se ve delicioso!'];

const DISHES = STALLS.resto.items;
interface Clerk { npc: Npc; actor: PlayerActor; line: number; until: number; floor: FloorId }

/** El restaurante, el cine, la discoteca y la biblioteca por dentro. Cada uno se arma la primera vez que alguien entra: hasta ahí no pesa nada. */
export class Venues {
  readonly npcs = new Map<string, Clerk>();
  /** Quién está sentado en cada mesa. */
  private diners: Clerk[] = [];
  /** Mesas servidas y a cuál iba, para que el cliente agradezca. */
  private served: number | null = null; private table = -1;
  constructor(private s: OfficeScene, private decor: Decor) {}

  build(id: FloorId, v: Venue = venueIn(id)!) {
    const { s } = this, art = paintVenue(v), o = iso(v.floor.x, v.floor.y), key = `casa-local-${v.id}`;
    s.textures.addCanvas(key, art.canvas); s.add.image(o.x - art.ox, o.y - art.oy, key).setOrigin(0).setScale(1 / K).setDepth(-10);
    venueWalls(v).forEach((w, i) => s.place(s.register(`mueble-tabique-${v.id}-${i}`, w.sprite, Math.round(iso(w.x, w.y).x)), w.sprite, w.x, w.y));
    // Lo del catálogo de las casas se puede girar; lo demás es propio de los locales y va siempre de frente.
    for (const f of v.fittings) if (PIECES[f.kind]) { const { anim } = this.decor.piece(f.kind, f.turn, f.x, f.y); if (anim) s.animate(anim, f.kind === 'tuboLuz' ? 0.5 : 3); }
    s.furnish(v.fittings.filter((f) => !PIECES[f.kind]).map((f) => ({ ...f, solid: true })));
    for (const n of VENUE_NPCS) if (floorAt(n.x).id === id) this.npcs.set(n.id, { npc: n, line: 0, until: 0, floor: id, actor: new PlayerActor(s as Phaser.Scene, { id: n.id, name: n.name, look: n.look, owner: '', x: n.x + 0.5, y: n.y + 0.8, facing: n.facing, moving: false, seat: null, emote: null, bubble: null, voice: null, job: null, treat: null }) });
    if (v.id === 'resto') this.seatDiners(id);
  }
  private seatDiners(floor: FloorId) {
    [...GUESTS].forEach((seat, i) => {
      const [skin, hair, style, outfit, color, pants, extra] = DINERS[i % DINERS.length], look: AvatarLook = { skin, hair, style, outfit, color, pants, extra }, { tile, facing } = SEATS[seat], id = `cliente-${i}`;
      const actor = new PlayerActor(this.s as Phaser.Scene, { id, name: '', look, owner: '', x: tile.x + 0.5, y: tile.y + 0.8, facing, moving: false, seat, emote: null, bubble: null, voice: null, job: null, treat: null }); actor.sit(seat);
      this.diners.push({ npc: { id, name: '', look, x: tile.x, y: tile.y, facing }, actor, line: i, until: 0, floor });
    });
  }
  /** Cuando le sirves, el cliente de esa mesa agradece y come. */
  serve(done: number, to: number | null) {
    if (this.served !== null && done > this.served && this.table >= 0) { const n = this.diners[this.table]; if (n) { n.actor.data.bubble = THANKS[n.line++ % THANKS.length]; n.actor.data.treat = DISHES[n.line % DISHES.length]; n.until = performance.now() + 9000; } }
    this.served = done; this.table = to !== null && DROPS[to].table ? DROPS.filter((d) => d.table).indexOf(DROPS[to]) : -1;
  }
  /** Devuelve el saludo o, si tiene algo para contar, dice su próxima frase. Lo ve solo quien le habla. */
  talk(id: string, to: { x: number; y: number }) {
    const n = this.npcs.get(id); if (!n) return; const d = n.actor.data, dx = to.x - d.x, dy = to.y - d.y, now = performance.now();
    n.actor.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (n.npc.says) { d.bubble = n.npc.says[n.line++ % n.npc.says.length]; n.until = now + 6500; } else { d.emote = 'wave'; n.until = now + 2600; }
  }
  update(dt: number, shown: FloorId, music: boolean) {
    for (const n of [...this.npcs.values(), ...this.diners]) {
      if (n.floor !== shown) continue;
      if (n.until && performance.now() > n.until) { n.until = 0; n.actor.data.bubble = n.actor.data.emote = n.actor.data.treat = null; n.actor.facing = n.npc.facing; }
      if (n.npc.id === 'npc-dj' && !n.until) n.actor.data.emote = music ? 'mix' : null;
      n.actor.render(dt, 'npc');
    }
  }
}
