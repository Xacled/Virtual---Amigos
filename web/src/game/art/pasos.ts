import type { V3 } from './solid';

/** Lo que comparten todos los bailes. */
export const TAU = Math.PI * 2;
export const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** El mismo gesto, del otro lado. */
export const mirror = ([l, r]: [V3, V3]): [V3, V3] => [[-r[0], r[1], r[2]], [-l[0], l[1], l[2]]];
/** Un pie que se levanta y vuelve; `x` lo abre. */
export const step = (side: number, up: number, x = 1.3): [V3, V3] => (side > 0 ? [[-x, 0, up], [x, 0, 0]] : [[-x, 0, 0], [x, 0, up]]);
export const at = (b: number) => { const beat = Math.floor(b), f = b - beat; return { beat, f, side: beat % 2 ? 1 : -1, drop: Math.exp(-f * 3) }; };
