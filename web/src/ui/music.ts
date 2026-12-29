import type { TrackId } from '@la-ofi/core';

/** Música original de 8 bits, tocada nota por nota en el navegador. Los pasos son semicorcheas. */
interface Song {
  bpm: number; wave: OscillatorType;
  /** Un compás por acorde: notas MIDI. */
  chords: number[][];
  kick: string; snare: string; hat: string;
  /** Bajo por compás: r = raíz, q = quinta, o = octava. */
  bass: string;
  /** Melodía por compás: índice dentro de la escala, o '.' */
  lead: string[]; scale: number[];
  pad?: boolean; swing?: number;
}
const SONGS: Record<TrackId, Song> = {
  cumbia: { bpm: 98, wave: 'square', chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]], kick: 'x.......x.......', snare: '....x..x....x..x', hat: 'x.xxx.xxx.xxx.xx', bass: 'r...q.o.r...q.o.', scale: [69, 71, 72, 74, 76, 77, 79, 81], lead: ['4.4.3.2.4...2.0.', '3.3.2.1.3...1...', '2.2.3.4.5.4.3.2.', '1...4...6.4.3.1.'] },
  regueton: { bpm: 94, wave: 'square', chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], kick: 'x...x...x...x...', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.xx', bass: 'r..r..q.r..r..o.', scale: [62, 64, 65, 67, 69, 70, 72, 74], lead: ['4..4..2.4.....0.', '5..5..4.2.......', '4..2..4.6..4..2.', '3..3..1.3...4.3.'] },
  synth: { bpm: 112, wave: 'sawtooth', chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'r.r.r.r.r.r.o.o.', scale: [69, 72, 74, 76, 79, 81, 84, 86], lead: ['0.2.3.5.3.2.0.2.', '0.1.3.5.3.1.0.1.', '1.3.4.6.4.3.1.3.', '2.4.6.4.2...4...'], pad: true },
  lofi: { bpm: 76, wave: 'triangle', chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: 'r.....q...r...q.', scale: [72, 74, 76, 77, 79, 81, 83, 84], lead: ['4...2...........', '....3.4...2.....', '2...0.....1.....', '....2...4.......'], pad: true, swing: 0.18 },
};
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

class MusicBox {
  private ctx: AudioContext | null = null;
  private out!: GainNode; private filter!: BiquadFilterNode; private noise!: AudioBuffer;
  private track: TrackId | null = null;
  private step = 0; private next = 0; private timer = 0;

  /** inside = estás donde suena. Afuera sigue corriendo en silencio, así al volver a entrar no empieza de cero. */
  update(track: TrackId | null, inside: boolean) {
    if (!track && !this.ctx) return;
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { return; }
      const c = this.ctx;
      this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass';
      this.out = c.createGain(); this.out.gain.value = 0;
      this.filter.connect(this.out).connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate / 4, c.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const c = this.ctx, t = c.currentTime;
    if (c.state === 'suspended') void c.resume();
    this.out.gain.setTargetAtTime(track && inside ? 1 : 0, t, 0.12);
    this.filter.frequency.setTargetAtTime(inside ? 9000 : 420, t, 0.12);
    if (track === this.track) return;
    this.track = track; this.step = 0; this.next = t + 0.1;
    clearInterval(this.timer);
    if (track) this.timer = window.setInterval(() => this.schedule(), 60);
  }

  bpm(track: TrackId) { return SONGS[track].bpm; }
  /** Por qué tiempo va el tema que se está escuchando. */
  beats(track: TrackId): number | null {
    const c = this.ctx; if (!c || c.state !== 'running' || this.track !== track) return null;
    return Math.max(0, (this.step - (this.next - c.currentTime + (c.outputLatency || 0)) / (15 / SONGS[track].bpm)) / 4);
  }

  private schedule() {
    const c = this.ctx!, s = SONGS[this.track!], len = 60 / s.bpm / 4, ahead = document.hidden ? 1.5 : 0.25;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + ahead) {
      const i = this.step % 16, bar = Math.floor(this.step / 16), chord = s.chords[bar % 4], t = this.next + (i % 2 ? len * (s.swing ?? 0) : 0);
      // Entra por capas: base, después bajo, después melodía. Cada tanto la melodía descansa.
      const lead = bar >= 2 && bar % 16 < 14;
      if (s.kick[i] === 'x') this.kick(t);
      if (s.snare[i] === 'x') this.hit(t, 0.11, 0.16, 1400);
      if (s.hat[i] === 'x') this.hit(t, 0.035, 0.05, 6500);
      const b = s.bass[i]; if (b !== '.') this.tone(hz(chord[0] - 12 + (b === 'q' ? 7 : b === 'o' ? 12 : 0)), t, len * 1.8, 0.2, 'triangle');
      if (i === 0 && s.pad) for (const n of chord) this.tone(hz(n), t, len * 15, 0.045, s.wave);
      if (!s.pad && (i === 4 || i === 12)) for (const n of chord) this.tone(hz(n + 12), t, len * 1.1, 0.035, 'square');
      const l = s.lead[bar % 4][i]; if (lead && l !== '.') this.tone(hz(s.scale[+l]), t, len * 1.7, 0.075, s.wave);
      this.step++; this.next += len;
    }
  }
  private tone(f: number, t: number, len: number, vol: number, wave: OscillatorType) {
    const o = this.ctx!.createOscillator(), g = this.ctx!.createGain();
    o.type = wave; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.filter); o.start(t); o.stop(t + len + 0.02);
  }
  private kick(t: number) {
    const o = this.ctx!.createOscillator(), g = this.ctx!.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(this.filter); o.start(t); o.stop(t + 0.2);
  }
  private hit(t: number, vol: number, len: number, cut: number) {
    const n = this.ctx!.createBufferSource(), f = this.ctx!.createBiquadFilter(), g = this.ctx!.createGain();
    n.buffer = this.noise; f.type = 'highpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(f).connect(g).connect(this.filter); n.start(t); n.stop(t + len);
  }
}
export const musicBox = new MusicBox();
