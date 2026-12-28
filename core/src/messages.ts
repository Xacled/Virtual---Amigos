import { DESKS, SEATS } from './office';
import type { AvatarLook, ClientMessage, Emote, Facing, TrackId } from './types';

export const TRACKS: { id: TrackId; name: string }[] = [
  { id: 'cumbia', name: 'Cumbia pixelada' }, { id: 'regueton', name: 'Reguetón de oficina' },
  { id: 'synth', name: 'Synth de medianoche' }, { id: 'lofi', name: 'Lo-fi para bajar un cambio' },
];
/** Cantidad de opciones del creador de personajes. */
export const AVATAR_OPTIONS = { skin: 5, hair: 8, style: 10, outfit: 8, color: 8 } as const;
export const MAX = { name: 12, title: 18, room: 24, say: 90 } as const;
/** Código de sala: sin letras ni números que se confundan al leerlos o dictarlos. */
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LENGTH = 6;
export const cleanCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isCode = (v: string) => v.length === CODE_LENGTH && [...v].every((c) => CODE_CHARS.includes(c));

const EMOTES: Emote[] = ['dance', 'wave', 'sip'], FACINGS: Facing[] = ['up', 'down', 'left', 'right'];
export const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? [...v.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '');
const video = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{11}$/.test(v);

/** Valida un mensaje que llega de afuera. Devuelve null si no es válido. */
export function parseMessage(raw: unknown): ClientMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  switch (m.type) {
    case 'player.join': {
      const name = cleanText(m.name, MAX.name), l = (m.look ?? {}) as Record<string, unknown>, look = {} as AvatarLook;
      for (const [k, n] of Object.entries(AVATAR_OPTIONS)) {
        const v = l[k];
        if (!Number.isInteger(v) || (v as number) < 0 || (v as number) >= n) return null;
        look[k as keyof AvatarLook] = v as number;
      }
      if (!name || typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return null;
      const at = Number.isFinite(m.x) && Number.isFinite(m.y) ? { x: m.x as number, y: m.y as number } : {};
      return { type: 'player.join', name, look, token: m.token, ...at };
    }
    case 'player.move':
      return Number.isFinite(m.x) && Number.isFinite(m.y) && FACINGS.includes(m.facing as Facing)
        ? { type: 'player.move', x: m.x as number, y: m.y as number, facing: m.facing as Facing, moving: m.moving === true } : null;
    case 'player.sit': return Number.isInteger(m.seat) && SEATS[m.seat as number] ? { type: 'player.sit', seat: m.seat as number } : null;
    case 'player.emote': return m.emote === null || EMOTES.includes(m.emote as Emote) ? { type: 'player.emote', emote: m.emote as Emote | null } : null;
    case 'player.say': { const text = cleanText(m.text, MAX.say); return text ? { type: 'player.say', text } : null; }
    case 'room.rename': { const name = cleanText(m.name, MAX.room); return name ? { type: 'room.rename', name } : null; }
    case 'desk.claim': return DESKS.some((d) => d.id === m.desk) ? { type: 'desk.claim', desk: m.desk as string, title: cleanText(m.title, MAX.title) } : null;
    case 'desk.leave': return { type: 'desk.leave' };
    case 'playlist.add': return typeof m.url === 'string' && m.url.length <= 500 ? { type: 'playlist.add', url: m.url } : null;
    case 'playlist.remove': case 'music.video': case 'music.failed': return video(m.id) ? { type: m.type, id: m.id } : null;
    case 'music.next': return video(m.id) && Number.isFinite(m.startedAt) ? { type: 'music.next', id: m.id, startedAt: m.startedAt as number } : null;
    case 'music.set': return m.track === null || TRACKS.some((t) => t.id === m.track) ? { type: 'music.set', track: m.track as TrackId | null } : null;
    default: return null;
  }
}
