import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CITY, type Player, venueOf } from '@la-ofi/core';
import { Crowd } from './crowd';

const who = (id: string, x: number, y: number, more: Partial<Player> = {}): Player => ({ id, name: id, look: {} as Player['look'], owner: `o-${id}`, x, y, facing: 'down', moving: false, seat: null, emote: null, bubble: null, voice: null, job: null, treat: null, ...more });
const X = CITY + 5, all = ['a', 'b'];

test('caminar manda solo el paso; lo demás, a la persona entera', () => {
  const c = new Crowd(), b = who('b', X + 3, 40);
  assert.equal(c.next([who('a', X, 40), b], all, 0).all!.type, 'players');
  const step = c.next([who('a', X + 0.123, 40, { moving: true, run: true }), b], all, 80);
  assert.equal(step.all, null); assert.deepEqual(step.moves.get('b'), [['a', X + 0.12, 40, 'down', 2]]); assert.equal(step.moves.size, 2);
  assert.deepEqual(c.next(null, all, 160), { all: null, moves: new Map() });
  const talk = c.next([who('a', X + 1, 40, { bubble: 'hola' }), b], all, 240);
  assert.ok(talk.all?.type === 'some' && talk.all.players.length === 1 && talk.all.players[0].bubble === 'hola' && talk.all.players[0].x === X + 1); assert.equal(talk.moves.size, 0);
  const left = c.next([b], ['b'], 320).all; assert.ok(left?.type === 'players' && left.players.length === 1);
});

test('de quien está lejos se avisa menos, pero nunca falta dónde quedó', () => {
  const inside = venueOf('disco').floor, c = new Crowd(), b = who('b', inside.x + 5, inside.y + 5); let n = 0, seen = 0;
  c.next([who('a', X, 40), b], all, 0);
  for (let i = 1; i <= 50; i++) { const m = c.next([who('a', X + i * 0.1, 40, { moving: i < 50 }), b], all, i * 80).moves.get('b'); if (m) { n++; seen = m[0][1]; } }
  assert.ok(n >= 3 && n <= 6, `${n} avisos`);
  for (let t = 4080; t < 5200; t += 80) { const m = c.next(null, all, t).moves.get('b'); if (m) { seen = m[0][1]; assert.equal(m[0][4], 0); } }
  assert.equal(seen, X + 5);
  // Apenas se acercan, se ponen al día.
  c.next([who('a', X + 5.2, 40, { moving: true }), b], all, 5280); c.next([who('a', X + 5.4, 40, { moving: true }), b], all, 5360);
  const near = c.next([who('a', X + 5.4, 40, { moving: true }), who('b', X + 6, 41)], all, 5440); assert.ok(near.moves.get('b')!.some((m) => m[0] === 'a' && m[1] === X + 5.4)); assert.ok(near.moves.get('a')!.some((m) => m[0] === 'b'));
});
