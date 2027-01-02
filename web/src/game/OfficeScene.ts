import { shrink } from './art/hd/escala';
import Phaser from 'phaser';
import { type AvatarLook, GUESTS, type HomeClaim, type HomeId, type Thing, HOME_LIST, HOUSES, homeAt, homeOf, ALL_ROOMS, CITY, CITY_BUS, DISCO_FLOOR, CITY_GATE, type CityRoomId, FRONTS, THEATRE, venueAt, venueOf, venueOpen, DANCE_FLOOR, DESKS, DROPS, type DeskClaim, type Emote, ENTRANCE, FLOORS, type Facing, type FloorId, LIFT, NEW_BACK, NEW_GATE, PROPS, type Portal, type Prop, REACTIONS, type RoomId, SCREENS, SEATS, type Seat, type Screen, THINGS, type Tile, buildWalkable, seatBy, findPath, floorAt, inDisco, isDance, npcLabel, portalFrom, placeName, roomAt, PLACES } from '@la-ofi/core';
import { CityLife } from './CityLife';
import { NewTown } from './NewTown';
import { Pet, hearts } from './Pet';
import { Party } from './Party';
import { art } from '../carga';
import { PlayerActor, type Lit, rehearse } from './PlayerActor';
import { beat } from './beat';
import type { Target } from '../ui/state';
import { paintCity } from './art/city';
import { Venues } from './Venues';
import { liftSign, neonSign, plaque, zoneSign } from './art/carteles';
import { K } from './art/texturas';
import { Terrain } from './Terrain';
import { C } from './art/palette';
import { SHOP_ART } from './art/negocios';
import { ATLAS, CASAS, NUEVA, type Sprite, deskFrames, litPiece, pieceFrames } from './art/furniture';
import atlasUrl from '../assets/atlas.png';
import casasUrl from '../assets/casas.png';
import nuevaUrl from '../assets/nueva.png';
import { paintNew } from './art/nueva';
import { Decor, type Held } from './Decor';
import { CELL, Lighting } from './art/lighting';
import { DENSITY, framesOf } from './art/character';
import { type VoiceMark, arrowCanvas, deskCanvas, emojiCanvas, parcelCanvas, trayCanvas, rodCanvas, shadowCanvas, tagCanvas } from './art/overlays';
import { type Plant, LIFT_STEPS, THEMES, SCREEN_EDGE, danceFloorFrames, liftDoors, lowWalls, haloCanvas, spotCanvas, paintFloor, partyScreenFrames, scanlines, screenHole } from './art/world';
import { LOW, T, WALL, depthAt, enclosed, indoors, isHome, iso, venueIn, pick, shift, siteOf } from './iso';
import { aim } from './sprites';
import { wallScreen } from './wallScreen';
import type { RoomStore } from '../net/store';

const VOID = 0x1c1524, SEAT_LIST = SEATS.map((s, i) => [i, s] as const), THING_LIST: { index: number; own?: Thing; t: Thing }[] = THINGS.map((t, index) => ({ index, t }));
/** Texturas con el triple de detalle. */
const HD = /^(char-|(atlas|casas|nueva)$|cartel-|casa-|mueble-|suelo-|piso-|torre-|dance-)/, FINE = new Set<string>(), isFine = (key: string) => HD.test(key) || FINE.has(key);
/** Luces y sombras difusas: siempre suavizadas, sin importar el acercamiento. */
const SOFT = /^(light-|halo$|cloud$|shadow$)/;
/** La ciudad nueva es de prueba: los viajes están cerrados. Para entrar, `npm run dev` y agregar `?nueva` a la dirección. */
const TRIPS = import.meta.env.DEV && new URLSearchParams(location.search).has('nueva');
/** A qué altura del frente va el cartel luminoso de cada local. */
const SIGN_Z: Record<CityRoomId, number> = { resto: 84, cine: 100, disco: 90, libros: 92 };
const RIDE_MS = 1900, STREET_MS = 800, STRIP = 16;
export const ZOOMS = [0.5, 0.75, 1, 2, 3, 4, 5];
/** Alto que ocupa la barra de abajo. */
/** Los que muestran su apoyabrazos de adelante aparte. */
const ARMREST = new Set(['sofaRed', 'sofaTeal', 'bench']);
const BAR = 100;
const middleOf = (f: FloorId) => { const { view: v } = siteOf(f); return { x: v.x + v.w / 2, y: v.y + v.h / 2 }; }, MIDDLE = middleOf(1);
/** Lo que está dibujado en tiras, cada una con su profundidad, para que la gente pase por detrás y por delante. */
/** Puntos del cuerpo que no pueden tocar nada, también en el medio de cada lado: hay muebles más angostos que una persona. */
const BODY = [-0.3, 0, 0.3].flatMap((a) => [0, -0.3, -0.6].map((b) => [a, b] as const));
const strips = (s: Sprite, originX: number): [x: number, w: number][] => {
  // Todos los cortes caen en las mismas columnas del mundo: así dos cosas pegadas se comparan siempre en el mismo punto.
  const out: [number, number][] = [], start = (((originX - s.ox) % STRIP) + STRIP) % STRIP;
  for (let x = 0, w = STRIP - start; x < s.W; x += w, w = STRIP) out.push([x, Math.min(w, s.W - x)]);
  return out;
};
export type Strips = { imgs: Phaser.GameObjects.Image[]; key: string };

/** Lo que la interfaz le pide a la escena, y viceversa. La escena no conoce React. */
export interface SceneBridge {
  store: RoomStore;
  /** Lo que tapan los paneles: a la derecha, a la izquierda y arriba. */
  view(): { started: boolean; floor: FloorId; light: 'cycle' | 'day' | 'night'; /** Sombras, reflejos y rayos de luz. */ fx: boolean; /** Está abierto el mapa: se ve la ciudad entera. */ map: boolean; inset: number; insetLeft: number; insetTop: number };
  voice(id: string): VoiceMark;
  /** Qué video le toca ver a esta persona: el del cine si está adentro, o el de la música. */
  channel(): 'lounge' | 'cine' | null;
  onPlace(floor: FloorId, room: RoomId | null, name: string): void;
  onGoal(score: [number, number]): void;
  onBoom(): void;
  /** Le habló a un personaje del lugar. */
  onTalk(id: string): void;
  onFloor(id: FloorId): void;
  onTarget(t: Target | null): void;
  onUse(t: Target): void;
  onSit(): void;
  /** home = pasó por la puerta o la escalera de una casa. */
  onLift(home?: boolean): void;
  onEmpty(): void;
  /** Empezó o terminó de acomodar su casa, y qué mueble tiene elegido. */
  onBuild(on: boolean): void;
  onHeld(h: Held | null): void;
}

/** Cuánto refleja el piso de cada lugar. */
const SHINE: Partial<Record<RoomId, number>> = { disco: 0.34, fiestas: 0.3, laboratorio: 0.2, comedor: 0.17, resto: 0.17, direccion: 0.13, libros: 0.1, cine: 0, sistemas: 0, administracion: 0, terraza: 0 };
/** Una dirección del plano, vista en pantalla. */
const toScreen = (dx: number, dy: number) => ({ x: dx - dy, y: (dx + dy) / 2 });

/** Puestos con alguien adentro: el fondo se dibuja aparte, detrás del vendedor. */
const STALLS = new Set<string>(['kiosk', 'iceCream', 'choripan', 'beachBar']);
export class OfficeScene extends Phaser.Scene {
  private desks = new Map<string, Strips>();
  private animated: (Strips & { n: number; fps: number })[] = [];
  private shades = new Map<FloorId, { map: Lighting; tex: Phaser.Textures.CanvasTexture; ground: Phaser.Textures.CanvasTexture; img: Phaser.GameObjects.Image }>();
  /** Resplandor de faroles y lámparas. */
  private halos: { img: Phaser.GameObjects.Image; power: number; floor: FloorId }[] = [];
  private fireflies: { img: Phaser.GameObjects.Image; x: number; y: number; t: number }[] = [];
  private parties: Party[] = [];
  /** La ciudad es grande: se dibuja recién cuando alguien la mira. */
  private city: CityLife | null = null;
  /** Los nombres de las zonas: se ven solo de lejos. */
  private zones: Phaser.GameObjects.Image[] = [];
  private neons: Phaser.GameObjects.Image[] = [];
  /** Edificios que se vuelven transparentes cuando tapan a tu muñeco. */
  private tall: { cut?: Phaser.GameObjects.RenderTexture; cutOf?: string; imgs: Phaser.GameObjects.Image[]; lit: Phaser.GameObjects.Image | null; litCanvas?: HTMLCanvasElement; sprite: Sprite; front: number; key: string; x: number; y: number; w: number; h: number; alpha: number }[] = [];
  private cineDim: Phaser.GameObjects.Graphics | null = null;
  private pets: Pet[] = [];
  private place_ = '';
  private players = new Map<string, PlayerActor>();
  readonly walk = buildWalkable();
  readonly decor: Decor;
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
  private ride: { at: number; to: Portal; moved: boolean; home: number } | null = null;
  /** Último mapa donde se vio a cada amigo, para mostrar el remis cuando va o viene. */
  private lastFloor = new Map<string, FloorId>();
  /** Recién llegado: no vuelve a viajar hasta salir de la cabina. */
  private justRode = false;
  private lifts: { x: number; y: number; open: number; doors: Phaser.GameObjects.Image }[] = [];
  /** hole = hueco por el que se ve el video; lines = las líneas que lleva encima. */
  private screens: { def: Screen; img: Phaser.GameObjects.Image; hole: Phaser.GameObjects.Image; lines: Phaser.GameObjects.Image }[] = [];
  private sent = { at: 0, moving: false, run: false };
  private tap = { at: -1e9, x: 0, y: 0 };
  /** El camino elegido con dos toques se hace corriendo. */
  private hurry = false;
  private arrow!: Phaser.GameObjects.Image;
  /** Señala el lugar del pedido: encima si se ve, o hacia dónde ir. */
  private guide!: Phaser.GameObjects.Image;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private center = { ...MIDDLE };
  private target = { ...MIDDLE };
  private zoom = 1;
  private smooth: boolean | null = null;
  /** Encuadre automático: el piso entero, aunque cambie el tamaño de la ventana. Se corta al mover o acercar. */
  private whole = true;
  private shown: FloorId = 1;
  private drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
  private pinch = 0;
  private wasStarted = false;
  private time0 = 0;

  constructor(private bridge: SceneBridge) { super('office'); this.decor = new Decor(this, bridge); this.venues = new Venues(this, this.decor); }

  preload() { this.load.image(ATLAS, art.get(atlasUrl) ?? atlasUrl); this.load.image(CASAS, art.get(casasUrl) ?? casasUrl); if (TRIPS) this.load.image(NUEVA, nuevaUrl); }

  create() {
    const tex = this.textures;
    const add = (key: string, c: HTMLCanvasElement) => { if (!tex.exists(key)) tex.addCanvas(key, c); };
    liftDoors().forEach((d, i) => this.register(`lift-${i}`, d));
    this.terrain = new Terrain(this);
    for (const f of FLOORS.filter((f) => f.id < 3)) {
      add(`cartel-piso-${f.id}`, liftSign(f.id === 1));
      lowWalls(f).forEach((w, i) => this.place(this.register(`wall-${f.id}-${i}`, w.sprite, Math.round(iso(w.x, w.y).x)), w.sprite, w.x, w.y));
      const x = f.x + LIFT.x + 2, y = LIFT.y + 1, d = this.sprites.get('lift-0')!, at = iso(x, LIFT.y);
      const doors = this.add.image(at.x - d.ox, at.y - d.oy, 'lift-0', 'lift-0|all').setOrigin(0).setScale(1 / K).setDepth(depthAt(x, y) - 1);
      const sign = iso(x, y, WALL + 2);
      this.add.image(sign.x, sign.y, `cartel-piso-${f.id}`).setOrigin(0.5, 1).setScale(1 / K).setDepth(8400);
      this.lifts.push({ x, y, open: 0, doors });
    }
    for (const r of ALL_ROOMS.filter((r) => floorAt(r.floor.x).id < 3)) {
      add(`cartel-sala-${r.id}`, plaque(r.name, THEMES[r.id].color));
      const top = r.floor.y === 7, at = iso(r.floor.x + r.floor.w * (r.id === 'fiestas' ? 0.2 : 0.5), top ? 7 : 18.5, top ? WALL + 3 : LOW + 2);
      this.add.image(Math.round(at.x), Math.round(at.y), `cartel-sala-${r.id}`).setOrigin(0.5, 1).setScale(1 / K).setDepth(8400);
    }

    add('halo', haloCanvas()); add('spot', spotCanvas());
    PlayerActor.light = (x, y) => this.lightOn(x, y); PlayerActor.seatOf = (i) => this.seatOf(i);
    this.addScreen(SCREENS[0]); this.addParty('fiestas', DANCE_FLOOR, SCREENS[0]);
    this.furnish(PROPS.filter((p) => floorAt(p.x).id < 3));
    for (const d of DESKS) {
      const frames = deskFrames(d.screen, d.facing);
      frames.forEach((c, i) => this.register(`d-${d.id}-${i}`, c));
      this.desks.set(d.id, { ...this.place(`d-${d.id}-0`, frames[0], d.x, d.y), key: `d-${d.id}` });
    }
    for (const s of SEATS) if (!s.on && floorAt(s.tile.x).id < 3) this.chair(s.tile, s.facing, s.desk === 'ceo');
    add('shadow', shadowCanvas()); add('arrow', arrowCanvas()); add('gear-order', parcelCanvas()); add('gear-serve', trayCanvas()); add('gear-fish', rodCanvas(false)); add('gear-bite', rodCanvas(true));
    for (const r of REACTIONS) add(`label-r-${r.id}`, emojiCanvas(r.icon));
    add('label-r-five', emojiCanvas('✋'));

    for (const f of FLOORS) if (f.id < 3) this.shadeFloor(f);
    this.arrow = this.add.image(0, 0, 'arrow').setDepth(9990).setVisible(false); this.guide = this.add.image(0, 0, 'arrow').setDepth(9991).setVisible(false);

    this.pets.push(new Pet(this, 'michi', this.walk, this.walk, [[20, 16], [10, 16], [30, 16], [38, 17], [40, 15]].map(([x, y]) => ({ x, y }))));
    this.cameras.main.setRoundPixels(true);
    this.overview();
    this.controls();
  }

  /** La ciudad está armada y se puede mostrar. */
  get ready() { return !!this.city && this.terrain.done; }
  /** Deja dibujados los pasos de alguien, de a ratitos para no trabar, y como mucho por unos segundos. */
  async rehearse(look: AvatarLook, step: (part: number) => void) {
    const all: [Facing, 'walk' | 'idle', number][] = [];
    for (const f of ['down', 'right', 'left', 'up'] as const) for (let i = 0; i < framesOf('walk'); i++) all.push([f, 'walk', i]);
    for (let i = 0; i < framesOf('idle'); i++) all.push(['down', 'idle', i]);
    const from = performance.now(); let rest = from;
    for (const [n, [f, move, i]] of all.entries()) {
      rehearse(this, look, f, move, i);
      const now = performance.now(); if (now - from > 3000) return; if (now - rest > 30) { step(n / all.length); await new Promise((r) => setTimeout(r)); rest = performance.now(); }
    }
  }

  private shadeFloor(f: (typeof FLOORS)[number]) {
    const map = new Lighting(f, isHome(f.id) ? this.decor.solids(f.id) : PROPS), key = `light-${f.id}`, { ground } = siteOf(f.id);
    this.shades.set(f.id, { map, tex: this.textures.createCanvas(key, map.canvas.width, map.canvas.height)!, ground: this.textures.createCanvas(`${key}-ground`, map.canvas.width, map.canvas.height)!, img: this.add.image(ground.x + shift(f.id), ground.y, `${key}-ground`).setOrigin(0).setScale(CELL).setDepth(-4.6) });
    const bulb: Record<string, [number, number, number]> = { farol: [46, 1.5, 0.5], lamp: [27, 1.3, 0.4], arcade: [22, 1, 0.3], jukebox: [24, 1.1, 0.35], core: [24, 1.4, 0.35], tuboLuz: [20, 1.3, 0.4], cuboRosa: [6, 0.8, 0.3], cuboCeleste: [6, 0.8, 0.3], mesaLuz: [7, 0.9, 0.25] }, tone: Record<string, number> = { tuboLuz: 0xc48aff, cuboRosa: 0xff8fc8, cuboCeleste: 0x7fd8ff, mesaLuz: 0x7fd8ff, arcade: 0xb58aff, core: 0x7dffa0 };
    for (const p of PROPS) if (floorAt(p.x) === f && bulb[p.kind]) { const [z, size, power] = bulb[p.kind], o = iso(p.x + p.w / 2, p.y + p.h / 2, z * shrink(p.kind)); this.halos.push({ floor: f.id, power, img: this.add.image(Math.round(o.x), Math.round(o.y), 'halo').setTint(tone[p.kind] ?? 0xffc46b).setScale(size).setBlendMode(Phaser.BlendModes.ADD).setDepth(8060).setAlpha(0) }); }
    this.add.image(ground.x + shift(f.id), ground.y, key).setOrigin(0).setScale(CELL).setDepth(8000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    return map;
  }
  /** Pone los muebles. */
  furnish(props: Prop[]) {
    const soft = new Set(SEATS.filter((s) => s.on).map((s) => `${s.tile.x},${s.tile.y}`));
    for (const p of props) {
      const off = (p.x - p.y) % 1 ? 8 : 0, key = `p-${p.kind}${off ? '+' : ''}`, frames = pieceFrames(p.kind); // A medio cuadro las tiras se cortan en otro lado: ese dibujo se registra aparte.
      frames.forEach((c, i) => this.register(`${key}-${i}`, c, off));
      // Lo que sobresale de un frente (toldo, marquesina, escalones) no cuenta para quién va adelante: en la puerta, la persona.
      const strips = this.place(`${key}-0`, p.kind.startsWith('frente-') || p.kind in SHOP_ART ? { ...frames[0], w: p.w * T, d: p.h * T } : frames[0], p.x, p.y);
      // Donde uno se sienta, el mueble va detrás de la persona; el respaldo de los que miran al fondo, adelante.
      if (soft.has(`${p.x},${p.y + p.h - 1}`)) for (const i of strips.imgs) i.setDepth(i.depth - 10);
      // El apoyabrazos de la punta de adelante va siempre sobre quien está sentado al lado.
      const end = depthAt(p.x + p.w - 0.5, p.y + 0.5) + 0.5, from = iso(p.x + p.w - 2, p.y).x, over = (i: Phaser.GameObjects.Image) => { if (!STALLS.has(p.kind) && i.x >= from) i.setDepth(Math.max(i.depth, end)); };
      if (p.kind.endsWith('Up') || STALLS.has(p.kind)) this.place(this.register(`${key}Back-0`, pieceFrames(`${p.kind}Back`)[0], off), this.sprites.get(`${key}Back-0`)!, p.x, p.y).imgs.forEach(over);
      if (ARMREST.has(p.kind)) this.place(this.register(`${key}Front-0`, pieceFrames(`${p.kind}Front`)[0], off), this.sprites.get(`${key}Front-0`)!, p.x, p.y).imgs.forEach(over);
      if (frames[0].H > 90 && !indoors(floorAt(p.x).id) && floorAt(p.x).id >= 3) {
        const s = frames[0], o = iso(p.x, p.y), lit = litPiece(p.kind, (sheet) => this.textures.get(sheet).getSourceImage() as HTMLImageElement), at = { x: Math.round(o.x) - s.ox, y: Math.round(o.y) - s.oy };
        // Lo que queda más adelante tapa las luces de los que ya se pusieron: se borran de su dibujo.
        const front = p.x + p.w + p.y + p.h;
        for (const t of this.tall) { const mine = t.front <= front, [a, b, src] = mine ? [t, at, s] : [at, t, t.sprite], g = (mine ? t.litCanvas : lit?.canvas)?.getContext('2d'), c = src.cut ?? { x: 0, y: 0, k: src.k ?? 1, sheet: ATLAS }; if (g) { g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'destination-out'; g.drawImage(src.canvas ?? (this.textures.get(c.sheet).getSourceImage() as HTMLImageElement), c.x, c.y, src.W * c.k, src.H * c.k, b.x - a.x, b.y - a.y, src.W, src.H); g.globalCompositeOperation = 'source-over'; } }
        this.tall.push({ imgs: strips.imgs, lit: null, litCanvas: lit?.canvas, sprite: s, front, key: `lit-${p.kind}-${p.x}-${p.y}`, ...at, w: s.W, h: s.H, alpha: 1 });
      }
      if (frames.length > 1) this.animated.push({ ...strips, key, n: frames.length, fps: p.kind === 'rack' ? 3 + (p.x % 3) : p.kind === 'neonPalm' ? 0.5 : 3 });
    }
  }
  /** Pantalla sobre una pared del fondo. */
  private addScreen(def: Screen) {
    const at = iso(def.x, def.y, def.top), key = (k: string | number) => `screen-${def.id}-${k}`;
    partyScreenFrames(def).forEach((c, i) => this.textures.addCanvas(key(i), c)); this.textures.addCanvas(key('hole'), screenHole(def)); this.textures.addCanvas(key('lines'), scanlines(def));
    this.screens.push({ def,
      img: this.add.image(at.x - SCREEN_EDGE, at.y - SCREEN_EDGE - Math.floor(SCREEN_EDGE / 2), key(0)).setOrigin(0).setDepth(-6),
      hole: this.add.image(at.x, at.y, key('hole')).setOrigin(0).setDepth(-5.5).setBlendMode(Phaser.BlendModes.ERASE).setVisible(false),
      lines: this.add.image(at.x, at.y, key('lines')).setOrigin(0).setDepth(-5.4).setVisible(false) });
  }
  animate(s: Strips & { key: string; n: number }, fps = 3) { this.animated.push({ ...s, fps }); }
  /** Pista con luces y bola de espejos. rail = a qué altura de la pared van los focos. */
  private addParty(room: RoomId, df: { x: number; y: number; w: number; h: number }, screen: Screen, rail?: number) {
    danceFloorFrames(df).forEach((c, i) => this.textures.addCanvas(`dance-${room}-${i}`, c)); const { floor } = ALL_ROOMS.find((r) => r.id === room)!;
    this.parties.push(new Party(this, floor, df, screen, this.dark(floor, 0.5), `dance-${room}`, rail));
  }
  private dark(zone: { x: number; y: number; w: number; h: number }, alpha: number, depth = -5) { return this.add.graphics().setDepth(depth).setVisible(false).fillStyle(0x1c0f3c, alpha).fillPoints(this.outline(zone), true); }

  private buildCity() {
    const f = FLOORS[2], { ground } = siteOf(3), art = paintCity();
    // El vacío, debajo de la luz de la ciudad: así no se nota dónde termina.
    this.add.rectangle(ground.x + shift(3), ground.y, ground.w, ground.h, VOID).setOrigin(0).setDepth(-21);
    this.terrain.whole(3, art.dress);
    const flat = (key: string, c: HTMLCanvasElement, x: number, y: number, depth: number) => { if (!this.textures.exists(key)) this.textures.addCanvas(key, c); return this.add.image(ground.x + shift(3) + x, ground.y + y, key).setOrigin(0).setScale(1 / K).setDepth(depth); };
    // El muelle, con todo su detalle; de lejos ya está en el suelo.
    this.flats = art.flats.map((l, i) => flat(`suelo-muelle-${i}`, l.canvas, l.x, l.y, -19.5));
    const colors: Record<string, string> = { resto: C.coral, libros: C.lime, cine: C.gold, disco: C.pink };
    for (const r of FRONTS) {
      this.textures.addCanvas(`cartel-neon-${r.id}`, neonSign(r.name, colors[r.id]));
      const w = this.textures.get(`cartel-neon-${r.id}`).getSourceImage().width / K, at = iso(CITY + r.x + r.w / 2 - w / 32, r.y + r.h, SIGN_Z[r.id]);
      this.halos.push({ floor: 3, power: 0.5, img: this.add.image(Math.round(at.x) + w / 2, Math.round(at.y + w / 4) + 15, 'halo').setTint(Phaser.Display.Color.HexStringToColor(colors[r.id]).color).setScale(w / 26, 1.6).setBlendMode(Phaser.BlendModes.ADD).setDepth(8390).setAlpha(0) });
      this.neons.push(this.add.image(Math.round(at.x), Math.round(at.y), `cartel-neon-${r.id}`).setOrigin(0).setScale(1 / K).setDepth(8400));
    }
    this.furnish(PROPS.filter((p) => floorAt(p.x).id === 3)); this.cutProps(PROPS.filter((p) => floorAt(p.x).id === 3));
    for (const t of this.tall) if (t.litCanvas) { this.textures.addCanvas(t.key, t.litCanvas); t.lit = this.add.image(t.x, t.y, t.key).setOrigin(0).setDepth(8001).setAlpha(0); }
    for (const s of SEATS) if (!s.on && floorAt(s.tile.x).id === 3) this.chair(s.tile, s.facing, false, s.chair === 'wood');
    this.shadeFloor(f);
    for (const z of PLACES) { const at = iso(CITY + z.sign.x, z.sign.y, 40), key = `cartel-zona-${z.name}`; this.textures.addCanvas(key, zoneSign(z.name)); this.zones.push(this.add.image(Math.round(at.x), Math.round(at.y), key).setScale(1 / K).setDepth(9500).setVisible(false)); }
    this.city = new CityLife(this, this.bridge.store, this.walk, (score) => this.bridge.onGoal(score), () => this.bridge.onBoom());
    this.pets.push(...this.city.cats, new Pet(this, 'pancho', this.walk, this.walk, [[44, 30], [38, 36], [51, 36], [44, 41], [28, 63], [60, 63], [45, 12], [46, 73], [12, 34], [43, 84], [73, 42]].map(([x, y]) => ({ x: CITY + x, y }))));
    this.smooth = null; // Las texturas nuevas también toman el suavizado actual.
  }

  /** La ciudad nueva también se dibuja recién al llegar. Comparte cosas con la otra, que va primero. */
  private buildNew() {
    if (!this.city) this.buildCity();
    const f = FLOORS[3], { ground } = siteOf(4), art = paintNew(); this.textures.addCanvas('nueva-suelo', art.ground);
    this.add.image(ground.x + shift(4), ground.y, 'nueva-suelo').setOrigin(0).setDepth(-20); this.plant(art.plants, ground.x + shift(4), ground.y, -19);
    // Las torres del fondo quedan detrás de todo, ordenadas entre ellas.
    const from = this.tall.length; this.furnish([...NEW_BACK].sort((a, b) => a.x + a.y - b.x - b.y)); this.tall.slice(from).forEach((t, i) => t.imgs.forEach((img) => img.setDepth(-18 + i / 100)));
    this.furnish(PROPS.filter((p) => floorAt(p.x).id === 4)); this.cutProps(PROPS.filter((p) => floorAt(p.x).id === 4), from);
    for (const t of this.tall.slice(from)) if (t.litCanvas) { this.textures.addCanvas(t.key, t.litCanvas); t.lit = this.add.image(t.x, t.y, t.key).setOrigin(0).setDepth(8001).setAlpha(0); }
    this.shadeFloor(f); this.town = new NewTown(this, this.walk);
    this.smooth = this.fine = null;
  }
  /** Una planta de una casa: también recién al entrar. */
  private buildHome(id: FloorId) {
    this.decor.build(id); this.shadeFloor(FLOORS[id - 1]);
  }
  /** Un local por dentro: también recién al entrar, con su pantalla y sus luces si las tiene. */
  private buildVenue(id: FloorId) {
    const v = venueIn(id)!, screen = SCREENS.find((s) => s.id === v.id);
    this.venues.build(id); if (screen) this.addScreen(screen);
    if (v.id === 'disco') this.addParty('disco', DISCO_FLOOR, screen!, v.wall); if (v.id === 'cine') this.cineDim = this.dark(THEATRE, 0.45, 7990);
    this.shadeFloor(FLOORS[id - 1]); this.fresh();
  }
  /** Hay texturas nuevas: también toman el suavizado actual. */
  fresh() { this.smooth = this.fine = null; }
  relight(id: FloorId, solids: Parameters<Lighting['relight']>[0]) { this.shades.get(id)?.map.relight(solids); }
  /** Dónde está tu muñeco. */
  get standing() { const a = this.avatar; return a ? { x: a.x, y: a.y } : null; }
  stopWalking() { this.route = []; this.arrival = null; }
  /** La cámara vuelve a tu muñeco. */
  follow() { this.whole = this.browsing = false; this.zoom = Math.max(2, Math.round(this.zoom)); }
  /** Cambiaron los muebles: si tu muñeco quedó adentro de uno, o sin su silla, se corre al lado. */
  displaced() {
    const me = this.avatar; if (!me || !homeAt(me.x)) return; this.route = [];
    if (this.seat !== null) { const s = this.seatOf(this.seat); if (s && Math.hypot(s.tile.x + 0.5 - me.x, s.tile.y + 0.8 - me.y) < 0.1) return; this.leaveSeat(); }
    const to = this.decor.aside(me.x, me.y); if (!to) return;
    me.x = to.x + 0.5; me.y = to.y + 0.8; me.moving = false; this.bridge.store.act({ type: 'player.move', x: me.x, y: me.y, facing: me.facing, moving: false });
  }
  private seatOf(i: number): Seat | undefined { return seatBy(i, this.bridge.store.homes); }
  /** Los asientos y las cosas de donde está alguien: los de siempre y, en una casa, los de sus muebles. */
  private seatsAt(x: number): (readonly [number, Seat])[] { const l = this.decor.layoutAt(x); return l ? [...l.seats] : SEAT_LIST; }
  private thingsAt(x: number): { index: number; own?: Thing; t: Thing }[] { const l = this.decor.layoutAt(x); return l ? [...THING_LIST, ...l.things.map((t) => ({ index: -1, own: t, t }))] : THING_LIST; }
  private grass = 0x6fae55; private empty = VOID;
  /** Alrededor de la ciudad nueva hay pasto; alrededor de la ciudad, de la oficina y de un interior, nada. */
  private backdrop() { this.cameras.main.setBackgroundColor(enclosed(this.shown) ? 0x0b0912 : this.shown === 3 ? this.empty : this.grass); }
  private town: NewTown | null = null;
  private venues!: Venues;
  /** Los personajes fijos de las dos ciudades y de los locales. */
  private get folk() { return [...(this.city?.npcs.values() ?? []), ...(this.town?.npcs.values() ?? []), ...this.venues.npcs.values()]; }

  private sprites = new Map<string, Sprite>();
  /** Deja listo un dibujo, ya cortado en tiras: en su propia textura o como pedazos del atlas. */
  register(key: string, s: Sprite, phase = 0) {
    if (!this.sprites.has(key)) {
      const { x: X, y: Y, k } = s.cut ?? { x: 0, y: 0, k: s.k ?? 1 }, t = s.cut ? this.textures.get(s.cut.sheet) : this.textures.addCanvas(key, s.canvas!)!;
      for (const [x, w] of strips(s, phase)) t.add(`${key}|${x}`, 0, X + x * k, Y, w * k, s.H * k);
      t.add(`${key}|all`, 0, X, Y, s.W * k, s.H * k);
    }
    this.sprites.set(key, s); if (!s.cut && (s.k ?? 1) > 1) FINE.add(key);
    return key;
  }
  /** Árboles y arbustos del paisaje, de atrás para adelante. */
  private plant(all: Plant[], x: number, y: number, depth: number) { for (const [px, py, kind] of [...all].sort((a, b) => a[1] - b[1])) aim(this.add.image(Math.round(x + px), Math.round(y + py), ATLAS), kind).setDepth(depth); }
  piece(key: string, part: string | number, x: number, y: number) { const s = this.sprites.get(key)!; return this.add.image(x, y, s.cut?.sheet ?? key, `${key}|${part}`).setOrigin(0).setScale(1 / (s.cut?.k ?? s.k ?? 1)); }
  /** Apoya un dibujo con su esquina del fondo en (gx, gy). La profundidad de cada tira es la de su borde de adelante. */
  place(key: string, s: Sprite, gx: number, gy: number): Strips {
    const o = iso(gx, gy), base = depthAt(gx, gy), corner = s.w - s.d, imgs: Strips['imgs'] = [];
    for (const [x, w] of strips(s, Math.round(o.x))) {
      const col = x + w / 2 - s.ox, front = (s.w + s.d - Math.abs(Math.max(-s.d, Math.min(s.w, col)) - corner)) / 2;
      imgs.push(this.piece(key, x, Math.round(o.x) - s.ox + x, Math.round(o.y) - s.oy).setDepth(base + front - 3).setName(String(x)));
    }
    return { imgs, key };
  }
  private chair(t: Tile, facing: Facing, ceo = false, wood = false) {
    const o = iso(t.x, t.y), mid = depthAt(t.x + 0.5, t.y + 0.5);
    const put = (kind: string, dz: number) => { const s = pieceFrames(kind)[0], k = this.register(`p-${kind}-0`, s); this.piece(k, 'all', o.x - s.ox, o.y - s.oy).setDepth(mid + dz); };
    if (facing === 'down') put(ceo ? 'backCeo' : wood ? 'woodNorth' : 'backNorth', -1);
    put(ceo ? 'seatCeo' : wood ? 'seatWood' : 'seat', -2);
    if (facing === 'up') put(wood ? 'woodSouth' : 'backSouth', 2);
  }
  /** Esquinas de un rectángulo del piso, en píxeles del mundo. */
  private outline(f: { x: number; y: number; w: number; h: number }) {
    return [iso(f.x, f.y), iso(f.x + f.w, f.y), iso(f.x + f.w, f.y + f.h), iso(f.x, f.y + f.h)].map((p) => new Phaser.Math.Vector2(p.x, p.y));
  }

  /** Ajusta el zoom para que entre el piso entero. */
  overview() {
    const v = this.bridge.view(), { view } = siteOf(this.shown), mid = middleOf(this.shown), air = this.decor.building ? 24 : 0, wall = air && 28, /* el grosor de las paredes */ fit = Math.min((this.scale.width - v.inset - air) / (view.w + wall), (this.scale.height - BAR - air) / (view.h + wall));
    // Cerca de un número entero se redondea, que es donde los píxeles quedan nítidos.
    const n = Math.max(1, Math.floor(fit + 0.05));
    this.zoom = fit >= n - 0.05 && fit < n + 0.12 ? n : Math.max(0.16, fit);
    this.browsing = this.whole = true;
    this.target = { x: mid.x + shift(this.shown) + v.inset / 2 / this.zoom, y: mid.y + wall / 3 + BAR / 2 / this.zoom };
  }
  /** El mapa: la ciudad entera, o el barrio donde estás si la pantalla es angosta. */
  private fitCity() {
    const { view } = siteOf(3), fit = Math.min(this.scale.width / view.w, this.scale.height / view.h), me = this.avatar, all = fit > 0.27, mid = middleOf(3);
    this.zoom = Math.max(fit, 0.34 * +!all); this.browsing = true; this.whole = all;
    const at = !all && me && floorAt(me.x).id === 3 ? iso(me.x, me.y) : { x: mid.x + shift(3), y: mid.y };
    this.target = at;
  }
  /** Entra y sale del mapa de un salto, sin recorrer la ciudad con la cámara. */
  private toggleMap(on: boolean) {
    this.mapped = PlayerActor.bare = on;
    if (on) { this.before = this.zoom; this.enter(3); this.fitCity(); }
    else { this.zoom = this.before; this.browsing = this.whole = false; if (this.avatar) this.bridge.onFloor(floorAt(this.avatar.x).id); }
    this.jump = true;
  }
  private mapped = false;
  private before = 2;
  private jump = false;
  private enter(id: FloorId) {
    if (id === this.shown) return;
    if (id === 3 && !this.city) this.buildCity();
    if (id === 4 && !this.town) this.buildNew();
    if (indoors(id) && !this.shades.has(id)) { if (venueIn(id)) this.buildVenue(id); else this.buildHome(id); }
    const dx = shift(id) - shift(this.shown);
    this.shown = id; this.backdrop(); this.decor.look(id);
    this.center = { x: this.center.x + dx, y: this.center.y }; this.target = { x: this.target.x + dx, y: this.target.y };
    if (this.drag) this.drag.cx += dx;
  }

  private controls() {
    const input = this.input;
    input.addPointer(1);
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SHIFT', false) as Record<string, Phaser.Input.Keyboard.Key>;
    // El navegador no saca el cursor de una caja de texto al tocar el mapa: se saca acá.
    input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.typing()) (document.activeElement as HTMLElement).blur(); if (p.button === 2) { this.order(p); return; } if (!input.pointer2.isDown && this.decor.down(p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, p.x, p.y)) return; this.drag = { x: p.x, y: p.y, cx: this.center.x, cy: this.center.y, moved: false }; this.pinch = 0; });
    input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const [a, b] = [input.pointer1, input.pointer2];
      if (a.isDown && b.isDown) {
        const d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
        if (!this.pinch) this.pinch = d;
        else if (d > this.pinch * 1.35) { this.zoomBy(1); this.pinch = d; } else if (d < this.pinch / 1.35) { this.zoomBy(-1); this.pinch = d; }
        if (this.drag) this.drag.moved = true;
        return;
      }
      if (this.decor.dragging) { this.decor.move(p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, p.x, p.y); return; }
      if (this.drag && p.isDown) {
        const dx = p.x - this.drag.x, dy = p.y - this.drag.y;
        if (!this.drag.moved && Math.hypot(dx, dy) > 6) { this.drag.moved = true; this.browsing = true; this.whole = false; }
        if (this.drag.moved) { const z = this.cameras.main.zoom; this.target = this.center = { x: this.drag.cx - dx / z, y: this.drag.cy - dy / z }; }
      } else input.setDefaultCursor(this.playerAt(p) || this.petAt(p) ? 'pointer' : 'default');
    });
    input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.button === 2) return;
      if (this.decor.dragging) { this.decor.up(); return; }
      const d = this.drag; this.drag = null;
      if (!d || d.moved || !this.bridge.view().started || this.mapped) return;
      const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, friend = this.playerAt(p);
      if (this.decor.building) { this.decor.tap(w); return; }
      this.stroked = null; if (friend) { this.picked = friend.data.id; return; }
      this.picked = null; const pet = this.petAt(p); if (pet) { this.stroked = pet.id; pet.wait(); return; }
      if (!pick(w.x, w.y)) return this.bridge.onEmpty();
      // Con el dedo se camina tocando; con el mouse, con el botón derecho.
      if (p.wasTouch) this.order(p); else if (!this.told) { this.told = true; this.bridge.store.notice('Para caminar, usa el clic derecho'); }
    });
    input.on('wheel', (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      if (!this.bridge.view().started || this.time.now - this.time0 < 160 || Math.abs(dy) < 4) return;
      this.time0 = this.time.now;
      this.zoomBy(dy < 0 ? 1 : -1, p);
    });
  }
  /** Ya se le avisó con qué botón se camina. */
  private told = false;
  /** Manda a tu muñeco al lugar señalado. Dos veces seguidas en el mismo lugar: va corriendo. */
  private order(p: Phaser.Input.Pointer) {
    if (!this.bridge.view().started || this.mapped || this.decor.building) return;
    const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, friend = this.playerAt(p), at = pick(w.x, w.y); if (!at) return;
    const now = performance.now(); this.hurry = now - this.tap.at < 380 && Math.hypot(p.x - this.tap.x, p.y - this.tap.y) < 28; this.tap = { at: now, x: p.x, y: p.y };
    this.picked = this.stroked = null; if (!p.wasTouch) this.told = true;
    if (friend) { const to = this.beside({ x: friend.x, y: friend.y }); if (to) this.go(to, null); } else this.walkAvatar(at, pick(w.x, w.y + 14), w);
  }
  private petAt(p: Phaser.Input.Pointer) { const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2; return this.pets.filter((a) => a.hit(w.x, w.y)).sort((a, b) => b.y + b.x - a.x - a.y)[0]; }
  private playerAt(p: Phaser.Input.Pointer) {
    const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    return [...this.players].filter(([id, a]) => id !== this.meId && a.hit(w.x, w.y)).map(([, a]) => a).sort((a, b) => b.sy - a.sy)[0];
  }

  zoomBy(step: number, at?: { x: number; y: number }) {
    this.whole = false;
    const next = step > 0 ? ZOOMS.find((z) => z > this.zoom + 0.01) : ZOOMS.findLast((z) => z < this.zoom - 0.01);
    if (!next) { if (this.mapped) this.fitCity(); return; }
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
  private party(now: number, music: boolean, fx: boolean) {
    const { store } = this.bridge, cinema = !!store.state?.cinema, b = music ? beat.position(store) : null;
    PlayerActor.beat = b;
    for (const { def, img } of this.screens) { const cine = def.id === 'cine', on = cine ? cinema : music; img.setTexture(`screen-${def.id}-${on ? 1 + (Math.floor(cine ? now / 700 : (b ?? 0) * 2) % 4) : 0}`); }
    this.cineDim?.setVisible(cinema);
    for (const p of this.parties) p.update(b, now, floorAt(p.floor.x).id === this.shown, fx, store.players.some((q) => isDance(q.emote) && Math.abs(q.x - p.floor.x) < 30));
  }

  /* ───────── Luces ───────── */
  /** Qué luz le pega a alguien: hacia dónde tira la sombra, si el piso lo refleja y de qué color se ve. */
  private lightOn(x: number, y: number): Lit | null {
    if (!this.bridge.view().fx) return null;
    const f = floorAt(x), map = this.shades.get(f.id)?.map; if (!map || f.id !== this.shown) return null;
    const room = roomAt(x, y)?.id, open = indoors(f.id) ? false : f.id >= 3 ? !room : room === 'terraza', shine = room ? SHINE[room] ?? 0.07 : isHome(f.id) ? 0.1 : 0;
    for (const p of this.parties) { const t = p.tint(x, y); if (t) return { ...toScreen(t.dx, t.dy), long: 0.75, dark: 0.3, shine: 0.34, tint: t.color }; }
    if (open && map.night < 0.6) return { x: 1, y: 0.22, long: map.sun + 0.2, dark: 0.3 * (1 - map.night), shine: 0, tint: 0xffffff };
    let best = null as { d: number; r: number; dx: number; dy: number } | null;
    for (const l of map.sources) { const dx = x - l.x, dy = y - l.y, d = Math.hypot(dx, dy); if (d < l.r && d > 0.5 && (!best || d / l.r < best.d / best.r)) best = { d, r: l.r, dx, dy }; }
    if (!best) return { x: 1, y: 0.2, long: 0.5, dark: 0, shine, tint: 0xffffff };
    const k = 1 - best.d / best.r;
    return { ...toScreen(best.dx, best.dy), long: 0.5 + (best.d / best.r) * 0.6, dark: Math.min(0.3, k * 0.55) * (0.35 + map.night * 0.65), shine, tint: 0xffffff };
  }
  private glows(now: number, dt: number, fx: boolean) {
    const night = this.shades.get(this.shown)?.map.night ?? 0;
    [...this.halos, ...this.decor.halos].forEach((h, i) => { const on = fx && h.floor === this.shown && night > 0.05; h.img.setVisible(on); if (on) h.img.setAlpha(h.power * night * (0.94 + Math.sin(now / 600 + i * 2.1) * 0.06)); });
    for (const s of this.shades.values()) s.img.setVisible(fx);
    // Bichitos de luz entre los árboles, de noche y afuera.
    const wild = fx && (this.shown === 3 || this.shown === 4) && night > 0.6 && this.cameras.main.zoom >= 1, view = this.cameras.main.worldView;
    if (wild && !this.fireflies.length) for (let i = 0; i < 26; i++) this.fireflies.push({ x: 0, y: 0, t: Math.random() * 9, img: this.add.image(0, 0, 'halo').setTint(0xd8ff7a).setBlendMode(Phaser.BlendModes.ADD).setDepth(8070).setScale(0.22) });
    for (const q of this.fireflies) {
      q.t += dt; q.img.setVisible(wild); if (!wild) continue;
      if (!view.contains(q.x, q.y)) { q.x = view.x + Math.random() * view.width; q.y = view.y + Math.random() * view.height; }
      q.x += Math.sin(q.t * 0.7) * dt * 9; q.y += Math.cos(q.t * 0.9) * dt * 6; const at = pick(q.x, q.y); q.img.setPosition(q.x, q.y).setAlpha(at && !roomAt(at.x, at.y) ? Math.max(0, Math.sin(q.t * 1.6)) * 0.9 : 0);
    }
  }

  /** Lleva el video hasta la pantalla del salón. Va después de mover la cámara, para que no se despegue. */
  private placeScreen(v: ReturnType<SceneBridge['view']>) {
    const cam = this.cameras.main, z = cam.zoom, vw = this.scale.width, vh = this.scale.height, channel = this.bridge.channel();
    const pick = this.screens.find(({ def }) => floorAt(def.x).id === this.shown && (def.id === 'cine') === (channel === 'cine'));
    for (const q of this.screens) if (q !== pick) { q.hole.setVisible(false); q.lines.setVisible(false); }
    if (!pick || !channel) { wallScreen.place(null); pick?.hole.setVisible(false); pick?.lines.setVisible(false); return; }
    const ps = pick.def, p = iso(ps.x, ps.y, ps.top);
    // Mismo redondeo que hace Phaser al dibujar con roundPixels.
    const at = (v: number, scroll: number, size: number) => (v - Math.floor(scroll) - size / 2) * z + Math.floor(size / 2 + 0.5);
    const x = at(p.x, cam.scrollX, cam.width), y = at(p.y, cam.scrollY, cam.height), w = ps.w * T * z, h = ps.h * T * z;
    const inside = (a: number, n: number, max: number) => Math.max(0, Math.min(a + n, max) - Math.max(a, 0)) / n;
    const on = wallScreen.place(v.started ? { x, y, w, h, seen: inside(x, w, vw - v.inset) * inside(y, h + w / 2, vh) } : null);
    pick.hole.setVisible(on); pick.lines.setVisible(on && channel !== 'cine');
  }

  /** Las puertas abren para quien se acerca, sale o recién sube; cerradas durante el viaje. */
  private updateLifts(dt: number) {
    for (const d of this.lifts) {
      const near = (x: number, y: number) => x > d.x - 3 && x < d.x + 1.6 && Math.abs(y - d.y) < 1.6;
      const boarding = (f: number | null) => f === null || f < 0.12 || f > 0.8;
      const open = [...this.players].some(([id, a]) => near(a.x, a.y) && boarding(id === this.meId && !this.ride?.to.street ? this.rideProgress : null));
      d.open = Phaser.Math.Clamp(d.open + (open ? dt : -dt) * 5, 0, 1);
      d.doors.setTexture(`lift-${Math.round(d.open * LIFT_STEPS)}`, '__BASE');
    }
  }
  private get rideProgress() { return this.ride ? Math.min(1, (performance.now() - this.ride.at) / (this.ride.to.street ? STREET_MS : RIDE_MS)) : null; }

  /* ───────── Muñecos ───────── */
  /** Si el cuerpo entra ahí. Los pies se dibujan 0.3 más atrás de y, así que el lugar que ocupa va centrado en ese punto. */
  private free(x: number, y: number) { const lay = this.decor.layoutAt(x); return BODY.every(([a, b]) => (lay ? lay.open(x + a, y + b) : venueOpen(x + a, y + b) ?? this.walk[Math.floor(y + b)]?.[Math.floor(x + a)])); }
  private get avatar() { return this.meId ? this.players.get(this.meId) : undefined; }
  private open(x: number, y: number) { return !!this.walk[Math.floor(y)]?.[Math.floor(x)]; }

  /** En una casa los muebles van de a medio cuadro: los cuadros libres que quedan al lado de un punto, del más cerca al más lejos. */
  private around(cx: number, cy: number, far = 1.6): (Tile & { d: number })[] {
    const out: (Tile & { d: number })[] = [];
    for (let y = Math.floor(cy) - 2; y <= cy + 2; y++) for (let x = Math.floor(cx) - 2; x <= cx + 2; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= far && this.open(x, y)) out.push({ x, y, d }); }
    return out.sort((a, b) => a.d - b.d);
  }
  /** El local cuyo frente está en ese punto del dibujo: el cartel, el toldo y la vidriera también valen. */
  private storeAt(w: { x: number; y: number }) {
    return THINGS.findIndex((t) => {
      if (t.kind !== 'shop' && !['pan', 'flores', 'juegos', 'mercado', 'ramen', 'regalos', 'burger'].includes(t.stall ?? '')) return false;
      const from = iso(t.x - 2, floorAt(t.x).id === 4 ? t.y : t.y + 1), along = (w.x - from.x) / T, up = from.y + (along * T) / 2 - w.y;
      return along >= 0 && along <= 5 && up >= 0 && up <= 58;
    });
  }
  /** La casa de ese modelo como se ve por dentro. */
  private claimOf(id: HomeId) { return this.bridge.store.homes.find((h) => h.home === id); }
  /** Por esa puerta hay un solo lugar adonde ir: se entra sin preguntar. Si no, se elige en el panel. */
  private only(id: HomeId): HomeClaim | null { const { store } = this.bridge, all = store.homesAt(id); return all.length === 1 && store.myHome ? all[0] : null; }
  /** Entra a la casa de alguien, o con null a la que está en venta. Si estás en una igual de otro dueño, primero sale. */
  enterHome(home: HomeId, owner: string | null) {
    const me = this.avatar; if (!me || this.ride) return; this.browsing = false; this.bridge.onFloor(floorAt(me.x).id); const h = homeOf(home);
    if (homeAt(me.x)?.id === home && this.bridge.store.visit !== owner) this.go(h.door, { type: 'enter', home, owner, label: '' }); else this.go(h.inside, null, owner);
  }
  /** La casa del barrio que se tocó: el frente, o el techo. */
  private houseAt(at: { x: number; y: number }, w: { x: number; y: number }): HomeId | null {
    if (this.shown !== 3) return null;
    return HOUSES.find((h) => { const from = iso(CITY + h.x, h.y + h.h), along = (w.x - from.x) / T, up = from.y + (along * T) / 2 - w.y, x = at.x - CITY; return (along >= 0 && along <= h.w && up >= 0 && up <= 70) || (x >= h.x && x < h.x + h.w && at.y >= h.y && at.y < h.y + h.h); })?.kind ?? null;
  }
  /** El local que se tocó: su frente, o el techo. */
  private frontAt(at: { x: number; y: number }, w: { x: number; y: number }): CityRoomId | null {
    if (this.shown !== 3) return null;
    return FRONTS.find((h) => { const from = iso(CITY + h.x, h.y + h.h), along = (w.x - from.x) / T, up = from.y + (along * T) / 2 - w.y, x = at.x - CITY; return (along >= 0 && along <= h.w && up >= 0 && up <= 74) || (x >= h.x && x < h.x + h.w && at.y >= h.y && at.y < h.y + h.h); })?.id ?? null;
  }
  /** Lo que ofrece la puerta de una casa, o la mesita de la entrada si ya estás adentro. Vacío = nada. */
  private homeLabel(t: Thing): string {
    const { store } = this.bridge, inside = isHome(floorAt(t.x).id), all = store.homesAt(t.home!), claim = inside ? this.claimOf(t.home!) : all[0], mine = !!claim && claim.owner === store.owner;
    if (inside) return mine ? 'Opciones de tu casa' : claim || store.myHome ? '' : 'Comprar esta casa';
    return all.length > 1 ? 'Elegir a qué casa entrar' : mine ? 'Entrar a tu casa' : !claim ? `Ver la ${homeOf(t.home!).name}` : claim.locked ? `Casa de ${claim.name}, cerrada` : `Entrar a la casa de ${claim.name}`;
  }
  /** Un clic en el piso: manda a tu muñeco hasta ahí, o hasta la silla, el escritorio o la cosa que haya. */
  private walkAvatar(at: { x: number; y: number }, below: { x: number; y: number } | null, front: { x: number; y: number }) {
    if (!this.avatar) return;
    // Un clic en la parte alta de un mueble cae, en el plano, detrás de él: también vale el punto de más abajo.
    const spots = this.open(at.x, at.y) ? [at] : [at, below], hit = (f: (p: { x: number; y: number }) => boolean) => spots.some((p) => p && f(p));
    const found = this.thingsAt(this.avatar.x).find(({ t }) => (t.kind !== 'trip' || TRIPS) && [at, below].some((p) => p && Math.abs(p.x - t.x - 0.5) < (t.kind === 'stairs' ? 1.6 : 0.9) && Math.abs(p.y - t.y - 0.5) < 0.9));
    const npc = this.folk.find(({ npc: n }) => [at, below].some((p) => p && Math.abs(p.x - n.x - 0.5) < 0.9 && Math.abs(p.y - n.y - 0.5) < 0.9));
    if (npc) { const to = this.beside(npc.npc, true); if (to) this.go(to, { type: 'npc', id: npc.npc.id, label: npcLabel(npc.npc) }); return; }
    // La puerta de un local, o cualquier parte de su frente, es entrar; desde adentro, salir.
    const local = found?.t.kind === 'venue' ? found.t.room! : found ? null : this.frontAt(at, front); if (local) return this.go(venueOf(local).inside, null); if (found?.t.kind === 'exit' && found.t.room) return this.go(venueOf(found.t.room).out, null);
    if (found) { const { t, index, own } = found, to = own ? this.around(t.x + 0.5, t.y + 0.5, 2.2)[0] : this.beside(t); if (to) this.go(to, { type: 'thing', index, own, label: t.label }); return; }
    const store = this.storeAt(front); if (store >= 0) { const t = THINGS[store], to = this.beside(t); if (to) this.go(to, { type: 'thing', index: store, label: t.label }); return; }
    const house = this.houseAt(at, front); if (house) { const i = THINGS.findIndex((t) => t.home === house); this.go(homeOf(house).door, { type: 'thing', index: i, label: THINGS[i].label }); return; }
    const desk = DESKS.find((d) => hit((p) => p.x >= d.x && p.x < d.x + 3 && p.y >= d.y && p.y < d.y + 1));
    // En una cama vale tocar cualquier parte: va al lado libre que quede más cerca.
    const busy = new Set(this.bridge.store.near.map((p) => p.seat)), lanes = this.seatsAt(at.x).filter(([, { bed: b }]) => b && hit((p) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h)).sort(([a, p], [b, q]) => +busy.has(a) - +busy.has(b) || Math.hypot(p.tile.x + 0.5 - at.x, p.tile.y + 0.5 - at.y) - Math.hypot(q.tile.x + 0.5 - at.x, q.tile.y + 0.5 - at.y));
    const chair = lanes[0] ?? this.seatsAt(at.x).find(([, s]) => (desk ? s.desk === desk.id : hit((p) => p.x >= s.tile.x && p.x < s.tile.x + 1 && p.y >= s.tile.y && p.y < s.tile.y + 1)));
    if (chair) {
      const [id, { tile: c }] = chair; if (id === this.seat || GUESTS.has(id)) return; if (!homeAt(c.x) && Number.isInteger(c.x) && Number.isInteger(c.y)) return this.go(c, this.seatTarget(id));
      // Se acerca por el lado que le quede más a mano.
      const me = this.avatar, by = this.around(c.x + 0.5, c.y + 0.5, chair[1].bed ? 2.7 : 1.6), next = by.filter((q) => q.d < 1.2), steps = (q: Tile) => findPath(this.walk, { x: Math.floor(me.x), y: Math.floor(me.y) }, q)?.length ?? Infinity;
      const to = (next.length ? next : by).map((q) => ({ q, n: steps(q) })).sort((a, b) => a.n - b.n)[0]; if (to && to.n < Infinity) this.go(to.q, this.seatTarget(id)); return;
    }
    if (this.open(at.x, at.y)) return this.go({ x: Math.floor(at.x), y: Math.floor(at.y) }, null);
    // Medio cuadro tapado: hasta el libre de al lado.
    if (this.decor.layoutAt(at.x)?.open(at.x, at.y)) { const to = this.around(at.x, at.y)[0]; if (to) this.go(to, null); }
  }
  private approach(a: PlayerActor) { const to = this.beside({ x: a.x, y: a.y }); if (to && this.avatar) this.go(to, { type: 'player', id: a.data.id, went: true, label: `Chocar los cinco con ${a.data.name}` }); }
  /** front = mejor adelante, aunque haya un mostrador en el medio. */
  private beside(t: Tile, front = false): Tile | null {
    const x = Math.floor(t.x), y = Math.floor(t.y);
    return [...(front ? [[0, 1], [0, 2]] : []), [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]].map(([a, b]) => ({ x: x + a, y: y + b })).find((q) => this.open(q.x, q.y)) ?? null;
  }
  /** Desde el menú Mapa: camina hasta ahí, esté en el piso que esté. */
  walkTo(at: Tile) { if (!this.avatar || this.ride) return; const to = this.open(at.x, at.y) ? { x: Math.floor(at.x), y: Math.floor(at.y) } : this.beside(at); if (to) { this.go(to, null); this.browsing = false; this.bridge.onFloor(floorAt(this.avatar.x).id); } }
  /** Va a su lugar de la pista y, al llegar, baila en pareja. */
  duo({ x, y, facing }: Tile & { facing: Facing }) { if (!this.avatar || this.ride) return; this.browsing = false; this.go({ x: Math.floor(x), y: Math.floor(y) }, { type: 'duo', facing, label: '' }); }
  private go(to: Tile, arrival: Target | null, host: string | null = null) {
    if (!TRIPS && floorAt(to.x).id === 4) return;
    const into = homeAt(to.x), claim = into && this.bridge.store.homesAt(into.id).find((h) => h.owner === host);
    if (into && into !== homeAt(this.avatar!.x) && claim?.locked && claim.owner !== this.bridge.store.owner) return this.bridge.store.notice(`La casa de ${claim.name} está cerrada con llave`);
    const me = this.avatar!, path = findPath(this.walk, { x: Math.floor(me.x), y: Math.floor(me.y) }, to);
    if (!path) return;
    this.leaveSeat(); this.bridge.store.wish = host;
    // Hasta una silla se camina solo al costado; sentarse es el último paso.
    if (!this.open(to.x, to.y)) path.pop();
    this.route = path.slice(path.length > 1 ? 1 : 0); this.arrival = arrival;
  }

  /* ───────── Asientos ───────── */
  private seatTarget(index: number): Target {
    const desk = this.seatOf(index)?.desk, { state, owner } = this.bridge.store, claim = desk && state?.desks.find((d) => d.desk === desk);
    return claim && claim.owner !== owner ? { type: 'desk', desk: claim.desk, label: `Ver el puesto de ${claim.name}` } : { type: 'seat', index, label: claim ? 'Sentarte en tu puesto' : this.seatOf(index)?.bed ? 'Acostarte' : 'Sentarte' };
  }
  private leaveSeat() { if (this.seat === null) return; this.seat = null; this.seatAt = performance.now(); if (this.avatar) this.avatar.seated = false; }
  /** Se levanta hacia el lado libre que mejor coincide con la dirección pedida. */
  private stand(dx = 0, dy = 0) {
    const me = this.avatar!, x = Math.floor(me.x), y = Math.floor(me.y);
    // Ya está en un tile libre, pero rozando el mueble: alcanza con ir al centro.
    if (this.open(x, y)) { this.leaveSeat(); this.route = [{ x, y }]; this.arrival = null; return; }
    if (homeAt(me.x)) {
      const cy = me.y - 0.3, to = this.around(me.x, cy, this.seatOf(this.seat ?? -1)?.bed ? 2.7 : 1.6).map((q) => ({ q, s: ((q.x + 0.5 - me.x) * dx + (q.y + 0.5 - cy) * dy) / q.d - q.d })).sort((a, b) => b.s - a.s)[0]; if (!to) return;
      this.leaveSeat(); this.route = [to.q]; this.arrival = null; return;
    }
    const side = [[0, 1], [1, 0], [-1, 0], [0, -1]].filter(([a, b]) => this.open(x + a, y + b)).sort((p, q) => q[0] * dx + q[1] * dy - (p[0] * dx + p[1] * dy))[0];
    if (!side) return;
    this.leaveSeat(); this.route = [{ x: x + side[0], y: y + side[1] }]; this.arrival = null;
  }
  /** Usa lo que tenés a mano, o aquello hacia lo que fuiste. */
  use(t: Target | null = this.aim) {
    if (!t || !this.avatar || this.ride) return; const thing = t.type === 'thing' ? t.own ?? THINGS[t.index] : null;
    if (t.type === 'stand') this.stand();
    else if (t.type === 'seat') { this.route = []; this.seat = t.index; this.seatAt = performance.now(); this.avatar.sit(t.index); this.sent.moving = false; this.bridge.store.act({ type: 'player.sit', seat: t.index }); this.bridge.onSit(); }
    else if (t.type === 'npc') {
      this.bridge.onSit(); const n = this.folk.find((x) => x.npc.id === t.id);
      if (!n || n.npc.does) this.bridge.onTalk(t.id); else if (this.venues.npcs.has(t.id)) { this.venues.talk(t.id, this.avatar); if (!n.npc.says) this.emote('wave'); } else if (n.npc.says) this.town!.talk(t.id, this.avatar); else { this.city!.greet(t.id); this.emote('wave'); }
    }
    else if (t.type === 'duo') { this.avatar.facing = t.facing; this.bridge.store.act({ type: 'player.move', x: this.avatar.x, y: this.avatar.y, facing: t.facing, moving: false }); this.bridge.store.act({ type: 'player.emote', emote: 'mix' }); }
    else if (t.type === 'pet') this.touch(t);
    else if (thing?.kind === 'pet') { const at = iso(thing.x + 0.5, thing.y + 0.5, 20); hearts(this, () => at); this.bridge.onSit(); }
    else if (thing?.kind === 'ride') this.go({ x: ENTRANCE.x - 3, y: 16 }, null);
    else if (thing?.kind === 'trip') this.go(floorAt(this.avatar.x).id === 4 ? { x: CITY_BUS.x, y: CITY_BUS.y + 1 } : { x: NEW_GATE.x, y: NEW_GATE.y + 1 }, null);
    else if (thing?.kind === 'venue') this.go(venueOf(thing.room!).inside, null);
    else if (thing?.kind === 'exit') this.go(thing.room ? venueOf(thing.room).out : homeAt(thing.x)!.door, null);
    else if (thing?.kind === 'stairs') { const { x, y } = thing, to = [x + 1, x - 1].map((q) => portalFrom(q, y)).find((q) => q?.home === 'stairs'); if (to) this.go({ x: to.x, y: to.y }, null); }
    else if (t.type === 'enter') this.enterHome(t.home, t.owner);
    else if (thing?.home && this.only(thing.home) && !isHome(floorAt(this.avatar.x).id)) this.enterHome(thing.home, this.only(thing.home)!.owner);
    else if (t.type === 'player') {
      this.picked = null; const a = this.players.get(t.id); if (!a) return;
      // Para chocar los cinco hay que estar al lado: si está lejos, primero va.
      if (t.dance || t.went || Math.hypot(a.x - this.avatar.x, a.y - this.avatar.y) < 2.6) this.bridge.onUse(t); else this.approach(a);
    }
    else if (t.type === 'ball') this.bridge.store.act({ type: 'player.kick' });
    else this.bridge.onUse(t);
  }

  /** Quién lleva a ese animal detrás. */
  private leaderOf(pet: string) { return [...this.players.values()].find((a) => a.data.pet === pet) ?? null; }
  /** Lo otro que se puede hacer con un animal, además de acariciarlo. Si ya sigue a otra persona, nada. */
  petCall(id: string): Target | null { const who = this.leaderOf(id); return !who ? { type: 'pet', id, call: 'come', label: 'Que me siga' } : who === this.avatar ? { type: 'pet', id, call: 'stay', label: 'Que deje de seguirme' } : null; }
  /** Acariciarlo o llamarlo. Si está lejos, primero va hasta él. */
  private touch(t: Target & { type: 'pet' }) {
    const pet = this.pets.find((p) => p.id === t.id), me = this.avatar!; this.stroked = null; if (!pet) return;
    if (t.call !== 'stay' && !t.went && Math.hypot(pet.x - me.x, pet.y - me.y) > 2.2) { const to = this.beside({ x: pet.x, y: pet.y }); pet.wait(12); if (to) this.go(to, { ...t, went: true }); return; }
    if (!t.call) pet.pet(); else { this.bridge.store.act({ type: 'player.pet', pet: t.call === 'come' ? pet.id : null }); if (!this.leaderOf(pet.id)) hearts(this, () => ({ x: pet.sx, y: pet.topY })); }
    this.bridge.onSit();
  }
  private updatePlayers(dt: number, v: ReturnType<SceneBridge['view']>) {
    const { store } = this.bridge, near = store.near, ids = new Set(near.map((p) => p.id));
    for (const [id, a] of this.players) if (!ids.has(id)) { a.destroy(); this.players.delete(id); this.lastFloor.delete(id); }
    for (const p of near) { const a = this.players.get(p.id); if (!a) this.players.set(p.id, new PlayerActor(this, p)); else if (a.data !== p) a.sync(p); }
    if (store.me !== this.meId) { this.meId = store.me; this.route = []; this.arrival = this.ride = this.seat = null; this.sent.moving = false; }
    const me = this.avatar;
    if (me && me.data.seat !== this.seat && performance.now() - this.seatAt > 900) {
      this.seat = me.data.seat;
      if (this.seat === null) { me.x = me.data.x; me.y = me.data.y; me.seated = false; }
    }
    for (const a of this.players.values()) { if (a === me) this.control(a, dt, v); else this.friend(a, dt); a.render(dt, this.bridge.voice(a.data.id), a === me); this.react(a); }
    if (!me) this.setTarget(null);
  }

  /** Un amigo que cambia de mapa por la calle también va en remis. */
  private friend(a: PlayerActor, dt: number) {
    const { id, x } = a.data, f = floorAt(x).id, old = this.lastFloor.get(id); this.lastFloor.set(id, f);
    if (this.city && this.shown === 3 && old && old !== f) { if (old === 3 && Math.abs(a.x - CITY_GATE.x - 1.5) < 3) this.city.ride(id, 'leave'); else if (f === 3 && Math.abs(x - CITY_GATE.x - 1.5) < 3) this.city.ride(id, 'come'); }
    const car = f === 3 ? this.city?.riding(id) : null; a.hidden = !!car;
    if (car) { a.x = car.x; a.y = car.y; a.moving = a.seated = false; } else a.glide(dt);
  }
  /** Mientras dura una reacción, suelta dibujitos que suben. */
  private react(a: PlayerActor) {
    const { emote, id } = a.data, key = `label-r-${emote}`, now = performance.now();
    if (!emote || !this.textures.exists(key)) { this.puffs.delete(id); return; }
    if (now < (this.puffs.get(id) ?? 0)) return;
    this.puffs.set(id, emote === 'five' ? Infinity : now + 420);
    const px = 1 / this.cameras.main.zoom, i = this.add.image(a.sx + (emote === 'five' ? 0 : Phaser.Math.Between(-7, 7)), a.topY, key).setDepth(9700).setScale(px);
    this.tweens.add({ targets: i, y: a.topY - 46 * px, alpha: { from: 1, to: 0 }, ease: 'Quad.easeOut', duration: 1100, onComplete: () => i.destroy() });
  }
  /** El lugar del pedido que llevás, si lo tenés al alcance de un mapa. */
  private get drop() { const o = this.bridge.store.order; return o ? DROPS[o.to] : null; }
  private pointTo(now: number) {
    const to = this.drop, me = this.avatar, f = me ? floorAt(me.x) : null;
    // Si es adentro de un local, primero señala su puerta; en otro local, la salida.
    const d = !to || !f ? null : floorAt(to.x) === f ? to : f.id === 3 ? to.door : venueAt(me!.x)?.inside, on = !!d && this.shown === f!.id && !this.ride;
    this.guide.setVisible(on); if (!on || !d || !me) return;
    const at = iso(d.x + 0.5, d.y + 0.5), hop = Math.floor(now / 250) % 2 * 2, w = this.cameras.main.worldView, up = at.y - 62;
    if (at.x > w.x + 20 && at.x < w.right - 20 && up > w.y + 20 && at.y < w.bottom - 60) { this.guide.setPosition(Math.round(at.x), Math.round(up - hop)).setRotation(0); return; }
    const mid = me.sy - 14, a = Math.atan2(at.y - mid, at.x - me.sx), r = 34 + hop; this.guide.setPosition(Math.round(me.sx + Math.cos(a) * r), Math.round(mid + Math.sin(a) * r)).setRotation(a - Math.PI / 2);
  }
  /** Las monedas que ganaste suben desde tu muñeco. */
  gain(n: number) {
    const me = this.avatar; if (!me) return; const key = `label-gain-${this.signCount++}`, px = 1 / this.cameras.main.zoom; this.textures.addCanvas(key, tagCanvas(`npc|+${n}`));
    const i = this.add.image(me.sx, me.topY, key).setOrigin(0.5, 1).setDepth(9800).setScale(px * 1.5);
    this.tweens.add({ targets: i, y: me.topY - 50 * px, alpha: { from: 1, to: 0 }, ease: 'Quad.easeOut', duration: 1900, onComplete: () => { i.destroy(); this.textures.remove(key); } });
  }
  private puffs = new Map<string, number>();

  private control(me: PlayerActor, dt: number, v: ReturnType<SceneBridge['view']>) {
    if (this.ride) { this.rideLift(me, v); return; }
    me.hidden = false;
    const k = this.keys, typing = this.typing();
    let dx = 0, dy = 0;
    if (!typing && !this.decor.held) {
      // Las teclas van según la pantalla; en el plano eso es en diagonal.
      const h = +(k.D.isDown || k.RIGHT.isDown) - +(k.A.isDown || k.LEFT.isDown), v2 = +(k.S.isDown || k.DOWN.isDown) - +(k.W.isDown || k.UP.isDown);
      dx = h + v2; dy = v2 - h;
    }
    // Mientras el cuerpo toca un mueble las teclas no pueden moverlo: primero termina de salir.
    if ((dx || dy) && !this.free(me.x, me.y)) { if (!this.route.length) this.stand(dx, dy); dx = dy = 0; }
    if (this.seat !== null) { me.sit(this.seat); this.findTarget(me); return; }
    if (!this.route.length) this.hurry = false;
    const run = me.data.job !== 'order' && me.data.job !== 'serve' && (this.hurry || (!typing && k.SHIFT.isDown)), step = (me.x > CITY - 50 && !indoors(floorAt(me.x).id) ? 6.8 : 5.2) * (run ? 1.6 : 1) * dt; // En la ciudad las distancias son largas.
    if (dx || dy) { this.route = []; this.arrival = null; this.picked = this.stroked = null; }
    else if (this.route.length) {
      const n = this.route[0], gx = n.x + 0.5 - me.x, gy = n.y + 0.8 - me.y, d = Math.hypot(gx, gy);
      if (d <= step) {
        me.x = n.x + 0.5; me.y = n.y + 0.8; this.route.shift();
        const t = this.arrival;
        if (!this.route.length && t) { this.arrival = null; this.use(t); if (this.seat !== null) return; }
      } else { dx = gx / d; dy = gy / d; }
    }
    const len = Math.hypot(dx, dy);
    me.moving = len > 0 || this.route.length > 0; me.running = run && me.moving;
    if (len) {
      dx /= len; dy /= len;
      const facing: Facing = Math.abs(dx) - Math.abs(dy) > 0.01 ? (dx > 0 ? 'right' : 'left') : Math.abs(dy) - Math.abs(dx) > 0.01 ? (dy > 0 ? 'down' : 'up') : dx > 0 ? (dy > 0 ? 'down' : 'right') : dy > 0 ? 'down' : 'up';
      me.facing = facing;
      if (this.route.length) { me.x += dx * step; me.y += dy * step; }
      else { if (this.free(me.x + dx * step, me.y)) me.x += dx * step; if (this.free(me.x, me.y + dy * step)) me.y += dy * step; }
    }
    const portal = portalFrom(Math.floor(me.x), Math.floor(me.y));
    if (!portal) this.justRode = false;
    // En la ciudad se sube solo quien va para la oficina, no quien pasa caminando por la parada
    const away = !!portal && !!this.route[0] && floorAt(this.route[0].x) !== floorAt(me.x), home = !!portal?.street && !portal.bus && !portal.home && me.x > CITY - 50, board = !!portal && (portal.home ? away || (portal.home === 'door' && indoors(floorAt(me.x).id) && !this.route.length && !this.justRode) : home ? away : portal.bus ? TRIPS && away : away || !this.justRode);
    if (board) {
      this.ride = { at: performance.now(), to: portal!, moved: false, home: home ? 1 : 0 }; me.moving = false;
      if (home) { this.rideCar(me); this.bridge.store.act({ type: 'player.move', x: portal!.x + 0.5, y: portal!.y + 0.8, facing: 'left', moving: false }); this.sent = { at: performance.now(), moving: false, run: false }; return; }
      if (portal!.street) this.cameras.main.fadeOut(STREET_MS * 0.45, 26, 20, 35); else { me.x = LIFT.x + floorAt(me.x).x + 0.5; me.y = LIFT.y + 1.3; me.facing = 'right'; }
    }
    if (!me.moving && (me.data.emote === 'five' || me.data.job === 'fish' || me.data.job === 'bite')) me.facing = me.data.facing;
    const now = performance.now();
    if (board || me.moving !== this.sent.moving || me.running !== this.sent.run || (me.moving && now - this.sent.at > 90)) {
      this.sent = { at: now, moving: me.moving, run: me.running };
      this.bridge.store.act({ type: 'player.move', x: me.x, y: me.y, facing: me.facing, moving: me.moving, run: me.running });
    }
    this.findTarget(me);
    const f = floorAt(me.x).id;
    if (me.moving && !v.map) this.browsing = false;
    if (f !== v.floor && !this.browsing) this.bridge.onFloor(f);
  }
  /** Te subís al remis; la cámara lo sigue hasta que sale del mapa. */
  private rideCar(me: PlayerActor) { this.city!.ride(me.data.id, 'leave'); this.browsing = false; me.hidden = true; this.bridge.onLift(); }
  private rideLift(me: PlayerActor, v: ReturnType<SceneBridge['view']>) {
    const r = this.ride!, car = this.city?.riding(this.meId);
    if (car) { me.x = car.x; me.y = car.y; me.moving = false; me.hidden = true; this.setTarget(null); }
    // La vuelta: recién cuando el auto salió se oscurece y carga la oficina
    if (r.home === 1) {
      const late = performance.now() - r.at > 9500;
      if (car && car.left > 3 && !late) return;
      r.home = 2; r.at = performance.now(); this.cameras.main.fadeOut(STREET_MS * 0.45, 26, 20, 35);
    }
    const f = this.rideProgress!;
    const { street } = r.to, floor = floorAt(r.to.x);
    me.moving = false; if (!street) me.facing = 'right'; this.setTarget(null);
    if (f >= 0.5 && !r.moved) {
      r.moved = true;
      if (street) { me.x = r.to.x + 0.5; me.y = r.to.y + 0.8; me.facing = r.to.home ? (r.to.home === 'door' && indoors(floor.id) ? 'up' : 'down') : r.to.bus ? 'down' : floor.id === 3 ? 'up' : 'left'; me.hidden = false; } else { me.x = floor.x + LIFT.x + 0.5; me.y = LIFT.y + 1.3; }
      this.bridge.store.act({ type: 'player.move', x: me.x, y: me.y, facing: me.facing, moving: false });
      this.browsing = false;
      if (floor.id !== v.floor) this.bridge.onFloor(floor.id);
      if (street) { this.enter(floor.id); if (floor.id === 3 && !r.to.bus && !r.to.home) { this.city!.ride(me.data.id, 'come'); const c = this.city!.riding(me.data.id)!; me.hidden = true; me.x = c.x; me.y = c.y; } const at = iso(me.x, me.y - 0.3); this.center = { ...at }; this.cameras.main.fadeIn(STREET_MS * 0.45, 26, 20, 35); }
      this.bridge.onLift(!!r.to.home);
    }
    // La ida: no terminás de llegar hasta que el remis estaciona
    if (f >= 1 && !(floor.id === 3 && street && !r.to.bus && !r.to.home && this.city?.riding(this.meId) && performance.now() - r.at < 11000)) {
      if (street) { me.x = r.to.x + 0.5; me.y = r.to.y + 0.8; me.hidden = false; }
      this.ride = null; this.justRode = true;
      if (street) {
        // Si cruzó por la baldosa de al lado de la que decía el camino, sigue desde la primera de este lado.
        const i = this.route.findIndex((t) => t.x === r.to.x && t.y === r.to.y), first = this.route.findIndex((t) => floorAt(t.x) === floor); if (i >= 0) this.route.splice(0, i + 1); else if (this.route.length) this.route.splice(0, first < 0 ? Infinity : first);
        if (!this.route.length && this.arrival) { const t = this.arrival; this.arrival = null; this.use(t); }
      } else while (this.route.length && this.route[0].x - floorAt(this.route[0].x).x <= LIFT.x) this.route.shift();
    }
  }
  /** Estás mirando otra parte del mapa, lejos de tu muñeco. */
  private browsing = false;
  emote(emote: Emote) {
    const me = this.avatar; if (!me || (isDance(emote) && this.seat !== null)) return;
    if (this.free(me.x, me.y)) this.route = [];
    this.bridge.store.act({ type: 'player.emote', emote: (isDance(emote) || emote === 'laptop') && me.data.emote === emote ? null : emote });
  }

  /** La persona que tocaste. Acercarse a alguien no ofrece nada solo: interrumpía lo que estabas haciendo. */
  private picked: string | null = null;
  /** El animal que tocaste. */
  private stroked: string | null = null;
  unpick() { this.picked = this.stroked = null; }
  private pickedTarget(me: PlayerActor): boolean {
    const a = this.picked === null ? undefined : this.players.get(this.picked), { job, duo } = me.data;
    if (!a || duo === this.picked || job === 'fish' || job === 'bite' || Math.hypot(a.x - me.x, a.y - me.y) > 25) { this.picked = null; return false; }
    const { id, name } = a.data, dance = inDisco(me) && inDisco(a.data);
    this.setTarget(dance ? { type: 'player', id, dance, label: `Invitar a bailar a ${name}` } : { type: 'player', id, label: `Chocar los cinco con ${name}` }, { x: a.sx, y: a.topY });
    return true;
  }
  private findTarget(me: PlayerActor) {
    if (this.decor.building) { this.picked = null; return this.setTarget(null); }
    if (this.pickedTarget(me)) return;
    const pet = this.stroked && this.pets.find((p) => p.id === this.stroked); if (pet && pet.floor === floorAt(me.x).id) return this.setTarget({ type: 'pet', id: pet.id, label: `Acariciar a ${pet.name}` }, { x: pet.sx, y: pet.topY });
    const { store } = this.bridge;
    if (this.seat !== null) {
      const desk = this.seatOf(this.seat)?.desk, free = desk && !store.state?.desks.some((d) => d.desk === desk);
      // En la barra de la disco se pide sin levantarse; para irse, alcanza con caminar.
      if (this.seatOf(this.seat)?.on === 'banquetaPista') { const index = THINGS.findIndex((t) => t.stall === 'disco'); return this.setTarget({ type: 'thing', index, label: THINGS[index].label }); }
      return this.setTarget(desk ? { type: 'work', label: 'Trabajar', ...(free && { desk }) } : { type: 'stand', label: 'Levantarte' });
    }
    const { job } = me.data;
    if (job === 'fish' || job === 'bite') return this.setTarget({ type: 'pull', now: job === 'bite', label: job === 'bite' ? '¡Tirar de la caña!' : 'Esperando que pique' }, { x: me.sx, y: me.topY });
    let best: Target | null = null, near = 1.9, at = { x: 0, y: 0 };
    const taken = new Set([...GUESTS, ...store.near.map((p) => p.seat)]);
    for (const { npc, actor } of this.folk) {
      if (!npc.does && !npc.says) continue; // A los que solo se saluda, con un clic.
      const d = Math.hypot(actor.x - me.x, actor.y - me.y) - 0.15;
      if (d < near) { near = d; best = { type: 'npc', id: npc.id, label: npcLabel(npc) }; at = { x: actor.sx, y: actor.topY }; }
    }
    // A los que van detrás de alguien, solo tocándolos: si no, se ofrecerían todo el camino.
    for (const pet of this.pets) { if (this.leaderOf(pet.id)) continue; const d = Math.hypot(pet.x - me.x, pet.y - me.y) - 0.3; if (d < Math.min(near, 1.4)) { near = d; best = { type: 'pet', id: pet.id, label: `Acariciar a ${pet.name}` }; at = { x: pet.sx, y: pet.topY }; } }
    const ball = this.city?.ballAt;
    if (ball && Math.hypot(ball.x - me.x, ball.y - me.y) < Math.min(near, 1.6)) { near = 0.3; best = { type: 'ball', label: 'Patear' }; const p = iso(ball.x, ball.y, 14); at = p; }
    this.thingsAt(me.x).forEach(({ t, index, own }) => {
      if (t.kind === 'trip' && !TRIPS) return;
      const d = Math.hypot(t.x + 0.5 - me.x, t.y + 0.8 - me.y) + 0.2, label = d < near && t.home ? this.homeLabel(t) : t.label;
      if (d < near && label) { near = d; best = { type: 'thing', index, own, label }; at = iso(t.x + 0.5, t.y + 0.5, 34); }
    });
    this.seatsAt(me.x).forEach(([index, { tile: t, bed: b, spot }]) => {
      // De una cama cuenta el borde más cercano; y de dos lados libres, el que se tiene al lado.
      const d = b ? Math.hypot(Math.max(b.x - me.x, 0, me.x - b.x - b.w), Math.max(b.y - me.y + 0.3, 0, me.y - 0.3 - b.y - b.h)) + 0.8 + Math.hypot(t.x + 0.5 - me.x, t.y + 0.8 - me.y) * 0.02 + spot![0] * 0.001 : Math.hypot(t.x + 0.5 - me.x, t.y + 0.8 - me.y) + 0.3;
      if (d < near && !taken.has(index)) { near = d; best = this.seatTarget(index); at = iso(t.x + 0.5, t.y + 0.5, 26); }
    });
    const d = this.drop; if (d && Math.hypot(d.x + 0.5 - me.x, d.y + 0.8 - me.y) < (d.table ? 2.2 : 2.6)) { best = { type: 'drop', label: d.table ? `Servir ${d.name}` : 'Entregar el pedido' }; at = iso(d.x + 0.5, d.y + 0.5, 34); }
    this.setTarget(best, best && at);
  }
  /** at = el punto del mapa donde va el botón; null = abajo, en el medio. */
  private setTarget(t: Target | null, at: { x: number; y: number } | null = null) {
    this.aimAt = at;
    const same = JSON.stringify(t) === JSON.stringify(this.aim);
    this.aim = t;
    if (!same) this.bridge.onTarget(t);
  }
  private aimAt: { x: number; y: number } | null = null;
  /** De un punto del mundo a píxeles de la pantalla. */
  private toScreen({ x, y }: { x: number; y: number }) { const { zoom, worldView: w } = this.cameras.main; return { x: (x - w.x) * zoom, y: (y - w.y) * zoom }; }
  /** Dónde va el botón de lo que tenés al alcance. */
  promptAt() { return this.aimAt && this.toScreen(this.aimAt); }
  /** Dónde van los botones del mueble elegido. */
  heldAt() { const t = this.decor.top; return t && this.toScreen(t); }
  /** Dónde va el cartel de un lugar de la ciudad. */
  signAt({ x, y }: Tile) { return this.toScreen(iso(CITY + x, y, 40)); }
  /** Vuelve a dibujar los carteles, porque cambió el tamaño de la letra. */
  relabel() { this.claims = null; this.deeds = null; }
  /** Carteles de las casas: de quién es cada una, o cuánto cuesta. */
  private deeds: HomeClaim[] | null = null;
  private plates: Phaser.GameObjects.Image[] = [];
  private nameHomes(all: HomeClaim[]) {
    this.deeds = all;
    for (const i of this.plates) { const k = i.texture.key; i.destroy(); this.textures.remove(k); }
    this.plates = HOME_LIST.map((h) => {
      const own = all.filter((x) => x.home === h.id), c = own[0], names = own.map((x) => x.name), key = `label-${h.id}-${this.signCount++}`, p = iso(h.door.x + 0.5, h.door.y, 40);
      this.textures.addCanvas(key, own.length > 1 ? deskCanvas(h.name, names.length > 3 ? `${names.slice(0, 2).join(', ')} y ${names.length - 2} más` : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`) : c ? deskCanvas(`Casa de ${c.name}`, c.locked ? 'Con llave' : 'Abierta') : deskCanvas('En venta', `${h.price} monedas`));
      return this.add.image(Math.round(p.x), Math.round(p.y), key).setOrigin(0.5, 1).setDepth(8450);
    });
  }
  /** Carteles de los puestos elegidos. */
  private label(claims: DeskClaim[]) {
    this.claims = claims;
    for (const i of this.signs) { const k = i.texture.key; i.destroy(); this.textures.remove(k); }
    this.signs = claims.map((c) => {
      const d = DESKS.find((k) => k.id === c.desk)!, key = `label-${c.desk}-${this.signCount++}`, p = iso(d.x + 1.5, d.y + 0.5, d.facing === 'up' ? 34 : -20);
      this.textures.addCanvas(key, deskCanvas(c.title, c.name));
      return this.add.image(Math.round(p.x), Math.round(p.y), key).setOrigin(0.5, 1).setDepth(8450);
    });
  }
  private signCount = 0;
  private typing() { return document.activeElement instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); }

  override update(now: number, ms: number) {
    const dt = Math.min(ms / 1000, 0.1), { store } = this.bridge, v = this.bridge.view(), s = store.state;
    if ((s?.desks ?? null) !== this.claims && JSON.stringify(s?.desks ?? []) !== JSON.stringify(this.claims ?? [])) this.label(s?.desks ?? []);
    if (this.city && s && s.homes !== this.deeds && JSON.stringify(s.homes) !== JSON.stringify(this.deeds)) this.nameHomes(s.homes);
    const busy = new Set(store.players.map((p) => p.seat !== null && SEATS[p.seat]?.desk));
    DESKS.forEach((d, i) => this.show(this.desks.get(d.id)!, busy.has(d.id) ? 1 + ((Math.floor(now / 500) + i) % 3) : 0));
    this.decor.update(performance.now(), store.homes);
    for (const a of this.animated) this.show(a, Math.floor((now / 1000) * a.fps) % a.n);
    this.updateLifts(dt);
    const clock = new Date(), minutes = v.light === 'day' ? 720 : v.light === 'night' ? 1380 : clock.getHours() * 60 + clock.getMinutes();
    for (const [id, { map, tex, ground }] of this.shades) if (map.update(venueIn(id)?.dark ? 1380 : minutes)) {
      tex.context.drawImage(map.canvas, 0, 0); tex.refresh(); ground.context.clearRect(0, 0, map.canvas.width, map.canvas.height); ground.context.drawImage(map.ground2, 0, 0); ground.refresh();
      // Al volver a subir un dibujo, Phaser le saca el suavizado.
      for (const t of [tex, ground]) t.setFilter(Phaser.Textures.FilterMode.LINEAR);
      if (enclosed(id)) continue;
      // Más allá del terreno dibujado sigue el pasto, o el vacío de la ciudad, con la misma luz.
      const o = map.outdoor, tint = (c: number) => [16, 8, 0].reduce((n, b) => n * 256 + Math.round((((c >> b) & 255) * ((o >> b) & 255)) / 255), 0);
      this.grass = tint(0x6fae55); this.empty = tint(VOID); this.backdrop();
    }
    const music = !!s?.lounge.video;
    this.party(now, music, v.fx); this.glows(now, dt, v.fx);
    this.updatePlayers(dt, v);
    for (const pet of this.pets) { const who = this.leaderOf(pet.id); if (who || pet.busy || pet.floor === this.shown) pet.update(dt, who); }
    this.city?.update(dt, this.shown === 3, store.players.filter((p) => floorAt(p.x).id === 3)); if (this.shown === 4) this.town?.update(dt, store.players); this.venues.serve(store.profile?.done.serve ?? 0, store.order?.to ?? null); this.venues.update(dt, this.shown, music);
    const me = this.avatar;
    if (me) { const f = floorAt(me.x).id, r = roomAt(me.x, me.y)?.id ?? null, mine = homeAt(me.x), claim = mine && this.claimOf(mine.id), name = claim ? `Casa de ${claim.name}` : placeName(me.x, me.y), key = `${f}-${r}-${name}`; if (key !== this.place_) { this.place_ = key; this.bridge.onPlace(f, r, name); } } else this.place_ = '';
    if (this.city) this.townView(dt);

    const m = this.mark;
    if (m && performance.now() > m.until) this.mark = null;
    this.arrow.setVisible(!!this.mark);
    if (m) this.arrow.setPosition(Math.round(m.x), Math.round(m.y - (Math.floor(now / 250) % 2) * 2));
    this.moveCamera(dt, now, v); this.land(); this.pointTo(now); this.cutLights();
    for (const i of this.signs) i.setScale(1 / this.cameras.main.zoom);
    for (const i of this.plates) i.setVisible(!this.mapped && this.cameras.main.zoom >= 1).setScale(1 / this.cameras.main.zoom);
    this.placeScreen(v);
  }

  /** Luces de los edificios, los que tapan a tu muñeco y los nombres de las zonas. */
  private townView(dt: number) {
    const night = this.shades.get(3)!.map.night, me = this.avatar, far = this.cameras.main.zoom < 0.9, k = 1 - Math.exp(-dt * 10);
    for (const t of this.tall) {
      const over = me && me.sx > t.x + 6 && me.sx < t.x + t.w - 6 && me.sy > t.y + 12 && me.sy < t.y + t.h + 20 && t.imgs.find((i) => me.sx >= i.x && me.sx < i.x + i.displayWidth)!, hides = !!over && over.depth > depthAt(me!.x, me!.y);
      const to = hides ? 0.35 : 1, a = Math.abs(t.alpha - to) < 0.01 ? to : t.alpha + (to - t.alpha) * k;
      if (a !== t.alpha) { t.alpha = a; for (const i of t.imgs) i.setAlpha(a); }
      t.lit?.setAlpha(night * a);
    }
    for (const n of this.neons) n.setVisible(!far);
    for (const z of this.zones) z.setVisible(far && !this.mapped).setScale(1 / K / this.cameras.main.zoom);
  }
  /** Las ventanas encendidas van sobre la noche, y por eso también sobre la gente: a quien pasa por delante se le recorta la luz con su silueta. */
  private cutLights() {
    const night = this.shades.get(this.shown)?.map.night ?? 0, view = this.cameras.main.worldView, on = night > 0.03 && (this.shown === 3 || this.shown === 4) && this.cameras.main.zoom >= 1;
    const all = on ? [...(this.shown === 3 ? this.city! : this.town!).moving, ...[...this.players.values()].flatMap((a) => a.parts), ...this.pets.filter((p) => p.floor === this.shown).map((p) => p.img)].filter((i) => i.visible).map((i) => ({ i, b: i.getBounds() })) : [];
    for (const t of this.tall) {
      if (!t.lit) continue;
      const seen = on && t.x < view.right && t.x + t.w > view.x && t.y < view.bottom && t.y + t.h > view.y;
      const over = seen ? all.filter(({ i, b }) => b.right > t.x && b.x < t.x + t.w && b.bottom > t.y && b.y < t.y + t.h && b.right > view.x && b.x < view.right && b.bottom > view.y && b.y < view.bottom && i.depth > (t.imgs.find((s) => b.centerX < s.x + s.displayWidth) ?? t.imgs[t.imgs.length - 1]).depth) : [];
      t.lit.setVisible(!over.length); if (!over.length) { t.cut?.setVisible(false); continue; }
      t.cut ??= this.add.renderTexture(t.x, t.y, t.w * K, t.h * K).setOrigin(0).setScale(1 / K).setDepth(8001);
      t.cut.setVisible(true).setAlpha(t.lit.alpha);
      // Si nadie se movió, sirve el recorte que ya está hecho.
      const same = over.map(({ i }) => `${i.texture.key}/${i.frame.name}/${Math.round(i.x * 2)}/${Math.round(i.y * 2)}/${i.flipX}`).join(); if (same === t.cutOf) continue; t.cutOf = same;
      const s = (this.stamp ??= this.make.image({ key: t.key }, false)); t.cut.clear();
      t.cut.draw(s.setTexture(t.key).setOrigin(0).setScale(K).setFlip(false, false).setRotation(0), 0, 0);
      for (const { i } of over) t.cut.erase(s.setTexture(i.texture.key, i.frame.name).setOrigin(i.originX, i.originY).setScale(i.scaleX * K, i.scaleY * K).setFlip(i.flipX, i.flipY).setRotation(i.rotation), (i.x - t.x) * K, (i.y - t.y) * K);
    }
  }
  private stamp: Phaser.GameObjects.Image | null = null;
  /** Lo mismo con lo que está fijo, como macetas y faroles: alcanza con hacerlo una vez, al armar el mapa. */
  private cutProps(props: Prop[], from = 0) {
    for (const t of this.tall.slice(from)) {
      const g = t.litCanvas?.getContext('2d'); if (!g) continue;
      for (const p of props) {
        const s = this.sprites.get(`p-${p.kind}-0`) ?? this.sprites.get(`p-${p.kind}+-0`), o = iso(p.x, p.y); if (!s || s.H > 90 || p.x + p.w + p.y + p.h <= t.front) continue;
        const x = Math.round(o.x) - s.ox - t.x, y = Math.round(o.y) - s.oy - t.y; if (x >= t.w || y >= t.h || x + s.W <= 0 || y + s.H <= 0) continue;
        const c = s.cut ?? { x: 0, y: 0, k: s.k ?? 1, sheet: ATLAS }; g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'destination-out'; g.drawImage(s.canvas ?? (this.textures.get(c.sheet).getSourceImage() as HTMLImageElement), c.x, c.y, s.W * c.k, s.H * c.k, x, y, s.W, s.H); g.globalCompositeOperation = 'source-over';
      }
    }
  }
  show(s: Strips, frame: number) { const key = `${s.key}-${frame}`; if (!s.imgs[0].frame.name.startsWith(`${key}|`)) for (const i of s.imgs) i.setTexture(this.sprites.get(key)!.cut?.sheet ?? key, `${key}|${i.name}`); }

  private moveCamera(dt: number, now: number, v: ReturnType<SceneBridge['view']>) {
    const cam = this.cameras.main, me = this.avatar;
    if (v.map && v.floor !== 3) this.bridge.onFloor(3);
    if (v.map !== this.mapped) this.toggleMap(v.map);
    this.enter(this.bridge.view().floor);
    if (!v.started) {
      // Pantalla de título: paseo lento alrededor del edificio.
      this.overview();
      this.target = { x: middleOf(this.shown).x + shift(this.shown) + Math.cos(now / 9000) * 60, y: middleOf(this.shown).y + Math.sin(now / 7000) * 30 };
      this.center = { ...this.target };
    } else if (this.mapped) { if (this.whole) this.fitCity(); } else if (!this.wasStarted || this.whole) this.overview();
    this.wasStarted = v.started;
    if (me && !this.hadAvatar) { if (this.mapped) this.before = 2; else { this.zoom = Math.max(this.zoom, 2); this.browsing = false; } }
    if (this.mapped) this.browsing = true;
    if (!this.browsing) this.whole = false;
    this.hadAvatar = !!me;
    if (me && v.started && !this.browsing) { const p = iso(me.x, me.y - 0.3); this.target = { x: p.x + (v.inset - v.insetLeft) / 2 / this.zoom, y: p.y - 12 - v.insetTop / 2 / this.zoom }; }
    // Se puede mover libremente, pero sin perder de vista el edificio.
    const { view: VIEW } = siteOf(this.shown), side = v.inset / 2 / this.zoom, left = VIEW.x + shift(this.shown);
    this.target.x = Phaser.Math.Clamp(this.target.x, left, left + VIEW.w + side); this.target.y = Phaser.Math.Clamp(this.target.y, VIEW.y - v.insetTop / 2 / this.zoom, VIEW.y + VIEW.h);
    if (this.jump) { this.center = { ...this.target }; cam.setZoom(this.zoom); this.jump = false; }
    const e = 1 - Math.exp(-dt * 9);
    this.center = { x: this.center.x + (this.target.x - this.center.x) * e, y: this.center.y + (this.target.y - this.center.y) * e };
    const z = Math.abs(cam.zoom - this.zoom) < 0.01 ? this.zoom : cam.zoom + (this.zoom - cam.zoom) * (1 - Math.exp(-dt * 14));
    cam.setZoom(z);
    cam.centerOn(Math.round(this.center.x * this.zoom) / this.zoom, Math.round(this.center.y * this.zoom) / this.zoom);
    // En un tamaño que no es entero, el dibujo necesita suavizado para que no se deformen las líneas.
    // Muñecos y muebles tienen el triple de detalle: solo calzan justo en múltiplos de tres.
    const smooth = this.zoom % 1 !== 0, fine = this.zoom % DENSITY !== 0;
    if (this.fine !== fine) { this.fine = fine; this.textures.each((t: Phaser.Textures.Texture) => { if (isFine(t.key)) t.setFilter(fine ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST); }, this); }
    if (this.smooth !== smooth) {
      this.smooth = smooth;
      const mode = this.smooth ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST;
      this.textures.each((t: Phaser.Textures.Texture) => { if (!/^label-/.test(t.key) && !isFine(t.key)) t.setFilter(SOFT.test(t.key) ? Phaser.Textures.FilterMode.LINEAR : mode); }, this);
    }
  }
  private terrain!: Terrain; private flats: Phaser.GameObjects.Image[] = []; private built = new Set<FloorId>();
  /** El suelo de cerca, y el edificio de la oficina, que se pinta recién al ir a ese piso. */
  private land() {
    const { zoom, worldView } = this.cameras.main, id = this.shown;
    if (id < 3 && !this.built.has(id)) { this.built.add(id); const f = FLOORS[id - 1], o = iso(f.x, 0), b = paintFloor(f), x = o.x - b.ox, y = o.y - b.oy; this.textures.addCanvas(`piso-${id}`, b.canvas); this.add.image(x, y, `piso-${id}`).setOrigin(0).setScale(1 / K).setDepth(-10); this.fresh(); }
    for (const i of this.flats) i.setVisible(zoom > 1.05); this.terrain.smooth = this.fine ?? true; this.terrain.soft = this.smooth ?? true; this.terrain.update(id, zoom, worldView);
  }
  private hadAvatar = false;
  private fine: boolean | null = null;
}
