import { ui } from './state';

let ctx: AudioContext | null = null;
const TUNES = {
  click: [[660, 0, 0.04]], open: [[440, 0, 0.05], [660, 0.05, 0.06]], done: [[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.14]],
  coin: [[988, 0, 0.07], [1319, 0.07, 0.2]], bite: [[880, 0, 0.06], [880, 0.1, 0.06], [1175, 0.2, 0.12]],
  boom: [[110, 0, 0.16], [70, 0.05, 0.25]], lift: [[988, 0, 0.12], [784, 0.14, 0.24]],
  alert: [[330, 0, 0.12], [247, 0.13, 0.18]], start: [[392, 0, 0.1], [523, 0.1, 0.1], [659, 0.2, 0.1], [1047, 0.3, 0.3]], goal: [[523, 0, 0.1], [523, 0.12, 0.1], [784, 0.24, 0.14], [1047, 0.4, 0.4]],
} satisfies Record<string, number[][]>;

/** Efectos de 8 bits generados en el momento. Solo suenan después de un clic. */
export function play(name: keyof typeof TUNES) {
  if (!ui.state.sound || !ui.state.started) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    for (const [f, at, len] of TUNES[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
    }
  } catch { /* sin audio disponible */ }
}
