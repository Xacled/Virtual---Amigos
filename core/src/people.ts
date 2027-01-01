import type { AvatarLook, HomeClaim, House, HomeId, Profile, Work } from './types';
import { BAG, COINS, bagSize, newProfile } from './life';

const DAY = 86_400_000, MAX_CARDS = 5000;
/** Nunca ganó ni compró nada. */
const idle = (p: Profile) => !p.wardrobe.length && !p.done.order && !p.done.fish && !p.done.serve && !p.done.office && !bagSize(p) && !p.house && !Object.keys(p.homes ?? {}).length;
/** La ficha como la ve su dueño: los muebles no van, porque pesan y ya le llegan con las casas de la sala. */
export const slim = (p: Profile): Profile => structuredClone(p.house ? { ...p, house: { home: p.house.home, locked: p.house.locked, paid: p.house.paid } } : p);

const sum = (a: Work, b: Work): Work => ({ order: a.order + b.order, serve: a.serve + b.serve, fish: a.fish + b.fish, office: a.office + b.office });
/** Los que se guardaron antes no tienen los trabajos que se sumaron después. */
const fill = (p: Profile): Profile => { p.done.serve ??= 0; p.earned.serve ??= 0; p.done.office ??= 0; p.earned.office ??= 0; return p; };

/** Los personajes: uno por persona, el mismo en todas las salas. La clave es la huella de su código personal y no se le muestra a nadie. */
export class People {
  private cards: Map<string, Profile>;
  private revs = new Map<string, number>();
  private online = new Map<string, number>();
  /** Hay cambios sin guardar. */
  dirty = false;

  constructor(saved: Record<string, Profile> = {}) { this.cards = new Map(Object.entries(structuredClone(saved)).map(([k, p]) => [k, fill(p)])); }
  save(): Record<string, Profile> { return Object.fromEntries(this.cards); }
  get size() { return this.cards.size; }
  keys() { return [...this.cards.keys()]; }
  get(key: string): Profile | null { return this.cards.get(key) ?? null; }
  /** Cambia cada vez que se toca la ficha: así cada sala sabe si tiene que avisar. */
  rev(key: string) { return this.revs.get(key) ?? 0; }
  touch(key: string) { this.revs.set(key, this.rev(key) + 1); this.dirty = true; }
  /** La ficha de esa clave; si no existe, la crea. */
  ensure(key: string, name: string, look: AvatarLook, date: number): Profile {
    let p = this.cards.get(key);
    if (!p) { this.makeRoom(); this.cards.set(key, (p = { ...newProfile(name, look), seen: date })); this.touch(key); }
    return p;
  }
  enter(key: string) { this.online.set(key, (this.online.get(key) ?? 0) + 1); }
  exit(key: string) { const n = (this.online.get(key) ?? 0) - 1; if (n > 0) this.online.set(key, n); else this.online.delete(key); }

  /** Agrega una ficha guardada, sin pisar la que haya. */
  put(key: string, p: Profile) { if (!this.cards.has(key)) { this.cards.set(key, fill(structuredClone(p))); this.touch(key); } }
  /** Pasa una ficha a otra clave. Si las dos existen, las junta: antes había una por sala. */
  move(from: string, to: string) {
    const a = this.cards.get(from), b = this.cards.get(to); if (!a || from === to) return;
    this.cards.delete(from); this.revs.delete(from);
    if (!b) this.cards.set(to, a);
    else {
      const [last, other] = a.seen > b.seen ? [a, b] : [b, a], same = a.day === b.day, items = { ...last.items };
      for (const [id, n] of Object.entries(other.items)) { const left = BAG - Object.values(items).reduce((x, y) => x + y, 0); if (left > 0) items[id] = (items[id] ?? 0) + Math.min(n, left); }
      // Casa hay una sola: queda aquella en la que gastó más, y la otra se devuelve.
      const [house, spare] = [a.house, b.house].filter((h) => !!h).sort((x, y) => y.paid - x.paid);
      // Lo que se regala al empezar se cuenta una sola vez
      Object.assign(b, { ...last, items, coins: last.coins + Math.max(0, other.coins - COINS.start) + (spare?.paid ?? 0), wardrobe: [...new Set([...a.wardrobe, ...b.wardrobe])], ...(house && { house }), done: sum(a.done, b.done), ...(same && { earned: sum(a.earned, b.earned) }) });
    }
    this.touch(to);
  }
  /** Hay alguien con casas de antes, una por sala. */
  get unsettled() { return [...this.cards.values()].some((p) => p.homes); }
  /** Pasa las casas de antes a la ficha de cada uno. Queda aquella en la que gastó más, con sus muebles; lo pagado por las otras se le devuelve, y también si la sala ya no la tiene. */
  settle(find: (code: string, home: HomeId) => HomeClaim | undefined) {
    for (const [k, p] of this.cards) {
      if (!p.homes) continue; const all = Object.entries(p.homes).map(([code, h]) => ({ ...h, claim: find(code, h.home) })).sort((x, y) => +!!y.claim - +!!x.claim || y.paid - x.paid), best = !p.house && all[0]?.claim ? all.shift()! : null;
      if (best) { const { owner: _o, name: _n, ...rest } = best.claim!; p.house = structuredClone({ ...rest, paid: best.paid }) as House; }
      for (const h of all) p.coins += h.paid; delete p.homes; this.touch(k);
    }
  }
  /** Se van los que nadie usa hace mucho: antes los que nunca hicieron nada. */
  prune(now: number, idleDays: number, days: number) { for (const [k, p] of this.cards) if (!this.online.has(k) && now - p.seen > (idle(p) ? idleDays : days) * DAY) this.drop(k); }
  private drop(key: string) { this.cards.delete(key); this.revs.delete(key); this.dirty = true; }
  /** Para que entre uno más se va el más viejo de los que nunca hicieron nada. A quien tiene algo ganado no se lo borra por falta de lugar. */
  private makeRoom() {
    if (this.cards.size < MAX_CARDS) return;
    const out = [...this.cards].filter(([k, p]) => !this.online.has(k) && idle(p)).sort(([, a], [, b]) => a.seen - b.seen)[0];
    if (out) this.drop(out[0]);
  }
}
