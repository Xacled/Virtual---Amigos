import Phaser from 'phaser';
import { type Facing, type Player, SEATS } from '@la-ofi/core';
import { ANIM, FRAME_H, FRAME_W, VIEWS, avatarKey, characterSheet } from './art/character';
import { type VoiceMark, bubbleCanvas, tagCanvas } from './art/overlays';
import { feet } from './iso';

function ensureSheet(scene: Phaser.Scene, id: string) {
  const key = `char-${id}`;
  if (!scene.textures.exists(key)) {
    const sheet = characterSheet(id), t = scene.textures.addCanvas(key, sheet)!;
    for (let i = 0; i < sheet.width / FRAME_W; i++) t.add(i, 0, i * FRAME_W, 0, FRAME_W, FRAME_H);
  }
  return key;
}

/** Un cartelito que cambia de texto: guarda una sola imagen por vez, para no juntar una por cada frase dicha. */
class Label {
  private static count = 0;
  readonly img: Phaser.GameObjects.Image;
  private text = ''; private key: string | null = null;
  constructor(private scene: Phaser.Scene, private draw: (t: string) => HTMLCanvasElement) { this.img = scene.add.image(0, 0, 'shadow').setOrigin(0.5, 1).setVisible(false); }
  set(text: string) {
    if (text === this.text) return;
    this.text = text;
    const old = this.key;
    this.key = text ? `label-${Label.count++}` : null;
    if (this.key) this.scene.textures.addCanvas(this.key, this.draw(text));
    this.img.setTexture(this.key ?? 'shadow').setVisible(!!text);
    if (old) this.scene.textures.remove(old);
  }
  destroy() { this.img.destroy(); if (this.key) this.scene.textures.remove(this.key); }
}

/** Muñeco de una persona conectada. x, y = pies, en tiles. */
export class PlayerActor {
  x: number; y: number; facing: Facing; moving = false; seated = false;
  /** Pies ya dibujados, en píxeles del mundo. */
  sx = 0; sy = 0;
  /** Hasta dónde llegan sus carteles. */
  topY = 0;
  /** Va adentro de un auto: queda solo su nombre. */
  hidden = false;
  private body: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Image;
  private tag: Label;
  private bubble: Label;
  private t = Math.random() * 10;

  constructor(private scene: Phaser.Scene, public data: Player) {
    this.x = data.x; this.y = data.y; this.facing = data.facing;
    this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.28);
    this.body = scene.add.sprite(0, 0, ensureSheet(scene, avatarKey(data.look)), 0).setOrigin(0.5, 1);
    this.tag = new Label(scene, tagCanvas); this.bubble = new Label(scene, bubbleCanvas);
  }
  sync(p: Player) { this.data = p; this.body.setTexture(ensureSheet(this.scene, avatarKey(p.look)), this.body.frame.name); }
  /** Los demás se acercan suavemente a su última posición conocida. */
  glide(dt: number) {
    const d = this.data, dx = d.x - this.x, dy = d.y - this.y, k = Math.hypot(dx, dy) > 4 ? 1 : 1 - Math.exp(-dt * 12);
    this.x += dx * k; this.y += dy * k; this.facing = d.facing; this.moving = d.moving || Math.hypot(dx, dy) > 0.08; this.seated = d.seat !== null && !this.moving;
  }
  /** Acomoda al muñeco propio en una silla. */
  sit(seat: number) { const s = SEATS[seat]; this.x = s.tile.x + 0.5; this.y = s.tile.y + 0.8; this.facing = s.facing; this.moving = false; this.seated = true; }
  render(dt: number, mark: VoiceMark) {
    this.t += dt;
    const { emote, bubble, name } = this.data, at = feet(this.x, this.y - 0.3), { depth } = at;
    // De espaldas en un sillón, sin esto el respaldo taparía a la persona.
    const lift = this.seated && this.facing === 'up' && SEATS[this.data.seat ?? -1]?.on?.endsWith('Up') ? 6 : 0;
    const x = (this.sx = Math.round(at.x)), y = (this.sy = Math.round(at.y) - lift);
    const { dir, flip } = VIEWS[this.facing];
    const cycle = (f: readonly number[], fps: number) => f[Math.floor(this.t * fps) % f.length];
    const frame = this.moving ? cycle(ANIM.walk[dir], 8) : this.seated ? (emote === 'five' ? ANIM.type[dir][1] : emote || bubble ? cycle(ANIM.type[dir], 5) : ANIM.sit[dir][0])
      : emote === 'dance' ? cycle(ANIM.dance, 5) : emote === 'wave' ? cycle(ANIM.wave, 5) : emote === 'sip' ? cycle(ANIM.sip, 1.6) : emote === 'five' ? ANIM.celebrate[0] : emote === 'clap' || emote === 'wow' ? cycle(ANIM.celebrate, 6) : emote === 'laugh' || emote === 'love' ? cycle(ANIM.talk.down, 6) : bubble ? cycle(ANIM.talk[dir], 4) : cycle(ANIM.idle[dir], 1.5);
    this.body.setFrame(frame).setFlipX(flip).setPosition(x, y + 2).setDepth(depth).setVisible(!this.hidden);
    this.shadow.setPosition(x, y).setDepth(depth - 0.5).setVisible(!this.seated && !this.hidden);
    const px = 1 / this.scene.cameras.main.zoom; // Un píxel de pantalla, en píxeles del mapa.
    this.tag.set(name && (mark !== 'npc' || px <= 1.2) ? `${mark}|${name}` : ''); this.bubble.set(bubble ?? '');
    const top = y - 29 + (this.seated ? 3 : 0);
    this.bubble.img.setScale(px).setPosition(x, top).setDepth(9600 + y);
    const above = top - (bubble ? (this.bubble.img.height + 2) * px : 1);
    this.tag.img.setScale(px).setPosition(x, above).setDepth(9550 + y);
    this.topY = above - this.tag.img.height * px;
  }
  hit(wx: number, wy: number) { return Math.abs(wx - this.sx) <= FRAME_W / 2 - 1 && wy <= this.sy + 2 && wy >= this.sy - 29; }
  destroy() { for (const o of [this.body, this.shadow, this.tag, this.bubble]) o.destroy(); }
}
