import Phaser from 'phaser';
import { type Tile, findPath } from '@la-ofi/core';
import { feet } from './iso';
import { C } from './art/palette';
import { Px } from './art/pixels';

/** 0-1 camina, 2-3 sentado. */
function frames(cat: boolean): HTMLCanvasElement[] {
  const [a, b, c] = cat ? [C.amber, C.gold, C.wood] : [C.bone, C.white, C.wood];
  return [0, 1, 2, 3].map((f) => {
    const p = new Px(20, 17); p.ox = p.oy = 1; const w = f % 2;
    if (f < 2) {
      p.r(3, 7, 10, 4, a).r(3, 7, 9, 1, b).r(3, 10, 10, 1, c).r(3 + w, 11, 2, 3 - w, a).r(6 - w, 11, 2, 3, c).r(9 + w, 11, 2, 3, a).r(11, 11, 2, 3 - w, c);
      if (cat) p.r(1, 3 + w, 1, 5, a).r(2, 7, 1, 1, a).r(6, 7, 1, 3, c).r(9, 7, 1, 3, c); else p.r(1, 5 - w, 2, 2, a).r(2, 7, 1, 1, a).r(5, 7, 4, 3, c);
    } else p.r(5, 7, 6, 7, a).r(6, 8, 2, 5, b).r(9, 11, 3, 3, a).r(5, 13, 7, 1, c).r(cat ? 2 : 3, 12 - w, 3, 2, a);
    const y = f < 2 ? 2 : 1, x = f < 2 ? 10 : 7; p.blob(x, y, 7, 6, a).r(x + 1, y, 4, 1, b).d(C.ink, x + 3, y + 2, x + 6, y + 2).d(C.coral, x + 5, y + 4);
    if (cat) p.r(x, y - 1, 2, 2, a).r(x + 5, y - 1, 2, 2, a).d(C.pink, x + 1, y, x + 5, y); else p.r(x - 1, y + 1, 2, 4, c).r(x + 5, y, 2, 2, c).r(x + 1, y + 5, 5, 1, C.coral);
    return p.outline().canvas;
  });
}

/** Mascota: pasea por su cuenta y se deja acariciar. Cada navegador la mueve por su lado. */
export class Pet {
  x: number; y: number; topY = 0; sx = 0;
  private img: Phaser.GameObjects.Image; private shadow: Phaser.GameObjects.Image;
  private route: Tile[] = []; private rest = 2; private flip = false; private t = Math.random() * 9;
  constructor(private scene: Phaser.Scene, readonly id: string, readonly name: string, private walk: boolean[][], private spots: Tile[], private cat: boolean) {
    this.x = spots[0].x + 0.5; this.y = spots[0].y + 0.8;
    frames(cat).forEach((c, i) => { const k = this.key(i); if (!scene.textures.exists(k)) scene.textures.addCanvas(k, c); });
    this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.22).setScale(0.8); this.img = scene.add.image(0, 0, this.key(2)).setOrigin(0.5, 1);
  }
  private key(i: number) { return `${this.cat ? 'cat' : 'dog'}-${i}`; }
  /** Se queda quieta un rato, contenta. */
  pet() {
    this.route = []; this.rest = 5;
    for (let i = 0; i < 3; i++) this.scene.time.delayedCall(i * 260, () => { const h = this.scene.add.image(this.sx + (i - 1) * 7, this.topY, 'label-r-love').setDepth(9600).setScale(0.8 / this.scene.cameras.main.zoom); this.scene.tweens.add({ targets: h, y: h.y - 16, alpha: { from: 1, to: 0 }, duration: 1000, onComplete: () => h.destroy() }); });
  }
  update(dt: number) {
    this.t += dt;
    const to = this.route[0];
    if (to) {
      const dx = to.x + 0.5 - this.x, dy = to.y + 0.8 - this.y, d = Math.hypot(dx, dy), step = 2.4 * dt;
      if (d <= step) { this.x = to.x + 0.5; this.y = to.y + 0.8; this.route.shift(); if (!this.route.length) this.rest = 3 + Math.random() * 7; } else { this.x += (dx / d) * step; this.y += (dy / d) * step; }
      if (dx - dy) this.flip = dx - dy < 0;
    } else if ((this.rest -= dt) < 0) this.route = findPath(this.walk, { x: Math.floor(this.x), y: Math.floor(this.y) }, Phaser.Utils.Array.GetRandom(this.spots))?.slice(1) ?? [];
    if (!this.route.length && this.rest < 0) this.rest = 2;
    const at = feet(this.x, this.y - 0.3), x = (this.sx = Math.round(at.x)), y = Math.round(at.y); this.topY = y - 16;
    this.img.setTexture(this.key(to ? Math.floor(this.t * 7) % 2 : 2 + (Math.floor(this.t * 2.5) % 2))).setFlipX(this.flip).setPosition(x, y + 2).setDepth(at.depth); this.shadow.setPosition(x, y).setDepth(at.depth - 0.5);
  }
}
