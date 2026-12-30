import Phaser from 'phaser';
import { floorAt } from '@la-ofi/core';
import { T, iso } from './iso';
import { DANCE_LOOKS } from './art/world';
import { K } from './art/texturas';
import { ATLAS } from './art/furniture';
import { aim } from './sprites';

export interface Zone { x: number; y: number; w: number; h: number }
const COLORS = [0xf5bf45, 0xff5f6d, 0x4fb8ff, 0x8ff07a, 0xc98aff, 0xff8fd0];
/** Alto al que quedan los focos, apoyados en el borde de la pared, y al que cuelga la bola. */
const RAIL = 54, HANG = 46;

/** El show de una pista: focos, láseres, bola de espejos y piso, todo al compás. */
export class Party {
  /** Dónde pega cada foco, en tiles, y de qué color es: tiñe a los que bailan. */
  spots: { x: number; y: number; color: number }[] = [];
  private dance: Phaser.GameObjects.Image; private shine: Phaser.GameObjects.Image;
  private beams: Phaser.GameObjects.Graphics; private pools: Phaser.GameObjects.Image[];
  private glow: Phaser.GameObjects.Image; private ball: Phaser.GameObjects.Image; private heads: { x: number; y: number }[]; private last = -1; private on = false;

  constructor(private scene: Phaser.Scene, private room: Zone, readonly floor: Zone, private screen: Zone, private dim: Phaser.GameObjects.Graphics, private look: string, rail = RAIL) {
    const at = iso(floor.x, floor.y), ball = iso(floor.x + floor.w / 2, floor.y + floor.h / 2, HANG), add = Phaser.BlendModes.ADD, front = iso(screen.x + screen.w / 2, screen.y + 1.6);
    this.ball = aim(scene.add.image(0, 0, ATLAS), 'bola-0').setPosition(Math.round(ball.x), Math.round(ball.y)).setDepth(8200);
    // Tres focos a cada lado de la pantalla.
    const left = [room.x + 1, screen.x - 1], right = [screen.x + screen.w + 1, room.x + room.w - 1];
    this.heads = COLORS.map((_c, i) => { const [a, b] = i < 3 ? left : right, p = iso(a + ((i % 3) / 2) * (b - a), room.y, rail); aim(scene.add.image(0, 0, ATLAS), 'foco').setPosition(Math.round(p.x), Math.round(p.y)).setDepth(-3.9); return { x: Math.round(p.x), y: Math.round(p.y) - 6 }; });
    this.dance = scene.add.image(at.x - floor.h * T, at.y, `${this.look}-0`).setOrigin(0).setScale(1 / K).setDepth(-4);
    this.shine = scene.add.image(at.x - floor.h * T, at.y, `${this.look}-0`).setOrigin(0).setScale(1 / K).setDepth(8050).setBlendMode(add).setVisible(false);
    this.beams = scene.add.graphics().setDepth(8100).setBlendMode(add);
    this.pools = COLORS.map((c) => scene.add.image(0, 0, 'spot').setTint(c).setBlendMode(add).setDepth(8090).setVisible(false));
    this.glow = scene.add.image(Math.round(front.x), Math.round(front.y), 'spot').setBlendMode(add).setDepth(8040).setScale(2).setVisible(false);
  }

  /** b = tiempo de la música, o null si no suena nada. */
  update(b: number | null, now: number, shown: boolean, fx: boolean, dancing: boolean) {
    const on = b !== null && shown;
    if (!on) { if (this.on) { this.on = false; this.spots = []; this.beams.clear(); this.dance.setTexture(`${this.look}-0`); for (const o of [this.shine, this.glow, this.dim, ...this.pools]) o.setVisible(false); } return; }
    this.on = true;
    const beat = Math.floor(b), f = b - beat, hit = Math.exp(-f * 3.2), bar = Math.floor(beat / 4), scene8 = Math.floor(beat / 16) % 3, { floor: d, room: r } = this;
    this.dim.setVisible(true);
    aim(this.ball, `bola-${Math.floor(b * 2) % 4}`); const key = `${this.look}-${1 + (beat % DANCE_LOOKS)}`; this.dance.setTexture(key);
    this.shine.setVisible(fx).setTexture(key).setAlpha(0.03 + hit * 0.13);
    this.glow.setVisible(fx).setTint(COLORS[bar % 6]).setAlpha(0.08 + hit * 0.12);
    const cx = d.x + d.w / 2, cy = d.y + d.h / 2, t = b / 4, g = this.beams.clear();
    // Tres coreografías de focos, que cambian cada cuatro compases.
    this.spots = COLORS.map((color, i) => {
      const a = (i / 6) * Math.PI * 2, s = i % 2 ? 1 : -1;
      const [x, y] = scene8 === 0 ? [Math.cos(t * 1.57 + a) * 0.5, Math.sin(t * 1.57 + a) * 0.6] : scene8 === 1 ? [(i - 2.5) / 6 + Math.sin(t * 3.14 + a) * 0.1, Math.sin(t * 3.14 * s) * 0.6] : [Math.cos(a) * (0.12 + 0.4 * Math.abs(Math.sin(t * 1.57))), Math.sin(a) * (0.12 + 0.45 * Math.abs(Math.sin(t * 1.57)))];
      return { x: cx + x * d.w, y: cy + y * d.h, color };
    });
    this.spots.forEach((q, i) => {
      // Se turnan: en cada golpe se encienden más unos que otros.
      const strong = (i + beat) % 2 ? 1 : 0.45, power = (0.55 + hit * 0.45) * strong, p = iso(q.x, q.y), h = this.heads[i];
      this.pools[i].setVisible(true).setPosition(Math.round(p.x), Math.round(p.y)).setAlpha(0.38 * power);
      if (!fx) return;
      for (const [w, k] of [[26, 0.09], [17, 0.1], [8, 0.13]]) g.fillStyle(q.color, k * power).fillTriangle(h.x - 1, h.y, h.x + 1, h.y, p.x + w, p.y).fillTriangle(h.x - 1, h.y, p.x + w, p.y, p.x - w, p.y);
      g.fillStyle(q.color, 0.9 * power).fillRect(Math.round(h.x) - 2, Math.round(h.y) - 1, 4, 3);
    });
    if (fx) {
      // Láseres: salen de la cabina un compás sí y uno no.
      if (bar % 2) { const o = iso(this.screen.x + this.screen.w / 2, this.screen.y + 1.5, 34), c = COLORS[(bar + 2) % 6]; for (let i = 0; i < 7; i++) { const k = (i - 3) / 3 + Math.sin(b * 0.8) * 0.25, e = iso(cx + k * d.w * 0.62, r.y + r.h - 0.4, 6); g.lineStyle(1, c, 0.2 + hit * 0.45).lineBetween(o.x, o.y, e.x, e.y); } }
      // Puntitos de la bola de espejos, por todo el local.
      for (let i = 0; i < 64; i++) { const ring = 1 + (i % 4), a = i * 2.4 + now / (2600 + ring * 300), x = cx + Math.cos(a) * ring * 2.3, y = cy + Math.sin(a) * ring * 1.35; if (x < r.x + 0.2 || x > r.x + r.w - 0.2 || y < r.y + 0.2 || y > r.y + r.h - 0.2) continue; const p = iso(x, y); g.fillStyle(i % 5 ? 0xffffff : COLORS[i % 6], 0.24 + ((i + beat) % 3) * 0.1).fillRect(Math.round(p.x), Math.round(p.y), 3, 1); }
    }
    if (dancing && beat !== this.last && beat % 2 === 0) for (let i = 0; i < 5; i++) {
      const { x, y } = iso(d.x + Math.random() * d.w, d.y + Math.random() * d.h, 74), c = this.scene.add.rectangle(x, y, 2, 2, COLORS[(beat + i) % 6]).setDepth(8300);
      this.scene.tweens.add({ targets: c, y: y + 74, x: x + Phaser.Math.Between(-16, 16), angle: 360, duration: 1500 + i * 150, onComplete: () => c.destroy() });
    }
    this.last = beat;
  }
  /** De qué color se ve alguien parado ahí, o null si no está en este local. */
  tint(x: number, y: number): { color: number; dx: number; dy: number } | null {
    const r = this.room; if (!this.spots.length || x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h || floorAt(x) !== floorAt(r.x)) return null;
    let c = [0.62, 0.55, 0.8], near = 9, from = { dx: 1, dy: 0 };
    for (const s of this.spots) { const d = Math.hypot(s.x - x, s.y - y), k = Math.max(0, 1 - d / 2.6); [16, 8, 0].forEach((sh, i) => { c[i] += ((s.color >> sh) & 255) / 255 * k * 0.7; }); if (d < near) { near = d; from = { dx: x - s.x, dy: y - s.y }; } }
    c = c.map((v) => Math.min(1, v)); return { color: (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255), ...from };
  }
}
