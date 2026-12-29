import type { RoomStore } from '../net/store';
import { musicBox } from '../ui/music';

/** Pulso para los videos a los que todavía nadie les marcó el ritmo. */
const FREE = 112;

/** En qué tiempo de la música vamos. La pista, las luces y los que bailan miran este reloj. */
class Beat {
  private player: { id: string; time: () => number } | null = null;
  private t = 0; private seen = 0;
  /** El reproductor de YouTube avisa cuál es y por qué segundo va. */
  attach(p: { id: string; time: () => number } | null) { this.player = p; this.seen = 0; }
  /** Segundo exacto del video. YouTube lo informa a saltos y con atraso: entre aviso y aviso se sigue de largo. */
  videoTime(): number | null {
    if (!this.player) return null;
    const now = performance.now(), said = this.player.time() || 0, guess = this.t + (now - this.seen) / 1000;
    this.t = !this.seen || Math.abs(said - guess) > 0.6 ? said : said > guess ? guess + (said - guess) * 0.4 : guess - Math.max(0, guess - said - 0.3) * 0.2;
    this.seen = now; return this.t;
  }
  /** Tiempos desde el comienzo, con decimales. null = no suena nada. */
  position(store: RoomStore): number | null {
    const l = store.state?.lounge; if (!l) return null;
    if (l.track) return musicBox.beats(l.track) ?? (store.now() / 60_000) * musicBox.bpm(l.track);
    if (!l.video) return null;
    const { id, startedAt } = l.video, song = store.state!.playlist.find((x) => x.id === id), t = (this.player?.id === id ? this.videoTime() : null) ?? (store.now() - startedAt) / 1000, k = song?.beat ?? { bpm: FREE, at: 0 };
    return Math.max(0, ((t - k.at) * k.bpm) / 60 + 1024);
  }
}
export const beat = new Beat();
