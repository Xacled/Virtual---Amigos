import Phaser from 'phaser';
import { type AvatarLook, type Emote, type Facing, type Player, type Seat, TREATS, danceAt, isDance } from '@la-ofi/core';
import { DENSITY, FOOT, FRAME_H, type Move, avatarKey, characterFrame, framesOf, tallness } from './art/character';
import { type VoiceMark, bubbleCanvas, emojiCanvas, tagCanvas, textSize } from './art/overlays';
import { settle } from './seating';
import { feet } from './iso';

/** Cuánto se lleva dibujado en este instante del juego: pasado el tope, lo que falta queda para el siguiente. */
const spent = { tick: -1, ms: 0 }, BUDGET = 6;
/** Los gestos que también se hacen sentado. */
const SITTING: Partial<Record<Emote, [Move, number]>> = { laptop: ['sitLaptop', 14], happy: ['sitHappy', 5], laugh: ['sitLaugh', 7], love: ['sitHappy', 5], think: ['sitThink', 3], wow: ['sitWow', 6], angry: ['sitAngry', 3], sad: ['sitSad', 3] };
/** Cada cuadro de un movimiento se dibuja la primera vez que hace falta. `now` = lo que se ve mientras tanto. */
function ensureFrame(scene: Phaser.Scene, id: string, facing: Facing, move: Move, frame: number, now?: string) {
  const key = `char-${id}-${facing}-${move}-${frame}`;
  if (scene.textures.exists(key)) return key;
  const tick = scene.game.loop.frame; if (spent.tick !== tick) { spent.tick = tick; spent.ms = 0; }
  if (now && spent.ms > BUDGET) return now;
  const from = performance.now(), t = scene.textures.addCanvas(key, characterFrame(id, facing, move, frame))!;
  // El muñeco tiene más detalle que el mapa: con suavizado se ve bien en cualquier acercamiento.
  if (scene.cameras.main.zoom % DENSITY) t.setFilter(Phaser.Textures.FilterMode.LINEAR);
  spent.ms += performance.now() - from;
  return key;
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
  /** Lo que tiene en la mano: el paquete o la caña. */
  private gear: Phaser.GameObjects.Image;
  private t = Math.random() * 10;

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
  render(dt: number, mark: VoiceMark, mine = false) {
    this.t += dt;
    const { emote, name, job, treat } = this.data, bubble = job === 'bite' ? '❗' : this.data.bubble, at = feet(this.x, this.y - 0.3), { depth } = at;
    // Sentado, cada mueble tiene su altura y su lugar donde apoyarse.
    const chair = this.seated && this.data.seat !== null ? PlayerActor.seatOf(this.data.seat) : undefined, on = chair && settle(chair), side = chair && (chair.facing === 'left' || chair.facing === 'right') ? -1 : 1;
    const x = (this.sx = Math.round(at.x + (on ? (on.u - on.v) * side : 0))), y = (this.sy = Math.round(at.y + (on ? (on.u + on.v) / 2 - on.z : 0)));
    // Las dos vistas de frente y las dos de espalda; flip = mira hacia la izquierda.
    const dir = this.facing === 'up' || this.facing === 'left' ? 'up' : 'down', flip = this.facing === 'down' || this.facing === 'left', rod = job === 'fish' || job === 'bite', load = job === 'order' || job === 'serve';
    const tempo = PlayerActor.beat ?? this.t * 1.8;
    const [action, fps]: [Move, number] = this.moving ? [load ? 'haul' : this.running ? 'run' : 'walk', this.running ? 26 : 23] : this.seated ? ((emote && SITTING[emote]) ?? (emote || bubble ? ['type', 16] : ['sit', 4])) : rod ? ['fish', 3] : load && !emote ? ['hold', 1.5]
      : isDance(emote) ? [danceAt(emote, this.data.duo && this.data.duo < this.data.id ? this.data.duo : this.data.id, tempo), 0] : emote === 'wave' ? ['wave', 10] : emote === 'sip' ? ['sip', 3] : emote === 'five' ? ['five', 1] : emote === 'clap' ? ['clap', 14] : emote === 'wow' ? ['cheer', 10] : emote === 'laugh' || emote === 'love' ? ['laugh', 11] : emote === 'laptop' ? ['laptop', 14] : emote === 'happy' ? ['happy', 9] : emote === 'think' || emote === 'angry' || emote === 'sad' ? [emote, 3] : bubble ? ['chat', 8] : ['idle', 5];
    const move = on?.low ? (`${action}Low` as Move) : action;
    // Todos los que bailan van juntos, al compás. De frente, que el paso ya gira solo.
    const dancing = isDance(move as Emote), facing = dancing ? 'down' : emote === 'wave' && dir === 'up' ? 'down' : this.facing, 
      // En la bachata de a dos, el que está espejado arranca para el otro lado: así van juntos.
      ahead = move === 'bachata' && this.data.duo && flip ? 16 : 0, frame = dancing ? (Math.floor(tempo * 4) + ahead) % framesOf(move) : Math.floor(this.t * fps) % framesOf(move), key = ensureFrame(this.scene, this.look, facing, move, frame, this.body.texture.key);
    const lit = this.hidden ? null : PlayerActor.light(this.x, this.y);
    this.body.setTexture(key).setPosition(x, y + 1).setDepth(depth).setVisible(!this.hidden).setTint(lit?.tint ?? 0xffffff);
    this.shadow.setPosition(x, y).setDepth(depth - 0.5).setVisible(!this.seated && !this.hidden);
    const n = lit ? Math.hypot(lit.x, lit.y) || 1 : 1, falls = !!lit && lit.dark > 0.02 && !this.seated; this.cast.setVisible(falls);
    if (falls) this.cast.setTexture(key).setTintFill(0x1a1030).setPosition(x, y).setRotation(Math.atan2(lit.x / n, -lit.y / n)).setScale(0.9 / DENSITY, lit.long / DENSITY).setAlpha(lit.dark);
    const shines = !!lit && lit.shine > 0.02 && !this.seated; this.mirror.setVisible(shines);
    if (shines) this.mirror.setTexture(key).setPosition(x, y).setTint(lit.tint).setAlpha(lit.shine);
    this.gear.setVisible(!!(job || treat) && !this.hidden);
    // Para bailar o hacer un gesto, deja el pedido en el piso, al lado.
    if (load && emote && !this.moving && !this.seated) this.gear.setScale(1).setTexture(`gear-${job}`).setOrigin(0.5, 1).setFlipX(false).setPosition(x + (flip ? -13 : 13), y + 2).setDepth(depth + 0.3);
    else if (job) this.gear.setScale(1).setTexture(`gear-${job}`).setOrigin(rod ? (flip ? 22 / 26 : 4 / 26) : 0.5, rod ? 18 / 34 : 1).setFlipX(rod && !flip).setPosition(x + (rod ? (flip ? -5 : 5) : flip ? -5 : 5), y - (rod ? 11 : 8)).setDepth(depth + (dir === 'up' ? -0.3 : 0.3));
    else if (treat) {
      const key = `label-treat-${treat}`; if (!this.scene.textures.exists(key)) this.scene.textures.addCanvas(key, emojiCanvas(TREATS.find((c) => c.id === treat)?.icon ?? '❔'));
      // En la mano que queda del lado de la cámara; de espaldas asoma apenas.
      this.gear.setTexture(key).setOrigin(0.5).setFlipX(false).setScale(0.34).setPosition(x + (flip ? -7 : 7), y - 11 + (this.seated ? 2 : 0)).setDepth(depth + (dir === 'up' ? -0.3 : 0.3));
    }
    const px = 1 / this.scene.cameras.main.zoom; // Un píxel de pantalla, en píxeles del mapa.
    this.tag.set(name && !PlayerActor.bare && (mark !== 'npc' || px <= 1.2) ? `${mark}${mine ? '+' : ''}|${name}` : ''); this.bubble.set((!PlayerActor.bare && bubble) || '');
    const top = y - 35 - Math.round((tallness(this.data.look) - 1) * 16) + (this.seated ? 5 : 0);
    this.bubble.img.setScale(px).setPosition(x, top).setDepth(9600 + y);
    const above = top - (bubble ? (this.bubble.img.height + 2) * px : 1);
    this.tag.img.setScale(px).setPosition(x, above).setDepth(9550 + y);
    this.topY = above - this.tag.img.height * px;
  }
  /** Lo que se dibuja de esta persona y puede quedar delante de una ventana encendida. */
  get parts() { return [this.body, this.gear]; }
  hit(wx: number, wy: number) { return Math.abs(wx - this.sx) <= 10 && wy <= this.sy + 2 && wy >= this.sy - 34; }
  destroy() { for (const o of [this.body, this.shadow, this.cast, this.mirror, this.gear, this.tag, this.bubble]) o.destroy(); }
}
