import { tempoOf } from '@la-ofi/core';
import { MPEGDecoder } from 'mpg123-decoder';

/**
 * El ritmo de un video. YouTube no deja escuchar su sonido, así que se busca la canción por su título en el
 * catálogo público de Deezer y se mide el tempo de su fragmento de muestra, que no se guarda.
 */
const MAX_BYTES = 3_000_000, get = (url: string) => fetch(url, { signal: AbortSignal.timeout(8000) });
const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const words = (t: string) => plain(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Sin «(Official Video)», «ft. alguien» ni signos. */
const core = (t: string) => t.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\bm\/?v\b/gi, ' ').replace(/\b(ft|feat|featuring)\b\.?.*$/i, ' ').replace(/\b(official|oficial|music video|video|lyrics?|letra|audio|hd|4k)\b/gi, ' ').replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();

/** Otras versiones suelen ir a otro tempo: solo valen si el video también es una. */
const OTHER = ['remix', 'mashup', 'medley', 'karaoke', 'instrumental', 'cover', 'tribute', 'nightcore', 'slowed', 'sped', 'acoustic', 'acustico', 'acustica'];

export interface Track { title: string; artist: { name: string }; preview: string }
/** Es esa canción si el video nombra al artista (en el título o en el canal) y casi todo el título. */
export function sameSong(video: string, channel: string, t: Track): boolean {
  const all = words(`${video} ${channel}`), text = all.join(''), has = (w: string) => (w.length > 3 ? text.includes(w) : all.includes(w));
  const artist = words(t.artist.name), song = words(core(t.title));
  if (words(t.title).some((w) => OTHER.includes(w) && !all.includes(w))) return false;
  return song.length > 0 && artist.length > 0 && (text.includes(artist.join('')) || artist.every(has)) && song.filter(has).length / song.length >= 0.7;
}

/** null = no se encontró la canción, o no tiene un ritmo claro. */
export async function findTempo(id: string): Promise<number | null> {
  const about = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
  if (!about.ok) return null;
  const { title, author_name: channel = '' } = (await about.json()) as { title?: string; author_name?: string };
  if (!title) return null;
  for (const q of new Set([core(title), core(title.split('|')[0])])) {
    if (!q) continue;
    const found = (await (await get(`https://api.deezer.com/search?limit=10&q=${encodeURIComponent(q)}`)).json()) as { data?: Track[] };
    const song = found.data?.find((t) => t.preview && sameSong(title, channel, t)); if (!song) continue;
    const from = new URL(song.preview); if (from.protocol !== 'https:' || !from.hostname.endsWith('.dzcdn.net')) return null;
    const res = await get(song.preview); if (!res.ok || Number(res.headers.get('content-length')) > MAX_BYTES) return null;
    return measure(new Uint8Array(await res.arrayBuffer()));
  }
  return null;
}
async function measure(mp3: Uint8Array): Promise<number | null> {
  const d = new MPEGDecoder(); await d.ready;
  try {
    const { channelData: [left, right], sampleRate } = d.decode(mp3); if (!left?.length) return null;
    return tempoOf(right ? left.map((v, i) => (v + right[i]) / 2) : left, sampleRate);
  } finally { d.free(); }
}
