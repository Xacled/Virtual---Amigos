/**
 * Convierte cuerpos simples (bolas, tubos y cajas) en pixel art con volumen: se tira un rayo por píxel,
 * se busca qué toca primero y se pinta como un dibujo: color liso, una sombra de borde limpio y contorno. Medidas en píxeles del mapa.
 * Ejes del muñeco: x hacia un costado, y hacia adelante, z hacia arriba.
 */
export type V3 = [number, number, number];
/** Color fijo, o según el punto de la pieza (de -1 a 1 por eje). null = ahí no hay nada. */
export type Paint = string | ((x: number, y: number, z: number) => string | null);
export interface Part { kind: 'ball' | 'tube' | 'box'; c: V3; /** Ejes de la pieza, ya escalados. */ axes: [V3, V3, V3]; paint: Paint; /** Tubo: ancho de arriba respecto del de abajo. */ taper?: number; /** Piezas del mismo grupo no se separan con una línea. */ group: number; shiny?: boolean; /** Sin sombra propia: ya viene pintada en el color. */ flat?: boolean; /** Se sombrea como una bola lisa con el centro corrido esto hacia arriba: así varias piezas parecen una sola. */ soft?: number; /** Pliegues de la tela: cuántos tonos sube o baja en ese punto. */ fold?: (x: number, y: number, z: number) => number }

/** Inclinación de la cámara: menos que la del piso, para que la cara se vea bien. */
const TILT = (24 * Math.PI) / 180;
/** La luz viene de arriba a la izquierda, igual que en los edificios. */
export const norm = (v: V3): V3 => { const n = Math.hypot(...v) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
const LIGHT = norm([-0.62, 0.55, 0.72]);
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const ball = (c: V3, r: V3, paint: Paint, group: number, o: Partial<Part> = {}): Part => ({ kind: 'ball', c, axes: [[r[0], 0, 0], [0, r[1], 0], [0, 0, r[2]]], paint, group, ...o });
export const box = (c: V3, r: V3, paint: Paint, group: number, o: Partial<Part> = {}): Part => ({ ...ball(c, r, paint, group, o), kind: 'box' });
/** Tubo parado, de z0 a z1. */
export const column = (x: number, y: number, z0: number, z1: number, rx: number, ry: number, paint: Paint, group: number, o: Partial<Part> = {}): Part => ({ ...ball([x, y, (z0 + z1) / 2], [rx, ry, (z1 - z0) / 2], paint, group, o), kind: 'tube' });
/** Tubo entre dos puntos cualesquiera. */
export function limb(a: V3, b: V3, r: number, paint: Paint, group: number, taper = 1): Part {
  const d = sub(b, a), w = norm(d), u = norm(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w)), v = cross(w, u);
  return { kind: 'tube', c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], axes: [[u[0] * r, u[1] * r, u[2] * r], [v[0] * r, v[1] * r, v[2] * r], [d[0] / 2, d[1] / 2, d[2] / 2]], paint, group, taper };
}
/** Gira una pieza alrededor de un punto: primero hacia el costado (roll), después hacia adelante (pitch) y después sobre sí (yaw). */
export function turn(p: Part, at: V3, yaw: number, pitch = 0, roll = 0): Part {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const f = ([x, y, z]: V3): V3 => { let a = x * cr + z * sr, b = y, c = z * cr - x * sr; const b2 = b * cp + c * sp; c = c * cp - b * sp; b = b2; const a2 = a * cy + b * sy; b = b * cy - a * sy; a = a2; return [a, b, c]; };
  const c = f(sub(p.c, at));
  return { ...p, c: [c[0] + at[0], c[1] + at[1], c[2] + at[2]], axes: p.axes.map(f) as Part['axes'] };
}

export interface Ready { p: Part; inv: [V3, V3, V3]; reach: number }
export function ready(p: Part): Ready {
  const [a, b, c] = p.axes, det = dot(a, cross(b, c)) || 1e-9, k = (v: V3): V3 => [v[0] / det, v[1] / det, v[2] / det];
  return { p, inv: [k(cross(b, c)), k(cross(c, a)), k(cross(a, b))], reach: p.kind === 'ball' ? Math.max(Math.hypot(...a), Math.hypot(...b), Math.hypot(...c)) : Math.hypot(Math.hypot(...a) * (p.kind === 'box' ? 1 : 1) , Math.hypot(...b), Math.hypot(...c)) };
}
export const hit = { t: 0, n: [0, 0, 0] as V3, at: [0, 0, 0] as V3 };
/** Primer toque de un rayo que viene desde t = +infinito. Deja la respuesta en `hit`. */
export function strike({ p, inv }: Ready, o: V3, d: V3): boolean {
  const q = sub(o, p.c), O: V3 = [dot(inv[0], q), dot(inv[1], q), dot(inv[2], q)], D: V3 = [dot(inv[0], d), dot(inv[1], d), dot(inv[2], d)];
  let t = -Infinity, n: V3 = [0, 0, 0];
  if (p.kind === 'ball') {
    const a = dot(D, D), b = dot(O, D), e = b * b - a * (dot(O, O) - 1); if (e < 0) return false;
    t = (-b + Math.sqrt(e)) / a; n = [O[0] + D[0] * t, O[1] + D[1] * t, O[2] + D[2] * t];
  } else if (p.kind === 'tube') {
    const k = p.taper ?? 1, m = (k - 1) / 2, h = (k + 1) / 2, R = h + m * O[2], S = m * D[2]; // radio según z
    const a = D[0] * D[0] + D[1] * D[1] - S * S, b = O[0] * D[0] + O[1] * D[1] - R * S, e = b * b - a * (O[0] * O[0] + O[1] * O[1] - R * R);
    if (e >= 0 && Math.abs(a) > 1e-9) { const s = Math.sqrt(e); for (const u of [(-b + s) / a, (-b - s) / a]) { const z = O[2] + D[2] * u; if (u > t && Math.abs(z) <= 1 && h + m * z > 0) { t = u; n = [O[0] + D[0] * u, O[1] + D[1] * u, -m * (h + m * z)]; } } }
    if (Math.abs(D[2]) > 1e-9) for (const cap of [1, -1]) { const u = (cap - O[2]) / D[2], x = O[0] + D[0] * u, y = O[1] + D[1] * u, r = h + m * cap; if (u > t && x * x + y * y <= r * r) { t = u; n = [0, 0, cap]; } }
    if (t === -Infinity) return false;
  } else {
    let lo = -Infinity, hi = Infinity, axis = 0;
    for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (Math.abs(O[i]) > 1) return false; continue; } const u = (1 - O[i]) / D[i], v = (-1 - O[i]) / D[i]; lo = Math.max(lo, Math.min(u, v)); const top = Math.max(u, v); if (top < hi) { hi = top; axis = i; } }
    if (lo > hi) return false;
    t = hi; n = [0, 0, 0]; n[axis] = Math.sign(D[axis]);
  }
  hit.t = t; hit.at = [O[0] + D[0] * t, O[1] + D[1] * t, O[2] + D[2] * t];
  hit.n = norm([inv[0][0] * n[0] + inv[1][0] * n[1] + inv[2][0] * n[2], inv[0][1] * n[0] + inv[1][1] * n[1] + inv[2][1] * n[2], inv[0][2] * n[0] + inv[1][2] * n[1] + inv[2][2] * n[2]]);
  return true;
}

const rgb = new Map<string, V3>();
export function toRgb(c: string): V3 { let v = rgb.get(c); if (!v) { const n = parseInt(c.slice(1), 16); rgb.set(c, (v = [n >> 16, (n >> 8) & 255, n & 255])); } return v; }
/** Tonos, del más oscuro al más claro. La sombra se corre hacia el carmín y el violeta en vez de ensuciarse de gris. */
const TONES = [0.45, 0.62, 0.77, 0.9, 1, 1.1];
export const darken = (c: V3, k: number): V3 => { const m = 1 - k; return m <= 0 ? [Math.min(255, c[0] * k + 5), Math.min(255, c[1] * k + 3), Math.min(255, c[2] * k)] : [c[0] * (1 - m * 0.82) + m * 6, c[1] * (1 - m * 1.14), c[2] * (1 - m * 0.86) + m * 16]; };
/** Línea entre dos piezas: casi negra, con un resto del color. En lo muy claro, gris violáceo. */
export const inked = (c: V3): V3 => (Math.min(...c) > 185 ? [96, 88, 120] : darken(c, 0.3));
/** Contorno de afuera: casi negro, con un resto del color de al lado. Igual en personajes, muebles y animales. */
export const contour = (c: V3): V3 => { const o = darken(c, 0.12); return [o[0] * 0.7 + 4, o[1] * 0.7 + 3, o[2] * 0.7 + 10]; };
export const tone = (c: V3, i: number) => darken(c, TONES[i]);

/** Un punto del cuerpo que va pintado a mano, siempre nítido: ojos, boca. */
export interface Stamp { at: V3; /** Hacia dónde mira: si no apunta a la cámara, no se ve. */ n: V3; draw: (dot: (dx: number, dy: number, w: number, h: number, c: string) => void, facing: number) => void }
export interface View { w: number; h: number; /** Píxeles de dibujo por píxel del mapa. */ density: number; /** Alto de los pies desde abajo. */ foot: number }

/** Dibuja las piezas en (x0) del lienzo. `yaw` es hacia dónde mira: 0 = a cámara. */
export function render(ctx: CanvasRenderingContext2D, x0: number, v: View, parts: Part[], yaw: number, stamps: Stamp[] = [], tilt = TILT) {
  const CE = Math.cos(tilt), SE = Math.sin(tilt);
  const { w, h, density: D } = v, W = w * D, H = h * D, depth = new Float32Array(W * H).fill(-1e9), id = new Int16Array(W * H).fill(-1), tones = new Uint8Array(W * H), folds = new Int8Array(W * H), color: (string | null)[] = new Array(W * H).fill(null), all = parts.map((p) => ready(turn(p, [0, 0, 0], yaw)));
  const RAY: V3 = [0, CE, SE], normals = new Float32Array(W * H * 3);
  const screen = (c: V3) => [(c[0] + w / 2) * D, (h - v.foot - (c[2] * CE - c[1] * SE)) * D];
  all.forEach((r, i) => {
    const [cx, cy] = screen(r.p.c), q = r.reach * Math.max(1, r.p.taper ?? 1) * D + 1;
    for (let y = Math.max(0, Math.floor(cy - q)); y < Math.min(H, cy + q); y++) for (let x = Math.max(0, Math.floor(cx - q)); x < Math.min(W, cx + q); x++) {
      const sx = (x + 0.5) / D - w / 2, up = h - v.foot - (y + 0.5) / D;
      if (!strike(r, [sx, -SE * up, CE * up], RAY) || hit.t <= depth[y * W + x]) continue;
      const c = typeof r.p.paint === 'string' ? r.p.paint : r.p.paint(...hit.at); if (!c) continue;
      const k = y * W + x; depth[k] = hit.t; id[k] = i; color[k] = c; folds[k] = r.p.fold?.(...hit.at) ?? 0; normals.set(hit.n, k * 3);
    }
  });
  const big = all.filter((r) => r.reach > 2.2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; if (id[k] < 0) continue;
    const n: V3 = [normals[k * 3], normals[k * 3 + 1], normals[k * 3 + 2]], sx = (x + 0.5) / D - w / 2, up = h - v.foot - (y + 0.5) / D, t = depth[k];
    const { soft, c: mid } = all[id[k]].p; if (soft !== undefined) { const q = norm([sx - mid[0], -SE * up + CE * t - mid[1], CE * up + SE * t - mid[2] - soft]); n[0] = q[0]; n[1] = q[1]; n[2] = q[2]; }
    let l = soft === undefined ? dot(n, LIGHT) : dot(n, LIGHT) * 0.62 + 0.3; // La cara, con sombra más suave.
    // Sombra propia: la cabeza sobre el pecho, el brazo sobre el cuerpo.
    if (l > 0.05) { const o: V3 = [sx + n[0] * 0.7, -SE * up + CE * t + n[1] * 0.7, CE * up + SE * t + n[2] * 0.7]; for (const r of big) if (r.p.group !== all[id[k]].p.group && strike(r, o, LIGHT) && hit.t > 0.4 && (typeof r.p.paint === 'string' || r.p.paint(...hit.at))) { l *= 0.25; break; } }
    // Dos tonos, como en un dibujo: color liso y sombra. El brillo queda para lo lustroso.
    const { flat, shiny } = all[id[k]].p;
    tones[k] = flat ? 4 + folds[k] : folds[k] || l < (soft === undefined ? 0.1 : 0.2) ? 2 : shiny && l > 0.93 ? 5 : 4;
  }
  // Se limpian los puntos sueltos: cada uno sigue al tono que más lo rodea dentro de su mismo color.
  for (let n = 0; n < 2; n++) { const old = tones.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (id[k] < 0) continue; let same = 0, other = -1, diff = 0; for (const m of [k - W - 1, k - W, k - W + 1, k - 1, k + 1, k + W - 1, k + W, k + W + 1]) if (id[m] >= 0 && all[id[m]].p.group === all[id[k]].p.group) { if (old[m] === old[k]) same++; else { diff++; other = old[m]; } } if (same < 3 && diff > 4) tones[k] = other; } }
  const im = ctx.createImageData(W, H), a = im.data;
  const put = (x: number, y: number, c: V3) => { const k = (y * W + x) * 4; a[k] = c[0]; a[k + 1] = c[1]; a[k + 2] = c[2]; a[k + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if (id[k] >= 0) {
      let t = tones[k]; const g = all[id[k]].p.group;
      // Línea interior donde una pieza pasa por detrás de otra.
      for (const m of [x ? k - 1 : k, x < W - 1 ? k + 1 : k, y ? k - W : k, y < H - 1 ? k + W : k]) if (id[m] >= 0 && all[id[m]].p.group !== g && depth[m] - depth[k] > 0.7) { t = -1; break; }
      put(x, y, t < 0 ? inked(toRgb(color[k]!)) : tone(toRgb(color[k]!), t));
    } else {
      // Contorno: el color de al lado, bien oscuro. Rojo en el buzo, marrón en la piel.
      const m = x && id[k - 1] >= 0 ? k - 1 : x < W - 1 && id[k + 1] >= 0 ? k + 1 : y && id[k - W] >= 0 ? k - W : y < H - 1 && id[k + W] >= 0 ? k + W : -1;
      if (m >= 0) { const c = toRgb(color[m]!); put(x, y, contour(c)); }
    }
  }
  const cos = Math.cos(yaw), sin = Math.sin(yaw), spin = ([x, y, z]: V3): V3 => [x * cos + y * sin, y * cos - x * sin, z];
  for (const s of stamps) {
    const c = spin(s.at), n = norm(spin(s.n)), look = dot(n, RAY); if (look < 0.3) continue;
    const [px, py] = screen(c), X = Math.round(px), Y = Math.round(py), t = c[1] * CE + c[2] * SE, seen = X >= 0 && Y >= 0 && X < W && Y < H ? depth[Y * W + X] : -1e9;
    if (seen > t + 1.2) continue; // Hay algo adelante.
    s.draw((dx, dy, bw, bh, col) => { const v3 = toRgb(col); for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const q = X + dx + i, r = Y + dy + j; if (q >= 0 && r >= 0 && q < W && r < H && id[r * W + q] >= 0) put(q, r, v3); } }, n[0]);
  }
  ctx.putImageData(im, x0, 0);
}
