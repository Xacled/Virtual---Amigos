import { type Player, VOICE, type VoiceSignal, hearing } from '@la-ofi/core';
import type { RoomStore } from './store';

/** Sirven para que dos casas se encuentren en internet. La voz va directo de una a otra; mientras no se pueda, pasa por el servidor del juego. En las salas de la lista va siempre por el servidor: directo, cualquiera podría ver la dirección de otro. */
const ICE: RTCIceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
/** Se llama un poco antes de llegar a escucharse, y se corta bastante después: así no corta y vuelve al caminar por el borde. */
const CALL = VOICE.far + 3, HANG = VOICE.far + 8, TRIES = 3;
type Status = 'off' | 'asking' | 'on';
/** Voz de alguien que llega por el servidor. */
interface Relay { play: AudioWorkletNode; gain: GainNode; meter: Meter }
interface Meter { node: AudioNode; level: AnalyserNode; until: number }
interface Link { n: string; pc: RTCPeerConnection; audio: HTMLAudioElement; sender: RTCRtpSender | null; sending: MediaStreamTrack | null; meter: Meter | null; queue: RTCIceCandidateInit[]; work: Promise<unknown> }
export interface VoiceState { status: Status; muted: boolean; /** Entró sin micrófono: solo escucha. */ deaf: boolean; error: string | null; talking: ReadonlySet<string> }
const OFF: VoiceState = { status: 'off', muted: false, deaf: false, error: null, talking: new Set() };

/** La charla con quienes están cerca. Cada par de personas se conecta directo; llama siempre la de id menor. */
export class VoiceChat {
  state: VoiceState = OFF;
  private links = new Map<string, Link>();
  private tries = new Map<string, { n: number; next: number }>();
  private relays = new Map<string, Relay>();
  /** A quiénes les va tu voz por el servidor. */
  private through: string[] = [];
  private tap: AudioWorkletNode | null = null;
  private worklet: Promise<boolean> = Promise.resolve(false);
  private mic: MediaStreamTrack | null = null;
  private micMeter: Meter | null = null;
  private ctx: AudioContext | null = null;
  private me: string | null = null;
  private timer = 0;
  private listeners = new Set<() => void>();
  constructor(private store: RoomStore) { store.onSignal = (from, data) => this.receive(from, data); store.onVoice = (from, sound) => this.hear(from, sound); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => this.wake(), true); store.subscribe(() => this.sync()); }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  private set(p: Partial<VoiceState>) { this.state = { ...this.state, ...p }; for (const f of this.listeners) f(); }

  /** Hay que llamarla desde un clic, para que el navegador deje sonar. */
  async join() {
    if (this.state.status !== 'off') return;
    this.set({ ...OFF, status: 'asking' });
    const ctx = (this.ctx = new AudioContext()); void ctx.resume();
    this.worklet = ctx.audioWorklet ? ctx.audioWorklet.addModule('/voz.js').then(() => true, () => false) : Promise.resolve(false);
    let mic: MediaStreamTrack | null = null, error: string | null = null;
    try {
      if (!navigator.mediaDevices) throw new Error();
      mic = (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })).getAudioTracks()[0];
    } catch (e) {
      const name = (e as Error).name;
      error = name === 'NotAllowedError' ? 'El navegador no dejó usar el micrófono. Por ahora solo escuchas.' : name === 'NotFoundError' ? 'No encontré ningún micrófono. Por ahora solo escuchas.' : 'No se pudo encender el micrófono. Por ahora solo escuchas.';
    }
    // Salió de la sala mientras el navegador preguntaba.
    if ((this.state.status as Status) !== 'asking' || !this.store.me) { mic?.stop(); this.leave(); return; }
    this.mic = mic;
    if (mic) { this.micMeter = this.meter(new MediaStream([mic])); mic.onended = () => { this.set({ deaf: true, muted: true, error: 'Se desconectó el micrófono. Por ahora solo escuchas.' }); this.announce(); }; }
    this.set({ status: 'on', muted: !mic, deaf: !mic, error });
    this.me = null; this.timer = window.setInterval(() => this.levels(), 100);
    this.sync();
    if (mic && (await this.worklet) && this.ctx === ctx) this.listen(ctx, mic);
  }
  /** Corta el micrófono en paquetes, por si hay que mandarlos por el servidor. */
  private listen(ctx: AudioContext, mic: MediaStreamTrack) {
    const tap = (this.tap = new AudioWorkletNode(ctx, 'mic', { numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' })); let until = 0;
    ctx.createMediaStreamSource(new MediaStream([mic])).connect(tap); tap.connect(ctx.destination); // Sin salida, algunos navegadores no lo hacen andar. No suena: solo escribe silencio.
    tap.port.onmessage = ({ data }: MessageEvent<{ bytes: Uint8Array; level: number }>) => {
      const now = performance.now(); if (data.level > 0.004) until = now + 600;
      if (now < until && !this.state.muted && this.through.length) this.store.sendVoice(this.through, data.bytes);
    };
  }
  private async hear(from: string, sound: Uint8Array<ArrayBuffer>) {
    const { ctx } = this; if (this.state.status !== 'on' || !ctx || this.links.get(from)?.pc.connectionState === 'connected') return;
    let r = this.relays.get(from);
    if (!r) {
      if (!(await this.worklet) || this.ctx !== ctx) return;
      r = this.relays.get(from);
      if (!r) { const play = new AudioWorkletNode(ctx, 'speaker', { numberOfInputs: 0, outputChannelCount: [1] }), gain = ctx.createGain(); gain.gain.value = 0; play.connect(gain).connect(ctx.destination); this.relays.set(from, (r = { play, gain, meter: this.watch(play) })); this.sync(); }
    }
    r.play.port.postMessage(sound, [sound.buffer]);
  }
  private drop(id: string) { const r = this.relays.get(id); if (!r) return; this.relays.delete(id); r.play.port.postMessage(null); r.play.disconnect(); r.gain.disconnect(); }
  /** Algunos navegadores no dejan sonar nada hasta el próximo toque. */
  private wake() { if (this.state.status !== 'on') return; if (this.ctx?.state !== 'running') void this.ctx?.resume(); for (const l of this.links.values()) if (l.audio.srcObject && l.audio.paused) l.audio.play().catch(() => {}); }
  leave() {
    if (this.state.status === 'off') return;
    clearInterval(this.timer);
    for (const id of [...this.links.keys()]) this.hang(id, true);
    for (const id of [...this.relays.keys()]) this.drop(id);
    this.tap?.disconnect(); this.tap = null; this.through = [];
    if (this.mic) this.mic.onended = null;
    this.mic?.stop(); this.mic = this.micMeter = null; this.tries.clear();
    void this.ctx?.close(); this.ctx = null; this.me = null;
    this.set(OFF);
    if (this.store.me) this.store.act({ type: 'player.voice', voice: null });
  }
  mute(muted: boolean) { if (this.state.status !== 'on' || !this.mic || this.state.deaf) return; this.mic.enabled = !muted; this.set({ muted }); this.announce(); }
  private announce() { this.store.act({ type: 'player.voice', voice: this.state.muted ? 'muted' : 'open' }); }

  /** Acomoda las conexiones y los volúmenes a dónde está cada uno. */
  private sync() {
    if (this.state.status === 'off') return;
    const { store } = this;
    if (store.connection === 'idle' || store.connection === 'missing' || store.connection === 'full' || store.connection === 'out' || store.connection === 'moved') return this.leave();
    if (this.state.status !== 'on') return;
    if (store.me !== this.me) {
      // Tras un corte uno vuelve con otro id: las llamadas empiezan de nuevo.
      for (const id of [...this.links.keys()]) this.hang(id, false);
      for (const id of [...this.relays.keys()]) this.drop(id);
      this.tries.clear(); this.me = store.me;
      if (this.me) this.announce();
    }
    const me = store.players.find((p) => p.id === this.me);
    if (!me) return;
    const all = new Map(store.players.filter((p) => p.voice && p.id !== me.id).map((p) => [p.id, p]));
    for (const id of [...this.links.keys()]) if (!all.has(id)) this.hang(id, false);
    for (const id of [...this.relays.keys()]) if (!all.has(id)) this.drop(id);
    const through: string[] = [], guarded = !!store.state?.guarded;
    for (const [id, p] of all) {
      const link = this.links.get(id), far = Math.hypot(p.x - me.x, p.y - me.y), volume = hearing(me, p);
      if (guarded) { if (link) this.hang(id, false); } else if (me.id < id) {
        if (link && far > HANG) this.hang(id, true);
        else if (!link && far < CALL && this.mayCall(id)) this.call(id);
      }
      const l = this.links.get(id), direct = l?.pc.connectionState === 'connected', r = this.relays.get(id);
      if (!direct && volume > 0) through.push(id);
      if (r) r.gain.gain.value = direct || store.muted.has(p.owner) ? 0 : volume;
      if (!l) continue;
      l.audio.volume = store.muted.has(p.owner) ? 0 : volume;
      // En iPhone el volumen no se puede tocar: al menos calla a quien no se debería oír.
      l.audio.muted = l.audio.volume === 0;
      this.feed(l, volume > 0);
    }
    this.through = through;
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
      if (pc.connectionState === 'connected') { this.tries.delete(id); this.sync(); }
      if (pc.connectionState === 'failed') { this.hang(id, true); this.missed(id); }
    };
    // Si del otro lado nadie contesta, el navegador esperaría para siempre.
    setTimeout(() => { if (mine() && pc.connectionState !== 'connected') { this.hang(id, true); this.missed(id); } }, 20_000);
    return l;
  }
  private missed(id: string) { const n = (this.tries.get(id)?.n ?? 0) + 1; this.tries.set(id, { n, next: performance.now() + n * 4000 }); }
  private call(id: string) {
    const l = this.link(id, crypto.getRandomValues(new Uint32Array(1))[0].toString(36));
    l.sender = l.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
    this.run(id, l, async () => { await l.pc.setLocalDescription(); this.signal(id, { n: l.n, kind: 'offer', sdp: l.pc.localDescription!.sdp }); });
  }
  /** Los pasos de una llamada van en fila. Si uno falla, se corta y se reintenta. */
  private run(id: string, l: Link, step: () => Promise<void>) { l.work = l.work.then(() => (this.links.get(id) === l ? step() : undefined)).catch(() => { if (this.links.get(id) === l) { this.hang(id, true); this.missed(id); } }); }
  private receive(from: string, m: VoiceSignal) {
    if (this.state.status !== 'on' || !this.me || this.store.state?.guarded || !this.store.players.some((p) => p.id === from)) return;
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
  private meter(s: MediaStream): Meter { return this.watch(this.ctx!.createMediaStreamSource(s)); }
  private watch(node: AudioNode): Meter { const level = this.ctx!.createAnalyser(); level.fftSize = 512; node.connect(level); return { node, level, until: 0 }; }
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
    for (const [id, r] of this.relays) if (loud(r.meter) && r.gain.gain.value > 0) talking.add(id);
    const old = this.state.talking;
    if (old.size !== talking.size || [...talking].some((id) => !old.has(id))) this.set({ talking });
    this.sync();
  }
  markOf(p: Player) { return !p.voice ? '' as const : this.state.talking.has(p.id) ? 'talking' as const : p.voice; }
}
