import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FREEBIES, PIECES, TREATS, VENUES, buildWalkable, padOf, sizeOf, venueOpen } from '@la-ofi/core';
import { THINGS_HELD, inHand } from './art/enmano';
import { Kit } from './art/hd/kit';
import { MODELS } from './art/hd/todos';

/** De dónde a dónde llega un dibujo sobre el piso, en cuadros. */
function reach(name: string) {
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity], m = MODELS[name];
  for (let f = 0; f < (m.frames ?? 1); f++) { const k = new Kit(); m.draw(k, f); for (const { p, soft } of k.items) for (const i of [0, 1]) {
    const v = p.axes.map((a) => Math.abs(a[i])), wide = Math.max(1, p.taper ?? 1), r = soft ? soft.r[i] : p.kind === 'box' ? v[0] + v[1] + v[2] : p.kind === 'ball' ? Math.hypot(...v) : Math.hypot(v[0], v[1]) * wide + v[2];
    lo[i] = Math.min(lo[i], (p.c[i] - r) / 16); hi[i] = Math.max(hi[i], (p.c[i] + r) / 16);
  } }
  return { lo, hi };
}
test('cada mueble ocupa lo que se ve: ni se sale de su lugar ni guarda espacio de más', () => {
  for (const [kind, d] of Object.entries(PIECES)) {
    if (d.on !== 'floor') continue; const parts = kind === 'silla' ? ['woodNorth', 'seatWood'] : kind === 'sillaOficina' ? ['backNorth', 'seat'] : [kind], all = parts.map(reach), [px, py] = d.pad ?? [0, 0];
    for (const [i, from, size] of [[0, px, d.w], [1, py, d.h]] as const) {
      const a = Math.min(...all.map((r) => r.lo[i])), b = Math.max(...all.map((r) => r.hi[i]));
      assert.ok(a > from - 0.14 && b < from + size + 0.14, `${kind} se sale: va de ${a.toFixed(2)} a ${b.toFixed(2)} y ocupa de ${from} a ${from + size}`);
      if (!d.sit) assert.ok(size - (b - a) < 0.25, `${kind} guarda espacio de más: mide ${(b - a).toFixed(2)} y ocupa ${size}`);
    }
  }
});
test('todo lo que se compra o se sirve tiene su dibujo en la mano, entero y a medio comer', () => {
  for (const id of [...TREATS.map((t) => t.id).filter((x) => x !== 'ficha'), ...FREEBIES]) for (const left of [1, 0.7, 0.4]) for (const side of [1, -1]) { assert.ok(THINGS_HELD[id], id); assert.ok(inHand(id, [0, 0, 0], side, left, 0).length, id); }
});
test('al girar un mueble, su lugar gira con él', () => {
  for (const [kind, d] of Object.entries(PIECES)) for (const turn of d.turns) { const { w, h } = sizeOf(kind, turn), [x, y] = padOf(kind, turn), side = turn % 2; assert.ok(x >= 0 && y >= 0 && x + w <= Math.ceil(side ? d.h : d.w) && y + h <= Math.ceil(side ? d.w : d.h), `${kind} ${turn}`); }
});
test('en los locales, todo cuadro por donde pasa un camino está libre de muebles', () => {
  const walk = buildWalkable();
  for (const v of VENUES) for (let y = v.floor.y; y < v.floor.y + v.floor.h; y++) for (let x = v.floor.x; x < v.floor.x + v.floor.w; x++) if (walk[y][x]) for (const a of [0, 0.25, 0.5, 0.75]) for (const b of [0, 0.25, 0.5, 0.75]) assert.ok(venueOpen(x + a, y + b), `${v.name} ${x - v.floor.x + a},${y - v.floor.y + b}`);
});
