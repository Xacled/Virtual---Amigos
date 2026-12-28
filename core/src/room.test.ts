import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_ROOMS, AVATAR_OPTIONS, Ball, CITY, CITY_GATE, ENTRANCE, NPCS, PITCH, PROPS, CORRIDOR, DESKS, F2, FLOORS, MAX_PLAYERS, Room, SEATS, THINGS, buildWalkable, findPath, hearing, isCode, parseMessage, youtubeId } from './index';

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
  assert.equal(FLOORS.length, 3);
  for (const n of NPCS) assert.ok(!walk[n.y][n.x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => walk[n.y + b]?.[n.x + a] && findPath(walk, door, { x: n.x + a, y: n.y + b })), n.name);
  for (const t of THINGS) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]].some(([a, b]) => { const x = Math.floor(t.x) + a, y = Math.floor(t.y) + b; return walk[y]?.[x] && findPath(walk, door, { x, y }); }), `llegar a ${t.label}`);
  const seen = new Map<string, string>(); for (const f of PROPS) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) { assert.ok(!seen.has(`${x},${y}`), `${f.kind} pisa a ${seen.get(`${x},${y}`)} en ${x},${y}`); seen.set(`${x},${y}`, f.kind); }
  for (const s of SEATS) if (!s.on) assert.ok(!seen.has(`${s.tile.x},${s.tile.y}`), `silla sobre ${seen.get(`${s.tile.x},${s.tile.y}`)}`);
  for (const r of ALL_ROOMS) for (const x of [0, 1]) assert.ok(walk[r.door.y][r.door.x + x] && walk[r.door.y - 1][r.door.x + x] && walk[r.door.y + 1][r.door.x + x], `puerta tapada: ${r.id}`);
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
test('chocar los cinco necesita estar cerca, y el dado sale para todos', () => {
  const r = make(); enter(r, 'a', { x: 20.5, y: 16 }); enter(r, 'b', { x: 21.5, y: 16 }); enter(r, 'c', { x: 30.5, y: 16 });
  assert.equal(r.handle('a', { type: 'player.five', id: 'b' }, 0, 0), null);
  assert.deepEqual(r.list().slice(0, 2).map((p) => [p.emote, p.facing]), [['five', 'right'], ['five', 'left']]);
  assert.match(r.handle('a', { type: 'player.five', id: 'c' }, 0, 0)!, /lejos/); assert.equal(r.handle('a', { type: 'player.five', id: 'nadie' }, 0, 0), null);
  for (let i = 0; i < 40; i++) r.handle('a', { type: 'player.roll' }, 0, 0);
  assert.ok(r.state.chat.every((c) => /^🎲 Saqué un [1-6]$/.test(c.text)));
});
test('la voz baja con la distancia y no sale de Reuniones ni cambia de piso', () => {
  const a = { x: 20, y: 16 }, room = { x: F2 + 10, y: 12.5 };
  assert.equal(hearing(a, { x: 21, y: 16 }), 1); assert.ok(hearing(a, { x: 25, y: 16 }) > hearing(a, { x: 28, y: 16 })); assert.equal(hearing(a, { x: 31, y: 16 }), 0);
  assert.equal(hearing(a, { x: F2 + 20, y: 16 }), 0); assert.equal(hearing(room, { x: F2 + 10, y: 14.5 }), 0); assert.equal(hearing(room, { x: F2 + 11, y: 12 }), 1);
});
test('por voz solo se conectan quienes la prendieron', () => {
  const r = make(); enter(r, 'a'); enter(r, 'b'); r.handle('a', { type: 'player.voice', voice: 'open' }, 0, 0);
  assert.ok(!r.canTalk('a', 'b')); r.handle('b', { type: 'player.voice', voice: 'muted' }, 0, 0); assert.ok(r.canTalk('a', 'b')); assert.ok(!r.canTalk('a', 'a'));
  const to = 'b', ok = { n: 'x1', kind: 'offer', sdp: 'v=0' };
  assert.ok(parseMessage({ type: 'voice.signal', to, data: ok })); assert.equal(parseMessage({ type: 'voice.signal', to, data: { ...ok, sdp: 'x'.repeat(13_000) } }), null);
  assert.equal(parseMessage({ type: 'voice.signal', to, data: { n: 'x1', kind: 'otra' } }), null); assert.equal(parseMessage({ type: 'player.emote', emote: 'five' }), null);
});
test('a la ciudad se va solo por la puerta, y se vuelve en remis', () => {
  const r = make(); enter(r, 'a', { x: ENTRANCE.x - 0.5, y: 16 });
  const move = (x: number, y: number) => { r.handle('a', { type: 'player.move', x, y, facing: 'right', moving: true }, 0, 0); return r.list()[0].x; };
  assert.equal(move(CITY + 30, 14), ENTRANCE.x - 0.5); assert.equal(move(CITY_GATE.x + 0.5, 14.5), CITY_GATE.x + 0.5); assert.equal(move(20.5, 16), CITY_GATE.x + 0.5); assert.equal(move(ENTRANCE.x + 0.5, 16), ENTRANCE.x + 0.5);
});
test('la pelota rebota, entra al arco y vuelve al medio', () => {
  const b = new Ball(), run = (s: number) => { for (let i = 0; i < s / 0.08; i++) { b.step(0.08); const { x, y } = b.state; assert.ok(x > PITCH.x - 1.5 && x < PITCH.x + PITCH.w + 1.5 && y > PITCH.y && y < PITCH.y + PITCH.h); } };
  b.kick(b.state.x - 1, b.state.y, 14); run(1.4); assert.deepEqual(b.state.score, [1, 0]); assert.equal(b.state.goals, 1); run(2); assert.equal(b.state.x, PITCH.x + PITCH.w / 2); assert.ok(!b.step(0.08));
  for (let i = 0; i < 400; i++) { b.kick(b.state.x + Math.sin(i * 7), b.state.y + Math.cos(i * 5), 14); run(0.4); }
  b.clear(); assert.deepEqual(b.state.score, [0, 0]);
});
test('el cine va aparte de la música', () => {
  const r = make(); enter(r, 'a'); const go = (m: Parameters<Room['handle']>[1], at = 0) => r.handle('a', m, 0, at), id = 'aaaaaaaaaaa';
  assert.match(go({ type: 'cinema.play', id })!, /lista/); go({ type: 'playlist.add', url: `https://youtu.be/${id}` }); assert.deepEqual(r.state.films, []); assert.match(go({ type: 'cinema.play', id })!, /lista/);
  go({ type: 'film.add', url: `https://youtu.be/${id}` }); go({ type: 'music.set', track: 'lofi' });
  go({ type: 'cinema.play', id }, 50); assert.deepEqual(r.state.cinema, { id, startedAt: 50 }); assert.equal(r.state.lounge.track, 'lofi');
  go({ type: 'cinema.stop', startedAt: 1 }); assert.ok(r.state.cinema); go({ type: 'cinema.stop', startedAt: 50 }); assert.equal(r.state.cinema, null);
  go({ type: 'cinema.play', id }, 60); go({ type: 'playlist.remove', id }); assert.ok(r.state.cinema); assert.equal(r.state.films.length, 1);
  assert.equal(new Room(r.save()).state.films.length, 1); go({ type: 'film.remove', id }); assert.equal(r.state.cinema, null); assert.deepEqual(r.state.films, []);
  assert.deepEqual(new Room({ code: 'ABC234', name: 'vieja', desks: [], playlist: [] }).state.films, []);
  assert.equal(r.handle('a', { type: 'player.fireworks' }, 0, 0), null); assert.ok(r.drainShow()); assert.match(r.handle('a', { type: 'player.fireworks' }, 100, 0)!, /recargando/);
});
test('cada cosa y cada personaje se puede usar desde algún lugar', () => {
  // La misma cuenta que hace el mapa para elegir qué ofrecer con la tecla E.
  const walk = buildWalkable(), found = new Set<string>(), SPOTS = [0.05, 0.31, 0.5, 0.69, 0.95].flatMap((fx) => [0.05, 0.3, 0.55, 0.8, 0.98].map((fy) => [fx, fy]));
  for (let y = 0; y < walk.length; y++) for (let x = 0; x < walk[y].length; x++) if (walk[y][x]) for (const [fx, fy] of SPOTS) {
    const mx = x + fx, my = y + fy; if (![[-0.3, 0], [0.3, 0], [-0.3, -0.25], [0.3, -0.25]].every(([a, b]) => walk[Math.floor(my + b)]?.[Math.floor(mx + a)])) continue;
    let best = '', near = 1.9; const at = (px: number, py: number, extra: number, id: string) => { const d = Math.hypot(px - mx, py - my) + extra; if (d < near) { near = d; best = id; } };
    NPCS.forEach((n) => at(n.x + 0.5, n.y + 0.8, 0, n.name)); THINGS.forEach((q, i) => at(q.x + 0.5, q.y + 0.8, 0.2, `${i} ${q.label}`)); SEATS.forEach((s, i) => at(s.tile.x + 0.5, s.tile.y + 0.8, 0.3, `silla ${i}`));
    found.add(best);
  }
  const missing = [...NPCS.map((n) => n.name), ...THINGS.map((q, i) => `${i} ${q.label}`), ...SEATS.map((_, i) => `silla ${i}`)].filter((id) => !found.has(id));
  assert.deepEqual(missing, []);
});

