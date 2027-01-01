import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DoorId } from '@la-ofi/core';

/** Un servicio con el que se puede entrar: las claves que da al registrar el juego, y sus tres direcciones. */
export interface Door { id: string; secret: string; ask: string; scope: string; swap: string; who: string }
export type Doors = Partial<Record<DoorId, Door>>;
const KNOWN: Record<DoorId, Omit<Door, 'id' | 'secret'>> = {
  // A Google y a Discord se les pide lo mínimo para saber que es la misma persona: ni el correo ni los contactos.
  google: { ask: 'https://accounts.google.com/o/oauth2/v2/auth', scope: 'openid', swap: 'https://oauth2.googleapis.com/token', who: '' },
  discord: { ask: 'https://discord.com/oauth2/authorize', scope: 'identify', swap: 'https://discord.com/api/oauth2/token', who: 'https://discord.com/api/users/@me' },
};
/** Los que tienen sus dos claves puestas. Sin claves, el botón no aparece. */
export function doorsFrom(env: NodeJS.ProcessEnv): Doors {
  const out: Doors = {};
  for (const k of ['google', 'discord'] as const) { const id = env[`${k.toUpperCase()}_CLIENT_ID`]?.trim(), secret = env[`${k.toUpperCase()}_CLIENT_SECRET`]?.trim(); if (id && secret) out[k] = { id, secret, ...KNOWN[k] }; }
  return out;
}

/** Cuánto se espera a que alguien vuelva de Google o Discord, y cuántos pueden estar yendo a la vez. */
const WAIT_MS = 10 * 60_000, MAX_TRIPS = 2000;
interface Trip { door: DoorId; state: string; token: string; room: string | null; at: number; /** Ya volvió: el código personal que le toca. */ done?: { token: string; keep: boolean } }
const secret = () => randomBytes(24).toString('base64url');

/** Las cuentas: de qué código personal es cada una. El código es lo que identifica al personaje y a su casa; la cuenta solo lo recuerda. */
export class Accounts {
  private links = new Map<string, string>();
  private trips = new Map<string, Trip>();
  private saving = Promise.resolve();
  constructor(private dir: string, private doors: Doors, private base: string, /** Si ese código ya tiene personaje. */ private known: (token: string) => boolean) {}

  private get file() { return join(this.dir, 'cuentas.json'); }
  async start() {
    let text: string; try { text = await readFile(this.file, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return; throw e; }
    try { this.links = new Map(Object.entries(JSON.parse(text) as Record<string, string>)); } catch { const aside = `${this.file}.dañado-${Date.now()}`; await rename(this.file, aside); console.error('[cuentas] archivo dañado, guardado en', aside); }
    // Las de personajes que ya se borraron por falta de uso no apuntan a nada.
    for (const [k, t] of this.links) if (!this.known(t)) this.links.delete(k);
  }
  private save(): Promise<void> {
    const data = JSON.stringify(Object.fromEntries(this.links)), tmp = `${this.file}.tmp`, job = this.saving.then(async () => { await writeFile(tmp, data); await rename(tmp, this.file); });
    this.saving = job.catch((e) => console.error('[cuentas] no se pudo guardar:', e.message)); return job;
  }
  get open() { return Object.keys(this.doors) as DoorId[]; }
  /** De qué servicio es la cuenta que tiene ese código personal. */
  of(token: string): DoorId | null { for (const [k, t] of this.links) if (t === token) return k.split(':')[0] as DoorId; return null; }

  private back(door: DoorId) { return `${this.base}/api/cuenta/${door}`; }
  /** Empieza el viaje: la dirección adonde ir, y la galleta que reconoce a este navegador cuando vuelva. */
  leave(door: unknown, token: string, room: string | null, now = Date.now()): { url: string; cookie: string } | null {
    const d = typeof door === 'string' && Object.hasOwn(this.doors, door) ? this.doors[door as DoorId] : undefined; if (!d) return null;
    for (const [k, t] of this.trips) if (now - t.at > WAIT_MS) this.trips.delete(k);
    if (this.trips.size >= MAX_TRIPS) this.trips.delete(this.trips.keys().next().value!);
    const pass = secret(), state = secret(); this.trips.set(pass, { door: door as DoorId, state, token, room, at: now });
    const url = new URL(d.ask); for (const [k, v] of Object.entries({ client_id: d.id, redirect_uri: this.back(door as DoorId), response_type: 'code', scope: d.scope, state, ...(door === 'google' && { prompt: 'select_account' }) })) url.searchParams.set(k, v);
    return { url: url.href, cookie: this.cookie(pass, WAIT_MS / 1000) };
  }
  cookie(pass: string, age: number) { return `ofi-viaje=${pass}; Path=/api/cuenta; HttpOnly; SameSite=Lax; Max-Age=${age}${this.base.startsWith('https:') ? '; Secure' : ''}`; }
  private trip(cookies = '', now = Date.now()) { const pass = /(?:^|;\s*)ofi-viaje=([\w-]+)/.exec(cookies)?.[1] ?? '', t = this.trips.get(pass); return t && now - t.at <= WAIT_MS ? { pass, t } : null; }

  /** Volvió de Google o Discord: averigua quién es y a qué personaje le corresponde. Devuelve a qué página mandarlo. */
  async arrive(door: string, asked: URLSearchParams, cookies?: string): Promise<string> {
    const found = this.trip(cookies), to = (how: string) => `/?cuenta=${how}${found?.t.room ? `&sala=${found.t.room}` : ''}`;
    // Sin la galleta y el sello que le dimos al salir, el pedido no lo empezó este navegador.
    if (!found || found.t.done || found.t.door !== door || found.t.state !== asked.get('state')) return to('no');
    const { t, pass } = found, code = asked.get('code'); t.state = secret();
    if (!code) { this.trips.delete(pass); return to('no'); }
    try {
      const key = `${t.door}:${createHash('sha256').update(`cuenta:${t.door}:${await this.ask(t.door, code)}`).digest('hex').slice(0, 32)}`, old = this.links.get(key), taken = this.of(t.token) !== null;
      // Cuenta nueva: se queda con el personaje de este navegador, salvo que ya sea de otra cuenta. Cada personaje es de una sola.
      const token = old ?? (taken ? randomUUID().replaceAll('-', '').padEnd(36, '0') : t.token);
      if (!old) { this.links.set(key, token); try { await this.save(); } catch (e) { this.links.delete(key); throw e; } }
      t.done = { token, keep: token !== t.token && !taken && this.known(t.token) };
      return to('si');
    } catch (e) { console.error(`[cuentas] ${t.door}:`, (e as Error).message); this.trips.delete(pass); return to('no'); }
  }
  /** Cambia el permiso por la identidad: el número que ese servicio le da a la persona. */
  private async ask(door: DoorId, code: string): Promise<string> {
    const d = this.doors[door]!, signal = AbortSignal.timeout(10_000);
    const res = await fetch(d.swap, { method: 'POST', signal, headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: this.back(door), client_id: d.id, client_secret: d.secret }) });
    if (!res.ok) throw new Error(`no aceptó el permiso (${res.status})`);
    const got = (await res.json()) as { id_token?: string; access_token?: string }; let id: unknown;
    if (door === 'google') {
      // Llega directo de Google por una conexión segura: no hace falta revisar la firma, sí que sea para este juego.
      const who = JSON.parse(Buffer.from(String(got.id_token).split('.')[1] ?? '', 'base64url').toString()) as { sub?: unknown; aud?: unknown }; if (who.aud !== d.id) throw new Error('la respuesta no es para este juego'); id = who.sub;
    } else { const r = await fetch(d.who, { signal, headers: { authorization: `Bearer ${got.access_token}` } }); if (!r.ok) throw new Error(`no dijo quién es (${r.status})`); id = ((await r.json()) as { id?: unknown }).id; }
    if (typeof id !== 'string' || !id) throw new Error('no dijo quién es'); return id;
  }
  /** El navegador retira su código personal, una sola vez. */
  collect(cookies?: string) { const f = this.trip(cookies); if (!f?.t.done) return null; this.trips.delete(f.pass); return { ...f.t.done, door: f.t.door }; }
}
