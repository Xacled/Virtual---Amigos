import { DESKS, SEATS } from './office';
import type { AvatarLook, ClientMessage, Emote, Facing, Reaction, TrackId, VoiceMode, VoiceSignal } from './types';

export const TRACKS: { id: TrackId; name: string }[] = [
  { id: 'cumbia', name: 'Cumbia pixelada' }, { id: 'regueton', name: 'Reguetón de oficina' },
  { id: 'synth', name: 'Synth de medianoche' }, { id: 'lofi', name: 'Lo-fi para bajar un cambio' },
];
/** Cantidad de opciones del creador de personajes. */
export const AVATAR_OPTIONS = { skin: 6, hair: 9, style: 14, outfit: 12, color: 10, pants: 7, extra: 11 } as const;
export const MAX = { name: 12, title: 18, room: 24, say: 90 } as const;
/** Código de sala: sin letras ni números que se confundan al leerlos o dictarlos. */
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LENGTH = 6;
export const cleanCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isCode = (v: string) => v.length === CODE_LENGTH && [...v].every((c) => CODE_CHARS.includes(c));

export const REACTIONS: { id: Reaction; icon: string; name: string }[] = [
  { id: 'laugh', icon: '😂', name: 'Reírte' }, { id: 'love', icon: '❤️', name: 'Mandar un corazón' }, { id: 'clap', icon: '👏', name: 'Aplaudir' }, { id: 'wow', icon: '😮', name: 'Sorprenderte' },
];
/** 'five' no está: necesita a otra persona. */
const EMOTES: Emote[] = ['dance', 'wave', 'sip', ...REACTIONS.map((r) => r.id)], FACINGS: Facing[] = ['up', 'down', 'left', 'right'];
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

/** Valida un mensaje que llega de afuera. Devuelve null si no es válido. */
export function parseMessage(raw: unknown): ClientMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  switch (m.type) {
    case 'player.join': {
      const name = cleanText(m.name, MAX.name), l = (m.look ?? {}) as Record<string, unknown>, look = {} as AvatarLook;
      for (const [k, n] of Object.entries(AVATAR_OPTIONS)) {
        const v = l[k] ?? (k === 'pants' || k === 'extra' ? 0 : null);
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
    case 'player.five': return playerId(m.id) ? { type: 'player.five', id: m.id } : null;
    case 'player.roll': case 'player.kick': case 'player.score': case 'player.fireworks': return { type: m.type };
    case 'player.voice': return m.voice === null || m.voice === 'open' || m.voice === 'muted' ? { type: 'player.voice', voice: m.voice as VoiceMode | null } : null;
    case 'voice.signal': { const data = signal(m.data); return data && playerId(m.to) ? { type: 'voice.signal', to: m.to, data } : null; }
    case 'room.rename': { const name = cleanText(m.name, MAX.room); return name ? { type: 'room.rename', name } : null; }
    case 'desk.claim': return DESKS.some((d) => d.id === m.desk) ? { type: 'desk.claim', desk: m.desk as string, title: cleanText(m.title, MAX.title) } : null;
    case 'desk.leave': return { type: 'desk.leave' };
    case 'playlist.add': case 'film.add': return typeof m.url === 'string' && m.url.length <= 500 ? { type: m.type, url: m.url } : null;
    case 'playlist.remove': case 'film.remove': case 'music.video': case 'music.failed': case 'cinema.play': case 'cinema.failed': return video(m.id) ? { type: m.type, id: m.id } : null;
    case 'music.next': return video(m.id) && Number.isFinite(m.startedAt) ? { type: 'music.next', id: m.id, startedAt: m.startedAt as number } : null;
    case 'cinema.stop': return m.startedAt === undefined ? { type: 'cinema.stop' } : Number.isFinite(m.startedAt) ? { type: 'cinema.stop', startedAt: m.startedAt as number } : null;
    case 'music.set': return m.track === null || TRACKS.some((t) => t.id === m.track) ? { type: 'music.set', track: m.track as TrackId | null } : null;
    default: return null;
  }
}
