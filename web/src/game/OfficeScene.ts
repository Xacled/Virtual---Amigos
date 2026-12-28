import Phaser from 'phaser';
import { ALL_ROOMS, DANCE_FLOOR, DESKS, type DeskClaim, type Emote, FLOORS, type Facing, LIFT, PARTY_SCREEN, PROPS, SEATS, THINGS, type Tile, buildWalkable, findPath, floorAt, portalFrom } from '@la-ofi/core';
import { PlayerActor } from './PlayerActor';
import type { Target } from '../ui/state';
import { type Sprite, deskFrames, pieceFrames } from './art/furniture';
import { CELL, Lighting } from './art/lighting';
import { arrowCanvas, deskCanvas, keyCanvas, shadowCanvas } from './art/overlays';
import { LIFT_STEPS, SCREEN_EDGE, danceFloorFrames, liftDoors, liftSign, lowWalls, mirrorBall, paintFloor, paintGround, partyScreenFrames, plaque, scanlines, screenHole, spotCanvas } from './art/world';
import { GROUND, LOW, T, VIEW, WALL, depthAt, iso, pick, shift } from './iso';
import { wallScreen } from './wallScreen';
import type { RoomStore } from '../net/store';

const RIDE_MS = 1900, STRIP = 16;
export const ZOOMS = [0.5, 0.75, 1, 2, 3, 4, 5];
/** Alto que ocupa la barra de abajo. */
const BAR = 100;
const MIDDLE = { x: VIEW.x + VIEW.w / 2, y: VIEW.y + VIEW.h / 2 };
/** Lo que está dibujado en tiras, cada una con su profundidad, para que la gente pase por detrás y por delante. */
const strips = (s: Sprite, originX: number): [x: number, w: number][] => {
  // Todos los cortes caen en las mismas columnas del mundo: así dos cosas pegadas se comparan siempre en el mismo punto.
  const out: [number, number][] = [], start = (((originX - s.ox) % STRIP) + STRIP) % STRIP;
  for (let x = 0, w = STRIP - start; x < s.canvas.width; x += w, w = STRIP) out.push([x, Math.min(w, s.canvas.width - x)]);
  return out;
};
type Strips = { imgs: Phaser.GameObjects.Image[]; key: string };

/** Borde de arriba de la pantalla del salón, en píxeles desde el piso. */
const SCREEN_TOP = 72;

/** Lo que la interfaz le pide a la escena, y viceversa. La escena no conoce React. */
export interface SceneBridge {
  store: RoomStore;
  /** Lo que tapan los paneles: a la derecha, a la izquierda y arriba. */
  view(): { started: boolean; floor: 1 | 2; light: 'cycle' | 'day' | 'night'; inset: number; insetLeft: number; insetTop: number };
  onFloor(id: 1 | 2): void;
  onTarget(t: Target | null): void;
  onUse(t: Target): void;
  onSit(): void;
  onLift(): void;
  onEmpty(): void;
}

export class OfficeScene extends Phaser.Scene {
  private desks = new Map<string, Strips>();
  private animated: (Strips & { n: number; fps: number })[] = [];
  private shades: { map: Lighting; tex: Phaser.Textures.CanvasTexture }[] = [];
  private dance!: Phaser.GameObjects.Image;
  private dim!: Phaser.GameObjects.Graphics;
  private spots: Phaser.GameObjects.Image[] = [];
  private players = new Map<string, PlayerActor>();
  private walk = buildWalkable();
  /** Recorrido pendiente de tu muñeco y qué hacer al llegar. */
  private route: Tile[] = [];
  private arrival: Target | null = null;
  /** Asiento de tu muñeco. Cambia acá al instante; si el servidor no está de acuerdo, manda él. */
  private seat: number | null = null;
  private seatAt = 0;
  private meId: string | null = null;
  private claims: DeskClaim[] | null = null;
  private signs: Phaser.GameObjects.Image[] = [];
  /** Flecha sobre lo que se eligió en un menú. */
  private mark: { x: number; y: number; until: number } | null = null;
  private aim: Target | null = null;
  /** Viaje de tu muñeco en ascensor: cuándo empezó y a dónde va. */
  private ride: { at: number; to: Tile; moved: boolean } | null = null;
  /** Recién llegado: no vuelve a viajar hasta salir de la cabina. */
  private justRode = false;
  private lifts: { x: number; y: number; open: number; doors: Phaser.GameObjects.Image }[] = [];
  private screen!: Phaser.GameObjects.Image;
  /** Hueco por el que se ve el video, y las líneas que lleva encima. */
  private screenHole!: Phaser.GameObjects.Image;
  private screenLines!: Phaser.GameObjects.Image;
  private sent = { at: 0, moving: false };
  private keyTag!: Phaser.GameObjects.Image;
  private nextSpark = 0;
  private arrow!: Phaser.GameObjects.Image;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private center = { ...MIDDLE };
  private target = { ...MIDDLE };
  private zoom = 1;
  private smooth = false;
  /** Encuadre automático: el piso entero, aunque cambie el tamaño de la ventana. Se corta al mover o acercar. */
  private whole = true;
  private shown: 1 | 2 = 1;
  private drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
  private pinch = 0;
  private wasStarted = false;
  private time0 = 0;

  constructor(private bridge: SceneBridge) { super('office'); }

  create() {
    const tex = this.textures;
    const add = (key: string, c: HTMLCanvasElement) => { if (!tex.exists(key)) tex.addCanvas(key, c); };
    add('ground', paintGround());
    liftDoors().forEach((d, i) => this.register(`lift-${i}`, d));
    for (const f of FLOORS) {
      this.add.image(GROUND.x + shift(f.id), GROUND.y, 'ground').setOrigin(0).setDepth(-20);
      const o = iso(f.x, 0), b = paintFloor(f), key = `floor-${f.id}`;
      add(key, b.canvas); add(`sign-${f.id}`, liftSign(f));
      this.add.image(o.x - b.ox, o.y - b.oy, key).setOrigin(0).setDepth(-10);
      lowWalls(f).forEach((w, i) => this.place(this.register(`wall-${f.id}-${i}`, w.sprite, Math.round(iso(w.x, w.y).x)), w.sprite, w.x, w.y));
      const x = f.x + LIFT.x + 2, y = LIFT.y + 1, d = this.sprites.get('lift-0')!, at = iso(x, LIFT.y);
      const doors = this.add.image(at.x - d.ox, at.y - d.oy, 'lift-0', '__BASE').setOrigin(0).setDepth(depthAt(x, y) - 1);
      const sign = iso(x, y, WALL + 2);
      this.add.image(sign.x, sign.y, `sign-${f.id}`).setOrigin(0.5, 1).setDepth(8400);
      this.lifts.push({ x, y, open: 0, doors });
    }
    for (const r of ALL_ROOMS) {
      add(`plaque-${r.id}`, plaque(r));
      const top = r.floor.y === 7, at = iso(r.floor.x + r.floor.w * (r.id === 'fiestas' ? 0.2 : 0.5), top ? 7 : 18.5, top ? WALL + 3 : LOW + 2);
      this.add.image(Math.round(at.x), Math.round(at.y), `plaque-${r.id}`).setOrigin(0.5, 1).setDepth(8400);
    }

    // Pantalla del salón
    const ps = PARTY_SCREEN, at = iso(ps.x, 7, SCREEN_TOP);
    add('scanlines', scanlines()); add('hole', screenHole()); partyScreenFrames().forEach((c, i) => add(`screen-${i}`, c));
    this.screen = this.add.image(at.x - SCREEN_EDGE, at.y - SCREEN_EDGE - Math.floor(SCREEN_EDGE / 2), 'screen-0').setOrigin(0).setDepth(-6);
    this.screenHole = this.add.image(at.x, at.y, 'hole').setOrigin(0).setDepth(-5.5).setBlendMode(Phaser.BlendModes.ERASE).setVisible(false);
    this.screenLines = this.add.image(at.x, at.y, 'scanlines').setOrigin(0).setDepth(-5.4).setVisible(false);
    // Pista de baile
    danceFloorFrames().forEach((c, i) => add(`dance-${i}`, c)); add('spot', spotCanvas()); add('ball', mirrorBall());
    const df = DANCE_FLOOR, dat = iso(df.x, df.y), ball = iso(df.x + df.w / 2, df.y + df.h / 2, 78);
    this.dance = this.add.image(dat.x - df.h * T, dat.y, 'dance-0').setOrigin(0).setDepth(-4);
    const pf = ALL_ROOMS.find((r) => r.id === 'fiestas')!.floor;
    this.dim = this.add.graphics().setDepth(-5).setVisible(false);
    this.dim.fillStyle(0x1c0f3c, 0.4).fillPoints(this.outline(pf), true);
    this.add.image(ball.x, ball.y, 'ball').setOrigin(0.5, 0).setDepth(8200);
    [0xf5bf45, 0xe8685a, 0x55a0cf, 0xa7d46a, 0xd98aff, 0xffffff].forEach((c) => this.spots.push(this.add.image(0, 0, 'spot').setTint(c).setBlendMode(Phaser.BlendModes.ADD).setDepth(8100).setAlpha(0.6).setVisible(false)));

    for (const p of PROPS) {
      const key = `p-${p.kind}`, frames = pieceFrames(p.kind);
      frames.forEach((c, i) => this.register(`${key}-${i}`, c));
      const strips = this.place(`${key}-0`, frames[0], p.x, p.y);
      if (frames.length > 1) this.animated.push({ ...strips, key, n: frames.length, fps: p.kind === 'rack' ? 3 + (p.x % 3) : 3 });
    }
    for (const d of DESKS) {
      const frames = deskFrames(d.screen, d.facing);
      frames.forEach((c, i) => this.register(`d-${d.id}-${i}`, c));
      this.desks.set(d.id, { ...this.place(`d-${d.id}-0`, frames[0], d.x, d.y), key: `d-${d.id}` });
    }
    for (const s of SEATS) this.chair(s.tile, s.facing, s.desk === 'ceo');
    add('key', keyCanvas()); add('shadow', shadowCanvas()); add('arrow', arrowCanvas());

    for (const f of FLOORS) {
      const map = new Lighting(f), key = `light-${f.id}`;
      this.shades.push({ map, tex: tex.createCanvas(key, map.canvas.width, map.canvas.height)! });
      this.add.image(GROUND.x + shift(f.id), GROUND.y, key).setOrigin(0).setScale(CELL).setDepth(8000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    }
    this.keyTag = this.add.image(0, 0, 'key').setOrigin(0.5, 1).setDepth(9995).setVisible(false);
    this.arrow = this.add.image(0, 0, 'arrow').setDepth(9990).setVisible(false);

    this.cameras.main.setRoundPixels(true);
    this.overview();
    this.controls();
  }

  private sprites = new Map<string, Sprite>();
  /** Guarda un dibujo como textura, ya cortado en tiras. */
  private register(key: string, s: Sprite, phase = 0) {
    if (!this.textures.exists(key)) {
      const t = this.textures.addCanvas(key, s.canvas)!;
      for (const [x, w] of strips(s, phase)) t.add(`s${x}`, 0, x, 0, w, s.canvas.height);
    }
    this.sprites.set(key, s);
    return key;
  }
  /** Apoya un dibujo con su esquina del fondo en (gx, gy). La profundidad de cada tira es la de su borde de adelante. */
  private place(key: string, s: Sprite, gx: number, gy: number): Strips {
    const o = iso(gx, gy), base = depthAt(gx, gy), corner = s.w - s.d, imgs: Phaser.GameObjects.Image[] = [];
    for (const [x, w] of strips(s, Math.round(o.x))) {
      const col = x + w / 2 - s.ox, front = (s.w + s.d - Math.abs(Math.max(-s.d, Math.min(s.w, col)) - corner)) / 2;
      imgs.push(this.add.image(Math.round(o.x) - s.ox + x, Math.round(o.y) - s.oy, key, `s${x}`).setOrigin(0).setDepth(base + front - 3));
    }
    return { imgs, key };
  }
  private chair(t: Tile, facing: 'up' | 'down', ceo = false) {
    const o = iso(t.x, t.y), mid = depthAt(t.x + 0.5, t.y + 0.5);
    const put = (kind: string, dz: number) => { const s = pieceFrames(kind)[0], k = this.register(`p-${kind}-0`, s); this.add.image(o.x - s.ox, o.y - s.oy, k, '__BASE').setOrigin(0).setDepth(mid + dz); };
    if (facing === 'down') put(ceo ? 'backCeo' : 'backNorth', -3);
    put('seat', -2);
    if (facing === 'up') put('backSouth', 2);
  }
  /** Esquinas de un rectángulo del piso, en píxeles del mundo. */
  private outline(f: { x: number; y: number; w: number; h: number }) {
    return [iso(f.x, f.y), iso(f.x + f.w, f.y), iso(f.x + f.w, f.y + f.h), iso(f.x, f.y + f.h)].map((p) => new Phaser.Math.Vector2(p.x, p.y));
  }

  /** Ajusta el zoom para que entre el piso entero. */
  overview() {
    const v = this.bridge.view(), fit = Math.min((this.scale.width - v.inset) / VIEW.w, (this.scale.height - BAR) / VIEW.h);
    // Cerca de un número entero se redondea, que es donde los píxeles quedan nítidos.
    const n = Math.max(1, Math.floor(fit + 0.05));
    this.zoom = fit >= n - 0.05 && fit < n + 0.12 ? n : Math.max(0.28, fit);
    this.browsing = this.whole = true;
    this.target = { x: MIDDLE.x + shift(this.shown) + v.inset / 2 / this.zoom, y: MIDDLE.y + BAR / 2 / this.zoom };
  }
  /** Pasa a mirar el otro piso, en el mismo lugar y con el mismo zoom. */
  showFloor(id: 1 | 2) { this.browsing = true; this.enter(id); }
  private enter(id: 1 | 2) {
    if (id === this.shown) return;
    const dx = shift(id) - shift(this.shown);
    this.shown = id;
    this.center = { x: this.center.x + dx, y: this.center.y }; this.target = { x: this.target.x + dx, y: this.target.y };
    if (this.drag) this.drag.cx += dx;
  }

  private controls() {
    const input = this.input;
    input.addPointer(1);
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT', false) as Record<string, Phaser.Input.Keyboard.Key>;
    input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.drag = { x: p.x, y: p.y, cx: this.center.x, cy: this.center.y, moved: false }; this.pinch = 0; });
    input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const [a, b] = [input.pointer1, input.pointer2];
      if (a.isDown && b.isDown) {
        const d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
        if (!this.pinch) this.pinch = d;
        else if (d > this.pinch * 1.35) { this.zoomBy(1); this.pinch = d; } else if (d < this.pinch / 1.35) { this.zoomBy(-1); this.pinch = d; }
        if (this.drag) this.drag.moved = true;
        return;
      }
      if (this.drag && p.isDown) {
        const dx = p.x - this.drag.x, dy = p.y - this.drag.y;
        if (!this.drag.moved && Math.hypot(dx, dy) > 6) { this.drag.moved = true; this.browsing = true; this.whole = false; }
        if (this.drag.moved) { const z = this.cameras.main.zoom; this.target = this.center = { x: this.drag.cx - dx / z, y: this.drag.cy - dy / z }; }
      } else input.setDefaultCursor(this.playerAt(p) ? 'pointer' : 'default');
    });
    input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const d = this.drag; this.drag = null;
      if (!d || d.moved || !this.bridge.view().started) return;
      const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, friend = this.playerAt(p);
      if (friend) return this.approach(friend);
      const at = pick(w.x, w.y);
      if (!at) return this.bridge.onEmpty();
      this.walkAvatar(at, pick(w.x, w.y + 14));
    });
    input.on('wheel', (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      if (!this.bridge.view().started || this.time.now - this.time0 < 160 || Math.abs(dy) < 4) return;
      this.time0 = this.time.now;
      this.zoomBy(dy < 0 ? 1 : -1, p);
    });
  }
  private playerAt(p: Phaser.Input.Pointer) {
    const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    return [...this.players].filter(([id, a]) => id !== this.meId && a.hit(w.x, w.y)).map(([, a]) => a).sort((a, b) => b.sy - a.sy)[0];
  }

  zoomBy(step: number, at?: { x: number; y: number }) {
    this.whole = false;
    const next = step > 0 ? ZOOMS.find((z) => z > this.zoom + 0.01) : ZOOMS.findLast((z) => z < this.zoom - 0.01);
    if (!next) return;
    if (at) {
      // Mantiene fijo el punto bajo el cursor.
      const ox = at.x - this.scale.width / 2, oy = at.y - this.scale.height / 2;
      this.target = { x: this.center.x + ox / this.zoom - ox / next, y: this.center.y + oy / this.zoom - oy / next };
    }
    this.zoom = next;
  }
  /** Lleva la cámara a un punto de la grilla, dejando lugar para el panel, y lo señala un momento. */
  goTo(tx: number, ty: number) {
    const p = iso(tx, ty);
    this.whole = false; this.browsing = true; this.mark = { x: p.x, y: p.y - 60, until: performance.now() + 4000 };
    this.enter(floorAt(tx).id);
    this.zoom = Math.max(this.zoom, 2);
    const v = this.bridge.view();
    this.target = { x: p.x + (v.inset - v.insetLeft) / 2 / this.zoom, y: p.y - 14 };
    this.bridge.onFloor(floorAt(tx).id);
  }

  /* ───────── Salón de fiestas ───────── */
  private party(now: number, music: boolean, confetti: boolean) {
    this.dance.setTexture(`dance-${music ? 1 + (Math.floor(now / 480) % 4) : 0}`);
    this.dim.setVisible(music);
    this.screen.setTexture(`screen-${music ? 1 + (Math.floor(now / 160) % 4) : 0}`);
    const f = DANCE_FLOOR;
    this.spots.forEach((s, i) => { const p = iso(f.x + f.w / 2 + Math.cos(now / (900 + i * 130) + i * 1.7) * (f.w / 2), f.y + f.h / 2 + Math.sin(now / (700 + i * 90) + i) * (f.h / 2)); s.setVisible(music).setPosition(Math.round(p.x), Math.round(p.y)); });
    if (confetti && now > this.nextSpark) {
      this.nextSpark = now + 260;
      const { x, y } = iso(f.x + Math.random() * f.w, f.y + Math.random() * f.h, 70);
      const r = this.add.rectangle(x, y, 2, 2, Phaser.Utils.Array.GetRandom([0xf5bf45, 0xe8685a, 0x55a0cf, 0xa7d46a, 0xee8fb0])).setDepth(8300);
      this.tweens.add({ targets: r, y: y + 70, x: x + Phaser.Math.Between(-14, 14), duration: 1700, onComplete: () => r.destroy() });
    }
  }

  /** Lleva el video hasta la pantalla del salón. Va después de mover la cámara, para que no se despegue. */
  private placeScreen(v: ReturnType<SceneBridge['view']>) {
    const cam = this.cameras.main, z = cam.zoom, ps = PARTY_SCREEN, p = iso(ps.x, 7, SCREEN_TOP), vw = this.scale.width, vh = this.scale.height;
    // Mismo redondeo que hace Phaser al dibujar con roundPixels.
    const at = (v: number, scroll: number, size: number) => (v - Math.floor(scroll) - size / 2) * z + Math.floor(size / 2 + 0.5);
    const x = at(p.x, cam.scrollX, cam.width), y = at(p.y, cam.scrollY, cam.height), w = ps.w * T * z, h = ps.h * T * z;
    const inside = (a: number, n: number, max: number) => Math.max(0, Math.min(a + n, max) - Math.max(a, 0)) / n;
    const on = wallScreen.place(v.started ? { x, y, w, h, seen: inside(x, w, vw - v.inset) * inside(y, h + w / 2, vh) } : null);
    this.screenHole.setVisible(on); this.screenLines.setVisible(on);
  }

  /** Las puertas abren para quien se acerca, sale o recién sube; cerradas durante el viaje. */
  private updateLifts(dt: number) {
    for (const d of this.lifts) {
      const near = (x: number, y: number) => x > d.x - 3 && x < d.x + 1.6 && Math.abs(y - d.y) < 1.6;
      const boarding = (f: number | null) => f === null || f < 0.12 || f > 0.8;
      const open = [...this.players].some(([id, a]) => near(a.x, a.y) && boarding(id === this.meId ? this.rideProgress : null));
      d.open = Phaser.Math.Clamp(d.open + (open ? dt : -dt) * 5, 0, 1);
      d.doors.setTexture(`lift-${Math.round(d.open * LIFT_STEPS)}`, '__BASE');
    }
  }
  private get rideProgress() { return this.ride ? Math.min(1, (performance.now() - this.ride.at) / RIDE_MS) : null; }

  /* ───────── Muñecos ───────── */
  private free(x: number, y: number) { return [[-0.3, 0], [0.3, 0], [-0.3, -0.25], [0.3, -0.25]].every(([a, b]) => this.walk[Math.floor(y + b)]?.[Math.floor(x + a)]); }
  private get avatar() { return this.meId ? this.players.get(this.meId) : undefined; }
  private open(x: number, y: number) { return !!this.walk[Math.floor(y)]?.[Math.floor(x)]; }

  /** Un clic en el piso: manda a tu muñeco hasta ahí, o hasta la silla, el escritorio o la cosa que haya. */
  private walkAvatar(at: { x: number; y: number }, below: { x: number; y: number } | null) {
    if (!this.avatar) return;
    // Un clic en la parte alta de un mueble cae, en el plano, detrás de él: también vale el punto de más abajo.
    const spots = this.open(at.x, at.y) ? [at] : [at, below], hit = (f: (p: { x: number; y: number }) => boolean) => spots.some((p) => p && f(p));
    const index = THINGS.findIndex((t) => [at, below].some((p) => p && Math.abs(p.x - t.x - 0.5) < 0.9 && Math.abs(p.y - t.y - 0.5) < 0.9));
    if (index >= 0) { const t = THINGS[index], to = this.beside(t); if (to) this.go(to, { type: 'thing', index, label: t.label }); return; }
    const desk = DESKS.find((d) => hit((p) => p.x >= d.x && p.x < d.x + 3 && p.y >= d.y && p.y < d.y + 1));
    const seat = SEATS.findIndex((s) => (desk ? s.desk === desk.id : hit((p) => Math.floor(p.x) === s.tile.x && Math.floor(p.y) === s.tile.y)));
    if (seat >= 0) { if (seat !== this.seat) this.go(SEATS[seat].tile, this.seatTarget(seat)); return; }
    if (this.open(at.x, at.y)) this.go({ x: Math.floor(at.x), y: Math.floor(at.y) }, null);
  }
  private approach(a: PlayerActor) { const to = this.beside({ x: a.x, y: a.y }); if (to && this.avatar) this.go(to, { type: 'player', id: a.data.id, label: `Saludar a ${a.data.name}` }); }
  private beside(t: Tile): Tile | null {
    const x = Math.floor(t.x), y = Math.floor(t.y);
    return [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]].map(([a, b]) => ({ x: x + a, y: y + b })).find((q) => this.open(q.x, q.y)) ?? null;
  }
  private go(to: Tile, arrival: Target | null) {
    const me = this.avatar!, path = findPath(this.walk, { x: Math.floor(me.x), y: Math.floor(me.y) }, to);
    if (!path) return;
    this.leaveSeat();
    // Hasta una silla se camina solo al costado; sentarse es el último paso.
    if (!this.open(to.x, to.y)) path.pop();
    this.route = path.slice(path.length > 1 ? 1 : 0); this.arrival = arrival;
  }

  /* ───────── Asientos ───────── */
  private seatTarget(index: number): Target {
    const { desk } = SEATS[index], { state, owner } = this.bridge.store, claim = desk && state?.desks.find((d) => d.desk === desk);
    return claim && claim.owner !== owner ? { type: 'desk', desk: claim.desk, label: `Ver el puesto de ${claim.name}` } : { type: 'seat', index, label: claim ? 'Sentarte en tu puesto' : 'Sentarte' };
  }
  private leaveSeat() { if (this.seat === null) return; this.seat = null; this.seatAt = performance.now(); if (this.avatar) this.avatar.seated = false; }
  /** Se levanta hacia el lado libre que mejor coincide con la dirección pedida. */
  private stand(dx = 0, dy = 0) {
    const me = this.avatar!, x = Math.floor(me.x), y = Math.floor(me.y);
    const side = [[0, 1], [1, 0], [-1, 0], [0, -1]].filter(([a, b]) => this.open(x + a, y + b)).sort((p, q) => q[0] * dx + q[1] * dy - (p[0] * dx + p[1] * dy))[0];
    if (!side) return;
    this.leaveSeat(); this.route = [{ x: x + side[0], y: y + side[1] }]; this.arrival = null;
  }
  /** Usa lo que tenés a mano, o aquello hacia lo que fuiste. */
  use(t: Target | null = this.aim) {
    if (!t || !this.avatar || this.ride) return;
    if (t.type === 'stand') this.stand();
    else if (t.type === 'seat') { this.route = []; this.seat = t.index; this.seatAt = performance.now(); this.avatar.sit(t.index); this.sent.moving = false; this.bridge.store.act({ type: 'player.sit', seat: t.index }); this.bridge.onSit(); }
    else this.bridge.onUse(t);
  }

  private updatePlayers(dt: number, v: ReturnType<SceneBridge['view']>) {
    const { store } = this.bridge, ids = new Set(store.players.map((p) => p.id));
    for (const [id, a] of this.players) if (!ids.has(id)) { a.destroy(); this.players.delete(id); }
    for (const p of store.players) { const a = this.players.get(p.id); if (!a) this.players.set(p.id, new PlayerActor(this, p)); else if (a.data !== p) a.sync(p); }
    if (store.me !== this.meId) { this.meId = store.me; this.route = []; this.arrival = this.ride = this.seat = null; this.sent.moving = false; }
    const me = this.avatar;
    if (me && me.data.seat !== this.seat && performance.now() - this.seatAt > 900) {
      this.seat = me.data.seat;
      if (this.seat === null) { me.x = me.data.x; me.y = me.data.y; me.seated = false; }
    }
    for (const a of this.players.values()) { if (a === me) this.control(a, dt, v); else a.glide(dt); a.render(dt); }
    if (!me) this.setTarget(null);
  }

  private control(me: PlayerActor, dt: number, v: ReturnType<SceneBridge['view']>) {
    if (this.ride) { this.rideLift(me, v); return; }
    const k = this.keys, typing = this.typing();
    let dx = 0, dy = 0;
    if (!typing) {
      // Las teclas van según la pantalla; en el plano eso es en diagonal.
      const h = +(k.D.isDown || k.RIGHT.isDown) - +(k.A.isDown || k.LEFT.isDown), v2 = +(k.S.isDown || k.DOWN.isDown) - +(k.W.isDown || k.UP.isDown);
      dx = h + v2; dy = v2 - h;
    }
    // Todavía está saliendo de una silla: primero termina ese paso.
    if ((dx || dy) && !this.open(me.x, me.y)) { if (!this.route.length) this.stand(dx, dy); dx = dy = 0; }
    if (this.seat !== null) { me.sit(this.seat); this.findTarget(me); return; }
    const step = 5.2 * dt;
    if (dx || dy) { this.route = []; this.arrival = null; }
    else if (this.route.length) {
      const n = this.route[0], gx = n.x + 0.5 - me.x, gy = n.y + 0.8 - me.y, d = Math.hypot(gx, gy);
      if (d <= step) {
        me.x = n.x + 0.5; me.y = n.y + 0.8; this.route.shift();
        const t = this.arrival;
        if (!this.route.length && t) { this.arrival = null; this.use(t); if (this.seat !== null) return; }
      } else { dx = gx / d; dy = gy / d; }
    }
    const len = Math.hypot(dx, dy);
    me.moving = len > 0 || this.route.length > 0;
    if (len) {
      dx /= len; dy /= len;
      const facing: Facing = Math.abs(dx) - Math.abs(dy) > 0.01 ? (dx > 0 ? 'right' : 'left') : Math.abs(dy) - Math.abs(dx) > 0.01 ? (dy > 0 ? 'down' : 'up') : dx > 0 ? (dy > 0 ? 'down' : 'right') : dy > 0 ? 'down' : 'up';
      me.facing = facing;
      if (this.route.length) { me.x += dx * step; me.y += dy * step; }
      else { if (this.free(me.x + dx * step, me.y)) me.x += dx * step; if (this.free(me.x, me.y + dy * step)) me.y += dy * step; }
    }
    const portal = portalFrom(Math.floor(me.x), Math.floor(me.y));
    if (!portal) this.justRode = false;
    const board = !!portal && !this.justRode;
    if (board) { this.ride = { at: performance.now(), to: portal, moved: false }; me.x = LIFT.x + floorAt(me.x).x + 0.5; me.y = LIFT.y + 1.3; me.facing = 'right'; me.moving = false; }
    const now = performance.now();
    if (board || me.moving !== this.sent.moving || (me.moving && now - this.sent.at > 90)) {
      this.sent = { at: now, moving: me.moving };
      this.bridge.store.act({ type: 'player.move', x: me.x, y: me.y, facing: me.facing, moving: me.moving });
    }
    this.findTarget(me);
    const f = floorAt(me.x).id;
    if (me.moving) this.browsing = false;
    if (f !== v.floor && !this.browsing) this.bridge.onFloor(f);
  }
  private rideLift(me: PlayerActor, v: ReturnType<SceneBridge['view']>) {
    const r = this.ride!, f = this.rideProgress!;
    me.moving = false; me.facing = 'right'; this.setTarget(null);
    if (f >= 0.5 && !r.moved) {
      r.moved = true;
      const floor = floorAt(r.to.x);
      me.x = floor.x + LIFT.x + 0.5; me.y = LIFT.y + 1.3;
      this.bridge.store.act({ type: 'player.move', x: me.x, y: me.y, facing: 'right', moving: false });
      this.browsing = false;
      if (floor.id !== v.floor) this.bridge.onFloor(floor.id);
      this.bridge.onLift();
    }
    if (f >= 1) {
      this.ride = null; this.justRode = true;
      while (this.route.length && this.route[0].x - floorAt(this.route[0].x).x <= LIFT.x) this.route.shift();
    }
  }
  /** Estás mirando otra parte del mapa, lejos de tu muñeco. */
  private browsing = false;
  emote(emote: Emote) {
    const me = this.avatar; if (!me || (emote === 'dance' && this.seat !== null)) return;
    this.route = [];
    this.bridge.store.act({ type: 'player.emote', emote: emote === 'dance' && me.data.emote === 'dance' ? null : emote });
  }

  private findTarget(me: PlayerActor) {
    const { store } = this.bridge;
    if (this.seat !== null) {
      const { desk } = SEATS[this.seat], free = desk && !store.state?.desks.some((d) => d.desk === desk);
      this.keyTag.setVisible(false);
      return this.setTarget(free ? { type: 'desk', desk, label: 'Elegir este puesto' } : { type: 'stand', label: 'Levantarte' });
    }
    let best: Target | null = null, near = 1.9, at = { x: 0, y: 0 };
    const taken = new Set(store.players.map((p) => p.seat));
    for (const [id, a] of this.players) {
      const d = Math.hypot(a.x - me.x, a.y - me.y);
      if (id !== this.meId && d < near) { near = d; best = { type: 'player', id, label: `Saludar a ${a.data.name}` }; at = { x: a.sx, y: a.topY }; }
    }
    THINGS.forEach((t, index) => {
      const d = Math.hypot(t.x + 0.5 - me.x, t.y + 0.8 - me.y) + 0.2;
      if (d < near) { near = d; best = { type: 'thing', index, label: t.label }; at = iso(t.x + 0.5, t.y + 0.5, 34); }
    });
    SEATS.forEach(({ tile: t }, index) => {
      const d = Math.hypot(t.x + 0.5 - me.x, t.y + 0.8 - me.y) + 0.3;
      if (d < near && !taken.has(index)) { near = d; best = this.seatTarget(index); at = iso(t.x + 0.5, t.y + 0.5, 26); }
    });
    this.setTarget(best);
    this.keyTag.setVisible(!!best).setPosition(Math.round(at.x), Math.round(at.y - (Math.floor(this.time.now / 300) % 2)));
  }
  private setTarget(t: Target | null) {
    if (!t) this.keyTag.setVisible(false);
    const same = JSON.stringify(t) === JSON.stringify(this.aim);
    this.aim = t;
    if (!same) this.bridge.onTarget(t);
  }
  /** Carteles de los puestos elegidos. */
  private label(claims: DeskClaim[]) {
    this.claims = claims;
    for (const i of this.signs) { const k = i.texture.key; i.destroy(); this.textures.remove(k); }
    this.signs = claims.map((c) => {
      const d = DESKS.find((k) => k.id === c.desk)!, key = `sign-${c.desk}-${this.signCount++}`, p = iso(d.x + 1.5, d.y + 0.5, d.facing === 'up' ? 34 : -20);
      this.textures.addCanvas(key, deskCanvas(c.title, c.name));
      return this.add.image(Math.round(p.x), Math.round(p.y), key).setOrigin(0.5, 1).setDepth(8450);
    });
    this.smooth = !this.smooth; // Los carteles nuevos también toman el suavizado actual.
  }
  private signCount = 0;
  private typing() { return document.activeElement instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); }

  override update(now: number, ms: number) {
    const dt = Math.min(ms / 1000, 0.1), { store } = this.bridge, v = this.bridge.view(), s = store.state;
    if ((s?.desks ?? null) !== this.claims && JSON.stringify(s?.desks ?? []) !== JSON.stringify(this.claims ?? [])) this.label(s?.desks ?? []);
    const busy = new Set(store.players.map((p) => p.seat !== null && SEATS[p.seat].desk));
    DESKS.forEach((d, i) => this.show(this.desks.get(d.id)!, busy.has(d.id) ? 1 + ((Math.floor(now / 500) + i) % 3) : 0));
    for (const a of this.animated) this.show(a, Math.floor((now / 1000) * a.fps) % a.n);
    this.updateLifts(dt);
    const clock = new Date(), minutes = v.light === 'day' ? 720 : v.light === 'night' ? 1380 : clock.getHours() * 60 + clock.getMinutes();
    for (const { map, tex } of this.shades) if (map.update(minutes)) {
      tex.context.drawImage(map.canvas, 0, 0); tex.refresh();
      // Más allá del terreno dibujado sigue el pasto, con la misma luz.
      const o = map.outdoor, grass = [0x6f, 0xae, 0x55].map((v, i) => Math.round((v * ((o >> (16 - i * 8)) & 255)) / 255));
      this.cameras.main.setBackgroundColor(Phaser.Display.Color.GetColor(grass[0], grass[1], grass[2]));
    }
    const music = !!s && (s.lounge.track !== null || s.lounge.video !== null);
    this.party(now, music, music && store.players.some((p) => p.emote === 'dance'));
    this.updatePlayers(dt, v);

    const m = this.mark;
    if (m && performance.now() > m.until) this.mark = null;
    this.arrow.setVisible(!!this.mark);
    if (m) this.arrow.setPosition(Math.round(m.x), Math.round(m.y - (Math.floor(now / 250) % 2) * 2));
    this.moveCamera(dt, now, v);
    this.placeScreen(v);
  }

  private show(s: Strips, frame: number) { const key = `${s.key}-${frame}`; if (s.imgs[0].texture.key !== key) for (const i of s.imgs) i.setTexture(key, i.frame.name); }

  private moveCamera(dt: number, now: number, v: ReturnType<SceneBridge['view']>) {
    const cam = this.cameras.main, me = this.avatar;
    this.enter(this.bridge.view().floor);
    if (!v.started) {
      // Pantalla de título: paseo lento alrededor del edificio.
      this.overview();
      this.target = { x: MIDDLE.x + shift(this.shown) + Math.cos(now / 9000) * 60, y: MIDDLE.y + Math.sin(now / 7000) * 30 };
      this.center = { ...this.target };
    } else if (!this.wasStarted || this.whole) this.overview();
    this.wasStarted = v.started;
    if (me && !this.hadAvatar) { this.zoom = Math.max(this.zoom, 2); this.browsing = false; }
    if (!this.browsing) this.whole = false;
    this.hadAvatar = !!me;
    if (me && v.started && !this.browsing) { const p = iso(me.x, me.y - 0.3); this.target = { x: p.x + (v.inset - v.insetLeft) / 2 / this.zoom, y: p.y - 12 - v.insetTop / 2 / this.zoom }; }
    // Se puede mover libremente, pero sin perder de vista el edificio.
    const side = v.inset / 2 / this.zoom, left = VIEW.x + shift(this.shown);
    this.target.x = Phaser.Math.Clamp(this.target.x, left, left + VIEW.w + side); this.target.y = Phaser.Math.Clamp(this.target.y, VIEW.y - v.insetTop / 2 / this.zoom, VIEW.y + VIEW.h);
    const e = 1 - Math.exp(-dt * 9);
    this.center = { x: this.center.x + (this.target.x - this.center.x) * e, y: this.center.y + (this.target.y - this.center.y) * e };
    const z = Math.abs(cam.zoom - this.zoom) < 0.01 ? this.zoom : cam.zoom + (this.zoom - cam.zoom) * (1 - Math.exp(-dt * 14));
    cam.setZoom(z);
    cam.centerOn(Math.round(this.center.x * this.zoom) / this.zoom, Math.round(this.center.y * this.zoom) / this.zoom);
    // En un tamaño que no es entero, el dibujo necesita suavizado para que no se deformen las líneas.
    const smooth = this.zoom % 1 !== 0;
    if (this.smooth !== smooth) {
      this.smooth = smooth;
      const mode = this.smooth ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST;
      this.textures.each((t: Phaser.Textures.Texture) => { if (!t.key.startsWith('light-')) t.setFilter(mode); }, this);
    }
  }
  private hadAvatar = false;
}
