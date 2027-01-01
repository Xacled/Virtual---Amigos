import { type Player, hearing } from '@la-ofi/core';
import type { RoomStore } from './store';

type Status = 'off' | 'asking' | 'on';
/** La voz de otra persona. */
interface Relay { play: AudioWorkletNode; gain: GainNode; meter: Meter }
interface Meter { node: AudioNode; level: AnalyserNode; until: number }
export interface VoiceState { status: Status; muted: boolean; /** Entró sin micrófono: solo escucha. */ deaf: boolean; error: string | null; talking: ReadonlySet<string> }
const OFF: VoiceState = { status: 'off', muted: false, deaf: false, error: null, talking: new Set() };

/** La charla con quienes están cerca. Va siempre por el servidor: si los navegadores se conectaran directo, cada uno podría ver la dirección del otro. */
export class VoiceChat {
  state: VoiceState = OFF;
  private relays = new Map<string, Relay>();
  /** A quiénes les va tu voz. */
  private through: string[] = [];
  private tap: AudioWorkletNode | null = null;
  private worklet: Promise<boolean> = Promise.resolve(false);
  private mic: MediaStreamTrack | null = null;
  private micMeter: Meter | null = null;
  private ctx: AudioContext | null = null;
  private me: string | null = null;
  private timer = 0;
  private listeners = new Set<() => void>();
  constructor(private store: RoomStore) { store.onVoice = (from, sound) => this.hear(from, sound); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => this.wake(), true); store.subscribe(() => this.sync()); }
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
    const able = await this.worklet; if (this.ctx !== ctx) return;
    if (!able) this.set({ error: 'Este navegador no puede usar la voz. Actualízalo o prueba con otro.' }); else if (mic) this.listen(ctx, mic);
  }
  /** Corta el micrófono en paquetes, para mandarlos por el servidor. */
  private listen(ctx: AudioContext, mic: MediaStreamTrack) {
    const tap = (this.tap = new AudioWorkletNode(ctx, 'mic', { numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' })); let until = 0;
    ctx.createMediaStreamSource(new MediaStream([mic])).connect(tap); tap.connect(ctx.destination); // Sin salida, algunos navegadores no lo hacen andar. No suena: solo escribe silencio.
    tap.port.onmessage = ({ data }: MessageEvent<{ bytes: Uint8Array; level: number }>) => {
      const now = performance.now(); if (data.level > 0.004) until = now + 600;
      if (now < until && !this.state.muted && this.through.length) this.store.sendVoice(this.through, data.bytes);
    };
  }
  private async hear(from: string, sound: Uint8Array<ArrayBuffer>) {
    const { ctx } = this; if (this.state.status !== 'on' || !ctx) return;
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
  private wake() { if (this.state.status !== 'on') return; if (this.ctx?.state !== 'running') void this.ctx?.resume(); }
  leave() {
    if (this.state.status === 'off') return;
    clearInterval(this.timer);
    for (const id of [...this.relays.keys()]) this.drop(id);
    this.tap?.disconnect(); this.tap = null; this.through = [];
    if (this.mic) this.mic.onended = null;
    this.mic?.stop(); this.mic = this.micMeter = null;
    void this.ctx?.close(); this.ctx = null; this.me = null;
    this.set(OFF);
    if (this.store.me) this.store.act({ type: 'player.voice', voice: null });
  }
  mute(muted: boolean) { if (this.state.status !== 'on' || !this.mic || this.state.deaf) return; this.mic.enabled = !muted; this.set({ muted }); this.announce(); }
  private announce() { this.store.act({ type: 'player.voice', voice: this.state.muted ? 'muted' : 'open' }); }

  /** Acomoda a quién se le manda la voz y los volúmenes a dónde está cada uno. */
  private sync() {
    if (this.state.status === 'off') return;
    const { store } = this;
    if (store.connection === 'idle' || store.connection === 'missing' || store.connection === 'full' || store.connection === 'out' || store.connection === 'moved') return this.leave();
    if (this.state.status !== 'on') return;
    if (store.me !== this.me) {
      // Tras un corte uno vuelve con otro id.
      for (const id of [...this.relays.keys()]) this.drop(id);
      this.me = store.me;
      if (this.me) this.announce();
    }
    const me = store.players.find((p) => p.id === this.me);
    if (!me) return;
    const all = new Map(store.players.filter((p) => p.voice && p.id !== me.id).map((p) => [p.id, p]));
    for (const id of [...this.relays.keys()]) if (!all.has(id)) this.drop(id);
    const through: string[] = [];
    for (const [id, p] of all) {
      const volume = hearing(me, p), r = this.relays.get(id); if (volume > 0) through.push(id);
      if (r) r.gain.gain.value = store.muted.has(p.owner) ? 0 : volume;
    }
    this.through = through;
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
    for (const [id, r] of this.relays) if (loud(r.meter) && r.gain.gain.value > 0) talking.add(id);
    const old = this.state.talking;
    if (old.size !== talking.size || [...talking].some((id) => !old.has(id))) this.set({ talking });
    this.sync();
  }
  markOf(p: Player) { return !p.voice ? '' as const : this.state.talking.has(p.id) ? 'talking' as const : p.voice; }
}
