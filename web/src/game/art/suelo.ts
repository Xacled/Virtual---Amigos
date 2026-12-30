import { AVENUES, CITY, CITY_H, CITY_W, CIVIC, COAST, ENTRANCE, FIELD, HOMES, HOUSES, MALL, NIGHT, PARKING, PASEO, PITCH, PLAZA, RING, ROAD_W, STATION, STREETS, TAXI, YARD, ZEBRAS, onRoad } from '@la-ofi/core';
import { EDGE, siteOf } from '../iso';
import { cloud, dark, lite, mod, num, rnd } from './texturas';

/**
 * El suelo de afuera. Cada lugar se escribe una sola vez y sale en dos definiciones: k = 1 para verlo de lejos,
 * y k = K para verlo de cerca, con el detalle de los muebles. No usa lienzos, así también corre en segundo plano.
 */
export type Site = 'city' | 'office';
/** u, v = punto del plano; i, j = el mismo punto en la pantalla. Todo en píxeles de esa definición. */
type Ground = (u: number, v: number, i: number, j: number) => number;

const tone = (c: string, ...ks: number[]) => ks.map((k) => num(k < 0 ? dark(c, -k) : lite(c, k)));
const rgb = (s: string) => s.split(' ').map((c) => num(`#${c}`));
/** Manchas sin esquinas: dos capas cruzadas. */
const haze = (x: number, y: number, size: number, s: number) => (cloud(x, y, size, s) + cloud(x * 0.6 + y * 0.8, y * 0.6 - x * 0.8, size * 0.72, s + 500)) / 2;
/** Dibujitos de frente: matas, flores y piedritas. Cada letra es un color de su paleta. */
interface Stamp { rows: string[]; ink: Record<string, number> }
const LEAF = { d: num('#4d8a42'), l: num('#93cf6c'), m: num('#5b9a4c') };
const TUFTS: Stamp[] = [['l...l..', '.m.l..l', '.md.dm.', '..ddd..'], ['..l....', 'l.m..l.', '.md.m..', '..dd...'], ['l..l', '.dm.', '.dd.']].map((rows) => ({ rows, ink: LEAF }));
const FLOWERS: Stamp[] = [['f6ead0', 'e0cfae'], ['ee8fb0', 'cf6a92'], ['f5bf45', 'd98a2b'], ['b99ae6', '9675cc']].map(([a, b]) => ({ rows: ['.aa.aa.', '.abcba.', '..ccc..', '.abcba.', '.aa.aa.', '...d...', '.l.dl..', '..dd...'], ink: { a: num(`#${a}`), b: num(`#${b}`), c: num(a === 'f5bf45' ? '#a8653f' : '#f5bf45'), ...LEAF } }));
/** El dibujito que toca en ese punto, si hay: uno por casillero como mucho, y nunca se corta. */
function stamp(set: Stamp[], i: number, j: number, w: number, h: number, chance: number, s: number): number {
  const X = Math.floor(i / w), Y = Math.floor(j / h); if (rnd(X, Y, s) > chance) return 0;
  const { rows, ink } = set[Math.floor(rnd(X, Y, s + 1) * set.length)], a = i - X * w - Math.floor(rnd(X, Y, s + 2) * (w - rows[0].length)), b = j - Y * h - Math.floor(rnd(X, Y, s + 3) * (h - rows.length));
  return ink[rows[b]?.[a]] ?? 0;
}

/** Los materiales, en una definición o en la otra. */
function materials(k: number) {
  const fine = k > 1, S = 16 * k, speck = (u: number, v: number) => ((Math.imul(u, 73856093) ^ Math.imul(v, 19349663)) >>> 0);
  const lawnOf = (c: string, a: string, b: string, blooms: number): Ground => {
    const base = num(c), hi = num(a), low = num(b), [soft, deep] = tone(c, 0.045, -0.045);
    if (!fine) return (u, v) => { const n = speck(u, v), q = n % 97; return blooms && n % 211 < blooms ? FLOWERS[n % 3].ink.a : q < 5 ? hi : q < 9 ? low : base; };
    return (_u, _v, i, j) => {
      const f = blooms && stamp(FLOWERS, i, j, 34, 28, blooms / 24, 30); if (f) return f;
      const t = stamp(TUFTS, i, j, 22, 15, 0.34, 40); if (t) return t;
      const g = rnd(i, j, 44), m = haze(i, j * 2, 88, 45) + (rnd(i, j, 46) - 0.5) * 0.05; if (g < 0.02) return hi; if (g < 0.035) return low;
      return m > 0.61 ? soft : m < 0.39 ? deep : base;
    };
  };
  /** Asfalto: grano, parches y alguna grieta. */
  const tarOf = (c: string, c2: string): Ground => {
    const base = num(c), other = num(c2), [soft, low, crack] = tone(c, 0.035, -0.1, -0.32);
    if (!fine) return (u, v) => (speck(u, v) % 97 < 5 ? other : base);
    return (u, v) => { const g = rnd(u, v, 50); if (g < 0.05) return other; if (g < 0.09) return low; if (haze(u, v, 210, 51) > 0.64 && Math.abs(cloud(u, v, 34, 52) - 0.5) < 0.014) return crack; return haze(u, v, 120, 53) > 0.58 ? soft : base; };
  };
  /** Baldosas de n píxeles del mapa, con el canto marcado. */
  const slabs = (a: string, b: string, joint: string, n: number, wear: number): Ground => {
    const N = n * k, line = num(joint), set = [a, b].map((c) => ({ c: num(c), t: tone(c, 0, 0.05, -0.04, 0.02), hi: tone(c, 0.34)[0], low: tone(c, -0.13)[0], spot: tone(c, -0.08)[0], crack: tone(c, -0.3)[0] }));
    if (!fine) return (u, v) => (mod(u, N) === 0 || mod(v, N) === 0 ? line : set[(Math.floor(u / N) + Math.floor(v / N)) & 1].c);
    return (u, v) => {
      const X = Math.floor(u / N), Y = Math.floor(v / N), p = u - X * N, q = v - Y * N; if (p === 0 || q === 0) return line;
      const m = set[(X + Y) & 1]; if (p === 1 || q === 1) return m.hi; if (p === N - 1 || q === N - 1) return m.low;
      if (wear) { if (rnd(u, v, 60) < 0.03) return m.spot; if (rnd(X, Y, 61) < wear && Math.abs(p - q * 0.7 - 8 - cloud(u, v, 9, 62) * 14) < 1) return m.crack; }
      return m.t[Math.floor(rnd(X, Y, 63) * 4)];
    };
  };
  /** Ladrillos de punta a punta, salteados. */
  const bricks = (c: string, joint: string): Ground => {
    const set = tone(c, 0, 0.08, -0.08, 0.04, -0.04), line = num(joint), [hi, low] = tone(c, 0.24, -0.18), W = 8 * k, H = 4 * k;
    return (u, v) => { const r = Math.floor(v / H), X = u + (r & 1) * (W / 2), n = Math.floor(X / W), a = mod(X, W), b = mod(v, H); if (a === 0 || b === 0) return fine ? line : (u + v) % 2 ? line : set[0]; if (fine && b === 1) return hi; if (fine && b === H - 1) return low; return set[Math.floor(rnd(n, r, 70) * 5)]; };
  };
  /** Piedras irregulares: cada una toma lo que le queda más cerca. */
  const stones = (c: string, joint: string, size: number): Ground => {
    const N = size * k, line = num(joint), set = tone(c, 0, 0.1, -0.1, 0.05).map((_, n) => { const q = [0, 0.1, -0.1, 0.05][n], b = q < 0 ? dark(c, -q) : lite(c, q); return { c: num(b), hi: tone(b, 0.25)[0], low: tone(b, -0.16)[0] }; });
    return (u, v) => {
      const X = Math.floor(u / N), Y = Math.floor(v / N); let d1 = 1e9, d2 = 1e9, id = 0, side = 0;
      for (let y = Y - 1; y <= Y + 1; y++) for (let x = X - 1; x <= X + 1; x++) { const dx = (x + 0.2 + rnd(x, y, 80) * 0.6) * N - u, dy = (y + 0.2 + rnd(x, y, 81) * 0.6) * N - v, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = Math.floor(rnd(x, y, 82) * 4); side = dx + dy; } else if (d < d2) d2 = d; }
      const e = d2 - d1; if (e < k * 0.9) return line; const m = set[id]; return fine && e < 5.5 ? (side > 0 ? m.hi : m.low) : fine && rnd(u, v, 83) < 0.03 ? m.low : m.c;
    };
  };
  const sandOf = (c: string, c2: string): Ground => {
    const base = num(c), other = num(c2), [hi, soft] = tone(c, 0.3, 0.1);
    if (!fine) return (u, v) => (speck(u, v) % 97 < 9 ? other : base);
    return (u, v) => {
      const g = rnd(u, v, 90); if (g < 0.035) return other; if (g < 0.05) return hi;
      const wave = mod(v + Math.sin(u / 21) * 5 + cloud(u, v, 44, 91) * 26, 24); if (cloud(u, v, 96, 92) > 0.47) { if (wave < 1.6) return other; if (wave < 3.2) return hi; }
      return cloud(u, v, 70, 93) > 0.58 ? soft : base;
    };
  };
  /** Agua: manchas de fondo y crestas que se leen de frente. */
  const waterOf = (c: string, c2: string): Ground => {
    const base = num(c), wave = num(c2), [soft, deep, shine] = tone(c, 0.035, -0.035, 0.42);
    if (!fine) return (u, v) => (mod(u * 2 + v * 5, 83) < 3 ? wave : base);
    return (_u, _v, i, j) => {
      const X = Math.floor(i / 54), Y = Math.floor((j + mod(X, 2) * 9) / 18), a = i - X * 54 - Math.floor(rnd(X, Y, 100) * 22), b = j + mod(X, 2) * 9 - Y * 18 - 5 - Math.floor(rnd(X, Y, 101) * 7), n = 13 + Math.floor(rnd(X, Y, 102) * 17);
      if (rnd(X, Y, 103) < 0.62 && a >= 0 && a < n) { const y = Math.round(Math.sin((a / n) * Math.PI) * -3); if (b === y) return a > n * 0.25 && a < n * 0.6 ? shine : wave; if (b === y + 1) return wave; }
      const m = haze(i, j * 2, 130, 104) + (rnd(i, j, 105) - 0.5) * 0.03; return m > 0.6 ? soft : m < 0.4 ? deep : base;
    };
  };
  const paint = (c: string): Ground => { const base = num(c), [low] = tone(c, -0.16); return (u, v) => (fine && (rnd(u, v, 110) < 0.05 || cloud(u, v, 11, 111) > 0.8) ? low : base); };
  const curbs = (c: string): Ground => { const base = num(c), [hi, low] = tone(c, 0.2, -0.32); return (u, v) => (fine && (mod(u, 36) === 0 || mod(v, 36) === 0) ? low : fine && rnd(u, v, 112) < 0.06 ? hi : base); };
  return {
    S, fine,
    grass: lawnOf('#6fae55', '#80c060', '#5b9a4c', 0), meadow: lawnOf('#6fae55', '#80c060', '#5b9a4c', 1), garden: lawnOf('#74b85a', '#84c668', '#68ab50', 6),
    road: tarOf('#4b4a5e', '#535267'), lot: tarOf('#5d5b6c', '#686678'), yard: tarOf('#6a6678', '#726e81'),
    walk: slabs('#b9b0b4', '#c6bdbf', '#9f96a0', 16, 0.07), tiles: slabs('#e3cfa8', '#d6bf97', '#c4a987', 8, 0), big: slabs('#e3cfa8', '#d6bf97', '#c4a987', 16, 0.05), step: slabs('#e3cfa8', '#dcc69e', '#c4a987', 12, 0.08), deck: slabs('#8b8794', '#94909c', '#6a6678', 48, 0.5),
    bricks: bricks('#c98f74', '#a97059'), rock: stones('#8d8893', '#5f5b69', 13), sand: sandOf('#f0d79a', '#e4c784'), wet: sandOf('#d3b375', '#c4a266'), dirt: sandOf('#c9a878', '#b8966a'),
    sea: waterOf('#3f8fc4', '#5fabd8'), deep: waterOf('#3580b5', '#4a9bd0'), pave: stones('#d2bd92', '#9c8f62', 16),
    curb: curbs('#cfc6b4'), line: paint('#f5bf45'), zebra: paint('#e6ddcb'), white: paint('#f6ead0'), ring: paint('#a4654f'), foam: num('#f6fbff'), mist: num('#cfe9f5'),
  };
}

/** El suelo de la ciudad. */
function city(k: number): Ground {
  const m = materials(k), { S } = m, P = PITCH.x - CITY, px0 = P * 16, py0 = PITCH.y * 16, pw = PITCH.w * 16, ph = PITCH.h * 16, cx = (PLAZA.x + PLAZA.w / 2) * 16, cy = (PLAZA.y + PLAZA.h / 2) * 16, shore = COAST.shore * 16, mid = ROAD_W / 2, south = AVENUES[1] + ROAD_W, houses = HOUSES.map((c) => ({ x: c.x + c.door, y: c.y + c.h }));
  const [mowA, mowA2, mowB, mowB2] = rgb('5da552 569c4b 69b35c 62ab55'), edge = tone('#cfc6b4', -0.42)[0], ringLine = tone('#a4654f', -0.35)[0];
  /** El canto del cuadrado, en píxeles de alto, y sus colores: arriba y abajo. */
  const RIM = 30, rimSea = rgb('2f73a6 27618f'), rimBay = rgb('255a86 1f4d74'), rimSoil = rgb('7d5a45 5f4237'), rimStone = num('#4c342d');
  type Zone = { x: number; y: number; w: number; h: number }; const inside = (r: Zone, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h, bay = (x: number, y: number, w: number, h: number): Zone => ({ x, y, w, h });
  /** Por dónde andan los autobuses y los camiones, y la entrada del estacionamiento. */
  const BUSES = bay(1.5, 10.4, 23.5, 3.2), TRUCKS = bay(70.6, 8.5, 5, 9.5), GATE = bay(76, 25, 5, 2.2);
  /** Vereda: dos tiles a cada lado de las calles. */
  const paved = (x: number, y: number) => AVENUES.some((a) => y >= a - 2 && y < a + ROAD_W + 2) || STREETS.some((s) => x >= s.x - 2 && x < s.x + ROAD_W + 2 && y < s.end) || Math.hypot(x - RING.x, y - RING.y) < RING.r + 2;
  // Qué baldosas tienen calle o vereda cerca: afuera de ellas no hace falta ni preguntar, y son la mayoría.
  const N = Math.max(CITY_W, CITY_H), near = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i, y = j; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { if (onRoad(x + a * 0.99, y + b * 0.99)) near[j * N + i] |= 1; if (paved(x + a * 0.99, y + b * 0.99)) near[j * N + i] |= 2; } }
  return (u, v, i, j) => {
    // U, V = lo mismo en píxeles del mapa; x, y = en tiles.
    const x = (u + 0.5) / S, y = (v + 0.5) / S, U = x * 16, V = y * 16;
    // Alrededor de la ciudad no hay nada: solo se ve su canto, de agua del lado del mar y de tierra del otro.
    if (x < 0 || y < 0) return 0;
    if (x >= CITY_W || y >= CITY_H) {
      const h = Math.max(x - CITY_W, y - CITY_H), east = x - CITY_W > y - CITY_H, a = (east ? y : x) - h; if (a < 0 || h * 16 >= RIM) return 0;
      const low = h * 16 > RIM / 2 ? 1 : 0; if (!east) return rimSea[low]; if (a >= COAST.shore) return rimBay[low];
      return h * 16 > 4 && rnd(Math.floor(a * 1.4), Math.floor(h * 4), 131) < 0.12 && mod(a * 1.4, 1) < 0.4 ? rimStone : rimSoil[low];
    }
    const close = near[Math.floor(y) * N + Math.floor(x)];
    if (close & 1 && onRoad(x, y)) {
      const out = (e: number) => !onRoad(x - e, y) || !onRoad(x + e, y) || !onRoad(x, y - e) || !onRoad(x, y + e);
      if (out(0.13)) return m.fine && !out(0.095) ? edge : m.curb(u, v, i, j);
      for (const z of ZEBRAS) if (inside(z, x, y)) return mod((z.down ? V - z.y * 16 : U - z.x * 16) + 2, 11) < 6 ? m.zebra(u, v, i, j) : m.road(u, v, i, j);
      const d = Math.hypot(x - RING.x, y - RING.y); if (d < RING.r) return Math.abs(d - RING.island - 0.35) < 0.07 ? m.zebra(u, v, i, j) : m.road(u, v, i, j);
      // La línea del medio se corta en los cruces
      const a = AVENUES.find((q) => y >= q && y < q + ROAD_W), s = STREETS.find((q) => x >= q.x && x < q.x + ROAD_W && y < q.end);
      if (a !== undefined && !s && Math.abs(y - a - mid) < 0.07 && mod(U, 48) < 28) return m.line(u, v, i, j);
      if (s && a === undefined && Math.abs(x - s.x - mid) < 0.07 && mod(V, 48) < 28) return m.line(u, v, i, j);
      return m.road(u, v, i, j);
    }
    if (close && Math.hypot(x - RING.x, y - RING.y) < RING.island) return m.garden(u, v, i, j);
    if (inside(TAXI, x, y)) return (y < TAXI.y + 0.15 || x < TAXI.x + 0.13 || x > TAXI.x + TAXI.w - 0.13 ? m.curb : y < TAXI.y + 0.3 ? m.line : m.road)(u, v, i, j);
    if (inside(BUSES, x, y)) return (y < 10.55 || y > 13.45 || x < 1.65 ? m.curb : m.lot)(u, v, i, j);
    if (inside(TRUCKS, x, y) || (x >= TRUCKS.x && x < TRUCKS.x + TRUCKS.w && y >= 18 && y < 20)) return (x < TRUCKS.x + 0.15 || x > TRUCKS.x + TRUCKS.w - 0.15 ? m.curb : m.lot)(u, v, i, j);
    if (inside(GATE, x, y)) return (x < GATE.x + 0.15 || x > GATE.x + GATE.w - 0.15 ? m.curb : m.lot)(u, v, i, j);
    if (close & 2 && paved(x, y)) return m.walk(u, v, i, j);
    if (y >= COAST.sand) {
      const nx = U - 57 * 16, ny = V - 75 * 16; if (nx >= 0 && ny >= 0 && nx < 112 && ny < 90 && (nx < 2 || ny < 2 || nx > 110 || ny > 88)) return m.white(u, v, i, j);
      const w = shore + 4 * Math.sin(U / 23) + 3 * Math.sin(U / 9);
      if (V < w - 7) return m.sand(u, v, i, j);
      if (V < w) return m.wet(u, v, i, j);
      // La espuma: un borde lleno y, más adentro, otro que se deshace.
      if (V < w + 2.4 + (m.fine ? Math.sin(U / 5) * 0.7 : 0.6)) return m.foam;
      if (m.fine) { const back = V - w - 9 - 3 * Math.sin(U / 13); if (Math.abs(back) < 0.9 && cloud(u, v, 18, 120) > 0.42) return m.foam; if (V < w + 9 && cloud(u, v, 8, 121) > 0.62) return m.mist; }
      return (V > w + 150 || (m.fine && V > w + 112 + haze(u, v, 110, 122) * 76) ? m.deep : m.sea)(u, v, i, j);
    }
    if (y >= COAST.y) return (y < COAST.y + 0.18 || y > COAST.sand - 0.25 ? m.curb : m.tiles)(u, v, i, j);
    // Las bajadas a la playa siguen la línea de las calles
    if (y >= south && STREETS.some((s) => x >= s.x && x < s.x + ROAD_W)) return (STREETS.some((s) => (x >= s.x && x < s.x + 0.9) || (x >= s.x + ROAD_W - 0.9 && x < s.x + ROAD_W)) ? m.garden : m.big)(u, v, i, j);
    if (inside(STATION, x, y)) return (y > 7 && y < 17 && x < 14.5 ? m.big : y > 7.8 ? m.tiles : m.garden)(u, v, i, j);
    if (inside(CIVIC, x, y)) return ((y > 8 && y < 10.8) || (Math.abs(x - 44) < 2 && y > 5) || (Math.abs(x - 37.5) < 1.5 && y > 7) || (Math.abs(x - 51) < 1.5 && y > 7) || y > 16.6 ? m.tiles : m.garden)(u, v, i, j);
    if (inside(YARD, x, y)) return (y > 14.6 ? m.garden : y < 8.4 && y > 8 ? (mod(U + V, 16) < 8 ? m.line : m.road) : m.deck)(u, v, i, j);
    // Un caminito entre las casas, y de cada puerta hasta él o hasta la calle
    if (inside(HOMES, x, y)) return (Math.abs(y - 33.8) < 0.8 || (x > 7.3 && x < 8.6 && y > 33 && y < 46) || houses.some((h) => Math.abs(x - h.x) < 0.7 && y > h.y && y < (h.y > 36 ? 46 : 34)) ? m.step : m.garden)(u, v, i, j);
    if (inside(PLAZA, x, y)) {
      const du = U - cx, dv = V - cy, d = Math.hypot(du, dv);
      if (d >= 92 && Math.abs(du) >= 26 && Math.abs(dv) >= 26) return m.garden(u, v, i, j);
      if (d >= 80) return d < 86 && d > 80 ? (m.fine && (d < 80.7 || d > 85.3) ? ringLine : m.ring(u, v, i, j)) : m.tiles(u, v, i, j);
      // El dibujo redondo alrededor de la fuente: cuñas alternadas, con su junta.
      const ringAt = d / 9, arc = (Math.atan2(dv, du) + 4) * 5, n = Math.floor(ringAt) + Math.floor(arc), A = ringAt - Math.floor(ringAt), B = arc - Math.floor(arc);
      return fan[(n & 1) + (m.fine && (A * 9 < 0.45 || (B * d) / 5 < 0.45) ? 2 : m.fine && (A * 9 < 0.9 || (B * d) / 5 < 0.9) ? 4 : 0)];
    }
    if (inside(NIGHT, x, y)) {
      const way = x > GATE.x && x < GATE.x + GATE.w;
      if (inside(PARKING, x, y)) return ((V < PARKING.y * 16 + 2 && !way) || y > PARKING.y + PARKING.h - 0.15 ? m.curb : mod(U - PARKING.x * 16, 48) < 2 && y < PARKING.y + 3 && !way ? m.zebra : m.lot)(u, v, i, j);
      return (y < 33 || (x > 76 && x < 78.5 && y < 38.6) ? m.garden : m.bricks)(u, v, i, j);
    }
    if (inside(FIELD, x, y)) {
      const a = U - px0, b = V - py0; if (a < -2 || b < -2 || a >= pw + 2 || b >= ph + 2) return (x > 1.6 && x < 22.4 && y > 54 && y < 71.4 ? m.walk : m.garden)(u, v, i, j);
      const side = Math.min(a, pw - a), c = Math.hypot(a - pw / 2, b - ph / 2), box = Math.abs(b - ph / 2);
      if (a < 1 || b < 1 || a >= pw - 1 || b >= ph - 1 || Math.abs(a - pw / 2) < 1 || Math.abs(c - 34) < 1 || c < 2.5 || (Math.abs(side - 46) < 1 && box < 56) || (Math.abs(box - 56) < 1 && side < 46)) return m.white(u, v, i, j);
      const band = Math.floor(a / 32) & 1, blade = m.fine && rnd(i, j >> 1, 130) < 0.16; return band ? (blade ? mowA2 : mowA) : blade ? mowB2 : mowB;
    }
    if (inside(PASEO, x, y)) {
      // El arenero de los juegos, y baldosas para las mesas del restaurante
      const d = Math.hypot(Math.max(0, 47 - x, x - 55), Math.max(0, 55.4 - y, y - 62.4));
      if (d < 0.8) return m.sand(u, v, i, j); if (d < 1) return m.fine && (d < 0.83 || d > 0.97) ? ringLine : m.ring(u, v, i, j);
      return ((x > 30.6 && x < 45.4 && y > 61) || y > 70.6 ? m.tiles : m.garden)(u, v, i, j);
    }
    if (inside(MALL, x, y)) return (y < 55 || x < 65.8 || (x > 88 && y < 61) ? m.garden : m.bricks)(u, v, i, j);
    return m.grass(u, v, i, j);
  };
}
const fan = [...rgb('d6bf97 e3cfa8 c4a987 c4a987'), ...tone('#d6bf97', 0.3), ...tone('#e3cfa8', 0.35)];

/** El terreno de la oficina: pasto con flores y el camino de lajas hasta la entrada. */
function office(k: number): Ground {
  const m = materials(k), set = ['#d8c39a', '#cbb389'].map((c) => ({ c: num(c), hi: tone(c, 0.35)[0], low: tone(c, -0.2)[0], spot: tone(c, -0.07)[0] }));
  return (u, v, i, j) => {
    // El terreno está cinco píxeles más abajo que la planta baja.
    const p = (u + 0.5) / k - 5 - EDGE.x2 * 16, q = (v + 0.5) / k - 5 - ENTRANCE.y * 16;
    if (p >= 0 && q >= 0 && p < 60 * 16 && q < ENTRANCE.h * 16) {
      const r = Math.floor(q / 16), P = p - (r & 1) * 8, n = Math.floor(P / 16), a = P - n * 16, b = q - r * 16 - 1, e = Math.min(a, 15 - a), f = Math.min(b, 14 - b), t = set[(n + r) & 1];
      if (e > 0 && f > 0 && e + f > 2) return m.fine ? (Math.min(a, b) < 0.7 ? t.hi : e < 0.7 || f < 0.7 ? t.low : cloud(u, v, 9, 140) > 0.72 ? t.spot : t.c) : t.c;
    }
    return m.meadow(u, v, i, j);
  };
}

const MAKE = { city, office }, ready = new Map<string, Ground>();
const HOME = { city: siteOf(3).ground, office: siteOf(1).ground };
/** Pinta un pedazo del terreno: la esquina y el tamaño van en píxeles del mapa; sale a k píxeles por cada uno. */
export function paintLand(site: Site, k: number, x: number, y: number, w: number, h: number): Uint32Array<ArrayBuffer> {
  const key = `${site}${k}`; let at = ready.get(key); if (!at) ready.set(key, (at = MAKE[site](k)));
  const W = w * k, H = h * k, out = new Uint32Array(W * H), X = (HOME[site].x + x) * k, Y = (HOME[site].y + y) * k;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = X + i + 0.5, b = (Y + j + 0.5) * 2; out[j * W + i] = at(Math.floor((a + b) / 2), Math.floor((b - a) / 2), X + i, Y + j); }
  return out;
}
