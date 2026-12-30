import Phaser from 'phaser';
import { type Tile, findPath } from '@la-ofi/core';
import { feet } from './iso';
import { aim } from './sprites';
import { ATLAS } from './art/furniture';

/** Mascota: pasea por su cuenta y se deja acariciar. Cada navegador la mueve por su lado. `look`: 'dog' o el gato que sea, 'cat0' a 'cat7'. */
export class Pet {
  x: number; y: number; topY = 0; sx = 0;
  readonly img: Phaser.GameObjects.Image; private shadow: Phaser.GameObjects.Image;
  private route: Tile[] = []; private rest = 2; private flip = false; private t = Math.random() * 9; private nap = false;
  constructor(private scene: Phaser.Scene, readonly id: string, readonly name: string, private walk: boolean[][], private spots: Tile[], private look: string) {
    this.x = spots[0].x + 0.5; this.y = spots[0].y + 0.8;
    this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.3).setScale(0.28); this.img = aim(scene.add.image(0, 0, ATLAS), `${look}-2`);
  }
  /** Se queda quieta un rato, contenta. */
  pet() {
    this.route = []; this.rest = 5; this.nap = false;
    for (let i = 0; i < 3; i++) this.scene.time.delayedCall(i * 260, () => { const h = this.scene.add.image(this.sx + (i - 1) * 7, this.topY, 'label-r-love').setDepth(9600).setScale(0.8 / this.scene.cameras.main.zoom); this.scene.tweens.add({ targets: h, y: h.y - 16, alpha: { from: 1, to: 0 }, duration: 1000, onComplete: () => h.destroy() }); });
  }
  update(dt: number) {
    this.t += dt;
    const to = this.route[0], cat = this.look !== 'dog';
    if (to) {
      const dx = to.x + 0.5 - this.x, dy = to.y + 0.8 - this.y, d = Math.hypot(dx, dy), step = (cat ? 1.7 : 2.4) * dt;
      if (d <= step) { this.x = to.x + 0.5; this.y = to.y + 0.8; this.route.shift(); if (!this.route.length) { this.nap = cat && Math.random() < 0.3; this.rest = 3 + Math.random() * 7 + (this.nap ? 12 : 0); } } else { this.x += (dx / d) * step; this.y += (dy / d) * step; }
      if (dx - dy) this.flip = dx - dy < 0;
    } else if ((this.rest -= dt) < 0) this.route = findPath(this.walk, { x: Math.floor(this.x), y: Math.floor(this.y) }, Phaser.Utils.Array.GetRandom(this.spots))?.slice(1) ?? [];
    if (!this.route.length && this.rest < 0) this.rest = 2;
    const at = feet(this.x, this.y - 0.3), x = (this.sx = Math.round(at.x)), y = Math.round(at.y); this.topY = y - 16;
    const f = to ? Math.floor(this.t * 7) % (cat ? 4 : 2) : cat && this.nap ? 6 : (cat ? 4 : 2) + (Math.floor(this.t * (cat ? 1.4 : 2.5)) % 2);
    aim(this.img, `${this.look}-${f}`, this.flip).setPosition(x, y + 2).setDepth(at.depth); this.shadow.setPosition(x, y).setDepth(at.depth - 0.5);
  }
}
