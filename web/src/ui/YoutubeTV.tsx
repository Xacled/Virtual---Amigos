import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PLAYER_H, PLAYER_W, wallScreen } from '../game/wallScreen';
import { beat } from '../game/beat';
import { useRoom, useStore, useUi } from './hooks';
import { Button } from './kit';
import { hearsMusic, ui } from './state';

interface YTPlayer { loadVideoById(o: { videoId: string; startSeconds: number }): void; setVolume(v: number): void; mute(): void; unMute(): void; seekTo(s: number, ahead: boolean): void; getCurrentTime(): number; getDuration(): number; getVideoData?(): { isLive?: boolean }; destroy(): void; setOption?(module: string, option: string, value: object): void; unloadModule?(module: string): void }
interface YTApi { Player: new (el: HTMLElement, o: object) => YTPlayer }
declare global { interface Window { YT?: YTApi; onYouTubeIframeAPIReady?: () => void } }

let api: Promise<YTApi> | null = null;
/** Carga el reproductor oficial solo cuando hace falta. */
const loadApi = () => (api ??= new Promise<YTApi>((ok, fail) => {
  if (window.YT?.Player) { ok(window.YT); return; }
  window.onYouTubeIframeAPIReady = () => ok(window.YT!);
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { api = null; s.remove(); fail(new Error('sin conexión')); };
  document.head.append(s);
}));
const ENDED = 0, PLAYING = 1;
/** Video inexistente, privado o que no permite reproducirse en otros sitios. */
const UNPLAYABLE = [2, 100, 101, 150];

/** YouTube prende los subtítulos según la cuenta de cada uno, y no hay un ajuste oficial para apagarlos: se sacan apenas los carga. */
const noCaptions = (p: YTPlayer) => { try { p.setOption?.('captions', 'track', {}); p.unloadModule?.('captions'); } catch { /* este video no tiene */ } };

/** Mosaico: toma un punto por cuadro de 5×5 y lo estira hasta llenarlo. */
const Mosaic = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
    <filter id="mosaic" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width={PLAYER_W} height={PLAYER_H} colorInterpolationFilters="sRGB">
      <feFlood x="2" y="2" width="1" height="1" /><feComposite x="0" y="0" width="5" height="5" /><feTile result="dots" />
      <feComposite in="SourceGraphic" in2="dots" operator="in" /><feMorphology operator="dilate" radius="2" />
    </filter>
  </svg>
);

/**
 * El video que ven todos. Se ve en las pantallas del mapa; mientras no hay ninguna a la vista queda detrás
 * del mapa. La música se escucha solo adentro de la discoteca o del Salón de Fiestas. Adentro del cine, el «Modo cine» lo muestra grande en el medio.
 */
export function YoutubeTV({ channel, video }: { channel: 'lounge' | 'cine'; video: { id: string; startedAt: number } }) {
  const s = useRoom(), store = useStore(), u = useUi();
  const cine = channel === 'cine', where = useRef(channel); where.current = channel;
  const host = useRef<HTMLDivElement>(null), player = useRef<YTPlayer | null>(null), current = useRef(video);
  const [ready, setReady] = useState(false), [offline, setOffline] = useState(false);
  const docked = useSyncExternalStore(wallScreen.subscribe, () => wallScreen.docked), [wide, setBig] = useState(false), big = wide && cine, frame = useRef<HTMLDivElement>(null);
  current.current = video;
  useEffect(() => { wallScreen.attach(frame.current); return () => wallScreen.attach(null); }, []);
  useLayoutEffect(() => { wallScreen.sharp = cine; }, [cine]);
  useEffect(() => { if (!cine) setBig(false); }, [cine]);
  useEffect(() => {
    if (!big) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setBig(false); } };
    addEventListener('keydown', esc, true); return () => removeEventListener('keydown', esc, true);
  }, [big]);
  useEffect(() => { wallScreen.wanted = !big && !offline; }, [big, offline]);
  const offset = () => Math.max(0, (store.now() - current.current.startedAt) / 1000);

  useEffect(() => {
    let alive = true, synced = -Infinity;
    loadApi().then((YT) => {
      if (!alive) return;
      const el = document.createElement('div');
      host.current!.append(el);
      const p = new YT.Player(el, {
        host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => { if (alive) { player.current = p; setReady(true); } },
          onApiChange: () => noCaptions(p),
          onStateChange: (e: { data: number }) => {
            if (e.data === PLAYING) noCaptions(p);
            if (e.data === ENDED) store.act(where.current === 'cine' ? { type: 'cinema.stop', startedAt: current.current.startedAt } : { type: 'music.next', ...current.current });
            // Si tardó en cargar quedó atrasado: se pone a la par de los demás.
            const now = performance.now(), at = offset();
            if (e.data === PLAYING && now - synced > 8000 && !p.getVideoData?.().isLive && Math.abs(p.getCurrentTime() - at) > 2 && at < p.getDuration() - 1) { synced = now; p.seekTo(at, true); }
          },
          onError: (e: { data: number }) => { if (UNPLAYABLE.includes(e.data)) store.act({ type: where.current === 'cine' ? 'cinema.failed' : 'music.failed', id: current.current.id }); },
        },
      });
    }).catch(() => { if (alive) setOffline(true); });
    return () => { alive = false; player.current?.destroy(); player.current = null; };
  }, [store]);

  useEffect(() => { if (ready) player.current!.loadVideoById({ videoId: video.id, startSeconds: offset() > 3 ? offset() : 0 }); }, [ready, video.id, video.startedAt]);
  useEffect(() => { if (!ready || cine) return; beat.attach({ id: video.id, time: () => player.current?.getCurrentTime() ?? 0 }); return () => beat.attach(null); }, [ready, cine, video.id, video.startedAt]);
  // Afuera se calla pero sigue corriendo. En iPhone el volumen no se puede tocar, por eso además se silencia.
  const loud = cine || hearsMusic(u.place);
  useEffect(() => { if (!ready) return; const p = player.current!; p.setVolume(loud ? 80 : 0); if (loud) p.unMute(); else p.mute(); }, [ready, loud]);

  const title = (cine ? s.films : s.playlist).find((x) => x.id === video.id)?.title ?? 'YouTube';
  // El reproductor nunca se desmonta al cambiar de lugar: si no, el video empezaría de nuevo.
  return <>
    <Mosaic />
    {big && <div className="cine-dark" onClick={() => setBig(false)} />}
    {(cine || offline) && u.panel !== 'map' && <section className={`tv box skin ${big ? 'cine' : ''}`} aria-label={cine ? 'Película' : 'Música de YouTube'}>
      <div className="bar-row"><b title={title}>{offline ? 'Sin conexión con YouTube' : title}</b>
        {!offline && <Button tone={big ? undefined : 'main'} onClick={() => setBig(!big)}>{big ? 'Cerrar' : 'Modo cine'}</Button>}
        {cine && !big && <Button onClick={() => ui.open('cine')}>Cambiar</Button>}</div>
    </section>}
    <div className={`yt ${docked ? 'docked' : ''} ${cine ? 'sharp' : ''} ${big ? 'cine' : ''}`} ref={frame} hidden={offline}><div className="yt-in" ref={host} /><div className="mosaic" /></div>
  </>;
}
