import { shrink } from './art/hd/escala';
import Phaser from 'phaser';
import { type FloorId, HOME_LEVELS, HOME_LINKS, type HomeClaim, type HomeId, type HomeLevel, PIECES, RUG_COLORS, type RugColor, type Spot, type Turn, canReach, cantPut, homeAt, itemsOf, layoutOf, levelAt, nearest, roomFor, padOf, structure, sizeOf, walkHomes } from '@la-ofi/core';
import type { OfficeScene, SceneBridge, Strips } from './OfficeScene';
import { paintHome, paintRug } from './art/casas';
import { K } from './art/texturas';
import { type Sprite, atlasSprite, pieceFrames } from './art/furniture';
import { T, depthAt, iso, isHome } from './iso';

/** El mueble que se está acomodando. Sin id, es nuevo: todavía no se compró. why = por qué no puede quedar ahí. */
export interface Held { id?: number; kind: string; at: Spot; why: string | null; free?: boolean }
type Img = Phaser.GameObjects.Image;
interface Bits { imgs: Img[]; anim?: Strips & { n: number } }
interface View { level: HomeLevel; base: Img; style: string; fixed: Bits[]; bits: Map<number, Bits>; halos: { img: Img; power: number }[] }
const GLOW: Record<string, [z: number, size: number, power: number, tone?: number]> = { lamp: [27, 1.3, 0.4], velador: [20, 0.9, 0.35], hogar: [14, 1.6, 0.5], arcade: [22, 1, 0.3, 0xb58aff], jukebox: [24, 1.1, 0.35], luces: [30, 1.1, 0.35], lamparaLava: [20, 1, 0.4, 0xff8fd0], lamparaPapel: [16, 1.3, 0.4], escritorioGamer: [18, 1.2, 0.3, 0xff7fc4], neonCorazon: [25, 1, 0.4, 0xff7fb4] };
/** El dibujo se hace sobre cuadros enteros, pero el mueble mide menos: se cuenta desde la esquina de lo que ocupa, para pegarlo a la pared y ordenar bien qué tapa a qué. */
const fitted = (s: Sprite, kind: string, turn: Turn): Sprite => { const [x, y] = padOf(kind, turn), { w, h } = sizeOf(kind, turn); return { ...s, ox: s.ox + Math.round((x - y) * T), oy: s.oy + Math.round(((x + y) * T) / 2), w: w * T, d: h * T }; };
/** Los muebles se mueven de a medio cuadro. */
const half = (n: number) => Math.round(n * 2) / 2;
const BUILD_GRID = -4, MARK = -3.8, HUNG = -3.1;

/** Las casas por dentro, cada una con los muebles que puso su dueño, y el modo para acomodarlos. */
export class Decor {
  private views = new Map<FloorId, View>();
  private keys = new Map<HomeId, string>();
  private seen: HomeClaim[] | null = null;
  private count = 0;
  building = false;
  held: Held | null = null;
  private ghost: Bits | null = null;
  private grid: Phaser.GameObjects.Graphics | null = null; private mark: Phaser.GameObjects.Graphics | null = null;
  private drag: { dx: number; dy: number; sx: number; sy: number; moved: boolean; from: Spot } | null = null;
  /** Hasta cuándo se espera la respuesta del servidor antes de volver todo a como estaba. */
  private waiting = 0;
  private floor: FloorId | null = null;

  constructor(private s: OfficeScene, private bridge: SceneBridge) {}
  private get claims() { return this.bridge.store.state?.homes ?? []; }
  private items(home: HomeId) { return itemsOf(home, this.claims); }
  layout(home: HomeId) { return layoutOf(home, this.items(home)); }
  /** Cómo está amueblada la casa donde cae ese punto, o null si no es una casa. */
  layoutAt(x: number) { const l = levelAt(x); return l && this.layout(l.home); }

  /* ───────── Dibujar ───────── */
  build(id: FloorId) {
    const level = HOME_LEVELS[id - 5], fixed: Bits[] = [], v: View = { level, base: this.s.add.image(0, 0, 'halo').setOrigin(0).setDepth(-10), style: '?', fixed, bits: new Map(), halos: [] };
    for (const p of structure(level)) fixed.push(this.piece(p.kind, 0, p.x, p.y));
    this.views.set(id, v); this.paint(id, v);
  }
  /** Le pone (o le cambia) los muebles, las paredes y el piso. */
  private paint(id: FloorId, v: View) {
    const { level: l } = v, claim = this.claims.find((c) => c.home === l.home), i = l.level - 1, style = `${claim?.walls?.[i] ?? ''}|${claim?.floors?.[i] ?? ''}`;
    if (style !== v.style) {
      const art = paintHome(l, claim?.walls?.[i] ?? null, claim?.floors?.[i] ?? null), o = iso(l.floor.x, l.floor.y), old = v.base.texture.key, key = `casa-${id}-${this.count++}`;
      this.s.textures.addCanvas(key, art.canvas); v.base.setTexture(key).setScale(1 / K).setPosition(o.x - art.ox, o.y - art.oy); if (old !== 'halo') this.s.textures.remove(old); v.style = style;
    }
    for (const b of v.bits.values()) this.wipe(b); for (const h of v.halos) h.img.destroy(); v.bits.clear(); v.halos = [];
    for (const p of this.layout(l.home).props) {
      if (levelAt(p.x) !== l) continue; const turn = p.item.at!.turn; v.bits.set(p.item.id, this.piece(p.kind, turn, p.x, p.y));
      const g = GLOW[p.kind]; if (g) { const o = iso(p.x + p.w / 2, p.y + p.h / 2, g[0] * shrink(p.kind)); v.halos.push({ power: g[2], img: this.s.add.image(Math.round(o.x), Math.round(o.y), 'halo').setTint(g[3] ?? 0xffc46b).setScale(g[1]).setBlendMode(Phaser.BlendModes.ADD).setDepth(8060).setAlpha(0) }); }
    }
    this.s.fresh();
  }
  private wipe(b: Bits) { for (const i of b.imgs) i.destroy(); }
  /** Dibuja un mueble y devuelve sus pedazos. */
  piece(kind: string, turn: Turn, x: number, y: number): Bits {
    const { s } = this, d = PIECES[kind], o = iso(x, y), imgs: Img[] = [], side = turn % 2 === 1, name = (k: string) => (turn ? `${k}~${turn}` : k);
    // A mitad de cuadro las tiras se cortan en otro lado: ese dibujo se registra aparte.
    const off = ((Math.round(o.x) % T) + T) % T, fit = !!d?.pad, reg = (k: string) => { const all = pieceFrames(k).map((c) => (fit ? fitted(c, kind, turn) : c)), key = `${fit ? 'm' : 'p'}-${k}${off ? `+${off}` : ''}`; all.forEach((c, i) => s.register(`${key}-${i}`, c, off)); return { all, key }; };
    if (d?.on === 'rug') {
      const { w, h } = sizeOf(kind, turn), key = `mueble-${kind}-${turn}`; if (!s.textures.exists(key)) s.textures.addCanvas(key, paintRug(w, h, RUG_COLORS[kind.split('-')[2] as RugColor]));
      return { imgs: [s.add.image(o.x - h * T, o.y, key).setOrigin(0).setScale(1 / K).setDepth(-8 - (w * h) / 100)] };
    }
    const flat = (k: string, depth: number) => { const { all, key } = reg(k); imgs.push(s.piece(`${key}-0`, 'all', o.x - all[0].ox, o.y - all[0].oy).setDepth(depth)); };
    if (d?.on === 'wall') { flat(name(kind), HUNG); return { imgs }; }
    if (kind.startsWith('silla')) {
      const [seat, north, south] = kind === 'silla' ? ['seatWood', 'woodNorth', 'woodSouth'] : ['seat', 'backNorth', 'backSouth'], mid = depthAt(x + 0.5, y + 0.5), back = turn === 1 || turn === 2;
      flat(seat, mid - 2); if (!back) flat(side ? `${north}~3` : north, mid - 1); if (back) flat(side ? `${south}~1` : south, mid + 2); return { imgs };
    }
    // Los asientos largos van en capas: la persona queda entre el almohadón y lo de adelante.
    const back = !!d?.sit && (turn === 1 || turn === 2), layer = (k: string) => { const { all, key } = reg(side ? `${k}~${turn}` : k); return s.place(`${key}-0`, all[0], x, y).imgs; };
    if (d?.sit) {
      const base = layer(back ? `${kind}Up` : kind); for (const i of base) i.setDepth(i.depth - 10); imgs.push(...base);
      if (d.w > 1 || atlasSprite(`${kind}Front-0`)) {
        const { w, h } = sizeOf(kind, turn), end = (side ? depthAt(x + 0.5, y + h - 0.5) : depthAt(x + w - 0.5, y + 0.5)) + 0.5, edge = side ? iso(x, y + h - 2).x : iso(x + w - 2, y).x;
        for (const i of layer(back ? `${kind}UpBack` : `${kind}Front`)) { if (side ? i.x + i.displayWidth <= edge + 1 : i.x >= edge) i.setDepth(Math.max(i.depth, end)); imgs.push(i); }
      }
      return { imgs };
    }
    const { all, key } = reg(name(kind)), strips = s.place(`${key}-0`, all[0], x, y); return { imgs: strips.imgs, ...(all.length > 1 && { anim: { ...strips, key, n: all.length } }) };
  }
  /** Muebles con lo que hace falta para calcular la luz. */
  solids(id: FloorId) { const l = HOME_LEVELS[id - 5]; return [...structure(l), ...this.layout(l.home).props.filter((p) => levelAt(p.x) === l && p.solid).map((p) => ({ ...p, turn: p.item.at!.turn }))]; }
  get halos() { return [...this.views].flatMap(([floor, v]) => v.halos.map((h) => ({ ...h, floor }))); }

  update(now: number, homes: HomeClaim[]) {
    if (homes !== this.seen) {
      this.seen = homes; const changed = new Set<HomeId>();
      for (const { home } of HOME_LEVELS) { const c = homes.find((x) => x.home === home), key = JSON.stringify([c?.items, c?.walls, c?.floors]); if ((this.keys.get(home) ?? '[null,null,null]') !== key) changed.add(home); this.keys.set(home, key); }
      if (changed.size) {
        walkHomes(this.s.walk, homes);
        for (const [id, v] of this.views) if (changed.has(v.level.home)) { this.paint(id, v); this.s.relight(id, this.solids(id)); }
        this.s.displaced();
        if (this.held) this.refresh();
      }
    }
    for (const [id, v] of this.views) if (id === this.floor) for (const b of [...v.fixed, ...v.bits.values()]) if (b.anim) this.s.show(b.anim, Math.floor((now / 1000) * 3) % b.anim.n);
    if (this.waiting && now > this.waiting) { this.waiting = 0; this.back(); }
    if (this.building && !this.mine) this.stop();
  }
  /** Avisa qué planta se está viendo. */
  look(id: FloorId) { this.floor = id; if (this.building) { this.drop(); this.lines(); if (isHome(id)) this.s.overview(); } }

  /* ───────── Construir ───────── */
  /** Tu casa, si estás adentro. */
  get mine(): HomeId | null { const at = this.s.standing, h = at && homeAt(at.x), c = h && this.claims.find((x) => x.home === h.id); return c && c.owner === this.bridge.store.owner ? c.home : null; }
  private get level() { return this.floor && isHome(this.floor) ? HOME_LEVELS[this.floor - 5] : null; }
  start() { if (this.building || !this.mine) return; this.building = true; this.s.stopWalking(); this.lines(); this.bridge.onBuild(true); this.s.overview(); }
  stop() { if (!this.building) return; this.drop(); this.building = false; this.lines(); this.s.follow(); this.bridge.onBuild(false); }
  /** La cuadrícula del piso: los cuadros y, más suaves, los medios. */
  private lines() {
    this.grid?.destroy(); this.grid = null; const l = this.level; if (!this.building || !l) return;
    const g = (this.grid = this.s.add.graphics().setDepth(BUILD_GRID)), { x, y, w, h } = l.floor; const tone = (i: number) => g.lineStyle(1, 0xffffff, i % 1 ? 0.11 : 0.3);
    for (let i = 0; i <= w; i += 0.5) { tone(i); const a = iso(x + i, y), b = iso(x + i, y + h); g.lineBetween(a.x, a.y, b.x, b.y); } for (let i = 0; i <= h; i += 0.5) { tone(i); const a = iso(x, y + i), b = iso(x + w, y + i); g.lineBetween(a.x, a.y, b.x, b.y); }
  }
  private set(h: Held | null) { this.held = h; this.redraw(); this.bridge.onHeld(h); }
  private why(h: Held) { const l = this.level; return l ? cantPut(l.home, this.items(l.home), h.kind, h.at, h.id) : 'Ahí no se puede'; }
  private place(h: Held, at: Spot) { this.set({ ...h, at, why: this.why({ ...h, at }) }); }
  private redraw() {
    if (this.ghost) this.wipe(this.ghost); this.ghost = null; this.mark?.destroy(); this.mark = null; const h = this.held, l = this.level, v = this.floor && this.views.get(this.floor);
    if (v) for (const [id, b] of v.bits) { const on = id !== h?.id; for (const i of b.imgs) i.setVisible(on); }
    if (!h || !l) return;
    const { x, y } = { x: l.floor.x + h.at.x, y: l.floor.y + h.at.y }, { w, h: d } = sizeOf(h.kind, h.at.turn), color = h.why ? 0xff5a52 : h.id === undefined ? 0x74e06a : 0xf8c63f;
    this.ghost = this.piece(h.kind, h.at.turn, x, y); for (const i of this.ghost.imgs) { if (h.why) i.setTint(0xff9a94); if (h.id === undefined) i.setAlpha(0.88); }
    const pts = PIECES[h.kind].on !== 'wall' ? [iso(x, y), iso(x + w, y), iso(x + w, y + d), iso(x, y + d)] : h.at.turn ? [iso(x, y, 12), iso(x, y + d, 12), iso(x, y + d, 46), iso(x, y, 46)] : [iso(x, y, 12), iso(x + w, y, 12), iso(x + w, y, 46), iso(x, y, 46)];
    this.mark = this.s.add.graphics().setDepth(MARK).fillStyle(color, 0.42).fillPoints(pts.map((p) => new Phaser.Math.Vector2(p.x, p.y)), true).lineStyle(1, color, 1).strokePoints(pts.map((p) => new Phaser.Math.Vector2(p.x, p.y)), true); this.s.fresh();
  }
  /** Lo que se cambió ya llegó: se sigue desde lo que dice la sala. */
  private refresh() {
    const h = this.held!, l = this.level; this.waiting = 0; if (!l) return this.set(null);
    const it = h.id === undefined ? undefined : this.items(l.home).find((i) => i.id === h.id);
    if (h.id === undefined ? this.placing : !it?.at || it.at.level !== l.level) { this.placing = false; return this.set(null); }
    if (!this.drag) this.place(h, it?.at ?? h.at); else this.redraw();
  }
  private placing = false;
  /** Deja el mueble donde estaba. */
  private back() { this.placing = false; const h = this.held, l = this.level; if (!h || h.id === undefined || !l) return; const it = this.items(l.home).find((i) => i.id === h.id); if (it?.at) this.place(h, it.at); else this.set(null); }
  drop() { this.drag = null; this.waiting = 0; this.placing = false; if (this.held) this.set(null); }
  private commit() {
    const h = this.held; if (!h || h.why) return; this.waiting = performance.now() + 2500; this.placing = true;
    this.bridge.store.act({ type: 'work.put', at: h.at, ...(h.id === undefined ? { kind: h.kind } : { id: h.id }) });
  }
  private real(id: number) { const l = this.level; return l && this.items(l.home).find((i) => i.id === id); }
  /** Saca del catálogo (kind) o del baúl (id) y lo muestra en el primer lugar libre, cerca del medio de lo que se ve. */
  take(kind: string, id?: number) {
    const l = this.level; if (!l || !this.building) return; this.drag = null; const { w, h } = l.floor, z = sizeOf(kind, PIECES[kind].turns[0]);
    const find = (step: 0.5 | 1) => roomFor(l.home, this.items(l.home), kind, l.level, { x: w / 2, y: h / 2 }, id, undefined, step), at = find(1) ?? find(0.5) ?? { level: l.level, x: Math.floor((w - z.w) / 2), y: PIECES[kind].on === 'wall' ? 0 : Math.floor((h - z.h) / 2), turn: PIECES[kind].turns[0] };
    this.place({ kind, at, why: null, ...(id !== undefined && { id }) }, at);
  }
  /** Confirma lo nuevo o lo que se sacó del baúl. */
  confirm() { const h = this.held; if (h?.why) return this.bridge.store.notice(h.why); this.commit(); }
  get stored() { const h = this.held; return !!h && h.id !== undefined && !this.real(h.id)?.at; }
  rotate() {
    const h = this.held, l = this.level; if (!h || !l) return; const { turns, on } = PIECES[h.kind], items = this.items(l.home); if (turns.length < 2) return;
    const a = sizeOf(h.kind, h.at.turn), mid = { x: h.at.x + a.w / 2, y: h.at.y + a.h / 2 };
    for (let k = 1; k < turns.length; k++) {
      const turn = turns[(turns.indexOf(h.at.turn) + k) % turns.length], at = roomFor(l.home, items, h.kind, l.level, mid, h.id, turn, 0.5); if (!at) continue;
      const z = sizeOf(h.kind, turn); if (on !== 'wall' && Math.hypot(at.x + z.w / 2 - mid.x, at.y + z.h / 2 - mid.y) > 2.2) continue;
      this.place(h, at); if (h.id !== undefined && !this.stored) this.commit(); return;
    }
    this.bridge.store.notice('Aquí no hay lugar para girarlo');
  }
  store() { const h = this.held; if (h?.id === undefined) return this.drop(); const { id } = h, out = this.stored; this.set(null); if (!out) this.bridge.store.act({ type: 'work.store', id }); }
  sell() { const h = this.held; if (h?.id === undefined) return; const { id } = h; this.set(null); this.bridge.store.act({ type: 'work.resell', id }); }
  nudge(dx: number, dy: number) {
    const h = this.held, l = this.level; if (!h || !l) return; const z = sizeOf(h.kind, h.at.turn), wall = PIECES[h.kind].on === 'wall';
    // Desde una pared, el primer paso puede ser de un cuarto: vuelve a la cuadrícula.
    const step = (n: number, by: number) => (by ? (by > 0 ? Math.floor(n * 2 + 1) : Math.ceil(n * 2 - 1)) / 2 : n);
    this.place(h, { ...h.at, x: wall && h.at.turn ? 0 : Phaser.Math.Clamp(step(h.at.x, dx), 0, l.floor.w - z.w), y: wall && !h.at.turn ? 0 : Phaser.Math.Clamp(step(h.at.y, dy), 0, l.floor.h - z.h) });
    if (h.id !== undefined && !this.stored) this.commit();
  }
  /** La planta de al lado, si la casa tiene dos. */
  stairs() { const l = this.level, k = l && HOME_LINKS.find((q) => q.by === 'stairs' && (levelAt(q.a.x) === l || levelAt(q.b.x) === l)); if (k) { this.drop(); this.s.walkTo(levelAt(k.a.x) === l ? k.b : k.a); } }
  /** Teclas mientras se construye. Devuelve si la usó. */
  key(k: string): boolean {
    const step: Record<string, [number, number]> = { arrowright: [0.5, 0], d: [0.5, 0], arrowleft: [-0.5, 0], a: [-0.5, 0], arrowdown: [0, 0.5], s: [0, 0.5], arrowup: [0, -0.5], w: [0, -0.5] };
    if (!this.held) return false;
    if (step[k]) this.nudge(...step[k]); else if (k === 'r') this.rotate(); else if (k === 'enter') { if (this.held.id === undefined || this.stored) this.confirm(); else this.drop(); } else if (k === 'delete' || k === 'backspace') this.store(); else return false;
    return true;
  }

  /* ───────── Tocar y arrastrar ───────── */
  private tile(w: { x: number; y: number }) { const f = this.level!.floor, o = iso(f.x, f.y), a = (w.x - o.x) / T, b = ((w.y - o.y) * 2) / T; return { x: (a + b) / 2, y: (b - a) / 2, along: a }; }
  private touches(b: Bits, w: { x: number; y: number }) {
    return b.imgs.some((i) => { const k = 1 / i.scaleX, u = (w.x - i.x) * k, v = (w.y - i.y) * k; return u >= 0 && v >= 0 && u < i.frame.cutWidth && v < i.frame.cutHeight && (this.s.textures.getPixelAlpha(Math.floor(u), Math.floor(v), i.texture.key, i.frame.name) ?? 0) > 0; });
  }
  private depth(b: Bits) { return Math.max(...b.imgs.map((i) => i.depth)); }
  /** Empieza a tocar. Devuelve true si agarró algo; si no, se mueve la vista. */
  down(w: { x: number; y: number }, sx: number, sy: number): boolean {
    const l = this.level, v = this.floor && this.views.get(this.floor); if (!this.building || !l || !v || this.waiting) return false;
    const t = this.tile(w), h = this.held, over = h && { ...h.at, ...sizeOf(h.kind, h.at.turn) };
    if (!h || !((this.ghost && this.touches(this.ghost, w)) || (PIECES[h.kind].on !== 'wall' && t.x >= over!.x && t.y >= over!.y && t.x < over!.x + over!.w && t.y < over!.y + over!.h))) {
      const hit = [...v.bits].filter(([id, b]) => id !== h?.id && this.touches(b, w)).sort((p, q) => this.depth(q[1]) - this.depth(p[1]))[0], item = hit && this.real(hit[0]);
      if (!item?.at) return false;
      this.set({ id: item.id, kind: item.kind, at: item.at, why: null, free: item.free });
    }
    const { at } = this.held!; this.drag = { dx: t.x - at.x, dy: t.y - at.y, sx, sy, moved: false, from: at }; return true;
  }
  move(w: { x: number; y: number }, sx: number, sy: number) {
    const d = this.drag, h = this.held, l = this.level; if (!d || !h || !l) return; if (!d.moved && Math.hypot(sx - d.sx, sy - d.sy) < 6) return; d.moved = true;
    const at = this.spot(w, h, d); if (at.x !== h.at.x || at.y !== h.at.y || at.turn !== h.at.turn) this.place(h, at);
  }
  private spot(w: { x: number; y: number }, h: Held, d: { dx: number; dy: number }): Spot {
    const { floor: f } = this.level!, t = this.tile(w);
    // Lo que se cuelga va a la pared que tenga detrás: a la derecha de la esquina, la del fondo; a la izquierda, la del costado.
    if (PIECES[h.kind].on === 'wall') { const turn: Turn = t.along >= 0 ? 0 : 3, n = PIECES[h.kind].w, i = Phaser.Math.Clamp(half(Math.abs(t.along) - n / 2), 0, (turn ? f.h : f.w) - n); return { ...h.at, turn, x: turn ? 0 : i, y: turn ? i : 0 }; }
    const z = sizeOf(h.kind, h.at.turn); return { ...h.at, x: Phaser.Math.Clamp(half(t.x - d.dx), 0, f.w - z.w), y: Phaser.Math.Clamp(half(t.y - d.dy), 0, f.h - z.h) };
  }
  up() {
    const d = this.drag, h = this.held; this.drag = null; if (!d?.moved || !h || h.id === undefined || this.stored) return;
    if (h.why) { this.bridge.store.notice(h.why); this.back(); } else if (h.at.x !== d.from.x || h.at.y !== d.from.y || h.at.turn !== d.from.turn) this.commit();
  }
  get dragging() { return !!this.drag; }
  /** Un toque en el piso vacío: trae lo nuevo hasta ahí, o suelta lo que estaba elegido. */
  tap(w: { x: number; y: number }) { const h = this.held; if (!h) return; if (h.id !== undefined && !this.stored) return this.drop(); const z = sizeOf(h.kind, h.at.turn); this.place(h, this.spot(w, h, { dx: z.w / 2, dy: z.h / 2 })); }
  /** Dónde van los botones del mueble elegido, en el mundo. */
  get top() { const h = this.held, l = this.level; if (!h || !l || !this.ghost) return null; const { w, h: d } = sizeOf(h.kind, h.at.turn), p = iso(l.floor.x + h.at.x + w / 2, l.floor.y + h.at.y + d / 2); return { x: p.x, y: Math.min(...this.ghost.imgs.map((i) => i.y)) }; }

  /** Un lugar libre cerca de alguien que quedó donde ahora hay un mueble. null = está bien donde está. */
  aside(x: number, y: number) { const h = homeAt(x); if (!h) return null; const items = this.items(h.id); return canReach(h.id, items, x, y) ? null : nearest(h.id, items, x, y); }
}
