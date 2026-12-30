/** Cuántas veces por segundo se mira la fuerza del sonido. */
const FPS = 100, LOW = 60, HIGH = 200;

/** Cuánto golpea la música en cada instante: suma las subidas de graves, medios y agudos. */
function hits(sound: Float32Array, rate: number): Float32Array {
  const step = rate / FPS, n = Math.floor(sound.length / step), out = new Float32Array(n);
  const a = 1 - Math.exp((-2 * Math.PI * 150) / rate), b = 1 - Math.exp((-2 * Math.PI * 2500) / rate);
  const last = [0, 0, 0]; let low = 0, mid = 0, i = 0;
  for (let k = 0; k < n; k++) {
    const sum = [0, 0, 0], end = Math.floor((k + 1) * step), from = i;
    for (; i < end; i++) { const x = sound[i]; low += a * (x - low); mid += b * (x - mid); sum[0] += low * low; sum[1] += (mid - low) ** 2; sum[2] += (x - mid) ** 2; }
    for (let z = 0; z < 3; z++) { const e = Math.log(1e-5 + sum[z] / Math.max(1, i - from)); if (k) out[k] += Math.max(0, e - last[z]); last[z] = e; }
  }
  // Se resta lo habitual de alrededor: queda solo lo que sobresale.
  const flat = new Float32Array(n), w = FPS / 4; let sum = 0;
  for (let k = 0; k < n + w; k++) { if (k < n) sum += out[k]; if (k > 2 * w) sum -= out[k - 2 * w - 1]; if (k >= w) flat[k - w] = Math.max(0, out[k - w] - sum / (2 * w + 1)); }
  return flat;
}

/** Tiempos por minuto de un pedazo de música. null = no tiene un ritmo claro. */
export function tempoOf(sound: Float32Array, rate: number): number | null {
  const h = hits(sound, rate), n = h.length; if (n < FPS * 8) return null;
  const echo = new Float32Array(Math.ceil((60 / LOW) * FPS * 4) + 2);
  for (let lag = 0; lag < echo.length; lag++) { let s = 0; for (let k = lag; k < n; k++) s += h[k] * h[k - lag]; echo[lag] = s / (n - lag); }
  let mean = 0; for (const x of h) mean += x; mean = (mean / n) ** 2;
  const at = (lag: number) => { const i = Math.floor(lag), f = lag - i; return echo[i] * (1 - f) + echo[i + 1] * f; };
  let best = 0, bpm = 0;
  for (let t = LOW; t <= HIGH; t += 0.1) {
    // El tempo bueno también se repite a los dos, tres y cuatro tiempos. Entre el doble y la mitad, gana el más bailable.
    const lag = (60 / t) * FPS, s = (at(lag) + at(lag * 2) + at(lag * 3) + at(lag * 4)) / 4 - mean, v = s * Math.exp(-0.5 * (Math.log2(t / 115) / 0.7) ** 2);
    if (v > best) { best = v; bpm = t; }
  }
  return best > (echo[0] - mean) * 0.05 ? Math.round(bpm * 10) / 10 : null;
}
