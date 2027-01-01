import { CITY, HOUSES } from './city';
import { NEW } from './nueva';
import { PIECES, type RugColor, type Turn, rugKind, sizeOf, snug } from './muebles';
import type { Prop, Seat, Thing } from './office';
import type { Facing, HomeClaim, HomeId, Placed, Spot, Tile } from './types';

/**
 * Las casas del barrio por dentro. Cada planta es un mapa propio, corrido 200 tiles del anterior, con todo oscuro alrededor.
 * Por dentro miden el doble que por fuera, y la puerta y las plantas están donde se ven en la fachada.
 */
const STEP = 200, HOME0 = NEW + STEP;
/** Esquina del interior, dentro de su mapa. */
export const HOME_X = 4, HOME_Y = 4;
/** Una planta. Las posiciones de los muebles están contadas desde su esquina del fondo. */
export interface HomeLevel {
  home: HomeId; level: 1 | 2;
  /** Cuánto está corrida respecto de la planta baja, y en qué columna de ella está la puerta de calle. */
  dx: number; exit: number;
  /** Dónde empieza su mapa. */
  x: number;
  /** El piso, ya en la grilla. */
  floor: { x: number; y: number; w: number; h: number };
}
export interface Home {
  id: HomeId; name: string; price: number;
  /** El umbral, del lado de la calle. */
  door: Tile;
  /** El umbral, del lado de adentro. */
  inside: Tile;
  levels: HomeLevel[];
}
type Item = [kind: string, x: number, y: number, w?: number, h?: number];
type Chair = [x: number, y: number, facing: 'up' | 'down'];
type Rug = [size: string, x: number, y: number, color: RugColor];
/** Las ventanas de una planta, en tiles: las de la pared del fondo y las del costado. */
interface Panes { north: number[]; west: number[] }
/** up = la planta de arriba: dónde queda sobre la de abajo y cuánto mide. La escalera sube contra la pared del fondo. */
interface Plan { name: string; price: number; /** El rincón del baño, con azulejos, contra la pared del costado: en la planta de arriba si la hay. */ bath: [x: number, y: number, w: number, h: number]; low: Item[]; chairs: Chair[]; rugs: Rug[][]; panes: Panes[]; up?: { x: number; w: number; h: number; items: Item[]; chairs?: Chair[] } }

const PLANS: Record<HomeId, Plan> = {
  kCasaa: { name: 'Casa Naranja', price: 300, bath: [0, 3, 2, 4], 
    rugs: [[['4x3', 0, 4, 'rojo']], [['3x2', 3, 3, 'azul']]],
    panes: [{ north: [4.6], west: [1.5, 5] }, { north: [], west: [2, 4.6] }],
    low: [['plant', 0, 0], ['heladera', 6, 0], ['mesada', 7, 0, 2], ['horno', 9, 0], ['sofaRed', 0, 3, 3], ['lamp', 3, 3], ['ratona', 0, 5, 2], ['mesa', 7, 3, 2], ['consola', 5, 7], ['plant', 0, 7], ['planter', 9, 7]],
    chairs: [[7, 2, 'down'], [8, 2, 'down'], [7, 4, 'up'], [8, 4, 'up']],
    up: { x: 0, w: 6, h: 7, items: [['camaA', 4, 0, 2, 3], ['velador', 5, 3], ['beanbagB', 4, 4], ['telescope', 5, 5], ['plant', 5, 6], ['boxes', 5, 4]] } },
  kCasae: { name: 'Casa Lavanda', price: 450, bath: [0, 4, 3, 4], 
    rugs: [[['4x2', 4, 1, 'violeta']], [['4x2', 4, 3, 'violeta'], ['2x2', 1, 1, 'verde']]],
    panes: [{ north: [], west: [1.2, 3.6, 6] }, { north: [], west: [1.2, 3.6, 6] }],
    low: [['plant', 0, 0], ['hogar', 5, 0, 2], ['heladera', 7, 0], ['mesada', 8, 0, 2], ['sofaTealUp', 5, 3, 3], ['lamp', 8, 3], ['mesa', 1, 4, 2], ['consola', 5, 7], ['globe', 0, 7], ['plant', 9, 7]],
    chairs: [[1, 3, 'down'], [2, 3, 'down'], [1, 5, 'up'], [2, 5, 'up']],
    up: { x: 0, w: 10, h: 8, items: [['velador', 4, 0], ['camaB', 5, 0, 2, 3], ['velador', 7, 0], ['ropero', 8, 0, 2], ['beanbagA', 1, 2], ['aquarium', 5, 5, 2], ['lamp', 9, 5], ['plant', 9, 7], ['bench', 7, 5, 2]] } },
  kCasab: { name: 'Casa Azul', price: 600, bath: [0, 4, 3, 4], 
    rugs: [[['5x2', 0, 1, 'azul'], ['6x3', 7, 3, 'vino']], [['3x2', 4, 3, 'azul']]],
    panes: [{ north: [10.6], west: [1.4, 4.6] }, { north: [], west: [1.6, 4.8] }],
    low: [['plant', 0, 0], ['tele', 1, 0, 2], ['lamp', 3, 0], ['heladera', 4, 0], ['horno', 5, 0], ['mesada', 6, 0, 2], ['bookshelf', 12, 0, 2], ['sofaRedUp', 1, 3, 3], ['mesa', 8, 4, 2], ['mesa', 10, 4, 2], ['arcade', 13, 3], ['consola', 5, 7], ['plant', 0, 7], ['plant', 13, 7], ['trophy', 8, 7, 2]],
    chairs: [[8, 3, 'down'], [9, 3, 'down'], [10, 3, 'down'], [11, 3, 'down'], [8, 5, 'up'], [9, 5, 'up'], [10, 5, 'up'], [11, 5, 'up']],
    up: { x: 7, w: 7, h: 8, items: [['camaA', 5, 0, 2, 3], ['velador', 4, 0], ['beanbagB', 5, 4], ['lamp', 6, 4], ['plant', 6, 5], ['telescope', 6, 7], ['ratona', 5, 6, 2]] } },
  kCasah: { name: 'Casa Verde', price: 250, bath: [0, 4, 3, 4], 
    rugs: [[['4x2', 4, 5, 'verde'], ['3x1', 4, 2, 'dorado']]],
    panes: [{ north: [5], west: [3.4, 6] }],
    low: [['camaC', 0, 0, 2, 3], ['velador', 2, 0], ['ropero', 3, 0, 2], ['heladera', 6, 0], ['mesada', 7, 0, 2], ['horno', 9, 0], ['mesa', 7, 3, 2], ['sofaTeal', 4, 4, 3], ['lamp', 5, 3], ['ratona', 4, 6, 2], ['consola', 7, 7], ['plant', 9, 7], ['plant', 5, 0]],
    chairs: [[7, 2, 'down'], [8, 2, 'down'], [7, 4, 'up'], [8, 4, 'up']] },
  kCasat: { name: 'Casa de Ladrillo', price: 500, bath: [0, 4, 3, 4], 
    rugs: [[['4x2', 4, 1, 'vino'], ['4x2', 0, 7, 'gris']], [['4x1', 4, 3, 'vino'], ['3x2', 5, 5, 'gris']]],
    panes: [{ north: [], west: [1.4, 4.6, 7.4] }, { north: [], west: [1.4, 5] }],
    low: [['plant', 0, 0], ['hogar', 5, 0, 2], ['heladera', 7, 0], ['mesada', 8, 0, 2], ['sofaRedUp', 5, 3, 3], ['lamp', 8, 3], ['mesa', 0, 5, 2], ['mesa', 2, 5, 2], ['jukebox', 9, 5], ['consola', 5, 9], ['trophy', 7, 9, 2], ['plant', 0, 9], ['plant', 9, 9]],
    chairs: [[0, 4, 'down'], [1, 4, 'down'], [2, 4, 'down'], [3, 4, 'down'], [0, 6, 'up'], [1, 6, 'up'], [2, 6, 'up'], [3, 6, 'up']],
    up: { x: 0, w: 10, h: 8, items: [['velador', 4, 0], ['camaB', 5, 0, 2, 3], ['velador', 7, 0], ['ropero', 8, 0, 2], ['reading', 4, 4, 4], ['beanbagA', 8, 4], ['lamp', 9, 6], ['plant', 9, 7], ['globe', 6, 6]], chairs: [[4, 5, 'up'], [7, 5, 'up']] } },
  kCasas: { name: 'Casa Gris', price: 400, bath: [0, 4, 3, 4], 
    rugs: [[['4x2', 0, 4, 'salvia']], [['3x2', 3, 1, 'azul'], ['3x2', 7, 3, 'salvia']]],
    panes: [{ north: [4.7], west: [1.4, 5.4] }, { north: [], west: [1.6, 5.8] }],
    low: [['plant', 0, 0], ['mesada', 6, 0, 2], ['horno', 8, 0], ['heladera', 9, 0], ['sofaTeal', 0, 3, 3], ['lamp', 3, 3], ['ratona', 0, 5, 2], ['mesa', 7, 4, 2], ['consola', 5, 7], ['plant', 0, 7], ['planter', 9, 7]],
    chairs: [[7, 3, 'down'], [8, 3, 'down'], [7, 5, 'up'], [8, 5, 'up']],
    up: { x: 0, w: 10, h: 8, items: [['tele', 4, 0, 2], ['velador', 6, 0], ['camaC', 7, 0, 2, 3], ['velador', 9, 0], ['sofaTealUp', 4, 4, 3], ['aquarium', 6, 6, 2], ['plant', 9, 6], ['lamp', 9, 7], ['beanbagB', 8, 5]] } },
};
/** Dónde está la escalera en la planta de arriba: el hueco ocupa tres tiles y se llega por el de su izquierda. */
const HOLE = 1;

export const HOME_LIST: Home[] = [];
/** Todas las plantas, en el orden de sus mapas. */
export const HOME_LEVELS: HomeLevel[] = [];
/** Lo que es parte de la casa y no se mueve: la escalera. Los muebles están con cada persona, en `House.items`. */
export const HOME_PROPS: Prop[] = [];
/** Lo que mide de grueso la pared del baño, en cuadros: lo mínimo con que se puede chocar. */
const THIN = 0.25;
/** La pared recortada que separa el baño, con su entrada. Va aparte de lo que ocupa cuadros enteros. */
export const HOME_WALLS: Prop[] = [];
export const HOME_THINGS: Thing[] = [];
/** Pasos: la puerta de calle y la escalera. */
export const HOME_LINKS: { a: Tile; b: Tile; by: 'door' | 'stairs' }[] = [];
/** Cómo viene amueblada cada casa. */
export const STOCK = {} as Record<HomeId, Placed[]>;
/** Los mismos, guardados en el baúl: las casas se entregan vacías. Las que se compraron antes conservan los suyos puestos. */
export const BARE = {} as Record<HomeId, Placed[]>;
/** Tiles que tienen que quedar libres para poder pasar, por planta. */
const KEEP = {} as Record<HomeId, Tile[][]>;

for (const h of HOUSES) {
  const id = h.kind, plan = PLANS[id], exit = Math.floor(h.door * 2), levels: HomeLevel[] = [], stock: Placed[] = (STOCK[id] = []);
  const add = (level: 1 | 2, dx: number, w: number, d: number, items: Item[], chairs: Chair[]) => {
    const x = HOME0 + HOME_LEVELS.length * STEP, l: HomeLevel = { home: id, level, dx, exit, x, floor: { x: x + HOME_X, y: HOME_Y, w, h: d } };
    levels.push(l); HOME_LEVELS.push(l);
    const put = (kind: string, px: number, py: number, turn: Turn = 0) => stock.push({ id: stock.length + 1, kind, free: true, at: { level, ...(PIECES[kind].on === 'floor' ? snug(kind, turn, px, py, { w, h: d }) : { x: px, y: py }), turn } });
    for (const [kind, px, py] of items) if (kind.endsWith('Up')) put(kind.slice(0, -2), px, py, 2); else put(kind, px, py);
    for (const [px, py, facing] of chairs) put('silla', px, py, facing === 'up' ? 2 : 0);
    for (const [size, px, py, color] of plan.rugs[level - 1]) put(rugKind(size, color), px, py);
    return l.floor;
  };
  const low = add(1, 0, h.w * 2, h.h * 2, plan.low, plan.chairs), door = { x: CITY + h.x + Math.floor(h.door), y: h.y + h.h }, inside = { x: low.x + exit, y: low.y + low.h };
  HOME_LINKS.push({ a: door, b: inside, by: 'door' }); KEEP[id] = [[{ x: exit, y: low.h - 1 }]];
  if (plan.up) {
    const { x, w, h: d, items, chairs = [] } = plan.up, up = add(2, x, w, d, items, chairs), s = low.x + x + HOLE;
    HOME_PROPS.push({ kind: 'escalera', x: s, y: low.y, w: 3, h: 1, solid: true }, { kind: 'hueco', x: up.x + HOLE, y: up.y, w: 3, h: 1, solid: true });
    HOME_LINKS.push({ a: { x: s + 3, y: low.y }, b: { x: up.x + HOLE - 1, y: up.y }, by: 'stairs' });
    KEEP[id][0].push({ x: x + HOLE + 3, y: 0 }); KEEP[id].push([{ x: HOLE - 1, y: 0 }]);
    HOME_THINGS.push({ kind: 'stairs', x: s + 2, y: low.y, label: 'Subir' }, { kind: 'stairs', x: up.x + HOLE, y: up.y, label: 'Bajar' });
  }
  const [bx, by, bw] = plan.bath, { floor: bf } = levels[levels.length - 1];
  HOME_WALLS.push({ kind: `tabique${bw}`, x: bf.x + bx, y: bf.y + by - THIN, w: bw + THIN, h: THIN, solid: true }, { kind: 'tabiqueLado', x: bf.x + bw, y: bf.y + by, w: THIN, h: 2.5, solid: true });
  KEEP[id][levels.length - 1].push({ x: bw, y: by + 3 }, { x: bw - 1, y: by + 3 });
  HOME_THINGS.push({ kind: 'home', home: id, x: door.x, y: door.y - 0.5, label: plan.name }, { kind: 'exit', x: inside.x, y: inside.y - 0.5, label: 'Salir' });
  BARE[id] = stock.map(({ at: _at, ...i }) => i);
  HOME_LIST.push({ id, name: plan.name, price: plan.price, door, inside, levels });
}
export const HOMES_END = HOME0 + HOME_LEVELS.length * STEP;
/** La planta donde cae esa columna de la grilla, o null si no es una casa. */
export const levelAt = (x: number): HomeLevel | null => (x < HOME0 - 50 ? null : HOME_LEVELS[Math.floor((x - HOME0 + 50) / STEP)] ?? null);
/** La casa donde está parado alguien, o null. */
export const homeAt = (x: number): Home | null => { const l = levelAt(x); return l && HOME_LIST.find((h) => h.id === l.home)!; };
/** Están en la misma casa por fuera, pero cada uno adentro de la de un dueño distinto: ni se ven ni se escuchan. */
export const apart = (a: { x: number; home?: string | null }, b: { x: number; home?: string | null }) => { const h = homeAt(a.x); return !!h && h === homeAt(b.x) && (a.home ?? null) !== (b.home ?? null); };
export const homeOf = (id: HomeId) => HOME_LIST.find((h) => h.id === id)!;
/** El rincón del baño de esa planta, o null si está en la otra. */
export const bathOf = (l: HomeLevel) => (l.level === (PLANS[l.home].up ? 2 : 1) ? PLANS[l.home].bath : null);
export const panesOf = (l: HomeLevel): Panes => PLANS[l.home].panes[l.level - 1];

/* ───────── Muebles ───────── */
/** Cuántos entran por casa, contando el baúl. */
export const MAX_PIECES = 90;
/** Los asientos de las casas se numeran desde acá: dependen de cómo la amuebló cada uno. */
export const HOME_SEAT = 100_000;
export const FACE: Facing[] = ['down', 'left', 'up', 'right'];
/** Una casa amueblada, lista para usar: todo en la grilla. */
export interface Layout { props: (Prop & { item: Placed })[]; seats: Map<number, Seat>; things: Thing[]; /** Adónde se llega desde la puerta. */ reach: Set<number>; /** Si ese punto está libre. Los muebles se miden en cuartos de cuadro. */ open(x: number, y: number): boolean; /** Si el cuadro entero está libre: por ahí pasan los caminos. */ clear(x: number, y: number): boolean }
const QUARTERS = [0, 0.25, 0.5, 0.75], key = (x: number, y: number) => y * 100_000 + x, plans = new WeakMap<Placed[], Layout>();
/** Lo que hay adentro. claims trae a lo sumo una por casa: la del dueño que se está visitando. */
export const itemsOf = (home: HomeId, claims: HomeClaim[]) => { const c = claims.find((x) => x.home === home); return c ? c.items ?? STOCK[home] : BARE[home]; };
/** Lo fijo de una planta: la escalera y la pared del baño. */
export const structure = (l: HomeLevel) => [...HOME_PROPS, ...HOME_WALLS].filter((p) => levelAt(p.x) === l);

export function layoutOf(home: HomeId, items: Placed[]): Layout {
  const old = plans.get(items); if (old) return old;
  const h = homeOf(home), n = HOME_LIST.indexOf(h), full = new Set<number>(), out: Layout = { props: [], seats: new Map(), things: [], reach: new Set(), open: (x, y) => { const a = Math.floor(x), b = Math.floor(y), f = levelAt(a)?.floor; return !!f && ((a >= f.x && b >= f.y && a < f.x + f.w && b < f.y + f.h) || (a === h.inside.x && b === h.inside.y)) && !full.has(key(Math.floor(x * 4), Math.floor(y * 4))); }, clear: (x, y) => QUARTERS.every((a) => QUARTERS.every((b) => out.open(x + a, y + b))) };
  const fill = (p: Prop) => { for (let y = p.y * 4; y < (p.y + p.h) * 4; y++) for (let x = p.x * 4; x < (p.x + p.w) * 4; x++) full.add(key(x, y)); };
  for (const l of h.levels) structure(l).forEach(fill);
  for (const item of items) {
    const { kind, at } = item, d = PIECES[kind], f = at && h.levels[at.level - 1]?.floor; if (!at || !f || !d) continue;
    const p = { kind, x: f.x + at.x, y: f.y + at.y, ...sizeOf(kind, at.turn), solid: d.on === 'floor', item }; out.props.push(p);
    if (!p.solid) continue; fill(p);
    if (d.sit) for (let i = 0; i < d.w; i++) out.seats.set(HOME_SEAT + n * 10_000 + item.id * 10 + i, { tile: at.turn % 2 ? { x: p.x, y: p.y + i } : { x: p.x + i, y: p.y }, facing: FACE[at.turn], ...(kind.startsWith('silla') ? { chair: 'wood' as const } : { on: at.turn === 1 || at.turn === 2 ? `${kind}Up` : kind, spot: [i, d.w] as [number, number] }) });
    // En la cama, el lugar de cada uno es el medio de su lado, mire para donde mire.
    if (d.bed) for (let i = 0; i < d.w; i++) out.seats.set(HOME_SEAT + n * 10_000 + item.id * 10 + i, { tile: at.turn % 2 ? { x: p.x + 0.5, y: p.y + i } : { x: p.x + i, y: p.y + 0.5 }, facing: FACE[at.turn], on: kind, spot: [i, Math.ceil(d.w)], bed: { x: p.x, y: p.y, w: p.w, h: p.h } });
    if (d.use) out.things.push({ kind: d.use.kind, x: p.x + (p.w - 1) / 2, y: p.y + (p.h - 1) / 2, label: d.use.label, ...(d.use.kind === 'home' && { home }) });
  }
  // Se recorre desde la puerta, subiendo por la escalera.
  const todo = [h.inside]; while (todo.length) { const { x, y } = todo.pop()!, k = key(x, y); if (out.reach.has(k) || !out.clear(x, y)) continue; out.reach.add(k); todo.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }); for (const { a, b, by } of HOME_LINKS) if (by === 'stairs') { if (a.x === x && a.y === y) todo.push(b); if (b.x === x && b.y === y) todo.push(a); } }
  plans.set(items, out); return out;
}
/** Un lugar libre lo más cerca posible, al que se llegue desde la puerta. */
export function nearest(home: HomeId, items: Placed[], x: number, y: number): Tile {
  const l = levelAt(x); let best = homeOf(home).inside, near = Infinity;
  for (const k of layoutOf(home, items).reach) { const t = { x: k % 100_000, y: Math.floor(k / 100_000) }, d = Math.hypot(t.x + 0.5 - x, t.y + 0.8 - y); if (levelAt(t.x) === l && d < near) { near = d; best = t; } }
  return best;
}
/** Está parado en un lugar libre y puede salir de ahí, aunque un mueble tape la mitad de su cuadro. */
export const canReach = (home: HomeId, items: Placed[], x: number, y: number) => { const { open, reach } = layoutOf(home, items), a = Math.floor(x), b = Math.floor(y); return open(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => reach.has(key(a + p, b + q))); };
export function findHomeSeat(id: number, claims: HomeClaim[]): Seat | undefined { const h = HOME_LIST[Math.floor((id - HOME_SEAT) / 10_000)]; return h && layoutOf(h.id, itemsOf(h.id, claims)).seats.get(id); }

const over = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Por qué no se puede poner ese mueble ahí, o null si se puede. id = el que se está moviendo. */
export function cantPut(home: HomeId, items: Placed[], kind: string, at: Spot, id?: number): string | null {
  const l = homeOf(home).levels[at.level - 1], d = PIECES[kind]; if (!l || !d || !d.turns.includes(at.turn)) return 'Ahí no se puede';
  const f = l.floor, me = { x: at.x, y: at.y, ...sizeOf(kind, at.turn) }, here = items.filter((i) => i.id !== id && i.at?.level === at.level && PIECES[i.kind]);
  if (at.x < 0 || at.y < 0 || at.x + me.w > f.w || at.y + me.h > f.h) return 'No entra ahí';
  const boxOf = (i: Placed) => ({ x: i.at!.x, y: i.at!.y, ...sizeOf(i.kind, i.at!.turn) }), fixed = structure(l).map((s) => ({ ...s, x: s.x - f.x, y: s.y - f.y }));
  if (d.on === 'wall') {
    if (at.turn === 0 ? at.y !== 0 : at.x !== 0) return 'Eso va colgado en la pared';
    const from = at.turn ? at.y : at.x, { north, west } = panesOf(l);
    if ((at.turn ? west : north).some((w) => w - 0.2 < from + d.w && from < w + 1.45)) return 'Taparía la ventana';
    if (!at.turn && fixed.some((s) => s.kind === 'escalera' && over(me, s))) return 'Ahí está la escalera';
    if (fixed.some((s) => s.kind.startsWith('tabique') && over(me, s))) return 'Ahí está la pared del baño';
    return here.some((i) => PIECES[i.kind].on === 'wall' && (i.at!.turn === 0) === (at.turn === 0) && over(me, boxOf(i))) ? 'Ahí ya hay algo colgado' : null;
  }
  const hit = fixed.find((s) => over(me, s)); if (hit) return hit.kind.startsWith('tabique') ? 'Ahí está la pared del baño' : 'Ahí está la escalera';
  if (here.some((i) => PIECES[i.kind].on === d.on && over(me, boxOf(i)))) return d.on === 'rug' ? 'Ahí ya hay una alfombra' : 'Ahí ya hay algo';
  if (d.on === 'rug') return null;
  const keep = KEEP[home][at.level - 1]; if (keep.some((t) => over(me, { ...t, w: 1, h: 1 }))) return 'Taparía el paso';
  // De la puerta a la escalera se tiene que poder pasar, y arriba, salir de ella.
  const next = [...items.filter((i) => i.id !== id), { id: 999, kind, at }], { reach } = layoutOf(home, next);
  if (!KEEP[home].every((ts, i) => ts.every((t) => { const g = homeOf(home).levels[i].floor; return reach.has(key(g.x + t.x, g.y + t.y)); }))) return 'Taparía el paso';
  return KEEP[home].every((_t, i) => [...reach].filter((k) => levelAt(k % 100_000) === homeOf(home).levels[i]).length > 3) ? null : 'Taparía el paso';
}
/** Los muebles que quedaron donde ahora hay una pared, o que tapan una entrada, vuelven al baúl. Los que se achicaron se arriman a su pared. */
export function refit(home: HomeId, items: Placed[]): Placed[] {
  let out = items.map(({ at: _at, ...i }) => i as Placed), moved = false;
  for (const old of items) if (old.at) {
    const l = homeOf(home).levels[old.at.level - 1], to = l && PIECES[old.kind]?.on === 'floor' && PIECES[old.kind].pad ? snug(old.kind, old.at.turn, old.at.x, old.at.y, l.floor) : old.at, i = to.x === old.at.x && to.y === old.at.y ? old : { ...old, at: { ...old.at, ...to } };
    const fits = [i, old].find((o) => !cantPut(home, out, o.kind, o.at!, o.id)); if (fits !== old) moved = true; if (fits) out = out.map((o) => (o.id === old.id ? fits : o));
  }
  return moved ? out : items;
}
/** El primer lugar donde entra, lo más cerca posible de un punto de la planta. step = de a cuánto se prueba, en cuadros. */
export function roomFor(home: HomeId, items: Placed[], kind: string, level: 1 | 2, near: Tile, id?: number, turn?: Turn, step: 0.5 | 1 = 1): Spot | null {
  const { w, h } = homeOf(home).levels[level - 1].floor, tries: { s: Spot; d: number }[] = [];
  for (const t of turn === undefined ? PIECES[kind].turns : [turn]) { const z = sizeOf(kind, t), along = (n: number, size: number) => { const out = []; for (let i = 0; i + size <= n; i += step) out.push(i); return out.at(-1) === n - size ? out : [...out, n - size]; };
    for (const y of along(h, z.h)) for (const x of along(w, z.w)) tries.push({ s: { level, x, y, turn: t }, d: Math.hypot(x + z.w / 2 - near.x, y + z.h / 2 - near.y) + t * 0.01 }); }

  return tries.sort((a, b) => a.d - b.d).find(({ s }) => !cantPut(home, items, kind, s, id))?.s ?? null;
}
/** Marca en la grilla por dónde se puede caminar en las casas, según cómo las amuebló cada dueño. */
export function walkHomes(g: boolean[][], claims: HomeClaim[] = []) {
  for (const h of HOME_LIST) { const lay = layoutOf(h.id, itemsOf(h.id, claims)); g[h.inside.y][h.inside.x] = true; for (const { floor: f } of h.levels) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) g[y][x] = lay.clear(x, y); }
}
