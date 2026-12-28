import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PLAYER_H, PLAYER_W, wallScreen } from '../game/wallScreen';
import { useRoom, useStore, useUi } from './hooks';
import { Button } from './kit';

interface YTPlayer { loadVideoById(o: { videoId: string; startSeconds: number }): void; setVolume(v: number): void; seekTo(s: number, ahead: boolean): void; getCurrentTime(): number; getDuration(): number; getVideoData?(): { isLive?: boolean }; destroy(): void }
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
 * El video que ven todos. Se ve en la pantalla del salón, detrás del DJ; si esa pantalla no está a la vista
 * o se pide en grande, pasa a una ventana, porque YouTube pide que el video se vea mientras suena.
 */
export function YoutubeTV() {
  const s = useRoom(), store = useStore(), u = useUi();
  const video = s.lounge.video!, host = useRef<HTMLDivElement>(null), player = useRef<YTPlayer | null>(null), current = useRef(video);
  const [ready, setReady] = useState(false), [offline, setOffline] = useState(false);
  const docked = useSyncExternalStore(wallScreen.subscribe, () => wallScreen.docked), [big, setBig] = useState(false), frame = useRef<HTMLDivElement>(null);
  current.current = video;
  useEffect(() => { wallScreen.attach(frame.current); return () => wallScreen.attach(null); }, []);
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
          onStateChange: (e: { data: number }) => {
            if (e.data === ENDED) store.act({ type: 'music.next', ...current.current });
            // Si tardó en cargar quedó atrasado: se pone a la par de los demás.
            const now = performance.now(), at = offset();
            if (e.data === PLAYING && now - synced > 8000 && !p.getVideoData?.().isLive && Math.abs(p.getCurrentTime() - at) > 2 && at < p.getDuration() - 1) { synced = now; p.seekTo(at, true); }
          },
          onError: (e: { data: number }) => { if (UNPLAYABLE.includes(e.data)) store.act({ type: 'music.failed', id: current.current.id }); },
        },
      });
    }).catch(() => { if (alive) setOffline(true); });
    return () => { alive = false; player.current?.destroy(); player.current = null; };
  }, [store]);

  useEffect(() => { if (ready) player.current!.loadVideoById({ videoId: video.id, startSeconds: offset() > 3 ? offset() : 0 }); }, [ready, video.id, video.startedAt]);
  // Desde el otro piso se escucha bajito.
  useEffect(() => { if (ready) player.current!.setVolume(u.floor === 2 ? 80 : 22); }, [ready, u.floor]);

  const title = s.playlist.find((x) => x.id === video.id)?.title ?? 'YouTube';
  const beside = u.panel ? 'beside' : '';
  // El reproductor nunca se desmonta al cambiar de lugar: si no, el video empezaría de nuevo.
  return <>
    <Mosaic />
    <section className={`tv box ${beside} ${docked ? 'mini' : ''}`} aria-label="Música de YouTube">
      {!docked && <div className="screen">{offline && <p className="note">No se pudo conectar con YouTube. Revisá tu conexión.</p>}</div>}
      <div className="bar-row"><b title={title}>{title}</b>
        {(docked || big) && <Button aria-pressed={big} onClick={() => setBig(!big)}>{big ? 'Achicar' : 'Agrandar'}</Button>}
        <Button onClick={() => store.act({ type: 'music.next', ...video })}>Siguiente</Button></div>
    </section>
    <div className={`yt ${beside} ${docked ? 'docked' : ''}`} ref={frame} hidden={offline}><div className="yt-in" ref={host} /><div className="mosaic" /></div>
  </>;
}
