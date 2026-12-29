/** El ritmo de una canción: tiempos por minuto, y en qué segundo cae uno. */
export interface Tempo { bpm: number; at: number }

/** Cuántos toques hacen falta para sacar el ritmo. */
export const TAPS = 8;
/** Saca el tempo de una serie de toques (en segundos del video). `old` = lo ya marcado: con dos marcas lejanas sale más exacto. */
export function tempoOf(taps: number[], old?: Tempo): Tempo | null {
  if (taps.length < TAPS) return null;
  const gaps = taps.slice(1).map((t, i) => t - taps[i]).sort((a, b) => a - b), mid = gaps[gaps.length >> 1], n = taps.length;
  let k = 0; const at = taps.map((t, i) => (i ? (k += Math.max(1, Math.round((t - taps[i - 1]) / mid))) : 0));
  const mk = at.reduce((a, b) => a + b, 0) / n, mt = taps.reduce((a, b) => a + b, 0) / n, sk = at.reduce((s, v) => s + (v - mk) ** 2, 0);
  let gap = at.reduce((s, v, i) => s + (v - mk) * (taps[i] - mt), 0) / sk;
  const err = Math.sqrt(at.reduce((s, v, i) => s + (taps[i] - mt - (v - mk) * gap) ** 2, 0) / Math.max(1, n - 2) / sk);
  // Casi toda la música tiene un tempo entero: si el error de la mano lo permite, es ese.
  const raw = 60 / gap, whole = Math.round(raw), slack = Math.max(0.15, ((err * 60) / gap ** 2) * 2.5);
  if (old && Math.abs(old.bpm - raw) < Math.max(1.5, slack)) {
    const hit = mt + (Math.round(mk) - mk) * gap; gap = 60 / old.bpm; const beats = Math.round((hit - old.at) / gap), off = (hit - old.at) / gap - beats;
    if (Math.abs(beats) > 40 && Math.abs(off) < 0.35) gap = (hit - old.at) / beats;
  } else if (Math.abs(raw - whole) < slack) gap = 60 / whole;
  const bpm = Math.round((60 / gap) * 100) / 100, zero = mt - mk * (60 / bpm);
  return bpm >= 50 && bpm <= 220 ? { bpm, at: Math.round((((zero % (240 / bpm)) + 240 / bpm) % (240 / bpm)) * 1000) / 1000 } : null;
}
