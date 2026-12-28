import { type Player, VOICE, type VoiceSignal, hearing } from '@la-ofi/core';
import type { RoomStore } from './store';

/** Sirven para que dos casas se encuentren en internet. La voz no pasa por ellos: va directo de una a otra. */
const ICE: RTCIceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
/** Se llama un poco antes de llegar a escucharse, y se corta bastante después: así no corta y vuelve al caminar por el borde. */
const CALL = VOICE.far + 3, HANG = VOICE.far + 8, TRIES = 3;
type Status = 'off' | 'asking' | 'on';
interface Meter { node: MediaStreamAudioSourceNode; level: AnalyserNode; until: number }
interface Link { n: string; pc: RTCPeerConnection; audio: HTMLAudioElement; sender: RTCRtpSender | null; sending: MediaStreamTrack | null; meter: Meter | null; queue: RTCIceCandidateInit[]; work: Promise<unknown> }
export interface VoiceState { status: Status; muted: boolean; /** Entró sin micrófono: solo escucha. */ deaf: boolean; error: string | null; talking: ReadonlySet<string>; failed: ReadonlySet<string>; silenced: ReadonlySet<string> }
const OFF: VoiceState = { status: 'off', muted: false, deaf: false, error: null, talking: new Set(), failed: new Set(), silenced: new Set() };

/** La charla con quienes están cerca. Cada par de personas se conecta directo; llama siempre la de id menor. */
export class VoiceChat {
  state: VoiceState = OFF;
  private links = new Map<string, Link>();
  private tries = new Map<string, { n: number; next: number }>();
  private mic: MediaStreamTrack | null = null;
  private micMeter: Meter | null = null;
  private ctx: AudioContext | null = null;
  private me: string | null = null;
  private timer = 0;
  private listeners = new Set<() => void>();
  constructor(private store: RoomStore) { store.onSignal = (from, data) => this.receive(from, data); store.subscribe(() => this.sync()); }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  private set(p: Partial<VoiceState>) { this.state = { ...this.state, ...p }; for (const f of this.listeners) f(); }

  /** Hay que llamarla desde un clic, para que el navegador deje sonar. */
  async join() {
    if (this.state.status !== 'off') return;
    this.set({ ...OFF, status: 'asking' });
    this.ctx = new AudioContext(); void this.ctx.resume();
    let mic: MediaStreamTrack | null = null, error: string | null = null;
    try {
      if (!navigator.mediaDevices) throw new Error();
      mic = (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })).getAudioTracks()[0];
    } catch (e) {
      const name = (e as Error).name;
      error = name === 'NotAllowedError' ? 'El navegador no dejó usar el micrófono. Por ahora solo escuchás.' : name === 'NotFoundError' ? 'No encontré ningún micrófono. Por ahora solo escuchás.' : 'No se pudo prender el micrófono. Por ahora solo escuchás.';
    }
    // Salió de la sala mientras el navegador preguntaba.
    if ((this.state.status as Status) !== 'asking' || !this.store.me) { mic?.stop(); this.leave(); return; }
    this.mic = mic;
    if (mic) { this.micMeter = this.meter(new MediaStream([mic])); mic.onended = () => { this.set({ deaf: true, muted: true, error: 'Se desconectó el micrófono. Por ahora solo escuchás.' }); this.announce(); }; }
    this.set({ status: 'on', muted: !mic, deaf: !mic, error });
    this.me = null; this.timer = window.setInterval(() => this.levels(), 100);
    this.sync();
  }
  leave() {
    if (this.state.status === 'off') return;
    clearInterval(this.timer);
    for (const id of [...this.links.keys()]) this.hang(id, true);
    if (this.mic) this.mic.onended = null;
    this.mic?.stop(); this.mic = this.micMeter = null; this.tries.clear();
    void this.ctx?.close(); this.ctx = null; this.me = null;
    this.set(OFF);
    if (this.store.me) this.store.act({ type: 'player.voice', voice: null });
  }
  mute(muted: boolean) { if (this.state.status !== 'on' || !this.mic || this.state.deaf) return; this.mic.enabled = !muted; this.set({ muted }); this.announce(); }
  silence(id: string) { const s = new Set(this.state.silenced); if (!s.delete(id)) s.add(id); this.set({ silenced: s }); this.sync(); }
  private announce() { this.store.act({ type: 'player.voice', voice: this.state.muted ? 'muted' : 'open' }); }

  /** Acomoda las conexiones y los volúmenes a dónde está cada uno. */
  private sync() {
    if (this.state.status === 'off') return;
    const { store } = this;
    if (store.connection === 'idle' || store.connection === 'missing' || store.connection === 'full') return this.leave();
    if (this.state.status !== 'on') return;
    if (store.me !== this.me) {
      // Tras un corte uno vuelve con otro id: las llamadas empiezan de nuevo.
      for (const id of [...this.links.keys()]) this.hang(id, false);
      this.tries.clear(); this.me = store.me;
      if (this.state.failed.size) this.set({ failed: new Set() });
      if (this.me) this.announce();
    }
    const me = store.players.find((p) => p.id === this.me);
    if (!me) return;
    const all = new Map(store.players.filter((p) => p.voice && p.id !== me.id).map((p) => [p.id, p]));
    for (const id of [...this.links.keys()]) if (!all.has(id)) this.hang(id, false);
    for (const [id, p] of all) {
      const link = this.links.get(id), far = Math.hypot(p.x - me.x, p.y - me.y), volume = hearing(me, p);
      if (me.id < id) {
        if (link && far > HANG) this.hang(id, true);
        else if (!link && far < CALL && this.mayCall(id)) this.call(id);
      }
      const l = this.links.get(id); if (!l) continue;
      l.audio.volume = this.state.silenced.has(id) ? 0 : volume;
      // En iPhone el volumen no se puede tocar: al menos calla a quien no se debería oír.
      l.audio.muted = l.audio.volume === 0;
      this.feed(l, volume > 0);
    }
  }
  /** A quien no puede escucharte directamente no se le manda tu voz. */
  private feed(l: Link, on: boolean) {
    const track = on ? this.mic : null;
    if (!l.sender || l.sending === track) return;
    l.sending = track; l.sender.replaceTrack(track).catch(() => {});
  }
  private mayCall(id: string) { const t = this.tries.get(id); return !t || (t.n < TRIES && performance.now() > t.next); }

  private link(id: string, n: string): Link {
    this.hang(id, false);
    const pc = new RTCPeerConnection({ iceServers: ICE }), audio = new Audio(), l: Link = { n, pc, audio, sender: null, sending: null, meter: null, queue: [], work: Promise.resolve() };
    audio.autoplay = true; audio.volume = 0; this.links.set(id, l);
    const mine = () => this.links.get(id) === l;
    pc.onicecandidate = ({ candidate: c }) => { if (c && mine()) this.signal(id, { n, kind: 'ice', candidate: c.candidate, mid: c.sdpMid, line: c.sdpMLineIndex }); };
    pc.ontrack = ({ track }) => { if (!mine()) return; const s = new MediaStream([track]); audio.srcObject = s; audio.play().catch(() => {}); l.meter = this.meter(s); this.sync(); };
    pc.onconnectionstatechange = () => {
      if (!mine()) return;
      if (pc.connectionState === 'connected') { this.tries.delete(id); this.mark(id, false); }
      if (pc.connectionState === 'failed') { this.hang(id, true); this.missed(id); }
    };
    return l;
  }
  private missed(id: string) { const n = (this.tries.get(id)?.n ?? 0) + 1; this.tries.set(id, { n, next: performance.now() + n * 4000 }); if (n >= TRIES || this.me! > id) this.mark(id, true); }
  private mark(id: string, bad: boolean) { if (this.state.failed.has(id) === bad) return; const s = new Set(this.state.failed); if (bad) s.add(id); else s.delete(id); this.set({ failed: s }); }
  /** Vuelve a intentar con quienes no se pudo. */
  retry() { this.tries.clear(); this.set({ failed: new Set() }); this.sync(); }

  private call(id: string) {
    const l = this.link(id, crypto.getRandomValues(new Uint32Array(1))[0].toString(36));
    l.sender = l.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
    this.run(id, l, async () => { await l.pc.setLocalDescription(); this.signal(id, { n: l.n, kind: 'offer', sdp: l.pc.localDescription!.sdp }); });
  }
  /** Los pasos de una llamada van en fila. Si uno falla, se corta y se reintenta. */
  private run(id: string, l: Link, step: () => Promise<void>) { l.work = l.work.then(() => (this.links.get(id) === l ? step() : undefined)).catch(() => { if (this.links.get(id) === l) { this.hang(id, true); this.missed(id); } }); }
  private receive(from: string, m: VoiceSignal) {
    if (this.state.status !== 'on' || !this.me || !this.store.players.some((p) => p.id === from)) return;
    if (m.kind === 'offer') {
      if (from > this.me) return;
      const l = this.link(from, m.n);
      this.run(from, l, async () => {
        await l.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        const t = l.pc.getTransceivers()[0]; t.direction = 'sendrecv'; l.sender = t.sender;
        await l.pc.setLocalDescription(); this.signal(from, { n: l.n, kind: 'answer', sdp: l.pc.localDescription!.sdp });
        await this.flush(l); this.sync();
      });
      return;
    }
    const l = this.links.get(from);
    if (!l || l.n !== m.n) return;
    if (m.kind === 'bye') { this.hang(from, false); const t = this.tries.get(from); this.tries.set(from, { n: t?.n ?? 0, next: performance.now() + 1500 }); }
    else if (m.kind === 'answer') this.run(from, l, async () => { await l.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); await this.flush(l); });
    else if (m.kind === 'ice') { l.queue.push({ candidate: m.candidate, sdpMid: m.mid, sdpMLineIndex: m.line }); this.run(from, l, () => this.flush(l)); }
  }
  /** Las direcciones que llegan antes de tiempo esperan. Una que no sirve no corta la llamada. */
  private async flush(l: Link) { if (l.pc.remoteDescription) for (const c of l.queue.splice(0)) await l.pc.addIceCandidate(c).catch(() => {}); }
  private signal(to: string, data: VoiceSignal) { this.store.send({ type: 'voice.signal', to, data }); }
  private hang(id: string, tell: boolean) {
    const l = this.links.get(id); if (!l) return;
    this.links.delete(id); if (tell) this.signal(id, { n: l.n, kind: 'bye' });
    l.meter?.node.disconnect(); l.audio.pause(); l.audio.srcObject = null; l.pc.close();
  }

  /* ───────── Quién está hablando ───────── */
  private meter(s: MediaStream): Meter { const node = this.ctx!.createMediaStreamSource(s), level = this.ctx!.createAnalyser(); level.fftSize = 512; node.connect(level); return { node, level, until: 0 }; }
  private levels() {
    const now = performance.now(), talking = new Set<string>(), buf = new Float32Array(512);
    const loud = (m: Meter | null) => {
      if (!m) return false;
      m.level.getFloatTimeDomainData(buf); let sum = 0; for (const v of buf) sum += v * v;
      if (Math.sqrt(sum / buf.length) > 0.015) m.until = now + 350;
      return now < m.until;
    };
    if (this.me && !this.state.muted && loud(this.micMeter)) talking.add(this.me);
    for (const [id, l] of this.links) if (loud(l.meter) && l.audio.volume > 0) talking.add(id);
    const old = this.state.talking;
    if (old.size !== talking.size || [...talking].some((id) => !old.has(id))) this.set({ talking });
    this.sync();
  }
  markOf(p: Player) { return !p.voice ? '' as const : this.state.talking.has(p.id) ? 'talking' as const : p.voice; }
}
