import { type Move, type Player, type ServerMessage, apart, floorAt } from '@la-ofi/core';

/** Hasta cuántos cuadros se ve bien a alguien. Más lejos se avisa cada tanto, y todavía menos si está en otro piso o adentro de otro lugar. */
const SIGHT = 30, FAR_MS = 240, AWAY_MS = 1000;
/** Un salto así es una puerta, un auto o un ascensor: se avisa a todos enseguida. */
const JUMP = 4;

const round = (n: number) => Math.round(n * 100) / 100;
const moveOf = (p: Player): Move => [p.id, round(p.x), round(p.y), p.facing, !p.moving ? 0 : p.run ? 2 : 1];
/** Todo lo que no es caminar: nombre, ropa, asiento, globito… */
const restOf = ({ x: _x, y: _y, facing: _f, moving: _m, run: _r, ...rest }: Player) => JSON.stringify(rest);
/** Cada cuánto le interesa a uno saber por dónde anda otro. */
const wait = (me: Player | undefined, p: Player) => (!me || floorAt(me.x) !== floorAt(p.x) || apart(me, p) ? AWAY_MS : Math.hypot(me.x - p.x, me.y - p.y) > SIGHT ? FAR_MS : 0);

/** Reparte las novedades de una sala: a cada uno solo lo que cambió, y de los que no ve, menos seguido. */
export class Crowd {
  private last = new Map<string, { p: Player; rest: string; move: string }>();
  /** Por cada conexión, de quiénes le falta la última posición y cuándo se le avisó. */
  private views = new Map<string, { owed: Set<string>; at: Map<string, number> }>();

  /** players: la lista completa si alguien cambió. Devuelve los mensajes para todos y los pasos para cada uno. */
  next(players: Player[] | null, viewers: Iterable<string>, now: number): { all: ServerMessage | null; moves: Map<string, Move[]> } {
    const walked = new Set<string>(), jumped = new Set<string>(), whole: Player[] = []; let all: ServerMessage | null = null;
    if (players) {
      const before = this.last, sameCrowd = before.size === players.length && players.every((p) => before.has(p.id));
      this.last = new Map(players.map((p) => {
        const old = before.get(p.id), rest = restOf(p), move = moveOf(p).join();
        if (old && old.rest !== rest) whole.push(p);
        else if (old && old.move !== move) { walked.add(p.id); if (Math.hypot(old.p.x - p.x, old.p.y - p.y) > JUMP) jumped.add(p.id); }
        return [p.id, { p, rest, move }];
      }));
      all = !sameCrowd ? { type: 'players', players } : whole.length ? { type: 'some', players: whole } : null;
    }
    const moves = new Map<string, Move[]>(), ids = new Set(viewers);
    for (const id of this.views.keys()) if (!ids.has(id)) this.views.delete(id);
    for (const id of ids) {
      let v = this.views.get(id); if (!v) this.views.set(id, (v = { owed: new Set(), at: new Map() }));
      // Quien ya va entero en el mensaje para todos no se debe.
      if (all?.type === 'players') { v.owed.clear(); continue; }
      for (const p of whole) v.owed.delete(p.id);
      for (const w of walked) v.owed.add(w);
      const me = this.last.get(id)?.p, news: Move[] = [];
      for (const w of v.owed) {
        const p = this.last.get(w)?.p; if (!p) { v.owed.delete(w); continue; }
        if (!jumped.has(w) && now - (v.at.get(w) ?? -Infinity) < wait(me, p)) continue;
        v.owed.delete(w); v.at.set(w, now); news.push(moveOf(p));
      }
      if (news.length) moves.set(id, news);
    }
    return { all, moves };
  }
}
