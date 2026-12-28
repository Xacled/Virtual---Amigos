const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'];

/** Saca el id del video de cualquier link habitual de YouTube, o null. */
export function youtubeId(link: string): string | null {
  let u: URL;
  const raw = link.trim();
  try { u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { return null; }
  if (!HOSTS.includes(u.hostname)) return null;
  const parts = u.pathname.split('/').filter(Boolean);
  const id = u.hostname === 'youtu.be' ? parts[0] : ['shorts', 'embed', 'live', 'v'].includes(parts[0]) ? parts[1] : u.searchParams.get('v');
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
