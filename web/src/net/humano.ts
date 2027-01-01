interface Turnstile { render(box: HTMLElement, o: object): string; remove(id: string): void }
declare global { interface Window { turnstile?: Turnstile } }

/** La clave pública del control de Cloudflare, o nada si el juego no lo usa. */
let site: string | null = null, script: Promise<void> | null = null;
const load = () => (script ??= new Promise<void>((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
  s.onload = () => (window.turnstile ? ok() : no(new Error())); s.onerror = () => { script = null; s.remove(); no(new Error()); }; document.head.append(s);
}));
export function useCheck(key: string | null) { site = key; if (key) void load().catch(() => {}); }

/** Un permiso de un solo uso que dice que hay una persona. Se resuelve solo, de fondo: en Cloudflare va en modo Invisible. */
export async function human(): Promise<string | undefined> {
  if (!site) return undefined;
  const fail = () => new Error('No se pudo comprobar que eres una persona. Si usas un bloqueador, desactívalo aquí y prueba de nuevo.');
  try { await load(); } catch { throw fail(); }
  const box = document.createElement('div'); box.className = 'human-check'; document.body.append(box);
  let id = '', timer = 0, misses = 0;
  try {
    return await new Promise<string>((ok, no) => {
      timer = window.setTimeout(() => no(fail()), 30_000);
      id = window.turnstile!.render(box, { sitekey: site, language: 'es', appearance: 'interaction-only', callback: ok, /* Reintenta solo; se avisa recién a la tercera. */ retry: 'auto', 'retry-interval': 1500, 'error-callback': () => { if (++misses >= 3) no(fail()); return true; }, 'unsupported-callback': () => no(fail()) });
    });
  } finally { clearTimeout(timer); if (id) window.turnstile!.remove(id); box.remove(); }
}
