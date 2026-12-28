import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_ROOMS, AVATAR_OPTIONS, CORRIDOR, DESKS, F2, FLOORS, MAX_PLAYERS, Room, SEATS, THINGS, buildWalkable, findPath, isCode, parseMessage, youtubeId } from './index';

const look = { skin: 0, hair: 0, style: 0, outfit: 0, color: 0 }, token = 'a'.repeat(20);
const make = () => Room.fresh('ABC234', 'Prueba');
const enter = (r: Room, id: string, at?: { x: number; y: number }) => r.join(id, { type: 'player.join', name: id, look, token, ...at }, `o-${id}`, 0);
const door = { x: CORRIDOR.x + 30, y: 16 };

test('se puede llegar caminando a todas las sillas, salas y cosas', () => {
  const walk = buildWalkable();
  for (const r of ALL_ROOMS) assert.ok(findPath(walk, door, r.door), r.id);
  for (const [i, s] of SEATS.entries()) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => walk[s.tile.y + b]?.[s.tile.x + a] && findPath(walk, door, { x: s.tile.x + a, y: s.tile.y + b })), `silla ${i}`);
  for (const t of THINGS) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]].some(([a, b]) => walk[Math.floor(t.y) + b]?.[Math.floor(t.x) + a]), t.label);
  assert.equal(new Set(SEATS.map((s) => `${s.tile.x},${s.tile.y}`)).size, SEATS.length);
  assert.equal(FLOORS.length, 2);
});
test('no se atraviesan paredes ni se salta de lugar', () => {
  const r = make(); enter(r, 'a', { x: 20.5, y: 16.5 });
  const move = (x: number, y: number) => { r.handle('a', { type: 'player.move', x, y, facing: 'up', moving: true }, 0, 0); return r.list()[0]; };
  assert.equal(move(20.5, 16).y, 16); assert.equal(move(20.5, 13.5).y, 16); assert.equal(move(35.5, 16).x, 20.5);
  move(17.5, 16); move(14, 16); move(10.5, 16); move(7, 16); move(4, 16); assert.equal(move(F2 + 4, 16).x, F2 + 4);
});
test('cada uno tiene un solo puesto y nadie usa el de otro', () => {
  const r = make(); enter(r, 'a', { x: 20.5, y: 11 }); enter(r, 'b', { x: 20.5, y: 11 });
  const desk = DESKS.find((d) => d.x === 20 && d.y === 8)!, seat = SEATS.findIndex((s) => s.desk === desk.id);
  assert.equal(r.handle('a', { type: 'desk.claim', desk: desk.id, title: 'Jefa del café' }, 0, 0), null);
  assert.match(r.handle('b', { type: 'desk.claim', desk: desk.id, title: '' }, 0, 0)!, /puesto de a/);
  assert.match(r.handle('b', { type: 'player.sit', seat }, 0, 0)!, /puesto de a/);
  assert.equal(r.handle('a', { type: 'player.sit', seat }, 0, 0), null);
  assert.equal(r.list()[0].seat, seat);
  r.handle('a', { type: 'desk.claim', desk: 'qa', title: '' }, 0, 0);
  assert.deepEqual(r.state.desks.map((d) => [d.desk, d.title]), [['qa', 'Puesto de a']]);
  // El puesto sigue ahí después de irse y de guardar
  r.leave('a'); assert.equal(new Room(r.save()).state.desks[0].owner, 'o-a');
  assert.equal(r.handle('b', { type: 'desk.leave' }, 0, 0), null); assert.equal(r.state.desks.length, 1);
});
test('una silla es de quien se sentó primero, y caminar la libera', () => {
  const r = make(), seat = SEATS.findIndex((s) => !s.desk), t = SEATS[seat].tile, near = { x: t.x + 1.5, y: t.y + 0.5 };
  enter(r, 'a', near); enter(r, 'b', near);
  assert.equal(r.handle('a', { type: 'player.sit', seat }, 0, 0), null);
  assert.match(r.handle('b', { type: 'player.sit', seat }, 0, 0)!, /ocupado/);
  r.handle('a', { type: 'player.move', ...near, facing: 'right', moving: true }, 0, 0);
  assert.equal(r.handle('b', { type: 'player.sit', seat }, 0, 0), null);
});
test('la charla queda anotada y el globo se borra solo', () => {
  const r = make(); enter(r, 'a'); r.drainPlayers(0);
  r.handle('a', { type: 'player.say', text: 'hola' }, 0, 5);
  assert.equal(r.drainPlayers(10)![0].bubble, 'hola'); assert.equal(r.drainPlayers(20_000)![0].bubble, null);
  assert.deepEqual(r.state.chat.map((c) => [c.name, c.text, c.at]), [['a', 'hola', 5]]);
  for (let i = 0; i < 100; i++) r.handle('a', { type: 'player.say', text: `${i}` }, 0, 0);
  assert.equal(r.state.chat.length, 60);
});
test('los videos siguen en orden y dos avisos a la vez cuentan una sola vez', () => {
  const r = make(); enter(r, 'a');
  const ids = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'], go = (m: Parameters<Room['handle']>[1], at = 0) => r.handle('a', m, 0, at);
  for (const i of ids) go({ type: 'playlist.add', url: `https://youtu.be/${i}` });
  assert.match(go({ type: 'playlist.add', url: 'https://ejemplo.com' })!, /YouTube/);
  go({ type: 'music.video', id: ids[0] }, 100);
  go({ type: 'music.next', id: ids[0], startedAt: 100 }, 200); go({ type: 'music.next', id: ids[0], startedAt: 100 }, 201);
  assert.deepEqual(r.state.lounge.video, { id: ids[1], startedAt: 200 });
  go({ type: 'music.failed', id: ids[1] }, 300); assert.equal(r.state.lounge.video!.id, ids[2]);
  go({ type: 'music.next', id: ids[2], startedAt: 300 }, 400); assert.equal(r.state.lounge.video!.id, ids[0]);
  go({ type: 'playlist.remove', id: ids[0] }); go({ type: 'playlist.remove', id: ids[2] }); assert.equal(r.state.lounge.video, null);
});
test('la sala tiene tope y no acepta órdenes de quien no entró', () => {
  const r = make();
  for (let i = 0; i < MAX_PLAYERS; i++) assert.equal(enter(r, `p${i}`), null);
  assert.match(enter(r, 'otro')!, /llena/); assert.ok(r.handle('otro', { type: 'room.rename', name: 'x' }, 0, 0));
  assert.equal(enter(r, 'p0'), null); assert.equal(r.size, MAX_PLAYERS);
});
test('los mensajes de afuera se validan', () => {
  assert.equal(parseMessage(null), null); assert.equal(parseMessage({ type: 'x' }), null);
  assert.equal(parseMessage({ type: 'player.join', name: 'Ana', look: { ...look, skin: AVATAR_OPTIONS.skin }, token }), null);
  assert.equal(parseMessage({ type: 'player.join', name: 'Ana', look }), null);
  assert.equal((parseMessage({ type: 'player.join', name: '  Ana\u0000  Paz ', look, token }) as { name: string }).name, 'Ana Paz');
  assert.equal(parseMessage({ type: 'player.sit', seat: 999 }), null); assert.equal(parseMessage({ type: 'player.move', x: NaN, y: 1, facing: 'up' }), null);
  assert.equal(parseMessage({ type: 'desk.claim', desk: 'nada', title: '' }), null);
  assert.ok(isCode('ABC234')); assert.ok(!isCode('ABC10O'));
  assert.equal(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3'), 'dQw4w9WgXcQ');
});
