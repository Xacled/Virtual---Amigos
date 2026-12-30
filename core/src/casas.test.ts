import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME_LIST, STOCK, bathOf, cantPut, layoutOf, refit, structure } from './casas';
import type { Turn } from './muebles';
import type { Placed } from './types';

test('en todas las casas entra un baño completo detrás de su pared, y se puede caminar hasta cada cosa', () => {
  for (const h of HOME_LIST) {
    const l = h.levels[h.levels.length - 1], [bx, by, bw] = bathOf(l)!; let items = STOCK[h.id];
    for (const i of items) assert.equal(cantPut(h.id, items, i.kind, i.at!, i.id), null, `${h.name}: ${i.kind}`);
    for (const [kind, y] of [['banera', by], ['inodoro', by + 2], ['lavabo', by + 3]] as const) {
      const at = { level: l.level, x: bx, y, turn: 3 as Turn }; assert.equal(cantPut(h.id, items, kind, at), null, `${h.name}: ${kind}`); items = [...items, { id: 500 + y, kind, at }];
    }
    const { reach, open } = layoutOf(h.id, items); for (let y = by; y < by + 4; y++) assert.ok(reach.has((l.floor.y + y) * 100_000 + l.floor.x + bx + 1), `${h.name}: no se llega`);
    for (const s of structure(l)) for (let y = s.y + 0.1; y < s.y + s.h; y += 0.2) for (let x = s.x + 0.1; x < s.x + s.w; x += 0.2) assert.equal(open(x, y), false);
    assert.equal(cantPut(h.id, items, 'plant', { level: l.level, x: bw, y: by + 3, turn: 0 }), 'Taparía el paso');
    assert.equal(cantPut(h.id, items, 'plant', { level: l.level, x: bw, y: by, turn: 0 }), 'Ahí está la pared del baño');
  }
});

test('lo que estaba donde ahora hay una pared vuelve al baúl, y lo demás no se mueve', () => {
  const h = HOME_LIST[0], l = h.levels[h.levels.length - 1], [, by, bw] = bathOf(l)!, at = (x: number, y: number) => ({ level: l.level, x, y, turn: 0 as Turn });
  const items: Placed[] = [{ id: 1, kind: 'plant', at: at(bw, by) }, { id: 2, kind: 'plant', at: at(bw + 2, by) }, { id: 3, kind: 'lamp' }], out = refit(h.id, items);
  assert.deepEqual(out, [{ id: 1, kind: 'plant' }, items[1], items[2]]); assert.equal(refit(h.id, out), out);
});
