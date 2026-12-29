import assert from 'node:assert/strict';
import test from 'node:test';
import { type Fps, limited } from './pace';

/** Diez segundos en una pantalla de tantos Hz, con el temblor normal de los relojes. */
function run(hz: number, fps: Fps) {
  let n = 0, sum = 0; const step = limited((_t, d) => { n++; sum += d; }, () => fps);
  for (let i = 1, last = 0; i <= hz * 10; i++) { const t = (i * 1000) / hz + Math.sin(i * 7.3) * 0.8; step(t, t - last); last = t; }
  return { fps: n / 10, seconds: sum / 1000 };
}
test('el límite de cuadros se cumple en cualquier pantalla, sin que el juego vaya más lento', () => {
  for (const hz of [59.94, 60, 75, 120, 144, 240]) for (const fps of [30, 60] as const) {
    const r = run(hz, fps); assert.ok(Math.abs(r.fps - Math.min(fps, hz)) < 1.2, `${hz} Hz a ${fps}: ${r.fps}`); assert.ok(Math.abs(r.seconds - 10) < 0.05);
  }
  assert.ok(Math.abs(run(20, 30).fps - 20) < 0.2);
});
