import Phaser from 'phaser';
import { FACE, type AvatarLook, type Emote, type Facing, type Player, type Seat, type Turn, danceAt, isDance, padOf } from '@la-ofi/core';
import { MATTRESS, PILLOW } from './art/camas';
import { BED_FOOT, BED_W, DENSITY, FOOT, FRAME_H, type Holding, type Move, avatarKey, bedFrame, characterFrame, framesOf, tallness } from './art/character';
import { ARM, THINGS_HELD } from './art/enmano';
import { type VoiceMark, bubbleCanvas, emojiCanvas, tagCanvas, textSize } from './art/overlays';
import { settle } from './seating';
import { T, depthAt, feet, iso } from './iso';

/** Cuánto se lleva dibujado en este instante del juego: pasado el tope, lo que falta queda para el siguiente. */
const spent = { tick: -1, ms: 0 }, BUDGET = 6;
/** Los bailes que en pareja se espejan: cuántos cuadros se adelanta uno para ir los dos al mismo lado. */
const TOGETHER: Partial<Record<string, number>> = { bachata: 16, merengue: 4, tango: 16 };
/** Cada cuántos segundos come o toma un poco. */
const BITE = 5.2;
/** Los gestos que también se hacen sentado. */
const SITTING: Partial<Record<Emote, [Move, number]>> = { laptop: ['sitLaptop', 14], happy: ['sitHappy', 5], laugh: ['sitLaugh', 7], love: ['sitHappy', 5], think: ['sitThink', 3], wow: ['sitWow', 6], angry: ['sitAngry', 3], sad: ['sitSad', 3] };
/** Los cuadros de baile y de llevar algo en la mano guardados, del más viejo al más nuevo. Son muchos: pasado el tope, se sueltan los que nadie usa hace rato. */
const kept = new Map<string, number>(), KEEP = 320, REST = 600;
function keep(scene: Phaser.Scene, key: string, made: boolean) {
  const tick = scene.game.loop.frame; kept.delete(key); kept.set(key, tick);
  if (made) for (const [old, used] of kept) { if (kept.size <= KEEP || tick - used < REST) break; kept.delete(old); scene.textures.remove(old); }
  return key;
}
/** Cada cuadro de un movimiento se dibuja la primera vez que hace falta. `now` = lo que se ve mientras tanto. */
function ensureFrame(scene: Phaser.Scene, id: string, facing: Facing, move: string, frame: number, now?: string, draw = () => characterFrame(id, facing, move as Move, frame), held?: Holding) {
  const key = `char-${id}-${facing}-${move}-${frame}${held ? `@${held.id}${held.level}${held.arm}${held.step}` : ''}`, dance = !!held || isDance(move as Emote);
  if (scene.textures.exists(key)) return dance ? keep(scene, key, false) : key;
  const tick = scene.game.loop.frame; if (spent.tick !== tick) { spent.tick = tick; spent.ms = 0; }
  if (now && spent.ms > BUDGET && scene.textures.exists(now)) return kept.has(now) ? keep(scene, now, false) : now;
  const from = performance.now(), t = scene.textures.addCanvas(key, draw())!;
  // El muñeco tiene más detalle que el mapa: con suavizado se ve bien en cualquier acercamiento.
  if (scene.cameras.main.zoom % DENSITY) t.setFilter(Phaser.Textures.FilterMode.LINEAR);
  spent.ms += performance.now() - from;
  return dance ? keep(scene, key, true) : key;
}
/** Dibuja de antemano un cuadro de alguien. */
export const rehearse = (scene: Phaser.Scene, look: AvatarLook, facing: Facing, move: Move, frame: number) => { ensureFrame(scene, avatarKey(look), facing, move, frame); };
/** La luz que recibe alguien: x, y = hacia dónde cae su sombra en pantalla. */
export interface Lit { x: number; y: number; long: number; dark: number; shine: number; tint: number }

/** Un cartelito que cambia de texto: guarda una sola imagen por vez, para no juntar una por cada frase dicha. */
class Label {
  private static count = 0;
  readonly img: Phaser.GameObjects.Image;
  private text = ''; private size = 1; private key: string | null = null;
  constructor(private scene: Phaser.Scene, private draw: (t: string) => HTMLCanvasElement) { this.img = scene.add.image(0, 0, 'shadow').setOrigin(0.5, 1).setVisible(false); }
  set(text: string) {
    if (text === this.text && textSize() === this.size) return;
    this.text = text; this.size = textSize();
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
  /** Los pone la escena: qué luz hay en un punto y por qué tiempo va la música. */
  static light: (x: number, y: number) => Lit | null = () => null;
  static seatOf: (index: number) => Seat | undefined = () => undefined;
  static beat: number | null = null;
  /** Con el mapa abierto no van los nombres ni los globos: los muestra la interfaz. */
  static bare = false;
  x: number; y: number; facing: Facing; moving = false; seated = false; running = false;
  /** Pies ya dibujados, en píxeles del mundo. */
  sx = 0; sy = 0;
  /** Hasta dónde llegan sus carteles. */
  topY = 0;
  /** Va adentro de un auto: queda solo su nombre. */
  hidden = false;
  private body: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Image;
  /** Su silueta en el piso y su reflejo. */
  private cast: Phaser.GameObjects.Sprite; private mirror: Phaser.GameObjects.Sprite;
  private look: string;
  private tag: Label;
  private bubble: Label;
  /** Lo que está comiendo o llevando, desde cuándo (en su reloj) y si ya se le pidió otro sorbo. */
  private have: { id: string; since: number; sip: boolean } | null | undefined;
  /** El paquete o la caña. */
  private gear: Phaser.GameObjects.Image;
  private t = Math.random() * 10;
  /** Acostado se dibuja en tiras, igual que la cama: así lo que hay al lado lo tapa donde corresponde. */
  private lying: { strips: Phaser.GameObjects.Sprite[]; zzz: Phaser.GameObjects.Image } | null = null;

  constructor(private scene: Phaser.Scene, public data: Player) {
    this.x = data.x; this.y = data.y; this.facing = data.facing;
    this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.32).setScale(1 / 3);
    this.look = avatarKey(data.look);
    const put = () => scene.add.sprite(0, 0, ensureFrame(scene, this.look, data.facing, 'idle', 0)).setOrigin(0.5, 1 - FOOT / FRAME_H).setScale(1 / DENSITY);
    this.cast = put().setTintFill(0x1a1030).setDepth(-3.2); this.mirror = put().setOrigin(0.5, FOOT / FRAME_H).setFlipY(true).setDepth(-3.4); this.body = put();
    this.gear = scene.add.image(0, 0, 'shadow').setVisible(false);
    this.tag = new Label(scene, tagCanvas); this.bubble = new Label(scene, bubbleCanvas);
  }
  sync(p: Player) { if (p.look !== this.data.look) this.look = avatarKey(p.look); this.data = p; }
  /** Los demás se acercan suavemente a su última posición conocida. */
  glide(dt: number) {
    const d = this.data, dx = d.x - this.x, dy = d.y - this.y, k = Math.hypot(dx, dy) > 4 ? 1 : 1 - Math.exp(-dt * 12);
    this.x += dx * k; this.y += dy * k; this.facing = d.facing; this.moving = d.moving || Math.hypot(dx, dy) > 0.08; this.running = !!d.run && this.moving; this.seated = d.seat !== null && !this.moving;
  }
  /** Acomoda al muñeco propio en una silla. */
  sit(seat: number) { const s = PlayerActor.seatOf(seat); if (!s) return; this.x = s.tile.x + 0.5; this.y = s.tile.y + 0.8; this.facing = s.facing; this.moving = false; this.seated = true; }
  /** Lo que tiene en la mano en este instante. Al recibirlo lo agarra; después, cada tanto, come o toma un poco. */
  private holding(free: boolean): Holding | null {
    const { treat, emote } = this.data, sip = emote === 'sip', id = treat ?? (sip ? 'cafe' : null);
    if (!id || !THINGS_HELD[id]) { this.have = null; return null; }
    // Quien ya lo tenía cuando lo vimos por primera vez no lo vuelve a agarrar.
    if (this.have?.id !== id) this.have = { id, since: this.have === undefined ? this.t - ARM.grab.s : this.t, sip };
    else if (sip && !this.have.sip && this.t - this.have.since > 2) this.have.since = this.t;
    this.have.sip = sip;
    const e = this.t - this.have.since, turn = Math.floor((e - 1.3) / BITE), into = e - 1.3 - turn * BITE, eats = THINGS_HELD[id].way !== 'hold', done = turn + (into > ARM.eat.s * 0.6 ? 1 : 0), level = !eats || done < 3 ? 0 : done < 6 ? 1 : 2;
    if (e < ARM.grab.s) return { id, level: 0, arm: 'grab', step: Math.floor((e / ARM.grab.s) * ARM.grab.n) };
    return eats && free && turn >= 0 && into < ARM.eat.s ? { id, level, arm: 'eat', step: Math.floor((into / ARM.eat.s) * ARM.eat.n) } : { id, level, arm: 'hold', step: 0 };
  }
  render(dt: number, mark: VoiceMark, mine = false) {
    this.t += dt;
    const bed = this.seated && this.data.seat !== null ? PlayerActor.seatOf(this.data.seat) : undefined; if (bed?.bed) return this.sleep(bed, mark, mine); if (this.lying) this.rise();
    const { name, job } = this.data, emote = this.data.emote === 'sip' ? null : this.data.emote, held = this.holding(!this.moving && !emote), busy = !!job || isDance(emote) || emote === 'laptop', bubble = job === 'bite' ? '❗' : this.data.bubble ?? (this.data.away ? '💤' : null), at = feet(this.x, this.y - 0.3), { depth } = at;
    // Sentado, cada mueble tiene su altura y su lugar donde apoyarse.
    const chair = this.seated && this.data.seat !== null ? PlayerActor.seatOf(this.data.seat) : undefined, on = chair && settle(chair), side = chair && (chair.facing === 'left' || chair.facing === 'right') ? -1 : 1;
    const x = (this.sx = Math.round(at.x + (on ? (on.u - on.v) * side : 0))), y = (this.sy = Math.round(at.y + (on ? (on.u + on.v) / 2 - on.z : 0)));
    // Las dos vistas de frente y las dos de espalda; flip = mira hacia la izquierda.
    const dir = this.facing === 'up' || this.facing === 'left' ? 'up' : 'down', flip = this.facing === 'down' || this.facing === 'left', rod = job === 'fish' || job === 'bite', load = job === 'order' || job === 'serve';
    const tempo = PlayerActor.beat ?? this.t * 1.8;
    const [action, fps]: [Move, number] = this.moving ? [load ? 'haul' : this.running ? 'run' : 'walk', this.running ? 26 : 23] : this.seated ? ((emote && SITTING[emote]) ?? ((emote || this.data.bubble) && !held ? ['type', 16] : ['sit', 4])) : rod ? ['fish', 3] : load && !emote ? ['hold', 1.5]
      : isDance(emote) ? [danceAt(emote, this.data.duo && this.data.duo < this.data.id ? this.data.duo : this.data.id, tempo), 0] : emote === 'wave' ? ['wave', 10] : emote === 'five' ? ['five', 1] : emote === 'clap' ? ['clap', 14] : emote === 'wow' ? ['cheer', 10] : emote === 'laugh' || emote === 'love' ? ['laugh', 11] : emote === 'laptop' ? ['laptop', 14] : emote === 'happy' ? ['happy', 9] : emote === 'think' || emote === 'angry' || emote === 'sad' ? [emote, 3] : bubble ? ['chat', 8] : ['idle', 5];
    const move = on?.low ? (`${action}Low` as Move) : action;
    // Todos los que bailan van juntos, al compás. De frente, que el paso ya gira solo.
    const dancing = isDance(move as Emote), facing = dancing ? 'down' : emote === 'wave' && dir === 'up' ? 'down' : this.facing, 
      // En los de pareja, el que está espejado arranca para el otro lado: así van juntos.
      ahead = this.data.duo && flip ? TOGETHER[move] ?? 0 : 0, inHand = busy || !held ? undefined : held, frame = inHand && inHand.arm !== 'hold' && (action === 'idle' || action === 'sit') ? 0 : dancing ? (Math.floor(tempo * 4) + ahead) % framesOf(move) : Math.floor(this.t * fps) % framesOf(move), key = ensureFrame(this.scene, this.look, facing, move, frame, this.body.texture.key, inHand && (() => characterFrame(this.look, facing, move, frame, inHand)), inHand);
    const lit = this.hidden ? null : PlayerActor.light(this.x, this.y);
    this.body.setTexture(key).setPosition(x, y + 1).setDepth(depth).setVisible(!this.hidden).setTint(lit?.tint ?? 0xffffff);
    this.shadow.setPosition(x, y).setDepth(depth - 0.5).setVisible(!this.seated && !this.hidden);
    const n = lit ? Math.hypot(lit.x, lit.y) || 1 : 1, falls = !!lit && lit.dark > 0.02 && !this.seated; this.cast.setVisible(falls);
    if (falls) this.cast.setTexture(key).setTintFill(0x1a1030).setPosition(x, y).setRotation(Math.atan2(lit.x / n, -lit.y / n)).setScale(0.9 / DENSITY, lit.long / DENSITY).setAlpha(lit.dark);
    const shines = !!lit && lit.shine > 0.02 && !this.seated; this.mirror.setVisible(shines);
    if (shines) this.mirror.setTexture(key).setPosition(x, y).setTint(lit.tint).setAlpha(lit.shine);
    this.gear.setVisible(!!job && !this.hidden);
    // Para bailar o hacer un gesto, deja el pedido en el piso, al lado.
    if (load && emote && !this.moving && !this.seated) this.gear.setScale(1).setTexture(`gear-${job}`).setOrigin(0.5, 1).setFlipX(false).setPosition(x + (flip ? -13 : 13), y + 2).setDepth(depth + 0.3);
    else if (job) this.gear.setScale(1).setTexture(`gear-${job}`).setOrigin(rod ? (flip ? 22 / 26 : 4 / 26) : 0.5, rod ? 18 / 34 : 1).setFlipX(rod && !flip).setPosition(x + (rod ? (flip ? -5 : 5) : flip ? -5 : 5), y - (rod ? 11 : 8)).setDepth(depth + (dir === 'up' ? -0.3 : 0.3));
    const px = 1 / this.scene.cameras.main.zoom; // Un píxel de pantalla, en píxeles del mapa.
    this.tag.set(name && !PlayerActor.bare && (mark !== 'npc' || px <= 1.2) ? `${mark}${mine ? '+' : ''}|${name}` : ''); this.bubble.set((!PlayerActor.bare && bubble) || '');
    const top = y - 35 - Math.round((tallness(this.data.look) - 1) * 16) + (this.seated ? 5 : 0);
    this.bubble.img.setScale(px).setPosition(x, top).setDepth(9600 + y);
    const above = top - (bubble ? (this.bubble.img.height + 2) * px : 1);
    this.tag.img.setScale(px).setPosition(x, above).setDepth(9550 + y);
    this.topY = above - this.tag.img.height * px;
  }
  /** En la cama: tapado hasta los hombros. Si habla o hace un gesto, abre los ojos. */
  private sleep({ bed, on, spot, facing }: Seat, mark: VoiceMark, mine: boolean) {
    const turn = FACE.indexOf(facing) as Turn, [dx, dy] = padOf(on!, turn), bx = bed!.x - dx, by = bed!.y - dy, w = Math.ceil(bed!.w), h = Math.ceil(bed!.h), lane = spot![1] / 2 + (spot![0] - (spot![1] - 1) / 2) * 0.79, k = PILLOW / T, at = facing === 'down' ? iso(bx + lane, by + k) : facing === 'up' ? iso(bx + lane, by + h - k) : facing === 'right' ? iso(bx + k, by + lane) : iso(bx + w - k, by + lane);
    const x = (this.sx = Math.round(at.x)), y = (this.sy = Math.round(at.y - MATTRESS)), { bubble, emote, name } = this.data, awake = !!(bubble || emote), frame = Math.floor(this.t * 2.5) % 8;
    if (!this.lying) {
      if (!this.scene.textures.exists('label-zzz')) this.scene.textures.addCanvas('label-zzz', emojiCanvas('💤'));
      this.lying = { strips: Array.from({ length: Math.ceil(BED_W / T) + 1 }, () => this.scene.add.sprite(0, 0, 'shadow').setOrigin(0.5, 1 - BED_FOOT / FRAME_H).setScale(1 / DENSITY)), zzz: this.scene.add.image(0, 0, 'label-zzz') };
      for (const o of [this.body, this.shadow, this.cast, this.mirror, this.gear]) o.setVisible(false);
    }
    const { strips, zzz } = this.lying, tint = PlayerActor.light(this.x, this.y)?.tint ?? 0xffffff, key = ensureFrame(this.scene, this.look, facing, `${on}-${awake ? 'awake' : 'sleep'}`, frame, strips[0].texture.key === 'shadow' ? undefined : strips[0].texture.key, () => bedFrame(this.look, facing, on!, awake, frame));
    // Cada tira cae en las mismas columnas que las de la cama, y va justo encima de ella. Se pisan un poquito, para que no asome una raya entre dos.
    const left = x - BED_W / 2, first = Math.floor(left / T) * T, o = iso(bx, by), base = depthAt(bx, by), W = w * T, D = h * T;
    strips.forEach((s, i) => {
      const from = Math.max(left, first + i * T), to = Math.min(left + BED_W, first + (i + 1) * T); s.setVisible(to > from && !this.hidden); if (to <= from) return;
      const col = first + i * T + T / 2 - o.x, front = (W + D - Math.abs(Math.max(-D, Math.min(W, col)) - (W - D))) / 2;
      s.setTexture(key).setPosition(x, y).setTint(tint).setCrop((from - left) * DENSITY, 0, (to - from) * DENSITY + 2, FRAME_H * DENSITY).setDepth(base + front - 2.6 + spot![0] * 0.1);
    });
    const px = 1 / this.scene.cameras.main.zoom, rise = (this.t * 0.45) % 1, top = y - 13;
    zzz.setVisible(!awake && !this.hidden).setScale(0.26 + rise * 0.12).setPosition(x + 7 + rise * 3, y - 11 - rise * 9).setAlpha(Math.min(1, (1 - rise) * 2.2, rise * 5)).setDepth(9500 + y);
    this.tag.set(name && !PlayerActor.bare ? `${mark}${mine ? '+' : ''}|${name}` : ''); this.bubble.set((!PlayerActor.bare && bubble) || ''); this.bubble.img.setScale(px).setPosition(x, top).setDepth(9600 + y);
    const above = top - (bubble ? (this.bubble.img.height + 2) * px : 1); this.tag.img.setScale(px).setPosition(x, above).setDepth(9550 + y); this.topY = above - this.tag.img.height * px;
  }
  private rise() { if (!this.lying) return; for (const s of this.lying.strips) s.destroy(); this.lying.zzz.destroy(); this.lying = null; }
  /** Lo que se dibuja de esta persona y puede quedar delante de una ventana encendida. */
  get parts() { return [this.body, this.gear]; }
  hit(wx: number, wy: number) { return Math.abs(wx - this.sx) <= 10 && wy <= this.sy + 2 && wy >= this.sy - 34; }
  destroy() { this.rise(); for (const o of [this.body, this.shadow, this.cast, this.mirror, this.gear, this.tag, this.bubble]) o.destroy(); }
}
