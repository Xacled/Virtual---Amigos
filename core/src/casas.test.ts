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
test('los muebles achicados se arriman a su pared al abrir una sala vieja, y lo demás no se mueve', () => {
  const h = HOME_LIST[0], f = h.levels[0].floor, at = (x: number, y: number, turn: 0 | 1 | 2 | 3 = 0) => ({ level: 1 as const, x, y, turn });
  const one = (kind: string, a: ReturnType<typeof at>) => refit(h.id, [{ id: 1, kind, at: a }])[0].at;
  assert.deepEqual(one('heladera', at(f.w - 1, 3, 1)), at(f.w - 0.75, 3, 1)); assert.deepEqual(one('plant', at(f.w - 1, f.h - 1)), at(f.w - 0.75, f.h - 0.75));
  assert.deepEqual(one('plant', at(f.w - 1.5, 3)), at(f.w - 1.5, 3)); assert.deepEqual(one('heladera', at(f.w - 1.5, 3, 1)), at(f.w - 1.5, 3, 1));
  for (const { id } of HOME_LIST) { const once = refit(id, STOCK[id]); assert.equal(refit(id, once), once); assert.ok(once.every((i) => i.at)); }
});
test('en cada cama hay un lugar por cuadro de ancho, en su lado, y siempre se llega desde el piso', () => {
  const h = HOME_LIST[0], f = h.levels[0].floor;
  for (const [kind, w] of [['camaA', 2], ['camaB', 2], ['camaC', 2], ['camaEstrellas', 1], ['camaFlores', 1]] as const) for (const turn of [0, 1, 2, 3] as const) {
    const at = { level: 1 as const, x: 5, y: 3, turn }; assert.equal(cantPut(h.id, [], kind, at), null, `${kind} ${turn}`);
    const { seats, open } = layoutOf(h.id, [{ id: 1, kind, at }]), all = [...seats.values()]; assert.equal(all.length, w); assert.equal(new Set(all.map((s) => `${s.tile.x},${s.tile.y}`)).size, w);
    for (const { tile, bed, facing } of all) {
      assert.equal(facing, (['down', 'left', 'up', 'right'] as const)[turn]); assert.deepEqual(bed, { x: f.x + 5, y: f.y + 3, w: turn % 2 ? 3 : w, h: turn % 2 ? w : 3 });
      assert.ok(tile.x >= bed!.x && tile.x < bed!.x + bed!.w && tile.y >= bed!.y && tile.y < bed!.y + bed!.h); assert.ok(!open(tile.x + 0.5, tile.y + 0.5), 'no se camina por encima');
    }
  }
});
