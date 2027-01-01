import Phaser from 'phaser';
import { PETS, type Tile, findPath, floorAt } from '@la-ofi/core';
import { feet } from './iso';
import { aim } from './sprites';
import { ATLAS } from './art/furniture';

/** La persona a la que sigue. */
export interface Leader { x: number; y: number; hidden: boolean }
interface Point { x: number; y: number }
/** A cuánto se queda de la persona, y desde cuánto aparece de golpe a su lado: un ascensor, una puerta o un taxi. */
const HEEL = 1.25, LOST = 8;

/** Corazones que suben desde un punto del mapa. */
export function hearts(scene: Phaser.Scene, at: () => Point) {
  for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 260, () => { const { x, y } = at(), h = scene.add.image(x + (i - 1) * 7, y, 'label-r-love').setDepth(9600).setScale(0.8 / scene.cameras.main.zoom); scene.tweens.add({ targets: h, y: h.y - 16, alpha: { from: 1, to: 0 }, duration: 1000, onComplete: () => h.destroy() }); });
}

/** Mascota: pasea por su cuenta, se deja acariciar y puede seguir a alguien. Los paseos los mueve cada navegador por su lado; a quién sigue lo dice la sala. */
export class Pet {
  x: number; y: number; topY = 0; sx = 0;
  readonly name: string; readonly img: Phaser.GameObjects.Image; private shadow: Phaser.GameObjects.Image; private look: string; private home: number;
  private route: Tile[] = []; private rest = 2; private flip = false; private t = Math.random() * 9; private nap = false;
  /** Por dónde pasó la persona a la que sigue: pisa los mismos lugares, así no atraviesa nada. */
  private trail: Point[] = []; private led = false;
  /** Lo dejaron lejos: antes de seguir con lo suyo, vuelve. */
  private away = false;
  /** walk = por dónde pasea; world = por dónde puede volver a su lugar. */
  constructor(private scene: Phaser.Scene, readonly id: string, private walk: boolean[][], private world: boolean[][], private spots: Tile[]) {
    const info = PETS.find((p) => p.id === id)!; this.name = info.name; this.look = info.look;
    this.x = spots[0].x + 0.5; this.y = spots[0].y + 0.8; this.home = floorAt(this.x).id;
    this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.3).setScale(0.28); this.img = aim(scene.add.image(0, 0, ATLAS), `${this.look}-2`);
  }
  get floor() { return floorAt(this.x).id; }
  /** Anda con alguien o lejos de su lugar: se mueve aunque nadie lo mire. */
  get busy() { return this.led || this.away; }
  hit(wx: number, wy: number) { return this.img.visible && Math.abs(wx - this.sx) <= 10 && wy >= this.topY - 5 && wy <= this.topY + 17; }
  /** Se queda quieta un rato: la están por tocar. */
  wait(seconds = 6) { if (this.led) return; this.route = []; this.rest = Math.max(this.rest, seconds); this.nap = false; }
  pet() { this.wait(5); hearts(this.scene, () => ({ x: this.sx, y: this.topY })); }

  /** Va detrás de la persona, más rápido cuanto más lejos quedó. Devuelve si se movió. */
  private heel(who: Leader, dt: number): boolean {
    let gap = Math.hypot(who.x - this.x, who.y - this.y);
    if (gap > LOST) { this.x = who.x; this.y = who.y; this.trail = []; return false; }
    const last = this.trail.at(-1); if (!last || Math.hypot(last.x - who.x, last.y - who.y) > 0.3) this.trail.push({ x: who.x, y: who.y });
    if (gap <= HEEL) { this.trail = []; return false; }
    // Si la persona volvió sobre sus pasos, no repite toda la vuelta.
    const near = this.trail.findLastIndex((p) => Math.hypot(p.x - this.x, p.y - this.y) < 0.4); if (near >= 0) this.trail.splice(0, near + 1);
    let step = (2.6 + (gap - HEEL) * 4) * dt;
    while (step > 0 && this.trail.length && gap > HEEL) {
      const to = this.trail[0], dx = to.x - this.x, dy = to.y - this.y, d = Math.hypot(dx, dy), k = d <= step ? 1 : step / d;
      if (Math.abs(dx - dy) > 0.02) this.flip = dx - dy < 0;
      this.x += dx * k; this.y += dy * k; step -= d; if (k === 1) this.trail.shift(); gap = Math.hypot(who.x - this.x, who.y - this.y);
    }
    return true;
  }
  /** Pasea un rato, descansa y sigue. Devuelve si se movió. */
  private roam(dt: number, cat: boolean): boolean {
    const to = this.route[0];
    if (to) {
      const dx = to.x + 0.5 - this.x, dy = to.y + 0.8 - this.y, d = Math.hypot(dx, dy), step = (cat && !this.away ? 1.7 : 2.4) * dt;
      if (d <= step) { this.x = to.x + 0.5; this.y = to.y + 0.8; this.route.shift(); if (!this.route.length) { this.away = false; this.nap = cat && Math.random() < 0.3; this.rest = 3 + Math.random() * 7 + (this.nap ? 12 : 0); } } else { this.x += (dx / d) * step; this.y += (dy / d) * step; }
      if (dx - dy) this.flip = dx - dy < 0;
      return true;
    }
    if ((this.rest -= dt) >= 0) return false;
    const here = { x: Math.floor(this.x), y: Math.floor(this.y) }, back = this.spots[0];
    if (!this.away) this.route = findPath(this.walk, here, Phaser.Utils.Array.GetRandom(this.spots))?.slice(1) ?? [];
    else { this.route = (this.floor === this.home && findPath(this.world, here, back)?.slice(1)) || []; if (!this.route.length) { this.x = back.x + 0.5; this.y = back.y + 0.8; this.away = false; } }
    if (!this.route.length) this.rest = 2;
    return false;
  }
  update(dt: number, who: Leader | null) {
    this.t += dt; const cat = this.look !== 'dog';
    if (who && !this.led) { this.trail = []; this.route = []; this.nap = false; }
    if (!who && this.led) { this.away = true; this.route = []; this.rest = 6; }
    this.led = !!who;
    const goes = who ? this.heel(who, dt) : this.roam(dt, cat);
    const at = feet(this.x, this.y - 0.3), x = (this.sx = Math.round(at.x)), y = Math.round(at.y); this.topY = y - 13;
    const f = goes ? Math.floor(this.t * (who ? 11 : 7)) % (cat ? 4 : 2) : cat && this.nap ? 6 : (cat ? 4 : 2) + (Math.floor(this.t * (cat ? 1.4 : 2.5)) % 2), shown = !who?.hidden;
    aim(this.img, `${this.look}-${f}`, this.flip).setPosition(x, y + 2).setDepth(at.depth).setVisible(shown); this.shadow.setPosition(x, y).setDepth(at.depth - 0.5).setVisible(shown);
  }
}
