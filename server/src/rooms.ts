import { constants, copyFile, mkdir, readFile, readdir, rename, stat, unlink, utimes, writeFile } from 'node:fs/promises';
import { createHash, randomInt } from 'node:crypto';
import { join } from 'node:path';
import { CODE_CHARS, CODE_LENGTH, type HomeClaim, type OpenRoom, People, type Profile, Room, type SavedRoom, isCode } from '@la-ofi/core';

const DAY = 86_400_000, KEEP_DAYS = 60, KEEP_PEOPLE_DAYS = 365, MAX_ROOMS = 1000, /** Cuánto sigue en la lista una sala vacía, y cuántas se muestran. */ LISTED_DAYS = 7, MAX_LISTED = 40, OLD = 'sala:';
const hash = (text: string, n: number) => createHash('sha256').update(text).digest('hex').slice(0, n);
/** Cómo se reconoce a alguien en una sala, sin que sirva para seguirlo en otra. */
export const ownerIn = (code: string, token: string) => hash(`${code}:${token}`, 16);

/** Las salas: en memoria mientras hay gente, y en un archivo cada una para la próxima vez. */
export class Rooms {
  private open = new Map<string, Promise<Room | null>>();
  private known = new Set<string>();
  /** Las que se muestran a cualquiera, con la última vez que se usaron. */
  private listed = new Map<string, { name: string; at: number }>();
  private saving = new Map<string, Promise<void>>();
  /** Las creadas a las que todavía no entró nadie, y desde cuándo. */
  private empty = new Map<string, number>();
  people = new People();
  private savingPeople = Promise.resolve();
  constructor(readonly dir: string) {}

  /** Lee qué salas hay y descarta las que nadie abre hace mucho. */
  async start(now = Date.now()) {
    await mkdir(this.dir, { recursive: true });
    await this.loadPeople();
    for (const f of await readdir(this.dir)) {
      const code = f.replace(/\.json$/, '');
      if (!f.endsWith('.json') || !isCode(code)) continue;
      if (now - (await stat(this.file(code))).mtimeMs > KEEP_DAYS * DAY) await unlink(this.file(code)); else { this.known.add(code); await this.moveOut(code); await this.note(code); }
    }
    await this.settle();
    this.people.prune(now, KEEP_DAYS, KEEP_PEOPLE_DAYS); await this.savePeople();
  }

  private get peopleFile() { return join(this.dir, 'personajes.json'); }
  private async loadPeople() {
    let text: string; try { text = await readFile(this.peopleFile, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return; throw e; }
    // Un archivo dañado se aparta: guardar encima borraría a todos.
    try { this.people = new People(JSON.parse(text) as Record<string, Profile>); } catch { const aside = `${this.peopleFile}.dañado-${Date.now()}`; await rename(this.peopleFile, aside); console.error('[personajes] archivo dañado, guardado en', aside); }
  }
  savePeople(): Promise<void> {
    if (!this.people.dirty) return this.savingPeople;
    this.people.dirty = false; const data = JSON.stringify(this.people.save()), tmp = `${this.peopleFile}.tmp`;
    return (this.savingPeople = this.savingPeople.then(async () => { await writeFile(tmp, data); await rename(tmp, this.peopleFile); }).catch((e) => { this.people.dirty = true; console.error('[personajes] no se pudo guardar:', e.message); }));
  }
  /** Antes había un personaje por sala, en el archivo de la sala. Se mudan con una clave provisoria hasta que vuelva su dueño. */
  private async moveOut(code: string) {
    const file = this.file(code); let raw: SavedRoom & { people?: Record<string, Profile> }; try { raw = JSON.parse(await readFile(file, 'utf8')); } catch { return; }
    if (!raw.people) return;
    const { people, ...rest } = raw, { atime, mtime } = await stat(file);
    for (const [owner, p] of Object.entries(people)) this.people.put(`${OLD}${code}:${owner}`, p);
    await this.savePeople(); if (this.people.dirty) return;
    await writeFile(`${file}.tmp`, JSON.stringify(rest)); await rename(`${file}.tmp`, file); await utimes(file, atime, mtime);
  }
  /** Antes la casa era de cada sala. Pasa a ser de la persona, la misma en todas. Antes de tocar nada deja una copia. */
  private async settle() {
    if (!this.people.unsettled) return;
    await copyFile(this.peopleFile, join(this.dir, 'personajes.antes-de-las-casas.json'), constants.COPYFILE_EXCL).catch((e) => { if (e.code !== 'EEXIST') throw e; });
    const homes = new Map<string, HomeClaim[]>();
    for (const code of this.known) try { homes.set(code, (JSON.parse(await readFile(this.file(code), 'utf8')) as SavedRoom).homes ?? []); } catch { /* Dañada: se avisa cuando alguien la abra. */ }
    this.people.settle((code, home) => homes.get(code)?.find((h) => h.home === home)); console.log('[casas] ahora cada casa va con su dueño');
  }
  /** La clave de la ficha de ese código personal. De paso reúne los personajes que tenía en salas viejas. */
  cardOf(token: string): string {
    const key = hash(`personaje:${token}`, 32);
    for (const k of this.people.keys()) if (k.startsWith(OLD)) { const [, code, owner] = k.split(':'); if (ownerIn(code, token) === owner) this.people.move(k, key); }
    return key;
  }
  /** Al arrancar, mira si esa sala guardada va en la lista. */
  private async note(code: string) {
    try { const { name, open } = JSON.parse(await readFile(this.file(code), 'utf8')) as SavedRoom; if (open) this.listed.set(code, { name, at: (await stat(this.file(code))).mtimeMs }); } catch { /* Dañada: se avisa cuando alguien la abra. */ }
  }
  /** Las salas de la lista: primero donde hay gente, después las usadas hace menos. */
  list(count: (code: string) => number, max: number, now = Date.now()): OpenRoom[] {
    return [...this.listed].map(([code, { name, at }]) => ({ code, name, at, people: count(code) })).filter((r) => r.people || now - r.at < LISTED_DAYS * DAY)
      .sort((a, b) => b.people - a.people || b.at - a.at).slice(0, MAX_LISTED).map(({ code, name, people }) => ({ code, name, people, full: people >= max }));
  }
  private file(code: string) { return join(this.dir, `${code}.json`); }

  async create(name: string, open = false, /** Código personal de quien la crea. */ token?: string): Promise<Room | null> {
    if (this.known.size >= MAX_ROOMS) return null;
    let code: string;
    do code = Array.from({ length: CODE_LENGTH }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join(''); while (this.known.has(code));
    const room = Room.fresh(code, name, this.people, open, token && ownerIn(code, token));
    this.known.add(code); this.open.set(code, Promise.resolve(room)); this.empty.set(code, Date.now());
    await this.save(room);
    return room;
  }
  /** Alguien entró a jugar: esa sala ya es de alguien. */
  used(code: string) { this.empty.delete(code); }
  /** Borra las que se crearon y nadie usó en un día: si no, un bot ocuparía todos los lugares. */
  async sweep(busy: (code: string) => boolean, now = Date.now()) {
    for (const [code, at] of this.empty) {
      if (now - at < DAY || busy(code)) continue;
      this.empty.delete(code); this.known.delete(code); this.listed.delete(code); this.open.delete(code);
      await this.saving.get(code); this.saving.delete(code); await unlink(this.file(code)).catch(() => {});
    }
  }
  /** Las salas que piden dos personas a la vez se leen una sola vez. */
  get(code: string): Promise<Room | null> {
    if (!this.known.has(code)) return Promise.resolve(null);
    let r = this.open.get(code);
    if (!r) {
      r = readFile(this.file(code), 'utf8').then((t) => new Room(JSON.parse(t) as SavedRoom, this.people)).catch((e) => { console.error(`[sala ${code}]`, e.message); this.open.delete(code); return null; });
      this.open.set(code, r);
    }
    return r;
  }
  /** Escribe aparte y después reemplaza: un corte a la mitad no arruina la sala. */
  save(room: Room): Promise<void> {
    const { code, name, open } = room.state; if (open) this.listed.set(code, { name, at: Date.now() }); else this.listed.delete(code);
    const data = JSON.stringify(room.save()), tmp = `${this.file(code)}.tmp`;
    const job = (this.saving.get(code) ?? Promise.resolve()).then(async () => { await writeFile(tmp, data); await rename(tmp, this.file(code)); })
      .catch((e) => console.error(`[sala ${code}] no se pudo guardar:`, e.message));
    this.saving.set(code, job);
    return job;
  }
  /** Se fue el último: se guarda y se libera la memoria. */
  async close(room: Room) { await this.save(room); if (!room.size) this.open.delete(room.state.code); }
}
