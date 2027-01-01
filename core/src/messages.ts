import { PETS } from './mascotas';
import { CATCHES, CLOTHES, FREEBIES, GIFTS, TREATS } from './life';
import { HOME_LIST, HOME_SEAT } from './casas';
import { GROUNDS, onSale, type Turn, WALLS } from './muebles';
import { DESKS, SEATS } from './office';
import type { AvatarLook, ClientMessage, Dance, Emote, Facing, HomeId, Reaction, Spot, VoiceMode, VoiceSignal } from './types';

/** Cantidad de opciones del creador de personajes. */
export const AVATAR_OPTIONS = { skin: 6, hair: 21, style: 40, outfit: 90, color: 28, pants: 43, extra: 56, shoes: 43, more: 22, gender: 3, build: 5, height: 11, mood: 8 } as const;
/** Lo que vale cada opción que se sumó después para quien no la eligió: así, los personajes de antes quedan iguales. */
export const AVATAR_DEFAULTS = { pants: 0, extra: 0, shoes: 0, more: 0, gender: 2, build: 2, height: 5, mood: 0 } as const satisfies Partial<AvatarLook>;
export const MAX = { name: 16, title: 18, room: 24, say: 90, bio: 80, /** Cuánta gente se puede silenciar en una sala. */ muted: 100 } as const;
/** Código de sala: sin letras ni números que se confundan al leerlos o dictarlos. */
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LENGTH = 6;
export const cleanCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isCode = (v: string) => v.length === CODE_LENGTH && [...v].every((c) => CODE_CHARS.includes(c));

export const REACTIONS: { id: Reaction; icon: string; name: string }[] = [
  { id: 'laugh', icon: '😂', name: 'Reírte' }, { id: 'love', icon: '❤️', name: 'Mandar un corazón' }, { id: 'clap', icon: '👏', name: 'Aplaudir' }, { id: 'wow', icon: '😮', name: 'Sorprenderte' },
  { id: 'happy', icon: '😊', name: 'Ponerte contento' }, { id: 'think', icon: '🤔', name: 'Pensar' }, { id: 'angry', icon: '😠', name: 'Enojarte' }, { id: 'sad', icon: '😢', name: 'Ponerte triste' },
];
/** 'five' no está: necesita a otra persona. */
/** Todos los bailes, agrupados por estilo de música, como se ven en la mochila. */
export const DANCE_STYLES: { name: string; dances: { id: Dance; name: string }[] }[] = [
  { name: 'Latinos', dances: [{ id: 'cumbia', name: 'Cumbia' }, { id: 'bachata', name: 'Bachata' }, { id: 'salsa', name: 'Salsa' }, { id: 'merengue', name: 'Merengue' }, { id: 'samba', name: 'Samba' }, { id: 'tango', name: 'Tango' }, { id: 'chacha', name: 'Chachachá' }, { id: 'regueton', name: 'Reguetón' }] },
  { name: 'Fiesta', dances: [{ id: 'dance', name: 'Clásico' }, { id: 'disco', name: 'Disco' }, { id: 'ola', name: 'Ola' }, { id: 'shuffle', name: 'Shuffle' }, { id: 'kpop', name: 'K-pop' }] },
  { name: 'Urbanos', dances: [{ id: 'robot', name: 'Robot' }, { id: 'trompo', name: 'Trompo' }, { id: 'hiphop', name: 'Hip hop' }, { id: 'breaker', name: 'Breakdance' }, { id: 'floss', name: 'Floss' }, { id: 'afro', name: 'Afrobeat' }] },
  { name: 'Rock', dances: [{ id: 'pogo', name: 'Pogo' }, { id: 'twist', name: 'Twist' }, { id: 'metal', name: 'Metal' }, { id: 'guitarra', name: 'Guitarra' }, { id: 'charleston', name: 'Charlestón' }] },
  { name: 'Del mundo', dances: [{ id: 'vals', name: 'Vals' }, { id: 'flamenco', name: 'Flamenco' }, { id: 'country', name: 'Country' }, { id: 'cosaco', name: 'Cosaco' }, { id: 'arabe', name: 'Árabe' }, { id: 'bollywood', name: 'Bollywood' }, { id: 'irlandes', name: 'Irlandés' }] },
];
export const DANCES = DANCE_STYLES.flatMap((s) => s.dances);
export const isDance = (e: Emote | null | undefined): e is Dance | 'mix' => e === 'mix' || DANCES.some((d) => d.id === e);
/** Qué baila cada uno en ese tiempo de la música. Al azar, pero todos ven lo mismo y nunca repite el anterior. */
export function danceAt(emote: Dance | 'mix', who: string, beat: number): Dance {
  if (emote !== 'mix') return emote;
  // El salto no puede tener divisores en común con la cantidad de bailes: si no, algunos no saldrían nunca.
  let seed = 0; for (const c of who) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  return DANCES[(seed + Math.floor(beat / 8) * 7) % DANCES.length].id;
}
const EMOTES: Emote[] = [...DANCES.map((d) => d.id), 'mix', 'wave', 'sip', 'laptop', ...REACTIONS.map((r) => r.id)], FACINGS: Facing[] = ['up', 'down', 'left', 'right'];
export const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? [...v.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '');
const video = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{11}$/.test(v);

const playerId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,16}$/.test(v);
function signal(raw: unknown): VoiceSignal | null {
  if (!raw || typeof raw !== 'object') return null;
  const { n, kind, sdp, candidate, mid, line } = raw as Record<string, unknown>;
  if (!playerId(n)) return null;
  if (kind === 'bye') return { n, kind };
  if (kind === 'offer' || kind === 'answer') return typeof sdp === 'string' && sdp.length <= 12_000 ? { n, kind, sdp } : null;
  return kind === 'ice' && typeof candidate === 'string' && candidate.length <= 600
    ? { n, kind, candidate, mid: typeof mid === 'string' ? mid.slice(0, 16) : null, line: Number.isInteger(line) ? (line as number) : null } : null;
}

const itemId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) < 1000;
function spot(raw: unknown): Spot | null {
  if (!raw || typeof raw !== 'object') return null;
  const { level, x, y, turn } = raw as Record<string, unknown>;
  return (level === 1 || level === 2) && [x, y].every((n) => typeof n === 'number' && Number.isInteger(n * 4) && n >= 0 && (n as number) < 50) && [0, 1, 2, 3].includes(turn as number) ? { level, x: x as number, y: y as number, turn: turn as Turn } : null;
}

/** La huella de una persona en una sala. */
const isOwner = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,32}$/.test(v), host = (v: unknown) => (isOwner(v) ? { home: v } : {});
/** Valida un mensaje que llega de afuera. Devuelve null si no es válido. */
export function parseMessage(raw: unknown): ClientMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  switch (m.type) {
    case 'player.join': {
      const name = cleanText(m.name, MAX.name), l = (m.look ?? {}) as Record<string, unknown>, look = {} as AvatarLook;
      for (const [k, n] of Object.entries(AVATAR_OPTIONS)) {
        const v = l[k] ?? AVATAR_DEFAULTS[k as keyof typeof AVATAR_DEFAULTS] ?? null;
        if (!Number.isInteger(v) || (v as number) < 0 || (v as number) >= n) return null;
        look[k as keyof AvatarLook] = v as number;
      }
      if (!name || typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return null;
      const at = Number.isFinite(m.x) && Number.isFinite(m.y) ? { x: m.x as number, y: m.y as number } : {};
      return { type: 'player.join', name, look, token: m.token, ...at, ...host(m.home) };
    }
    case 'player.recall': return typeof m.token === 'string' && /^[\w-]{16,64}$/.test(m.token) ? { type: 'player.recall', token: m.token } : null;
    case 'player.move':
      return Number.isFinite(m.x) && Number.isFinite(m.y) && FACINGS.includes(m.facing as Facing)
        ? { type: 'player.move', x: m.x as number, y: m.y as number, facing: m.facing as Facing, moving: m.moving === true, run: m.run === true, ...host(m.home) } : null;
    case 'player.sit': return Number.isInteger(m.seat) && (SEATS[m.seat as number] || (m.seat as number) >= HOME_SEAT) ? { type: 'player.sit', seat: m.seat as number } : null;
    case 'player.emote': return m.emote === null || EMOTES.includes(m.emote as Emote) ? { type: 'player.emote', emote: m.emote as Emote | null, ...(m.emote === 'sip' && FREEBIES.includes(m.item as string) && { item: m.item as string }) } : null;
    case 'player.say': { const text = cleanText(m.text, MAX.say); return text ? { type: 'player.say', text } : null; }
    case 'player.away': return typeof m.away === 'boolean' ? { type: 'player.away', away: m.away } : null;
    case 'player.pet': return m.pet === null || PETS.some((p) => p.id === m.pet) ? { type: 'player.pet', pet: m.pet as string | null } : null;
    case 'player.five': return playerId(m.id) ? { type: 'player.five', id: m.id } : null;
    case 'player.mute': return Array.isArray(m.owners) && m.owners.length <= MAX.muted && m.owners.every(isOwner) ? { type: 'player.mute', owners: m.owners as string[] } : null;
    case 'room.kick': return playerId(m.id) ? { type: 'room.kick', id: m.id } : null;
    case 'room.pardon': return isOwner(m.owner) ? { type: 'room.pardon', owner: m.owner } : null;
    case 'player.invite': return playerId(m.id) ? { type: 'player.invite', id: m.id } : null;
    case 'player.answer': return playerId(m.id) && typeof m.yes === 'boolean' ? { type: 'player.answer', id: m.id, yes: m.yes } : null;
    case 'player.bio': return typeof m.text === 'string' ? { type: 'player.bio', text: cleanText(m.text, MAX.bio) } : null;
    case 'player.card': return playerId(m.id) ? { type: 'player.card', id: m.id } : null;
    case 'player.roll': case 'player.kick': case 'player.score': case 'player.fireworks': return { type: m.type };
    case 'work.serve': case 'work.order': case 'work.deliver': case 'work.leave': case 'work.cast': case 'work.pull': case 'work.sell': case 'work.task': return { type: m.type };
    case 'work.finish': return Array.isArray(m.answers) && m.answers.length <= 12 && m.answers.every((a) => Number.isInteger(a) && a >= -1 && a < 99) ? { type: 'work.finish', answers: m.answers as number[] } : null;
    case 'work.unhome': return { type: 'work.unhome' };
    case 'work.lock': return typeof m.locked === 'boolean' ? { type: 'work.lock', locked: m.locked } : null;
    case 'work.put': {
      const at = spot(m.at); if (!at) return null;
      return itemId(m.id) ? { type: 'work.put', id: m.id, at } : typeof m.kind === 'string' && onSale(m.kind) ? { type: 'work.put', kind: m.kind, at } : null;
    }
    case 'work.store': case 'work.resell': return itemId(m.id) ? { type: m.type, id: m.id } : null;
    case 'work.paint': return (m.level === 1 || m.level === 2) && (m.part === 'wall' || m.part === 'floor') && (m.style === null || (m.part === 'wall' ? WALLS : GROUNDS).some((f) => f.id === m.style)) ? { type: 'work.paint', level: m.level, part: m.part, style: m.style as string | null } : null;
    case 'work.tidy': return m.how === 'empty' || m.how === 'stock' ? { type: 'work.tidy', how: m.how } : null;
    case 'work.home': return HOME_LIST.some((h) => h.id === m.home) ? { type: 'work.home', home: m.home as HomeId } : null;
    case 'work.buy': return CLOTHES.some((c) => c.id === m.item) ? { type: 'work.buy', item: m.item as string } : null;
    case 'work.treat': return TREATS.some((x) => x.id === m.item) && (m.to === undefined || playerId(m.to)) ? { type: 'work.treat', item: m.item as string, ...(m.to !== undefined && { to: m.to as string }) } : null;
    case 'work.gift': return !playerId(m.to) ? null : CATCHES.some((c) => c.id === m.item) ? { type: 'work.gift', to: m.to, item: m.item as string } : GIFTS.includes(m.coins as number) ? { type: 'work.gift', to: m.to, coins: m.coins as number } : null;
    case 'player.voice': return m.voice === null || m.voice === 'open' || m.voice === 'muted' ? { type: 'player.voice', voice: m.voice as VoiceMode | null } : null;
    case 'voice.signal': { const data = signal(m.data); return data && playerId(m.to) ? { type: 'voice.signal', to: m.to, data } : null; }
    case 'room.open': return typeof m.open === 'boolean' ? { type: 'room.open', open: m.open } : null;
    case 'room.rename': { const name = cleanText(m.name, MAX.room); return name ? { type: 'room.rename', name } : null; }
    case 'desk.claim': return DESKS.some((d) => d.id === m.desk) ? { type: 'desk.claim', desk: m.desk as string, title: cleanText(m.title, MAX.title) } : null;
    case 'desk.leave': return { type: 'desk.leave' };
    case 'playlist.add': case 'film.add': return typeof m.url === 'string' && m.url.length <= 500 ? { type: m.type, url: m.url } : null;
    case 'playlist.remove': case 'film.remove': case 'music.request': case 'music.cancel': case 'music.failed': case 'cinema.play': case 'cinema.failed': return video(m.id) ? { type: m.type, id: m.id } : null;
    case 'music.next': return video(m.id) && Number.isFinite(m.startedAt) ? { type: 'music.next', id: m.id, startedAt: m.startedAt as number } : null;
    case 'music.skip': return video(m.id) && Number.isFinite(m.startedAt) && typeof m.yes === 'boolean' ? { type: 'music.skip', id: m.id, startedAt: m.startedAt as number, yes: m.yes } : null;
    case 'cinema.stop': return m.startedAt === undefined ? { type: 'cinema.stop' } : Number.isFinite(m.startedAt) ? { type: 'cinema.stop', startedAt: m.startedAt as number } : null;
    default: return null;
  }
}
