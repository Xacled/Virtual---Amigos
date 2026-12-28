import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { randomInt } from 'node:crypto';
import { join } from 'node:path';
import { CODE_CHARS, CODE_LENGTH, Room, type SavedRoom, isCode } from '@la-ofi/core';

const DAY = 86_400_000, KEEP_DAYS = 60, MAX_ROOMS = 1000;

/** Las salas: en memoria mientras hay gente, y en un archivo cada una para la próxima vez. */
export class Rooms {
  private open = new Map<string, Promise<Room | null>>();
  private known = new Set<string>();
  private saving = new Map<string, Promise<void>>();
  constructor(private dir: string) {}

  /** Lee qué salas hay y descarta las que nadie abre hace mucho. */
  async start(now = Date.now()) {
    await mkdir(this.dir, { recursive: true });
    for (const f of await readdir(this.dir)) {
      const code = f.replace(/\.json$/, '');
      if (!f.endsWith('.json') || !isCode(code)) continue;
      if (now - (await stat(this.file(code))).mtimeMs > KEEP_DAYS * DAY) await unlink(this.file(code)); else this.known.add(code);
    }
  }
  private file(code: string) { return join(this.dir, `${code}.json`); }

  async create(name: string): Promise<Room | null> {
    if (this.known.size >= MAX_ROOMS) return null;
    let code: string;
    do code = Array.from({ length: CODE_LENGTH }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join(''); while (this.known.has(code));
    const room = Room.fresh(code, name);
    this.known.add(code); this.open.set(code, Promise.resolve(room));
    await this.save(room);
    return room;
  }
  /** Las salas que piden dos personas a la vez se leen una sola vez. */
  get(code: string): Promise<Room | null> {
    if (!this.known.has(code)) return Promise.resolve(null);
    let r = this.open.get(code);
    if (!r) {
      r = readFile(this.file(code), 'utf8').then((t) => new Room(JSON.parse(t) as SavedRoom)).catch((e) => { console.error(`[sala ${code}]`, e.message); this.open.delete(code); return null; });
      this.open.set(code, r);
    }
    return r;
  }
  /** Escribe aparte y después reemplaza: un corte a la mitad no arruina la sala. */
  save(room: Room): Promise<void> {
    const { code } = room.state, data = JSON.stringify(room.save()), tmp = `${this.file(code)}.tmp`;
    const job = (this.saving.get(code) ?? Promise.resolve()).then(async () => { await writeFile(tmp, data); await rename(tmp, this.file(code)); })
      .catch((e) => console.error(`[sala ${code}] no se pudo guardar:`, e.message));
    this.saving.set(code, job);
    return job;
  }
  /** Se fue el último: se guarda y se libera la memoria. */
  async close(room: Room) { await this.save(room); if (!room.size) this.open.delete(room.state.code); }
}
