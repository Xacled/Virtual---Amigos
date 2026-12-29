import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DANCES, danceAt, PLACES, cityAt, AVATAR_DEFAULTS, ANCHOA, ALL_ROOMS, AVATAR_OPTIONS, Ball, CATCHES, CITY, CLOTHES, COINS, DROPS, FISHING, FREE, TANO, makeOrder, pickCatch, CITY_GATE, ENTRANCE, NPCS, People, PITCH, TAPS, tempoOf, PROPS, CORRIDOR, DESKS, F2, FLOORS, MAX_PLAYERS, Room, SEATS, STALLS, THINGS, TREATS, TREAT_MS, buildWalkable, findPath, hearing, isCode, parseMessage, youtubeId } from './index';

const look = { skin: 0, hair: 0, style: 0, outfit: 0, color: 0 }, token = 'a'.repeat(20);
const make = () => Room.fresh('ABC234', 'Prueba');
/** Lo que le llegó del chat a cada uno. */
const heard = (r: Room, id: string) => r.drainMail().flatMap(({ to, m }) => (to === id && m.type === 'chat' ? [m.line] : []));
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
test('una persona, un muñeco; y nadie llena el chat', () => {
  const r = make(); enter(r, 'a'); r.join('a2', { type: 'player.join', name: 'a', look, token }, 'o-a', 0); enter(r, 'b');
  assert.deepEqual(r.twins('a2', 'o-a'), ['a']); assert.deepEqual(r.twins('b', 'o-b'), []);
  const say = (now: number) => r.handle('b', { type: 'player.say', text: 'hola' }, now, 0);
  for (let i = 0; i < 5; i++) assert.equal(say(100), null);
  assert.match(say(200)!, /Esperá/); assert.equal(heard(r, 'b').length, 5); assert.equal(say(1700), null); assert.match(say(1800)!, /Esperá/);
  assert.equal(r.handle('a', { type: 'player.say', text: 'yo sí' }, 200, 0), null);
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
test('la charla les llega a los que están, no a los que entran después, y el globo se borra solo', () => {
  const r = make(); enter(r, 'a'); r.drainPlayers(0);
  r.handle('a', { type: 'player.say', text: 'hola' }, 0, 5);
  assert.equal(r.drainPlayers(10)![0].bubble, 'hola'); assert.equal(r.drainPlayers(20_000)![0].bubble, null);
  enter(r, 'b'); const mail = r.drainMail().filter(({ m }) => m.type === 'chat');
  assert.deepEqual(mail.map(({ to, m }) => [to, m.type === 'chat' && [m.line.name, m.line.text, m.line.at]]), [['a', ['a', 'hola', 5]]]);
  r.handle('b', { type: 'player.say', text: 'llegué' }, 9000, 6); assert.equal(heard(r, 'a').length, 1);
  assert.ok(!('chat' in r.state));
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
test('los personajes de antes siguen iguales y las opciones nuevas se validan', () => {
  const read = (extra: object) => (parseMessage({ type: 'player.join', name: 'Ana', token, look: { ...look, ...extra } }) as { look: typeof look & Record<string, number> } | null)?.look;
  assert.deepEqual(read({}), { ...AVATAR_DEFAULTS, ...look });
  const all = { shoes: 11, more: 8, gender: 1, build: 4, height: 10, mood: 7 }; assert.deepEqual(read(all), { ...AVATAR_DEFAULTS, ...look, ...all });
  for (const k of ['shoes', 'more', 'gender', 'build', 'height', 'mood'] as const) for (const bad of [-1, 1.5, AVATAR_OPTIONS[k], 'x']) assert.equal(read({ [k]: bad }), undefined, `${k} ${bad}`);
});
test('correr y usar la notebook', () => {
  const r = make(); enter(r, 'a'); const me = () => r.list()[0], go = (run: boolean, moving = true) => r.handle('a', { type: 'player.move', x: me().x, y: me().y, facing: 'up', moving, run }, 0, 0);
  go(true); assert.equal(me().run, true); go(true, false); assert.equal(me().run, false); go(false); assert.equal(me().run, false);
  assert.equal((parseMessage({ type: 'player.move', x: 1, y: 1, facing: 'up', moving: true, run: 'x' }) as { run: boolean }).run, false);
  r.handle('a', { type: 'player.emote', emote: 'laptop' }, 0, 0); r.drainPlayers(1e7); assert.equal(me().emote, 'laptop'); go(false); assert.equal(me().emote, null);
  for (const emote of ['happy', 'think', 'angry', 'sad']) assert.ok(parseMessage({ type: 'player.emote', emote }));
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
test('en la disco se invita a bailar, y si aceptan hacen lo mismo frente a frente', () => {
  const r = make(), at = (x: number, y: number) => ({ x: CITY + x, y }); enter(r, 'a', at(103.5, 6.8)); enter(r, 'b', at(110.5, 8.8)); enter(r, 'c', at(106.5, 7.8)); enter(r, 'd', { x: 20.5, y: 16 });
  const go = (id: string, m: unknown, now = 0) => r.handle(id, parseMessage(m) as never, now, 0), mail = () => r.drainMail().filter((x) => x.m.type === 'invite' || x.m.type === 'duo'), who = (id: string) => r.list().find((p) => p.id === id)!; mail();
  assert.match(go('a', { type: 'player.invite', id: 'd' })!, /discoteca/); assert.match(go('b', { type: 'player.answer', id: 'a', yes: true })!, /venció/);
  assert.equal(go('a', { type: 'player.invite', id: 'b' }), null); assert.deepEqual(mail().map((x) => [x.to, x.m.type]), [['b', 'invite']]); assert.match(go('a', { type: 'player.invite', id: 'b' })!, /Ya invitaste/); assert.match(go('c', { type: 'player.invite', id: 'b' })!, /invitando/);
  assert.equal(go('b', { type: 'player.answer', id: 'a', yes: false }), null); assert.match(go('a', { type: 'player.invite', id: 'b' })!, /no quiere/);
  assert.equal(go('a', { type: 'player.invite', id: 'b' }, 30_000), null); assert.match(go('b', { type: 'player.answer', id: 'a', yes: true }, 60_000)!, /venció/);
  assert.equal(go('a', { type: 'player.invite', id: 'b' }, 70_000), null); mail(); assert.equal(go('b', { type: 'player.answer', id: 'a', yes: true }, 71_000), null);
  const [p, q] = mail().map((x) => x.m as { x: number; y: number; facing: string }); assert.deepEqual([q.x - p.x, q.y - p.y, p.facing, q.facing], [1, -1, 'right', 'down']); assert.ok(Math.hypot(p.x - who('c').x, p.y - who('c').y) > 0.8);
  go('a', { type: 'player.emote', emote: 'mix' }); go('b', { type: 'player.emote', emote: 'mix' }); assert.equal(who('a').duo, 'b'); go('a', { type: 'player.emote', emote: 'robot' }); assert.equal(who('b').emote, 'robot');
  go('b', { type: 'player.move', x: who('b').x, y: who('b').y, facing: 'up', moving: true }); assert.deepEqual([who('a').duo, who('a').emote, who('b').emote], [null, 'robot', null]);
  // Los dos se invitan a la vez: cuenta como un sí. Y si uno se va, el otro queda suelto.
  go('a', { type: 'player.invite', id: 'c' }, 99_000); assert.equal(go('c', { type: 'player.invite', id: 'a' }, 99_500), null); assert.equal(who('c').duo, 'a');
  // El que ya bailaba tiene que caminar hasta su lugar sin soltar a la pareja.
  go('a', { type: 'player.move', x: who('a').x + 0.1, y: who('a').y, facing: 'up', moving: true }); assert.equal(who('a').duo, 'c'); r.leave('c'); assert.equal(who('a').duo, null);
});
test('chocar los cinco necesita estar cerca, y el dado sale para todos', () => {
  const r = make(); enter(r, 'a', { x: 20.5, y: 16 }); enter(r, 'b', { x: 21.5, y: 16 }); enter(r, 'c', { x: 30.5, y: 16 });
  assert.equal(r.handle('a', { type: 'player.five', id: 'b' }, 0, 0), null);
  assert.deepEqual(r.list().slice(0, 2).map((p) => [p.emote, p.facing]), [['five', 'right'], ['five', 'left']]);
  assert.match(r.handle('a', { type: 'player.five', id: 'c' }, 0, 0)!, /lejos/); assert.equal(r.handle('a', { type: 'player.five', id: 'nadie' }, 0, 0), null);
  // A quien está bailando no se le corta el baile
  r.handle('b', { type: 'player.emote', emote: 'robot' }, 0, 0); r.handle('a', { type: 'player.five', id: 'b' }, 0, 0);
  assert.deepEqual(r.list().slice(0, 2).map((p) => p.emote), ['five', 'robot']); assert.ok(r.drainMail().some(({ to, m }) => to === 'b' && m.type === 'news' && /chocar los cinco/.test(m.text)));
  for (let i = 0; i < 40; i++) r.handle('a', { type: 'player.roll' }, 0, 0);
  const dice = heard(r, 'c'); assert.equal(dice.length, 5); assert.ok(dice.every((c) => /^🎲 Saqué un [1-6]$/.test(c.text)));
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
  assert.equal(r.handle('a', { type: 'player.fireworks' }, 0, 0), null); assert.ok(r.drainShow()); assert.match(r.handle('a', { type: 'player.fireworks' }, 100, 0)!, /Esperá/);
});
test('cada cosa y cada personaje se puede usar desde algún lugar', () => {
  // La misma cuenta que hace el mapa para elegir qué ofrecer con la tecla E.
  const walk = buildWalkable(), found = new Set<string>(), SPOTS = [0.05, 0.31, 0.5, 0.69, 0.95].flatMap((fx) => [0.05, 0.3, 0.55, 0.8, 0.98].map((fy) => [fx, fy]));
  for (let y = 0; y < walk.length; y++) for (let x = 0; x < walk[y].length; x++) if (walk[y][x]) for (const [fx, fy] of SPOTS) {
    const mx = x + fx, my = y + fy; if (![[-0.3, 0], [0.3, 0], [-0.3, -0.6], [0.3, -0.6]].every(([a, b]) => walk[Math.floor(my + b)]?.[Math.floor(mx + a)])) continue;
    let best = '', near = 1.9; const at = (px: number, py: number, extra: number, id: string) => { const d = Math.hypot(px - mx, py - my) + extra; if (d < near) { near = d; best = id; } };
    NPCS.forEach((n) => at(n.x + 0.5, n.y + 0.8, -0.15, n.name)); THINGS.forEach((q, i) => at(q.x + 0.5, q.y + 0.8, 0.2, `${i} ${q.label}`)); SEATS.forEach((s, i) => at(s.tile.x + 0.5, s.tile.y + 0.8, 0.3, `silla ${i}`));
    found.add(best);
  }
  const missing = [...NPCS.map((n) => n.name), ...THINGS.map((q, i) => `${i} ${q.label}`), ...SEATS.map((_, i) => `silla ${i}`)].filter((id) => !found.has(id));
  assert.deepEqual(missing, []);
});


/** Entra parado al lado de algo de la ciudad. */
const beside = (t: { x: number; y: number }) => { const w = buildWalkable(); for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1], [0, 2], [2, 0], [-2, 0], [1, 1], [-1, 1]]) { const x = Math.floor(t.x) + a, y = Math.floor(t.y) + b; if (w[y]?.[x]) return { x: x + 0.5, y: y + 0.8 }; } throw new Error('sin paso'); };
const NOON = new Date(2030, 0, 10, 12).getTime(), DAY = 86_400_000;
const work = (r: Room, id: string, type: 'order' | 'deliver' | 'leave' | 'cast' | 'pull' | 'sell', now = 0, date = NOON) => r.handle(id, { type: `work.${type}` }, now, date);
const put = (r: Room, id: string, at: { x: number; y: number }, date = NOON) => { r.leave(id); return r.join(id, { type: 'player.join', name: id, look, token, ...at }, `o-${id}`, 0, date); };

test('la ficha se crea una vez, paga un premio por día y nadie más la ve', () => {
  const r = make(); put(r, 'a', { x: 20.5, y: 16 }); put(r, 'b', { x: 20.5, y: 16 });
  assert.equal(r.profile('o-a')!.coins, COINS.start + COINS.daily); put(r, 'a', { x: 20.5, y: 16 }); assert.equal(r.profile('o-a')!.coins, COINS.start + COINS.daily);
  put(r, 'a', { x: 20.5, y: 16 }, NOON + DAY); assert.equal(r.profile('o-a')!.coins, COINS.start + 2 * COINS.daily);
  assert.ok(!JSON.stringify([r.state, r.list()]).includes('coins'));
  r.drainMail(); r.join('a', { type: 'player.join', name: 'Ana', look, token }, 'o-a', 0, NOON + DAY); assert.ok(r.drainMail().every((m) => m.to === 'a'));
  assert.equal(r.profile('nadie'), null); assert.ok(!JSON.stringify([r.save(), r.list()]).includes('coins'));
});
test('un pedido se toma con el Tano, se entrega en su lugar y se cobra una vez', () => {
  const r = make(); put(r, 'a', { x: 20.5, y: 16 }); assert.match(work(r, 'a', 'order')!, /Tano/);
  put(r, 'a', beside(TANO)); r.random = () => 0; assert.equal(work(r, 'a', 'order'), null); assert.equal(r.list()[0].job, 'order'); assert.match(work(r, 'a', 'order')!, /Primero/); assert.match(work(r, 'a', 'deliver')!, /es para/);
  const before = r.profile('o-a')!.coins, o = makeOrder(0, 0, NOON);
  put(r, 'a', beside(DROPS[o.to])); assert.equal(r.list()[0].job, 'order', 'el pedido sobrevive a un corte');
  assert.equal(work(r, 'a', 'deliver', 0, o.until), null); assert.equal(r.profile('o-a')!.coins, before + o.pay + o.tip); assert.equal(r.list()[0].job, null); assert.match(work(r, 'a', 'deliver')!, /ningún/);
  // Tarde no hay propina, y dos veces seguidas no toca el mismo lugar
  put(r, 'a', beside(TANO)); work(r, 'a', 'order'); const second = DROPS.findIndex((d) => { put(r, 'a', beside(d)); return work(r, 'a', 'deliver', 0, NOON + DAY / 4) === null; });
  assert.notEqual(second, o.to); assert.equal(r.profile('o-a')!.done.order, 2);
  let days = 0; for (; days < 99; days++) { put(r, 'a', beside(TANO)); if (work(r, 'a', 'order')) break; for (const d of DROPS) { put(r, 'a', beside(d)); work(r, 'a', 'deliver'); } }
  assert.ok(days < 20 && r.profile('o-a')!.earned.order >= COINS.cap); assert.match(work(r, 'a', 'order')!, /mañana/); assert.equal(work(r, 'a', 'order', 0, NOON + DAY), null);
});
test('para pescar hay que esperar el pique, no moverse y tirar a tiempo', () => {
  const spot = beside(THINGS.find((t) => t.kind === 'fish')!), r = make(); put(r, 'a', { x: 20.5, y: 16 }); assert.match(work(r, 'a', 'cast')!, /muelle/);
  put(r, 'a', spot); r.random = () => 0; const job = () => r.list()[0].job, bag = () => Object.values(r.profile('o-a')!.items).reduce((n, k) => n + k, 0);
  work(r, 'a', 'cast', 0); assert.equal(job(), 'fish'); work(r, 'a', 'pull', 100); assert.equal(bag(), 0);
  work(r, 'a', 'cast', 0); r.drainPlayers(FISHING.min); assert.equal(job(), 'bite'); work(r, 'a', 'pull', FISHING.min + 500); assert.equal(bag(), 1); work(r, 'a', 'pull', FISHING.min + 501); assert.equal(bag(), 1);
  work(r, 'a', 'cast', 0); r.drainPlayers(FISHING.min); r.drainPlayers(FISHING.min + FISHING.window + 1); assert.equal(job(), null); assert.equal(bag(), 1);
  work(r, 'a', 'cast', 0); r.handle('a', { type: 'player.move', x: spot.x, y: spot.y - 0.5, facing: 'up', moving: true }, 1, NOON); assert.equal(job(), null);
  put(r, 'a', beside(ANCHOA)); const c = r.profile('o-a')!.coins; assert.equal(work(r, 'a', 'sell'), null); assert.equal(r.profile('o-a')!.coins, c + CATCHES[0].price); assert.equal(bag(), 0); assert.match(work(r, 'a', 'sell')!, /nada/);
  put(r, 'a', spot); r.random = () => 0.9999; for (let i = 0; i < 30; i++) { work(r, 'a', 'cast', 0); r.drainPlayers(FISHING.max); work(r, 'a', 'pull', FISHING.max); } assert.equal(bag(), 30); assert.match(work(r, 'a', 'cast')!, /llena/);
  put(r, 'a', beside(ANCHOA)); work(r, 'a', 'sell'); assert.ok(r.profile('o-a')!.earned.fish >= COINS.cap && bag() > 0); assert.match(work(r, 'a', 'sell')!, /mañana/);
  assert.equal(pickCatch(0), CATCHES[0]); assert.equal(pickCatch(0.99999), CATCHES.at(-1));
});
test('la ropa se paga una vez y no se usa sin comprarla', () => {
  const shop = beside(THINGS.find((t) => t.kind === 'shop')!), r = make(), hat = CLOTHES.find((c) => c.id === 'extra-1')!, dear = CLOTHES.find((c) => c.price > 500)!, dress = (l: object) => { r.join('a', { type: 'player.join', name: 'a', look: { ...look, ...l }, token }, 'o-a', 0, NOON); return r.list()[0].look; };
  put(r, 'a', { x: 20.5, y: 16 }); const buy = (item: string) => r.handle('a', { type: 'work.buy', item }, 0, NOON);
  assert.match(buy(hat.id)!, /La Moda/); put(r, 'a', shop); assert.match(buy(dear.id)!, /faltan/); assert.equal(dress({ extra: hat.index }).extra, 0);
  const c = r.profile('o-a')!.coins; assert.equal(buy(hat.id), null); assert.equal(r.profile('o-a')!.coins, c - hat.price); assert.match(buy(hat.id)!, /ya lo/); assert.equal(dress({ extra: hat.index, outfit: FREE.outfit }).extra, hat.index); assert.equal(r.list()[0].look.outfit, 0);
  assert.equal(parseMessage({ type: 'work.buy', item: 'nada' }), null); assert.equal(new Set(CLOTHES.map((x) => x.id)).size, 14);
  // Lo que se sumó después de lo que se vende es para todos.
  const last = { outfit: AVATAR_OPTIONS.outfit - 1, extra: AVATAR_OPTIONS.extra - 1 }; assert.deepEqual({ ...dress(last) }, { ...dress(last), ...last });
  for (const x of CLOTHES) assert.ok(x.index >= FREE[x.part] && x.index < AVATAR_OPTIONS[x.part]);
});
test('muchas personas de paso no borran la ficha de quien juega', () => {
  const r = make(); put(r, 'a', beside(THINGS.find((t) => t.kind === 'shop')!)); r.handle('a', { type: 'work.buy', item: 'extra-1' }, 0, NOON); r.leave('a');
  for (let i = 0; i < 260; i++) { put(r, `x${i}`, { x: 20.5, y: 16 }, NOON + i + 1); r.leave(`x${i}`); }
  assert.ok(r.profile('o-a'));
});
test('hay camino desde el Tano hasta cada entrega', () => {
  const walk = buildWalkable(), t = beside(TANO); assert.equal(DROPS.length, 17);
  for (const d of DROPS) { const to = beside(d); assert.ok(findPath(walk, { x: Math.floor(t.x), y: Math.floor(t.y) }, { x: Math.floor(to.x), y: Math.floor(to.y) }), d.name); }
});

test('en los puestos se paga, se puede invitar y nadie queda debiendo', () => {
  for (const t of THINGS) if (t.kind === 'stall') assert.ok(STALLS[t.stall!], t.label);
  for (const [id, s] of Object.entries(STALLS)) { assert.ok(THINGS.some((t) => t.stall === id), id); for (const i of s.items) assert.ok(TREATS.some((x) => x.id === i), i); }
  for (const x of TREATS) assert.ok(Object.values(STALLS).some((s) => s.items.includes(x.id)), x.id);
  const ice = beside(THINGS.find((t) => t.stall === 'helado')!), r = make(), buy = (item: string, to?: string) => r.handle('a', { type: 'work.treat', item, to }, 0, NOON), coins = (o: string) => r.profile(`o-${o}`)!.coins, who = (id: string) => r.list().find((p) => p.id === id)!;
  put(r, 'a', { x: 20.5, y: 16 }); assert.match(buy('helado')!, /puesto/); put(r, 'a', ice); put(r, 'b', ice); put(r, 'c', { x: 20.5, y: 16 });
  const c = coins('a'), b = coins('b'); assert.equal(buy('helado'), null); assert.equal(coins('a'), c - 7); assert.equal(who('a').treat, 'helado'); r.drainMail();
  assert.equal(buy('helado', 'b'), null); assert.equal(coins('a'), c - 14); assert.equal(coins('b'), b); assert.equal(who('b').treat, 'helado'); assert.ok(r.drainMail().some((m) => m.to === 'b' && m.m.type === 'news' && /te invitó/.test(m.m.text)));
  assert.match(buy('helado', 'c')!, /lejos/); assert.match(buy('helado', 'nadie')!, /se fue/); assert.match(buy('bife')!, /puesto/); assert.equal(coins('a'), c - 14);
  r.drainPlayers(TREAT_MS + 1); assert.equal(who('b').treat, null);
  while (!buy('helado')); assert.match(buy('helado')!, /falta/); assert.ok(coins('a') >= 0 && coins('a') < 7);
  put(r, 'b', beside(THINGS.find((t) => t.stall === 'juegos')!)); const play = (k: number) => { r.random = () => k; assert.equal(r.handle('b', { type: 'work.treat', item: 'ficha' }, 0, NOON), null); };
  play(0.5); const first = r.state.record!.score; play(0.1); assert.equal(r.state.record!.score, first); play(0.99); assert.ok(r.state.record!.score > first); assert.deepEqual(new Room(r.save()).state.record, r.state.record);
  assert.equal(parseMessage({ type: 'work.treat', item: 'oro' }), null); assert.equal(parseMessage({ type: 'work.treat', item: 'helado', to: {} }), null); assert.ok(parseMessage({ type: 'work.treat', item: 'helado' }));
});

test('el personaje es el mismo en todas las salas', () => {
  const people = new People(), a = Room.fresh('AAAAAA', 'uno', people), b = Room.fresh('BBBBBB', 'dos', people), join = (r: Room, id: string, name: string, o: string) => r.join(id, { type: 'player.join', name, look, token, ...beside(THINGS.find((t) => t.stall === 'helado')!) }, o, 0, NOON, 'clave-ana');
  assert.equal(join(a, 'x', 'Ana', 'huella-1'), null); assert.equal(join(b, 'y', 'Ana', 'huella-2'), null);
  const start = COINS.start + COINS.daily; assert.equal(people.get('clave-ana')!.coins, start, 'el regalo es uno solo'); a.drainMail(); b.drainMail();
  assert.equal(a.handle('x', { type: 'work.treat', item: 'helado' }, 0, NOON), null); assert.equal(people.get('clave-ana')!.coins, start - 7);
  const m = b.drainMail(); assert.ok(m.length === 1 && m[0].m.type === 'profile' && m[0].m.profile.coins === start - 7, 'la otra sala se entera'); assert.equal(b.drainMail().length, 0);
  assert.ok(!JSON.stringify([a.list(), a.state, a.save()]).includes('clave-ana'), 'la clave no sale'); assert.equal(new People(JSON.parse(JSON.stringify(people.save()))).get('clave-ana')!.name, 'Ana');
  // Los de antes, uno por sala, se juntan sin duplicar el regalo
  const old = { ...people.get('clave-ana')!, coins: 200, wardrobe: ['extra-1'], seen: 1 }; people.put('vieja', old); people.move('vieja', 'clave-ana');
  assert.equal(people.get('vieja'), null); assert.equal(people.get('clave-ana')!.coins, start - 7 + 200 - start); assert.deepEqual(people.get('clave-ana')!.wardrobe, ['extra-1']); assert.equal(a.profile('clave-ana')!.coins, b.profile('clave-ana')!.coins);
  people.prune(NOON + 400 * DAY, 60, 365); assert.ok(people.get('clave-ana'), 'conectada no se borra'); a.leave('x'); b.leave('y'); people.prune(NOON + 300 * DAY, 60, 365); assert.ok(people.get('clave-ana')); people.prune(NOON + 400 * DAY, 60, 365); assert.equal(people.size, 0);
});

test('el ritmo de una canción sale de los toques y queda en la lista', () => {
  let seed = 7; const shaky = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32 - 0.5) * 0.07, taps = (bpm: number, from: number, n: number) => Array.from({ length: n }, (_, i) => from + (i * 60) / bpm + shaky());
  assert.equal(tempoOf(taps(120, 3, TAPS - 1)), null);
  for (const bpm of [84, 98, 128, 174]) { const t = tempoOf(taps(bpm, 10, 20))!; assert.ok(Math.abs(t.bpm - bpm) < 0.7, `${bpm}: ${t.bpm}`); const off = ((10 - t.at) * t.bpm) / 60; assert.ok(Math.abs(off - Math.round(off)) < 0.15); }
  // Saltearse un tiempo no lo arruina, y una segunda marca más adelante lo afina
  const gap = taps(100, 5, 14).filter((_, i) => i !== 6); assert.ok(Math.abs(tempoOf(gap)!.bpm - 100) < 1);
  const rough = { bpm: 100.4, at: 5 % 2.4 }, fine = tempoOf(Array.from({ length: 12 }, (_, i) => 5 + (60 + i) * 0.6), rough)!; assert.ok(Math.abs(fine.bpm - 100) < 0.1, String(fine.bpm));
  const r = Room.fresh('AAAAAA', 'uno'); r.join('x', { type: 'player.join', name: 'Ana', look, token }, 'o', 0, NOON);
  r.handle('x', { type: 'playlist.add', url: 'https://youtu.be/dQw4w9WgXcQ' }, 0, NOON); r.handle('x', { type: 'music.beat', id: 'dQw4w9WgXcQ', bpm: 113, at: 0.4 }, 0, NOON);
  assert.deepEqual(r.save().playlist[0].beat, { bpm: 113, at: 0.4 }); r.renameSong('dQw4w9WgXcQ', 'Tema'); assert.equal(r.state.playlist[0].beat!.bpm, 113);
  assert.equal(parseMessage({ type: 'music.beat', id: 'dQw4w9WgXcQ', bpm: 900, at: 0 }), null); assert.ok(parseMessage({ type: 'music.beat', id: 'dQw4w9WgXcQ', bpm: 90, at: 1 }));
});

test('se puede ir caminando a todos los lugares del mapa, y cada uno sabe su nombre', () => {
  const walk = buildWalkable();
  for (const p of PLACES) {
    assert.equal(cityAt(CITY + p.area.x + p.area.w / 2, p.area.y + p.area.h / 2)?.id, p.id, p.name);
    for (const s of p.stops) assert.ok([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]].some(([a, b]) => { const x = Math.floor(s.at.x) + a, y = Math.floor(s.at.y) + b; return walk[y]?.[x] && findPath(walk, door, { x, y }); }), `${p.name}: ${s.name}`);
  }
  assert.equal(cityAt(door.x, door.y), null);
});

test('los bailes: siguen hasta parar, no se baila sentado y al azar nunca repite', () => {
  const seat = SEATS.findIndex((s) => !s.desk), t = SEATS[seat].tile, r = make(); enter(r, 'a', { x: t.x + 1.5, y: t.y + 0.5 });
  for (const emote of [...DANCES.map((d) => d.id), 'mix'] as const) {
    assert.ok(parseMessage({ type: 'player.emote', emote }));
    r.handle('a', { type: 'player.emote', emote }, 0, 0); assert.equal(r.drainPlayers(1e9)![0].emote, emote);
  }
  assert.equal(parseMessage({ type: 'player.emote', emote: 'nada' }), null);
  r.handle('a', { type: 'player.sit', seat }, 0, 0); r.handle('a', { type: 'player.emote', emote: 'twist' }, 0, 0);
  assert.equal(r.list()[0].emote, null);
  const mix = Array.from({ length: 9 }, (_, i) => danceAt('mix', 'a', i * 8));
  for (let i = 1; i < 9; i++) assert.notEqual(mix[i], mix[i - 1]);
  assert.equal(new Set(mix).size, DANCES.length);
});
