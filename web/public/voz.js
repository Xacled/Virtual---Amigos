/* Corre en el hilo de audio del navegador. La voz viaja a 16 kHz, un byte por muestra (ley µ), en paquetes de 40 ms. */
const RATE = 16000, PACKET = 640;
const encode = (v) => { let s = Math.max(-32635, Math.min(32635, Math.round(v * 32767))); const sign = s < 0 ? 128 : 0; if (sign) s = -s; s += 132; const e = 24 - Math.clz32(s), m = (s >> (e + 3)) & 15; return ~(sign | (e << 4) | m) & 255; };
const decode = (b) => { b = ~b & 255; const e = (b >> 4) & 7, s = ((((b & 15) << 3) + 132) << e) - 132; return (b & 128 ? -s : s) / 32768; };

/** Del micrófono a paquetes. */
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.out = new Uint8Array(PACKET); this.n = 0; this.sum = 0; this.count = 0; this.pos = 0; this.power = 0; }
  process([input]) {
    const ch = input[0]; if (!ch) return true;
    for (const v of ch) {
      this.sum += v; this.count++; this.pos += RATE;
      if (this.pos < sampleRate) continue;
      this.pos -= sampleRate; const s = this.sum / this.count; this.sum = this.count = 0;
      this.power += s * s; this.out[this.n++] = encode(s);
      if (this.n === PACKET) { this.port.postMessage({ bytes: this.out, level: Math.sqrt(this.power / PACKET) }, [this.out.buffer]); this.out = new Uint8Array(PACKET); this.n = 0; this.power = 0; }
    }
    return true;
  }
}
/** De paquetes a sonido. Junta un poco antes de empezar, para tapar las demoras de internet. */
class Speaker extends AudioWorkletProcessor {
  constructor() {
    super(); this.buf = []; this.at = 0; this.going = false; this.alive = true; this.gain = 0;
    this.port.onmessage = ({ data }) => {
      if (!data) { this.alive = false; return; }
      for (const b of data) this.buf.push(decode(b));
      // Si se acumuló demasiado, se salta lo viejo: mejor perder una sílaba que hablar con atraso.
      if (this.buf.length > RATE * 0.6) { this.buf.splice(0, this.buf.length - RATE * 0.16); this.at = 0; }
    };
  }
  process(_, [output]) {
    const out = output[0], step = RATE / sampleRate;
    if (!this.going && this.buf.length >= RATE * 0.12) this.going = true;
    for (let i = 0; i < out.length; i++) {
      const k = Math.floor(this.at), has = this.going && k + 1 < this.buf.length;
      if (this.going && !has) this.going = false;
      this.gain += ((has ? 1 : 0) - this.gain) * 0.02;
      if (has) { const f = this.at - k; this.last = this.buf[k] * (1 - f) + this.buf[k + 1] * f; this.at += step; }
      out[i] = (this.last || 0) * this.gain;
    }
    const used = Math.min(Math.floor(this.at), this.buf.length); if (used) { this.buf.splice(0, used); this.at -= used; }
    for (let c = 1; c < output.length; c++) output[c].set(out);
    return this.alive;
  }
}
registerProcessor('mic', Mic); registerProcessor('speaker', Speaker);
