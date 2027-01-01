import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type HomeClaim, PETS, KINDS, TASKS, TASK_MS, COFFEE_MS, PRIZE, taskAt, solve, grade, payOf, screens, library, pile, desksFor, dayOf, type TaskKind,  homeOf, itemsOf, GUESTS, TABLES, venueOf, VENUES, DISCO_FLOOR, venueAt, CITY_W, floorAt, HOME_LEVELS, HOME_LIST, STOCK, PIECES, cantPut, layoutOf, nearest, roomFor, seatBy, homeAt, newProfile, throughPortal, DANCES, danceAt, PLACES, cityAt, AVATAR_DEFAULTS, ANCHOA, ALL_ROOMS, AVATAR_OPTIONS, Ball, CATCHES, CITY, CLOTHES, COINS, DROPS, FISHING, FREE, TANO, makeOrder, pickCatch, CITY_GATE, ENTRANCE, NPCS, People, PITCH, tempoOf, PROPS, CORRIDOR, DESKS, F2, FLOORS, MAX_PLAYERS, Room, SEATS, STALLS, THINGS, TREATS, TREAT_MS, buildWalkable, findPath, hearing, isCode, parseMessage, youtubeId } from './index';

const look = { skin: 0, hair: 0, style: 0, outfit: 0, color: 0 }, token = 'a'.repeat(20);
const make = () => Room.fresh('ABC234', 'Prueba');
/** Lo que le llegó del chat a cada uno. */
const heard = (r: Room, id: string) => r.drainMail().flatMap(({ to, m }) => (to === id && m.type === 'chat' ? [m.line] : []));
const enter = (r: Room, id: string, at?: { x: number; y: number; home?: string }) => r.join(id, { type: 'player.join', name: id, look, token, ...at }, `o-${id}`, 0);
const PISTA = { x: DISCO_FLOOR.x + 2.5, y: DISCO_FLOOR.y + 2.5 };
const door = { x: CORRIDOR.x + 30, y: 16 };
/** El cuadro donde cae el medio de algo, aunque esté a medio cuadro. */
const cell = (t: { x: number; y: number }) => ({ x: Math.floor(t.x + 0.5), y: Math.floor(t.y + 0.8) });

test('se puede llegar caminando a todas las sillas, salas y cosas', () => {
  const walk = buildWalkable();
  for (const r of ALL_ROOMS) assert.ok(findPath(walk, door, r.door), r.id);
  for (const [i, s] of SEATS.entries()) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => walk[cell(s.tile).y + b]?.[cell(s.tile).x + a] && findPath(walk, door, { x: cell(s.tile).x + a, y: cell(s.tile).y + b })), `silla ${i}`);
  for (const t of THINGS) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]].some(([a, b]) => walk[Math.floor(t.y) + b]?.[Math.floor(t.x) + a]), t.label);
  assert.equal(new Set(SEATS.map((s) => `${s.tile.x},${s.tile.y}`)).size, SEATS.length);
  assert.equal(FLOORS.length, 4 + HOME_LEVELS.length + VENUES.length); FLOORS.forEach((f, i) => { assert.equal(f.id, i + 1); assert.equal(f.x % F2, 0); for (const d of [-24, 0, 60]) assert.equal(floorAt(f.x + d), f); }); for (const l of HOME_LEVELS) assert.equal(floorAt(l.floor.x).x, l.x); assert.equal(floorAt(CITY + CITY_W).id, 3);
  for (const n of NPCS) assert.ok(!walk[cell(n).y][cell(n).x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => walk[cell(n).y + b]?.[cell(n).x + a] && findPath(walk, door, { x: cell(n).x + a, y: cell(n).y + b })), n.name);
  for (const t of THINGS) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]].some(([a, b]) => { const x = Math.floor(t.x) + a, y = Math.floor(t.y) + b; return walk[y]?.[x] && findPath(walk, door, { x, y }); }), `llegar a ${t.label}`);
  // De a cuartos de cuadro. Los arbustos de un cerco se tocan entre ellos a propósito.
  const seen = new Map<string, string>(); for (const f of PROPS) for (let y = f.y * 2; y < (f.y + f.h) * 2; y++) for (let x = f.x * 2; x < (f.x + f.w) * 2; x++) { const k = `${x / 2},${y / 2}`; assert.ok(!seen.has(k) || (f.kind === 'bush' && seen.get(k) === 'bush'), `${f.kind} pisa a ${seen.get(k)} en ${k}`); seen.set(k, f.kind); }
  for (const s of SEATS) if (!s.on) assert.ok(!seen.has(`${s.tile.x},${s.tile.y}`), `silla sobre ${seen.get(`${s.tile.x},${s.tile.y}`)}`);
  for (const r of ALL_ROOMS) for (const x of [0, 1]) assert.ok(walk[r.door.y][r.door.x + x] && walk[r.door.y - 1][r.door.x + x] && (venueAt(r.door.x) || walk[r.door.y + 1][r.door.x + x]), `puerta tapada: ${r.id}`);
});
test('una persona, un muñeco; y nadie llena el chat', () => {
  const r = make(); enter(r, 'a'); r.join('a2', { type: 'player.join', name: 'a', look, token }, 'o-a', 0); enter(r, 'b');
  assert.deepEqual(r.twins('a2', 'o-a'), ['a']); assert.deepEqual(r.twins('b', 'o-b'), []);
  const say = (now: number) => r.handle('b', { type: 'player.say', text: 'hola' }, now, 0);
  for (let i = 0; i < 5; i++) assert.equal(say(100), null);
  assert.match(say(200)!, /Espera/); assert.equal(heard(r, 'b').length, 5); assert.equal(say(1700), null); assert.match(say(1800)!, /Espera/);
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
test('un animal sigue a una sola persona, hasta que lo suelta o se va', () => {
  const r = make(); enter(r, 'a'); enter(r, 'b'); const on = (id: string) => r.list().find((p) => p.id === id)?.pet ?? null, ask = (id: string, pet: string | null) => r.handle(id, { type: 'player.pet', pet }, 0, 0);
  assert.equal(ask('a', 'canela'), null); assert.equal(on('a'), 'canela'); assert.match(ask('b', 'canela')!, /siguiendo a a/); assert.equal(on('b'), null);
  ask('a', 'pancho'); assert.equal(on('a'), 'pancho'); assert.equal(ask('b', 'canela'), null, 'al llamar a otro, el primero queda libre');
  ask('b', null); assert.equal(on('b'), null); r.leave('a'); assert.equal(ask('b', 'pancho'), null);
  assert.equal(parseMessage({ type: 'player.pet', pet: 'dragon' }), null); assert.ok(parseMessage({ type: 'player.pet', pet: 'michi' })); assert.ok(parseMessage({ type: 'player.pet', pet: null }));
  assert.equal(new Set(PETS.map((p) => p.id)).size, PETS.length);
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
  const r = make(); enter(r, 'a', PISTA);
  const ids = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'], go = (m: Parameters<Room['handle']>[1], at = 0) => r.handle('a', m, 0, at);
  for (const i of ids) go({ type: 'playlist.add', url: `https://youtu.be/${i}` });
  assert.match(go({ type: 'playlist.add', url: 'https://ejemplo.com' })!, /YouTube/);
  go({ type: 'music.request', id: ids[0] }, 100);
  go({ type: 'music.next', id: ids[0], startedAt: 100 }, 200); go({ type: 'music.next', id: ids[0], startedAt: 100 }, 201);
  assert.deepEqual(r.state.lounge.video, { id: ids[1], startedAt: 200 });
  go({ type: 'music.failed', id: ids[1] }, 300); assert.equal(r.state.lounge.video!.id, ids[2]);
  go({ type: 'music.next', id: ids[2], startedAt: 300 }, 400); assert.equal(r.state.lounge.video!.id, ids[0]);
  assert.match(go({ type: 'playlist.remove', id: ids[0] })!, /sonando/); go({ type: 'playlist.remove', id: ids[2] }); go({ type: 'music.failed', id: ids[0] }); assert.equal(r.state.lounge.video, null);
});
test('la cola va por turnos y cada uno quita solo lo suyo', () => {
  const r = make(), at = PISTA; for (const i of ['a', 'b', 'c']) enter(r, i, at); enter(r, 'z');
  const id = (n: string) => n.repeat(11), ask = (who: string, n: string) => r.handle(who, { type: 'music.request', id: id(n) }, 0, 10), queue = () => r.state.lounge.queue.map((q) => q.id[0]).join('');
  assert.match(ask('z', '1')!, /Entra/); assert.equal(r.state.playlist.length, 0);
  for (const n of ['1', '2', '3']) assert.equal(ask('a', n), null);
  assert.equal(r.state.lounge.video!.id, id('1')); assert.equal(r.state.lounge.by!.name, 'a');
  ask('b', '4'); ask('b', '5'); ask('c', '6'); assert.equal(queue(), '46253');
  assert.match(ask('c', '4')!, /ya está/); for (const n of ['7', '8', '9']) ask('a', n); assert.match(ask('a', '0')!, /hasta 5/);
  assert.match(r.handle('b', { type: 'music.cancel', id: id('2') }, 0, 0)!, /pedido es de a/); assert.equal(r.handle('a', { type: 'music.cancel', id: id('2') }, 0, 0), null); assert.ok(!queue().includes('2'));
  assert.match(r.handle('b', { type: 'playlist.remove', id: id('2') }, 0, 0)!, /guardó/);
  r.leave('a'); assert.equal(r.handle('b', { type: 'music.cancel', id: id('3') }, 0, 0), null);
  r.handle('b', { type: 'music.next', id: id('1'), startedAt: 10 }, 0, 20); assert.deepEqual([r.state.lounge.video, r.state.lounge.by!.name], [{ id: id('4'), startedAt: 20 }, 'b']);
});
test('hasta tres personas se salta directo; con más, por mayoría de los que están adentro', () => {
  const r = make(), at = PISTA, id = (n: string) => n.repeat(11); for (const i of ['a', 'b', 'c']) enter(r, i, at);
  const skip = (who: string, yes = true) => r.handle(who, { type: 'music.skip', id: r.state.lounge.video!.id, startedAt: r.state.lounge.video!.startedAt, yes }, 0, ++clock), on = () => r.state.lounge.video!.id[0]; let clock = 100;
  for (const n of ['1', '2', '3', '4']) r.handle('a', { type: 'music.request', id: id(n) }, 0, 10);
  skip('b'); assert.equal(on(), '2');
  enter(r, 'd', at); enter(r, 'z'); r.drainState(0); assert.equal(r.state.lounge.need, 3); assert.match(skip('z')!, /Entra/);
  r.drainMail(); skip('b'); skip('b'); assert.equal(on(), '2'); assert.equal(r.state.lounge.votes.length, 1); assert.equal(r.drainMail().filter(({ m }) => m.type === 'news' && /quiere saltar/.test(m.text)).length, 3);
  skip('b', false); assert.equal(r.state.lounge.votes.length, 0); skip('b'); skip('c'); assert.equal(on(), '2'); skip('d'); assert.equal(on(), '3'); assert.deepEqual(r.state.lounge.votes, []);
  skip('a'); assert.equal(on(), '4', 'quien lo pidió no necesita votos');
  skip('b'); r.leave('b'); r.drainState(0); assert.equal(on(), '4', 'el voto se va con la persona');
  assert.equal(new Room(r.save()).state.lounge.queue.length, 0);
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
  const r = make(), at = (x: number, y: number) => ({ x: DISCO_FLOOR.x + x, y: DISCO_FLOOR.y + y }); enter(r, 'a', at(-0.5, 0.8)); enter(r, 'b', at(6.5, 2.8)); enter(r, 'c', at(2.5, 1.8)); enter(r, 'd', { x: 20.5, y: 16 });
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
  assert.equal(move(CITY + 44, 40), ENTRANCE.x - 0.5); assert.equal(move(CITY_GATE.x + 0.5, CITY_GATE.y + 0.5), CITY_GATE.x + 0.5); assert.equal(move(20.5, 16), CITY_GATE.x + 0.5); assert.equal(move(ENTRANCE.x + 0.5, 16), ENTRANCE.x + 0.5);
});
test('la pelota rebota, entra al arco y vuelve al medio', () => {
  const b = new Ball(), run = (s: number) => { for (let i = 0; i < s / 0.08; i++) { b.step(0.08); const { x, y } = b.state; assert.ok(x > PITCH.x - 1.5 && x < PITCH.x + PITCH.w + 1.5 && y > PITCH.y && y < PITCH.y + PITCH.h); } };
  b.kick(b.state.x - 1, b.state.y, 14); run(1.4); assert.deepEqual(b.state.score, [1, 0]); assert.equal(b.state.goals, 1); run(2); assert.equal(b.state.x, PITCH.x + PITCH.w / 2); assert.ok(!b.step(0.08));
  for (let i = 0; i < 400; i++) { b.kick(b.state.x + Math.sin(i * 7), b.state.y + Math.cos(i * 5), 14); run(0.4); }
  b.clear(); assert.deepEqual(b.state.score, [0, 0]);
});
test('el cine va aparte de la música', () => {
  const r = make(); enter(r, 'a', PISTA); const go = (m: Parameters<Room['handle']>[1], at = 0) => r.handle('a', m, 0, at), id = 'aaaaaaaaaaa';
  assert.match(go({ type: 'cinema.play', id })!, /lista/); go({ type: 'playlist.add', url: `https://youtu.be/${id}` }); assert.deepEqual(r.state.films, []); assert.match(go({ type: 'cinema.play', id })!, /lista/);
  go({ type: 'film.add', url: `https://youtu.be/${id}` });
  go({ type: 'cinema.play', id }, 50); assert.deepEqual(r.state.cinema, { id, startedAt: 50 }); assert.equal(r.state.lounge.video, null);
  go({ type: 'cinema.stop', startedAt: 1 }); assert.ok(r.state.cinema); go({ type: 'cinema.stop', startedAt: 50 }); assert.equal(r.state.cinema, null);
  go({ type: 'cinema.play', id }, 60); go({ type: 'playlist.remove', id }); assert.ok(r.state.cinema); assert.equal(r.state.films.length, 1);
  assert.equal(new Room(r.save()).state.films.length, 1); go({ type: 'film.remove', id }); assert.equal(r.state.cinema, null); assert.deepEqual(r.state.films, []);
  assert.deepEqual(new Room({ code: 'ABC234', name: 'vieja', desks: [], playlist: [] }).state.films, []);
  assert.equal(r.handle('a', { type: 'player.fireworks' }, 0, 0), null); assert.ok(r.drainShow()); assert.match(r.handle('a', { type: 'player.fireworks' }, 100, 0)!, /Espera/);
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
  assert.equal(COINS.start, 250); assert.equal(r.profile('o-a')!.coins, COINS.start); put(r, 'a', { x: 20.5, y: 16 }); assert.equal(r.profile('o-a')!.coins, COINS.start);
  put(r, 'a', { x: 20.5, y: 16 }, NOON + DAY); assert.equal(r.profile('o-a')!.coins, COINS.start + COINS.daily);
  assert.ok(!JSON.stringify([r.state, r.list()]).includes('coins'));
  r.drainMail(); r.join('a', { type: 'player.join', name: 'Ana', look, token }, 'o-a', 0, NOON + DAY); assert.ok(r.drainMail().every((m) => m.to === 'a'));
  assert.equal(r.profile('nadie'), null); assert.ok(!JSON.stringify([r.save(), r.list()]).includes('coins'));
});
test('un pedido se toma con Toni, se entrega en su lugar y se cobra una vez', () => {
  const r = make(); put(r, 'a', { x: 20.5, y: 16 }); assert.match(work(r, 'a', 'order')!, /Toni/);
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
  assert.equal(parseMessage({ type: 'work.buy', item: 'nada' }), null); assert.equal(new Set(CLOTHES.map((x) => x.id)).size, CLOTHES.length); assert.equal(new Set(CLOTHES.map((x) => `${x.part} ${x.index}`)).size, CLOTHES.length);
  // También se venden pantalones y calzado: sin comprarlos, queda lo de siempre.
  for (const part of ['pants', 'shoes'] as const) { const c = CLOTHES.filter((x) => x.part === part).sort((x, y) => x.price - y.price)[0]; r['people'].get('o-a')!.coins = c.price; assert.equal(dress({ [part]: c.index })[part], 0); assert.equal(buy(c.id), null); assert.equal(dress({ [part]: c.index })[part], c.index); assert.equal(r.profile('o-a')!.coins, 0); }
  // Lo que se sumó después de lo que se vende es para todos.
  const free = (part: 'outfit' | 'extra') => [...Array(AVATAR_OPTIONS[part]).keys()].findLast((i) => !CLOTHES.some((c) => c.part === part && c.index === i))!, last = { outfit: free('outfit'), extra: free('extra') }; assert.deepEqual({ ...dress(last) }, { ...dress(last), ...last });
  for (const x of CLOTHES) assert.ok(x.index >= FREE[x.part] && x.index < AVATAR_OPTIONS[x.part]);
});
test('muchas personas de paso no borran la ficha de quien juega', () => {
  const r = make(); put(r, 'a', beside(THINGS.find((t) => t.kind === 'shop')!)); r.handle('a', { type: 'work.buy', item: 'extra-1' }, 0, NOON); r.leave('a');
  for (let i = 0; i < 260; i++) { put(r, `x${i}`, { x: 20.5, y: 16 }, NOON + i + 1); r.leave(`x${i}`); }
  assert.ok(r.profile('o-a'));
});
test('hay camino desde Toni hasta cada entrega', () => {
  const walk = buildWalkable(), t = beside(TANO); assert.equal(DROPS.filter((d) => !d.table).length, 17);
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
  const start = COINS.start; assert.equal(people.get('clave-ana')!.coins, start, 'el regalo es uno solo'); a.drainMail(); b.drainMail();
  assert.equal(a.handle('x', { type: 'work.treat', item: 'helado' }, 0, NOON), null); assert.equal(people.get('clave-ana')!.coins, start - 7);
  const m = b.drainMail(); assert.ok(m.length === 1 && m[0].m.type === 'profile' && m[0].m.profile.coins === start - 7, 'la otra sala se entera'); assert.equal(b.drainMail().length, 0);
  assert.ok(!JSON.stringify([a.list(), a.state, a.save()]).includes('clave-ana'), 'la clave no sale'); assert.equal(new People(JSON.parse(JSON.stringify(people.save()))).get('clave-ana')!.name, 'Ana');
  // Los de antes, uno por sala, se juntan sin duplicar el regalo
  const old = { ...people.get('clave-ana')!, coins: 500, wardrobe: ['extra-1'], seen: 1 }; people.put('vieja', old); people.move('vieja', 'clave-ana');
  assert.equal(people.get('vieja'), null); assert.equal(people.get('clave-ana')!.coins, start - 7 + 500 - start); assert.deepEqual(people.get('clave-ana')!.wardrobe, ['extra-1']); assert.equal(a.profile('clave-ana')!.coins, b.profile('clave-ana')!.coins);
  people.prune(NOON + 400 * DAY, 60, 365); assert.ok(people.get('clave-ana'), 'conectada no se borra'); a.leave('x'); b.leave('y'); people.prune(NOON + 300 * DAY, 60, 365); assert.ok(people.get('clave-ana')); people.prune(NOON + 400 * DAY, 60, 365); assert.equal(people.size, 0);
});

test('el ritmo se mide del sonido y queda guardado con la canción', () => {
  const rate = 8000, drum = (bpm: number) => { let seed = 7; const s = new Float32Array(rate * 20); for (let t = 0.3, i = 0; t < 19.8; t += 30 / bpm, i++) for (let k = 0; k < 500; k++) { seed = (seed * 1664525 + 1013904223) >>> 0; s[Math.floor(t * rate) + k] += (i % 2 ? 0.25 * (seed / 2 ** 31 - 1) : Math.sin((2 * Math.PI * 60 * k) / rate)) * Math.exp(-k / 120); } return s; };
  for (const bpm of [84, 98, 113.3, 128]) { const t = tempoOf(drum(bpm), rate)!; assert.ok(Math.abs(t - bpm) < 1, `${bpm}: ${t}`); }
  assert.equal(tempoOf(new Float32Array(rate * 20), rate), null); assert.equal(tempoOf(drum(120).slice(0, rate), rate), null);
  const r = make(), id = 'dQw4w9WgXcQ', next = 'aaaaaaaaaaa'; enter(r, 'x', PISTA); r.handle('x', { type: 'playlist.add', url: `https://youtu.be/${next}` }, 0, 0); assert.deepEqual(r.unmeasured(), []);
  for (const i of [id, next]) r.handle('x', { type: 'music.request', id: i }, 0, 0); assert.deepEqual(r.unmeasured(), [id, next]);
  r.setBeat(id, 113); r.renameSong(id, 'Tema'); assert.deepEqual(r.unmeasured(), [next]); assert.deepEqual(r.save().playlist.find((x) => x.id === id)!.beat, { bpm: 113, at: 0 });
  assert.equal(parseMessage({ type: 'music.beat', id, bpm: 90, at: 1 }), null);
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
  // Lo gratis queda en la mano; lo que se vende no se puede pedir así.
  assert.deepEqual(parseMessage({ type: 'player.emote', emote: 'sip', item: 'cafe' }), { type: 'player.emote', emote: 'sip', item: 'cafe' }); assert.deepEqual(parseMessage({ type: 'player.emote', emote: 'sip', item: 'bife' }), { type: 'player.emote', emote: 'sip' });
  r.handle('a', { type: 'player.emote', emote: 'sip', item: 'cafe' }, 0, 0); assert.equal(r.list().find((p) => p.id === 'a')!.treat, 'cafe');
  r.handle('a', { type: 'player.sit', seat }, 0, 0); r.handle('a', { type: 'player.emote', emote: 'twist' }, 0, 0);
  assert.equal(r.list()[0].emote, null);
  const mix = Array.from({ length: DANCES.length }, (_, i) => danceAt('mix', 'a', i * 8));
  for (let i = 1; i < mix.length; i++) assert.notEqual(mix[i], mix[i - 1]);
  assert.equal(new Set(mix).size, DANCES.length);
});

test('cada casa tiene por dentro las plantas que se ven por fuera, y se recorre entera', () => {
  const walk = buildWalkable(), floors: Record<string, number> = { kCasaa: 2, kCasae: 2, kCasab: 2, kCasah: 1, kCasat: 2, kCasas: 2 };
  assert.equal(HOME_LIST.length, 6);
  // Tal como vienen, cada mueble cumple las mismas reglas que los que pone la gente.
  for (const h of HOME_LIST) for (const i of STOCK[h.id]) assert.equal(cantPut(h.id, STOCK[h.id], i.kind, i.at!, i.id), null, `${h.name}: ${i.kind} ${JSON.stringify(i.at)}`);
  for (const h of HOME_LIST) {
    assert.equal(h.levels.length, floors[h.id], h.name); assert.ok(throughPortal(h.door, h.inside) && !throughPortal(h.door, { x: h.inside.x + 200, y: h.inside.y }));
    assert.ok(findPath(walk, door, h.door), h.name);
    for (const { floor: f } of h.levels) {
      for (const p of layoutOf(h.id, STOCK[h.id]).props) if (Math.abs(p.x - f.x) < 50) assert.ok(p.x >= f.x && p.y >= f.y && p.x + p.w <= f.x + f.w && p.y + p.h <= f.y + f.h, `${h.name}: ${p.kind} se sale`);
      for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) if (walk[y][x]) assert.ok(findPath(walk, h.door, { x, y }), `${h.name}: no se llega a ${x - f.x},${y - f.y}`);
    }
  }
});
test('una casa se compra una vez, se cierra con llave y al venderla vuelve la plata', () => {
  const people = new People(), r = Room.fresh('ABC234', 'Prueba', people), [h, other] = [HOME_LIST[0], HOME_LIST[1]], at = { x: h.door.x + 0.5, y: h.door.y + 0.5 };
  enter(r, 'a', at); enter(r, 'b', at); const coins = (id: string) => r.profile(`o-${id}`)!.coins, act = (id: string, m: Parameters<Room['handle']>[1]) => r.handle(id, m, 0, 0);
  const at_ = (id: string) => r.list().find((q) => q.id === id)!, go = (id: string, t: { x: number; y: number }, home?: string) => { act(id, { type: 'player.move', x: t.x + 0.5, y: t.y + 0.5, facing: 'up', moving: false, home }); const p = r.list().find((q) => q.id === id)!; return Math.hypot(p.x - t.x - 0.5, p.y - t.y - 0.5) < 0.1; };
  assert.match(act('a', { type: 'work.home', home: h.id })!, /Te faltan/); assert.match(act('a', { type: 'work.home', home: other.id })!, /acércate/); assert.match(act('a', { type: 'work.lock', locked: true })!, /No tienes/);
  for (const id of ['a', 'b']) people.get(`o-${id}`)!.coins = 2000;
  assert.equal(act('a', { type: 'work.home', home: h.id }), null); assert.equal(coins('a'), 2000 - h.price); assert.match(act('a', { type: 'work.home', home: h.id })!, /ya es tuya/);
  r.drainHomes(); assert.ok(go('b', h.inside, 'o-a')); assert.equal(at_('b').home, 'o-a'); assert.ok(go('b', h.door)); assert.equal(act('a', { type: 'work.lock', locked: true }), null);
  assert.ok(!go('b', h.inside, 'o-a')); assert.ok(go('b', h.inside), 'la que está en venta se puede mirar'); assert.equal(at_('b').home, null); assert.ok(go('b', h.door)); assert.ok(go('a', h.inside, 'o-a')); assert.equal(r.save().homes, undefined);
  // Quien se reconecta no aparece adentro de una casa ajena cerrada.
  enter(r, 'c', { x: h.inside.x + 0.5, y: h.inside.y - 0.5, home: 'o-a' }); assert.equal(homeAt(r.list().find((p) => p.id === 'c')!.x), null);
  // Es la misma en otra sala, y se puede volver a aparecer adentro de la propia
  const again = Room.fresh('XYZ234', 'otra', people); enter(again, 'a', { x: h.inside.x + 0.5, y: h.inside.y - 0.5, home: 'o-a' }); assert.equal(again.state.homes[0].name, 'a'); assert.equal(again.list()[0].home, 'o-a');
  assert.equal(act('a', { type: 'work.unhome' }), null); assert.equal(coins('a'), 2000 + COINS.daily, 'lo de la casa, y el premio del día por entrar a la otra sala'); assert.equal(again.drainHomes()!.length, 0); assert.match(act('a', { type: 'work.unhome' })!, /No tienes/);
});
test('las casas de antes, una por sala, pasan a ser una sola sin perder nada', () => {
  const sofa = [{ id: 1, kind: 'plant', at: { level: 1 as const, x: 5, y: 5, turn: 0 as const } }], p = { ...newProfile('a', look), homes: { ABC234: { home: 'kCasah' as const, paid: 500 }, XYZ234: { home: 'kCasaa' as const, paid: 900 }, MNP234: { home: 'kCasab' as const, paid: 2000 } } }, people = new People({ k: p, sin: newProfile('b', look) });
  const rooms: Record<string, HomeClaim[]> = { ABC234: [{ home: 'kCasah', owner: 'x', name: 'a', locked: false }], XYZ234: [{ home: 'kCasaa', owner: 'y', name: 'a', locked: true, items: sofa, walls: ['pared-rayas', null], have: ['pared-rayas'] }] };
  people.settle((code, home) => rooms[code]?.find((h) => h.home === home)); const me = people.get('k')!;
  // La de 2000 era de una sala que ya no está: se devuelve. De las otras queda la más cara, con lo suyo.
  assert.equal(me.coins, p.coins + 2000 + 500); assert.deepEqual(me.house, { home: 'kCasaa', locked: true, items: sofa, walls: ['pared-rayas', null], have: ['pared-rayas'], paid: 900 }); assert.equal(me.homes, undefined); assert.ok(!people.unsettled);
  people.settle(() => undefined); assert.equal(me.coins, p.coins + 2500, 'una sola vez'); assert.equal(people.get('sin')!.house, undefined);
  people.put('vieja', { ...newProfile('a', look), seen: 1, house: { home: 'kCasab', locked: false, paid: 100 } }); people.move('vieja', 'k'); assert.equal(people.get('k')!.house!.paid, 900); assert.equal(people.get('k')!.coins, p.coins + 2600);
});
test('dos personas con la misma casa: cada una adentro de la suya, sin verse ni chocarse', () => {
  const people = new People(), r = Room.fresh('ABC234', 'Prueba', people), h = HOME_LIST.find((x) => x.id === 'kCasah')!, at = { x: h.door.x + 0.5, y: h.door.y + 0.5 }, act = (id: string, m: unknown) => r.handle(id, parseMessage(m) as Parameters<Room['handle']>[1], 0, 0), who = (id: string) => r.list().find((q) => q.id === id)!;
  for (const id of ['a', 'b', 'c']) { enter(r, id, at); people.get(`o-${id}`)!.coins = 1000; } for (const id of ['a', 'b']) { assert.equal(act(id, { type: 'work.home', home: h.id }), null); }
  const go = (id: string, home?: string, t = h.inside) => act(id, { type: 'player.move', x: t.x + 0.5, y: t.y + 0.5, facing: 'up', moving: false, home }); go('a', 'o-a'); go('b', 'o-b'); go('c', 'o-b');
  assert.equal(r.state.homes.length, 2); act('a', { type: 'work.tidy', how: 'stock' }); const mine = (o: string) => r.state.homes.find((x) => x.owner === o)!.items!; assert.ok(mine('o-a').some((i) => i.at)); assert.ok(mine('o-b').every((i) => !i.at), 'la otra no cambia');
  assert.equal(hearing(who('a'), who('b')), 0); assert.ok(hearing(who('b'), who('c')) > 0); assert.match(act('a', { type: 'player.five', id: 'b' })!, /lejos/); assert.equal(act('c', { type: 'player.five', id: 'b' }), null);
  act('b', { type: 'work.tidy', how: 'stock' }); assert.equal(act('c', { type: 'work.tidy', how: 'empty' }), 'No tienes ninguna casa');
  // El mismo asiento, uno en cada casa
  const [seat, s] = [...layoutOf(h.id, mine('o-a')).seats][0], by = nearest(h.id, mine('o-a'), s.tile.x + 0.5, s.tile.y + 0.8); for (const id of ['a', 'b']) { for (const t of findPath(buildWalkable([r.state.homes[0]]), h.inside, by)!) act(id, { type: 'player.move', x: t.x + 0.5, y: t.y + 0.8, facing: 'up', moving: false }); assert.equal(act(id, { type: 'player.sit', seat }), null); assert.equal(who(id).seat, seat); }
  // Si el dueño se va con una visita adentro, la casa sigue hasta que sale el último
  r.leave('b'); assert.equal(r.state.homes.length, 2); assert.equal(who('c').home, 'o-b'); go('c', undefined, h.door); r.drainHomes(); assert.equal(r.state.homes.length, 1);
  // La vende con una visita adentro: queda en la casa vacía
  go('c', 'o-a'); act('a', { type: 'work.unhome' }); assert.equal(who('c').home, null); assert.equal(who('a').seat, null); assert.equal(r.state.homes.length, 0); assert.equal(people.get('o-a')!.coins, 1000);
  // Comprarla mientras se la mira
  act('c', { type: 'work.home', home: h.id }); assert.equal(who('c').home, 'o-c'); assert.equal(act('c', { type: 'work.tidy', how: 'stock' }), null);
});
test('en la casa propia se construye: mover, girar, guardar, comprar, vender y pintar', () => {
  const people = new People(), r = Room.fresh('ABC234', 'Prueba', people), h = HOME_LIST.find((x) => x.id === 'kCasah')!, f = h.levels[0].floor, at = { x: h.door.x + 0.5, y: h.door.y + 0.5 };
  enter(r, 'a', at); enter(r, 'b', at); for (const id of ['a', 'b']) people.get(`o-${id}`)!.coins = 1000;
  const act = (id: string, m: unknown) => r.handle(id, parseMessage(m) as Parameters<Room['handle']>[1], 0, 0), coins = () => r.profile('o-a')!.coins, items = () => r.state.homes[0].items!, spot = (x: number, y: number, turn = 0) => ({ level: 1, x, y, turn }), who = (id: string) => r.list().find((q) => q.id === id)!;
  const go = (id: string, x: number, y: number) => act(id, { type: 'player.move', x, y, facing: 'up', moving: false });
  act('a', { type: 'work.home', home: h.id }); assert.match(act('a', { type: 'work.put', kind: 'plant', at: spot(5, 5) })!, /entra a tu casa/);
  for (const id of ['a', 'b']) act(id, { type: 'player.move', x: h.inside.x + 0.5, y: h.inside.y + 0.5, facing: 'up', moving: false, home: 'o-a' });
  assert.match(act('b', { type: 'work.put', kind: 'plant', at: spot(5, 5) })!, /No tienes/);
  // Llega vacía, con los muebles en el baúl; y los de antes conservan los suyos puestos
  assert.equal(items().length, STOCK[h.id].length); assert.ok(items().every((i) => !i.at && i.free)); assert.equal(layoutOf(h.id, items()).seats.size, 0); assert.ok(itemsOf(HOME_LIST[0].id, []).every((i) => !i.at), 'en venta también se ve vacía');
  assert.equal(itemsOf(h.id, [{ home: h.id, owner: 'x', name: 'x', locked: false }]), STOCK[h.id]); act('a', { type: 'work.tidy', how: 'stock' });
  // Comprar
  assert.equal(act('a', { type: 'work.put', kind: 'plant', at: spot(5, 5) }), null); assert.equal(coins(), 1000 - homeOf('kCasah').price - PIECES.plant.price); const plant = items().find((i) => !i.free)!; assert.equal(plant.kind, 'plant');
  assert.match(act('a', { type: 'work.put', kind: 'plant', at: spot(5, 5) })!, /ya hay algo/); assert.match(act('a', { type: 'work.put', kind: 'plant', at: spot(30, 5) })!, /No entra/); assert.match(act('a', { type: 'work.put', kind: 'plant', at: spot(h.levels[0].exit, f.h - 1) })!, /el paso/);
  assert.match(act('a', { type: 'work.put', kind: 'cuadroMar', at: spot(3, 3) })!, /pared/); assert.match(act('a', { type: 'work.put', kind: 'cuadroMar', at: spot(5, 0) })!, /ventana/); assert.equal(act('a', { type: 'work.put', kind: 'cuadroMar', at: spot(0, 1, 3) }), null);
  // Mover y girar, con alguien sentado: se para al lado
  const sofa = items().find((i) => i.kind === 'sofaTeal')!, seat = [...layoutOf(h.id, items()).seats].find(([, s]) => s.on === 'sofaTeal')!;
  const by = nearest(h.id, items(), seat[1].tile.x + 0.5, seat[1].tile.y + 0.8); for (const t of findPath(buildWalkable(r.state.homes), h.inside, by)!) go('b', t.x + 0.5, t.y + 0.8); assert.equal(act('b', { type: 'player.sit', seat: seat[0] }), null); assert.equal(who('b').seat, seat[0]);
  assert.equal(act('a', { type: 'work.store', id: sofa.id }), null); assert.equal(who('b').seat, null); assert.ok(layoutOf(h.id, items()).open(who('b').x, who('b').y)); assert.equal(seatBy(seat[0], r.state.homes), undefined);
  const to = roomFor(h.id, items(), 'sofaTeal', 1, { x: 5, y: 5 }, sofa.id, 3)!; assert.equal(act('a', { type: 'work.put', id: sofa.id, at: to }), null); assert.equal([...layoutOf(h.id, items()).seats.values()].find((s) => s.on === 'sofaTeal')!.facing, 'right');
  // De a medio cuadro, y ni un poco menos
  const half = roomFor(h.id, items(), 'stool', 1, { x: 5, y: 5 }, undefined, 0, 0.5)!; assert.equal(parseMessage({ type: 'work.put', kind: 'stool', at: { ...half, x: 1.1 } }), null);
  { const bare: typeof STOCK.kCasaa = [{ id: 1, kind: 'stool', at: { level: 1, x: 5.5, y: 3, turn: 0 } }], l = layoutOf(h.id, bare), x = f.x, y = f.y + 3.5; assert.equal(cantPut(h.id, [], 'stool', bare[0].at!), null);
    assert.ok(l.open(x + 5.2, y) && !l.open(x + 5.7, y) && !l.open(x + 6.2, y) && l.open(x + 6.7, y)); assert.ok(!l.clear(x + 5, f.y + 3) && !l.clear(x + 6, f.y + 3) && l.clear(x + 7, f.y + 3));
    assert.equal(cantPut(h.id, bare, 'stool', { level: 1, x: 6.5, y: 3, turn: 0 }), null); assert.match(cantPut(h.id, bare, 'stool', { level: 1, x: 6, y: 3, turn: 0 })!, /ya hay algo/); }
  // Vender: lo que vino con la casa no
  assert.match(act('a', { type: 'work.resell', id: sofa.id })!, /vino con la casa/); const before = coins(); assert.equal(act('a', { type: 'work.resell', id: plant.id }), null); assert.equal(coins(), before + PIECES.plant.price);
  // Pintar se paga una vez
  const c = coins(); act('a', { type: 'work.paint', level: 1, part: 'wall', style: 'pared-rayas' }); act('a', { type: 'work.paint', level: 1, part: 'wall', style: null }); act('a', { type: 'work.paint', level: 1, part: 'wall', style: 'pared-rayas' }); assert.equal(coins(), c - 50); assert.deepEqual(r.state.homes[0].walls, ['pared-rayas', null]);
  // Se guarda con la persona, y al vender vuelve todo lo gastado
  assert.deepEqual(new People(JSON.parse(JSON.stringify(people.save()))).get('o-a')!.house!.items, items()); assert.equal(r.profile('o-a')!.house!.items, undefined, 'la ficha viaja liviana');
  act('a', { type: 'work.tidy', how: 'empty' }); assert.ok(items().every((i) => !i.at)); act('a', { type: 'work.tidy', how: 'stock' }); assert.equal(items().filter((i) => i.at).length, STOCK[h.id].length); assert.equal(items().length, STOCK[h.id].length + 1);
  assert.equal(act('a', { type: 'work.unhome' }), null); assert.equal(coins(), 1000);
  for (const m of [{ type: 'work.put', kind: 'toString', at: spot(1, 1) }, { type: 'work.put', kind: 'plant', at: { level: 3, x: 0, y: 0, turn: 0 } }, { type: 'work.put', kind: 'plant' }, { type: 'work.store', id: -1 }, { type: 'work.paint', level: 1, part: 'wall', style: 'piso-roble' }]) assert.equal(parseMessage(m), null);
});
test('nunca se puede tapar el paso entre la puerta y la escalera', () => {
  for (const h of HOME_LIST) { let items: (typeof STOCK)['kCasaa'] = []; for (const { level, floor: f } of h.levels) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const at = { level, x, y, turn: 0 as const }; if (!cantPut(h.id, items, 'plant', at)) items = [...items, { id: items.length + 1, kind: 'plant', at }]; }
    const { reach } = layoutOf(h.id, items); assert.ok(h.levels.every((l) => [...reach].some((k) => Math.abs((k % 100_000) - l.floor.x) < 50)), h.name); }
});

test('perfil y regalos: cada uno cuenta lo suyo, y regalar tiene tope por día', () => {
  const r = make(), act = (id: string, m: unknown, date = NOON) => r.handle(id, parseMessage(m) as Parameters<Room['handle']>[1], 0, date), coins = (o: string) => r.profile(`o-${o}`)!.coins;
  for (const id of ['a', 'b', 'c']) put(r, id, { x: CITY + 44.5, y: 40.8 });
  assert.equal(act('b', { type: 'player.bio', text: '  Me gusta   pescar ' }), null); r.drainMail(); act('a', { type: 'player.card', id: 'b' });
  assert.deepEqual(r.drainMail(), [{ to: 'a', m: { type: 'card', id: 'b', card: { bio: 'Me gusta pescar', order: 0, serve: 0, fish: 0, office: 0 } } }], 'ni monedas ni mochila');
  const [a0, b0] = [coins('a'), coins('b')]; assert.equal(act('a', { type: 'work.gift', to: 'b', coins: 25 }), null); assert.deepEqual([coins('a'), coins('b')], [a0 - 25, b0 + 25]);
  assert.ok(r.drainMail().some(({ to, m }) => to === 'b' && m.type === 'news' && m.coins === 25));
  for (const bad of [{ coins: -25 }, { coins: 1000 }, { coins: 7 }, { item: 'helado' }, {}]) assert.equal(parseMessage({ type: 'work.gift', to: 'b', ...bad }), null);
  assert.match(act('a', { type: 'work.gift', to: 'b', item: 'pulpo' })!, /no lo tienes/); assert.equal(act('a', { type: 'work.gift', to: 'a', coins: 5 }), null); assert.equal(coins('a'), a0 - 25);
  for (let i = 0; i < 6; i++) act('b', { type: 'work.gift', to: 'c', coins: 25 }); assert.equal(coins('c'), b0 + 100, 'tope de lo que se regala'); assert.match(act('b', { type: 'work.gift', to: 'c', coins: 5 })!, /mañana/);
  assert.match(act('a', { type: 'work.gift', to: 'c', coins: 5 })!, /ya recibió/); assert.equal(act('c', { type: 'work.gift', to: 'a', coins: 50 }), null); assert.equal(act('a', { type: 'work.gift', to: 'c', coins: 50 }, NOON + DAY), null, 'al otro día se puede de nuevo');
  put(r, 'b', { x: CITY + 20.5, y: 17.5 }); assert.match(act('a', { type: 'work.gift', to: 'b', coins: 5 })!, /lejos/); assert.match(act('a', { type: 'work.gift', to: 'zz', coins: 5 })!, /se fue/);
  const pier = beside(THINGS.find((t) => t.kind === 'fish')!); put(r, 'a', pier); put(r, 'b', pier); r.random = () => 0; work(r, 'a', 'cast'); r.drainPlayers(FISHING.min); work(r, 'a', 'pull', FISHING.min + 1);
  assert.equal(act('a', { type: 'work.gift', to: 'b', item: 'bota' }), null); assert.deepEqual([r.profile('o-a')!.items, r.profile('o-b')!.items], [{}, { bota: 1 }]);
});

test('mesero: una bandeja de tres platos, cada uno a su mesa, con tope por día', () => {
  const people = new People(), r = Room.fresh('ABC234', 'Prueba', people), me = () => r.profile('o-a')!, tito = NPCS.find((n) => n.id === 'npc-mozo')!, order = () => r.drainMail().flatMap(({ m }) => (m.type === 'profile' ? [m.order] : [])).at(-1)!, serve = (date = NOON) => r.handle('a', { type: 'work.serve' }, 0, date);
  put(r, 'a', { x: CITY + 20.5, y: 17.5 }); assert.match(serve()!, /Tito/);
  const kitchen = { x: tito.x + 0.5, y: tito.y + 2.8 }; put(r, 'a', kitchen); const start = me().coins; assert.equal(serve(), null); assert.match(serve()!, /entrega/);
  let o = order(); assert.equal(r.list()[0].job, 'serve'); assert.equal(o.rest!.length, 2); assert.equal(new Set([o.to, ...o.rest!.map((x) => x.to)]).size, 3, 'mesas distintas'); assert.match(work(r, 'a', 'deliver')!, /para la mesa/);
  for (let i = 0; i < 3; i++) { assert.ok(DROPS[o.to].table); put(r, 'a', beside(DROPS[o.to])); r.drainMail(); assert.equal(work(r, 'a', 'deliver', 0, i === 2 ? o.until + 1 : NOON), null); o = order(); }
  assert.equal(o, null); assert.equal(me().coins, start + 6 + 6 + 4, 'la última llegó tarde: sin propina'); assert.deepEqual([me().done.serve, me().earned.serve, me().done.order], [3, 16, 0]); assert.equal(r.list()[0].job, null);
  put(r, 'a', kitchen); people.get('o-a')!.earned.serve = COINS.cap; assert.match(serve()!, /mañana/); assert.equal(serve(NOON + DAY), null, 'al otro día hay más');
  // Con clientes sentados, esa silla no se puede usar
  const seat = [...GUESTS][0], t = SEATS[seat].tile; assert.equal(GUESTS.size, TABLES.length); assert.ok(!GUESTS.has(-1)); put(r, 'a', beside(t)); assert.match(r.handle('a', { type: 'player.sit', seat }, 0, NOON)!, /ocupado/);
  // Toni nunca manda a una mesa, y las fichas de antes se completan solas
  for (let k = 0; k < 1; k += 0.01) assert.ok(!DROPS[makeOrder(k, 0, 0).to].table);
  const old = newProfile('Vieja', look); delete (old.done as Partial<typeof old.done>).serve; delete (old.earned as Partial<typeof old.earned>).serve; assert.equal(new People({ x: old }).get('x')!.done.serve, 0);
});
test('a la puerta del restaurante se llega derecho, sin rodear mesas', () => {
  const walk = buildWalkable(), { out } = venueOf('resto'); for (let y = out.y; y < out.y + 9; y++) for (const x of [out.x, out.x + 1]) assert.ok(walk[y][x], `tapado en ${x - CITY},${y}`);
});
test('en la cama grande se acuestan dos, no tres; si la guardan, se paran al lado', () => {
  const people = new People(), r = Room.fresh('ABC234', 'Prueba', people), h = homeOf('kCasah'), at = { x: h.door.x + 0.5, y: h.door.y + 0.5 }, ids = ['a', 'b', 'c'];
  for (const id of ids) enter(r, id, at); people.get('o-a')!.coins = 1000;
  const act = (id: string, m: unknown) => r.handle(id, parseMessage(m) as Parameters<Room['handle']>[1], 0, 0), who = (id: string) => r.list().find((q) => q.id === id)!, items = () => r.state.homes[0].items!;
  act('a', { type: 'work.home', home: h.id }); for (const id of ids) act(id, { type: 'player.move', x: h.inside.x + 0.5, y: h.inside.y + 0.5, facing: 'up', moving: false, home: 'o-a' });
  const spot = roomFor(h.id, items(), 'camaA', 1, { x: 4, y: 3 }, undefined, 0)!; assert.equal(act('a', { type: 'work.put', kind: 'camaA', at: spot }), null);
  const seats = [...layoutOf(h.id, items()).seats].filter(([, s]) => s.bed); assert.equal(seats.length, 2);
  const by = nearest(h.id, items(), seats[0][1].tile.x + 0.5, seats[0][1].tile.y + 0.8); for (const id of ids) for (const t of findPath(buildWalkable(r.state.homes), h.inside, by)!) act(id, { type: 'player.move', x: t.x + 0.5, y: t.y + 0.8, facing: 'up', moving: false });
  assert.equal(act('a', { type: 'player.sit', seat: seats[0][0] }), null); assert.equal(act('b', { type: 'player.sit', seat: seats[1][0] }), null); assert.equal(who('a').seat, seats[0][0]); assert.equal(who('b').seat, seats[1][0]);
  assert.match(act('c', { type: 'player.sit', seat: seats[1][0] })!, /ocupado/); assert.equal(who('c').seat, null);
  assert.equal(act('a', { type: 'work.store', id: items().find((i) => i.kind === 'camaA')!.id }), null);
  for (const id of ['a', 'b']) { assert.equal(who(id).seat, null); assert.ok(layoutOf(h.id, items()).open(who(id).x, who(id).y)); }
});

test('las tareas de la oficina siempre se pueden resolver', () => {
  for (const k of KINDS) { assert.ok(desksFor(k).length >= 2, k); for (let seed = 0; seed < 400; seed++) { const a = solve(k, seed * 7919); assert.equal(a.length, TASKS[k].steps); assert.ok(a.every((x) => x >= 0)); assert.equal(grade(k, seed * 7919, a), TASKS[k].steps); assert.equal(grade(k, seed * 7919, []), 0); } }
  for (let seed = 0; seed < 400; seed++) {
    for (const s of screens(seed)) { const line = Array.from({ length: s.cols }, (_, c) => { const col = s.cells.filter((_x, i) => i % s.cols === c); return col.find((x) => col.filter((y) => y === x).length > 1)!; }); assert.deepEqual(s.cells.map((x, i) => (x !== line[i % s.cols] ? i : -1)).filter((i) => i >= 0), [s.odd], 'un solo cuadrito distinto'); }
    assert.deepEqual([...library(seed).shelves].sort(), [0, 1, 2, 3]); for (const p of pile(seed).papers) assert.ok([p.face === null, !p.signed, p.seal !== pile(seed).today].filter(Boolean).length <= 1, 'a lo sumo un defecto');
  }
});
test('en la oficina se trabaja sentado, se cobra lo justo y el proyecto paga una sola vez', () => {
  const people = new People(), r = new Room({ code: 'ABC234', name: 'Prueba', desks: [], playlist: [] }, people), seat = (k: TaskKind, n = 0) => SEATS.findIndex((s) => s.desk === desksFor(k)[n].id);
  const sit = (id: string, k: TaskKind, n = 0) => { put(r, id, door); const s = seat(k, n), t = SEATS[s].tile, p = r.list().find((x) => x.id === id)!; for (const at of findPath(buildWalkable(), { x: Math.floor(p.x), y: Math.floor(p.y) }, t) ?? []) r.handle(id, { type: 'player.move', x: at.x + 0.5, y: at.y + 0.8, facing: 'up', moving: true }, 0, NOON); put(r, id, [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: t.x + a + 0.5, y: t.y + b + 0.8 })).find((q) => buildWalkable()[Math.floor(q.y)][Math.floor(q.x)])!); return r.handle(id, { type: 'player.sit', seat: s }, 0, NOON); };
  const ask = (id: string, date = NOON) => { r.drainMail(); const no = r.handle(id, { type: 'work.task' }, 0, date); if (no) return no; const t = r.drainMail().flatMap(({ to, m }) => (to === id && m.type === 'task' ? [m.task] : []))[0]; return t; };
  const play = (id: string, wrong = 0, date = NOON) => { const t = ask(id, date); if (typeof t === 'string') throw new Error(t); return r.handle(id, { type: 'work.finish', answers: solve(t.kind, t.seed).map((a, i) => (i < wrong ? -1 : a)) }, 0, date + 9000); };
  put(r, 'a', door); assert.match(ask('a') as string, /Siéntate/);
  assert.equal(sit('a', 'code'), null); const me = () => r.profile('o-a')!, start = me().coins; assert.equal(r.state.project!.need, 2);
  assert.equal(play('a'), null); assert.equal(me().coins, start + 12); assert.deepEqual([me().done.office, me().earned.office], [1, 12]); assert.equal(r.state.project!.have.code, 1);
  // Entregar dos veces, tarde o sin jugar no paga
  assert.equal(r.handle('a', { type: 'work.finish', answers: [1] }, 0, NOON), null); assert.equal(me().coins, start + 12);
  let t = ask('a') as Exclude<ReturnType<typeof ask>, string>; assert.match(r.handle('a', { type: 'work.finish', answers: solve(t.kind, t.seed) }, 0, NOON + 100)!, /tiempo/); t = ask('a') as typeof t; assert.match(r.handle('a', { type: 'work.finish', answers: solve(t.kind, t.seed) }, 0, NOON + TASK_MS + 9000)!, /acabó/);
  // Casi todo mal: no cuenta para el proyecto
  play('a', 5); assert.equal(me().coins, start + 12 + payOf('code', 1)); assert.equal(r.state.project!.have.code, 1);
  // El café alarga una sola tarea
  r.handle('a', { type: 'player.emote', emote: 'sip', item: 'cafe' }, 0, NOON); t = ask('a') as typeof t; assert.deepEqual([t.coffee, t.until], [true, NOON + TASK_MS + COFFEE_MS]); t = ask('a') as typeof t; assert.equal(t.coffee, false);
  // Entra alguien más: la meta ya empezada no cambia
  put(r, 'b', door); assert.equal(r.state.project!.need, 2); play('a'); play('a'); assert.equal(r.state.project!.have.code, 2);
  sit('b', 'books'); play('b'); play('b'); const b = r.profile('o-b')!.coins; r.leave('b'); sit('a', 'papers'); play('a'); const before = me().coins; play('a');
  assert.ok(r.state.project!.done); assert.equal(me().coins, before + 12 + PRIZE); play('a'); assert.equal(me().coins, before + 24 + PRIZE);
  put(r, 'b', door); assert.equal(r.profile('o-b')!.coins, b + PRIZE, 'cobra al volver'); put(r, 'b', door); assert.equal(r.profile('o-b')!.coins, b + PRIZE);
  // Se guarda con la sala, hay tope por día y mañana hay otro proyecto
  assert.ok(new Room(r.save(), people).state.project!.done); people.get('o-a')!.earned.office = COINS.cap; const c = me().coins; play('a'); assert.equal(me().coins, c);
  play('a', 0, NOON + DAY); assert.equal(r.state.project!.day, dayOf(NOON + DAY)); assert.ok(!r.state.project!.done); assert.equal(r.state.project!.have.papers, 1);
  for (const d of DESKS) assert.ok(taskAt(d.id));
  assert.deepEqual([4, 6, 7, 8].map((n) => payOf('papers', n)), [0, 4, 6, 12], 'aprobar todo sin mirar no paga');
});

test('ausente: se ve en los demás, no mueve a nadie y dura hasta que vuelve', () => {
  const r = make(); enter(r, 'a'); const me = () => r.list().find((p) => p.id === 'a')!, { x, y } = me();
  assert.equal(r.handle('a', { type: 'player.away', away: true }, 0, 0), null); assert.deepEqual([me().away, me().x, me().y], [true, x, y]); r.tick(60 * 60_000); assert.ok(me().away);
  r.handle('a', { type: 'player.away', away: false }, 0, 0); assert.equal(me().away, false); assert.equal(parseMessage({ type: 'player.away', away: 1 }), null);
});

test('saltar la única canción guardada para la música; si termina sola, se repite', () => {
  const r = make(), id = 'aaaaaaaaaaa'; enter(r, 'a', PISTA); const go = (m: Parameters<Room['handle']>[1], at: number) => r.handle('a', m, 0, at);
  go({ type: 'music.request', id }, 10); go({ type: 'music.next', id, startedAt: 10 }, 20); assert.deepEqual(r.state.lounge.video, { id, startedAt: 20 });
  go({ type: 'music.skip', id, startedAt: 20, yes: true }, 30); r.drainState(30); assert.equal(r.state.lounge.video, null); assert.equal(r.state.playlist.length, 1);
});
test('silenciar: no le llega lo que escribe ni su voz, y el otro no se entera', () => {
  const r = make(); for (const id of ['a', 'b', 'c']) { enter(r, id, PISTA); r.handle(id, { type: 'player.voice', voice: 'open' }, 0, 0); } r.drainMail();
  assert.equal(r.handle('a', parseMessage({ type: 'player.mute', owners: ['o-b', 'o-a'] }) as Parameters<Room['handle']>[1], 0, 0), null);
  r.handle('b', { type: 'player.say', text: 'hola' }, 0, 0); const mail = r.drainMail().filter((x) => x.m.type === 'chat').map((x) => x.to); assert.deepEqual(mail, ['b', 'c']);
  assert.ok(!r.hears('b', 'a')); assert.ok(r.hears('a', 'b')); assert.ok(r.hears('c', 'a'));
  assert.match(r.handle('b', { type: 'player.invite', id: 'a' }, 0, 0)!, /no quiere bailar/); assert.ok(r.drainMail().every((x) => x.to !== 'a'));
  r.handle('b', { type: 'player.five', id: 'a' }, 0, 0); assert.ok(r.drainMail().every((x) => x.to !== 'a')); assert.notEqual(r.list().find((p) => p.id === 'a')!.emote, 'five');
  assert.ok(!JSON.stringify(r.list()).includes('mutes'), 'a quién silencia cada uno no se cuenta');
  r.handle('a', { type: 'player.mute', owners: [] }, 0, 0); assert.ok(r.hears('b', 'a')); assert.equal(parseMessage({ type: 'player.mute', owners: [1] }), null); assert.equal(parseMessage({ type: 'player.mute', owners: Array(101).fill('x') }), null);
});
test('quien creó la sala puede sacar a alguien, y nadie más; no vuelve hasta que lo perdonen', () => {
  const people = new People(), r = Room.fresh('ABC234', 'Prueba', people, true, 'o-a'), act = (id: string, m: unknown) => r.handle(id, parseMessage(m) as Parameters<Room['handle']>[1], 0, 0); for (const id of ['a', 'b', 'c']) enter(r, id);
  act('b', { type: 'desk.claim', desk: 'qa', title: 'x' }); assert.equal(r.state.desks.length, 1);
  for (const m of [{ type: 'room.kick', id: 'a' }, { type: 'room.pardon', owner: 'o-b' }, { type: 'room.open', open: false }, { type: 'room.rename', name: 'mía' }]) assert.match(act('b', m)!, /Solo quien creó/); assert.equal(r.size, 3); assert.equal(r.state.name, 'Prueba');
  assert.equal(act('a', { type: 'room.kick', id: 'a' }), null); assert.equal(r.size, 3); r.drainMail();
  assert.equal(act('a', { type: 'room.kick', id: 'b' }), null); assert.deepEqual(r.drainLeaving(), ['b']); assert.ok(!r.has('b')); assert.equal(r.state.desks.length, 0); assert.match(enter(r, 'b')!, /te sacó/);
  const outs = r.drainMail().filter((x) => x.m.type === 'outs'); assert.deepEqual(outs, [{ to: 'a', m: { type: 'outs', outs: [{ owner: 'o-b', name: 'b' }] } }]); assert.ok(!JSON.stringify(r.state).includes('o-b'));
  const again = new Room(JSON.parse(JSON.stringify(r.save())), people); assert.equal(again.state.host, 'o-a'); assert.ok(again.isOut('o-b'), 'se recuerda al reiniciar');
  act('a', { type: 'room.pardon', owner: 'o-b' }); assert.equal(enter(r, 'b'), null);
  // Las salas de antes no saben quién las creó: todo sigue como estaba, y no se puede sacar a nadie
  const old = make(); enter(old, 'a'); enter(old, 'b'); assert.equal(old.handle('b', { type: 'room.rename', name: 'otra' }, 0, 0), null); assert.match(old.handle('a', { type: 'room.kick', id: 'b' }, 0, 0)!, /Solo/);
});
test('la voz va directo solo en las salas que nunca estuvieron en la lista', () => {
  const r = make(); for (const id of ['a', 'b']) { enter(r, id); r.handle(id, { type: 'player.voice', voice: 'open' }, 0, 0); }
  assert.ok(r.canCall('a', 'b')); r.handle('a', { type: 'room.open', open: true }, 0, 0); assert.ok(!r.canCall('a', 'b')); assert.ok(r.hears('a', 'b'));
  r.handle('b', { type: 'room.open', open: false }, 0, 0); assert.ok(!r.canCall('a', 'b'), 'sacarla de la lista no desprotege a nadie'); assert.ok(new Room(r.save()).state.guarded);
  assert.ok(new Room({ code: 'ABC234', name: 'x', open: true, desks: [], playlist: [] }).state.guarded, 'las que ya estaban en la lista también');
});
