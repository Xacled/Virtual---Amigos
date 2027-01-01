import type { IncomingMessage } from 'node:http';
import { isIPv6 } from 'node:net';

/** Cuántas veces puede hacer algo cada visitante en un rato. */
export class Limit {
  private seen = new Map<string, { n: number; from: number }>();
  constructor(private max: number, private span: number) {}
  /** Cuenta una vez más. Falso si ya se pasó. */
  ok(who: string, now = Date.now()): boolean {
    const s = this.seen.get(who);
    if (!s || now - s.from >= this.span) { if (this.seen.size > 5000) this.sweep(now); this.seen.set(who, { n: 1, from: now }); return true; }
    if (s.n >= this.max) return false;
    s.n++; return true;
  }
  sweep(now = Date.now()) { for (const [k, s] of this.seen) if (now - s.from >= this.span) this.seen.delete(k); }
}

/** De dónde viene un pedido. En Render todo pasa por Cloudflare, que escribe ahí la dirección real y pisa la que invente el visitante. */
export function visitorOf(req: IncomingMessage, behindProxy: boolean): string {
  const said = behindProxy && (String(req.headers['cf-connecting-ip'] ?? '').trim() || String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim()), ip = (said || req.socket.remoteAddress || '').replace(/^::ffff:(?=\d+\.)/i, '');
  if (!isIPv6(ip)) return ip;
  // A cada casa le dan millones de direcciones de las nuevas: cuentan todas como una.
  const [head, tail] = ip.toLowerCase().split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [], all = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':');
}

/** El control de Cloudflare (Turnstile) para saber que hay una persona. Sin sus dos claves no se usa. */
export interface Check { site: string; secret: string; url?: string }
export function checkFrom(env: NodeJS.ProcessEnv): Check | undefined {
  const site = env.TURNSTILE_SITE_KEY?.trim(), secret = env.TURNSTILE_SECRET_KEY?.trim(); return site && secret ? { site, secret } : undefined;
}
export async function isHuman(c: Check, pass: unknown, ip: string): Promise<boolean> {
  if (typeof pass !== 'string' || !pass || pass.length > 2048) return false;
  try {
    const res = await fetch(c.url ?? 'https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', signal: AbortSignal.timeout(8000), body: new URLSearchParams({ secret: c.secret, response: pass, ...(ip.includes('.') && { remoteip: ip }) }) });
    const r = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (!r.success && r['error-codes']?.some((e) => /secret|internal/.test(e))) console.error('[antibots] Cloudflare contestó:', r['error-codes'].join(', '));
    return r.success === true;
  } catch (e) {
    // Si Cloudflare no contesta, se juega igual: quedan los topes por visitante.
    console.error('[antibots] Cloudflare no contesta:', (e as Error).message); return true;
  }
}
