import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { ClientMessage, ServerMessage } from '@la-ofi/core';
import { WebSocket } from 'ws';
import { createApp } from './app';
import { Rooms, ownerIn } from './rooms';

const look = { skin: 0, hair: 0, style: 0, outfit: 0, color: 0 };
async function up(dir: string) {
  const app = await createApp({ rooms: new Rooms(dir), songTitle: async () => 'Un tema' });
  await new Promise<void>((r) => app.http.listen(0, '127.0.0.1', r));
  return { app, base: `127.0.0.1:${(app.http.address() as AddressInfo).port}` };
}
function connect(base: string, code: string, origin?: string) {
  const ws = new WebSocket(`ws://${base}/ws?sala=${code}`, { origin }), got: ServerMessage[] = []; let closed = 0;
  ws.on('message', (d, bin) => { if (!bin) got.push(JSON.parse(String(d))); }); ws.on('close', (c) => { closed = c; }); ws.on('error', () => {});
  const until = async <T>(f: () => T | undefined | false | null): Promise<T> => { for (let i = 0; i < 150; i++) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`no llegó: ${JSON.stringify(got.slice(-3))}`); };
  return { ws, got, until, closed: () => closed, send: (m: ClientMessage) => ws.send(JSON.stringify(m)), last: <K extends ServerMessage['type']>(k: K) => got.findLast((m) => m.type === k) as Extract<ServerMessage, { type: K }> | undefined };
}
const create = (base: string, name = 'Los pibes', headers = {}) => fetch(`http://${base}/api/rooms`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ name }) });

test('dos amigos en una sala, otra sala aparte, y todo sigue después de reiniciar', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-'));
  try {
    let { app, base } = await up(dir);
    const { code } = (await (await create(base)).json()) as { code: string }, other = ((await (await create(base, 'Otra')).json()) as { code: string }).code;
    const a = connect(base, code), b = connect(base, code.toLowerCase()), c = connect(base, other);
    await a.until(() => a.last('hello')); await b.until(() => b.last('hello')); await c.until(() => c.last('hello'));
    a.send({ type: 'player.join', name: 'Ana', look, token: 'token-secreto-de-ana' }); b.send({ type: 'player.join', name: 'Beto', look, token: 'token-secreto-de-beto' }); c.send({ type: 'player.join', name: 'Caro', look, token: 'token-secreto-de-caro' });
    await b.until(() => b.last('players')?.players.length === 2); await c.until(() => c.last('joined'));
    a.send({ type: 'player.say', text: 'hola' }); a.send({ type: 'desk.claim', desk: 'qa', title: 'Jefa' }); a.send({ type: 'playlist.add', url: 'https://youtu.be/dQw4w9WgXcQ' });
    await b.until(() => b.last('state')?.state.playlist[0]?.title === 'Un tema');
    const s = b.last('state')!.state; assert.deepEqual((s as { chat?: unknown }).chat, [], 'lo espera la versión anterior'); assert.equal((await b.until(() => b.last('chat'))).line.text, 'hola'); assert.ok(!c.last('chat'));
    const late = connect(base, code); await late.until(() => late.last('hello')); late.send({ type: 'player.join', name: 'Tarde', look, token: 'token-secreto-de-tarde' }); await late.until(() => late.last('joined'));
    b.send({ type: 'player.say', text: 'llegaste' }); assert.equal((await late.until(() => late.last('chat'))).line.text, 'llegaste'); assert.equal(late.got.filter((m) => m.type === 'chat').length, 1); late.ws.close();
    assert.equal(s.desks[0].title, 'Jefa');
    b.ws.close(); await a.until(() => a.last('players')?.players.length === 1);
    assert.ok(c.got.every((m) => m.type !== 'state' || (m.state.code === other && !m.state.desks.length && !m.state.playlist.length)) && c.last('players')!.players.length === 1, 'las salas no se mezclan');
    assert.ok(!JSON.stringify(a.got).includes('token-secreto'), 'la clave no se comparte');
    await app.close();

    ({ app, base } = await up(dir));
    const d = connect(base, code), h = await d.until(() => d.last('hello'));
    assert.equal(h.state.name, 'Los pibes'); assert.equal(h.state.desks[0].name, 'Ana'); assert.equal(h.state.playlist.length, 1);
    // Con la misma clave recupera su puesto
    d.send({ type: 'player.join', name: 'Anita', look, token: 'token-secreto-de-ana' });
    assert.equal((await d.until(() => d.last('joined'))).owner, h.state.desks[0].owner);
    await d.until(() => d.last('state')?.state.desks[0].name === 'Anita');
    // Entrar otra vez, desde otra pestaña, reemplaza a la anterior
    const d2 = connect(base, code); await d2.until(() => d2.last('hello')); d2.send({ type: 'player.join', name: 'Anita', look, token: 'token-secreto-de-ana' });
    assert.equal(await d.until(() => d.closed()), 4409); assert.equal(d.last('bye')?.code, 4409); await d2.until(() => d2.last('players')?.players.length === 1 && d2.last('joined'));
    // Su ficha también volvió, y con la clave se la puede preguntar antes de entrar
    assert.equal((await d.until(() => d.last('profile'))).profile.name, 'Anita');
    const ask = async (body: object) => (await (await fetch(`http://${base}/api/me`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json()) as { profile: { name: string; coins: number } | null };
    assert.equal((await ask({ token: 'token-secreto-de-ana' })).profile!.name, 'Anita'); assert.equal((await ask({ token: 'token-que-no-existe' })).profile, null);
    // El mismo personaje en otra sala, y uno creado sin estar en ninguna
    const e = connect(base, other); await e.until(() => e.last('hello')); e.send({ type: 'player.join', name: 'Anita', look, token: 'token-secreto-de-ana' });
    assert.equal((await e.until(() => e.last('profile'))).profile.coins, d.last('profile')!.profile.coins); assert.notEqual(e.last('joined')!.owner, d.last('joined')!.owner);
    assert.equal((await ask({ token: 'token-secreto-de-dani', name: 'Dani', look })).profile!.name, 'Dani'); assert.equal((await ask({ token: 'token-secreto-de-dani' })).profile!.coins, 250);
    await app.close();
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('la lista muestra solo las salas abiertas, con su gente, y se acuerda al reiniciar', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')); let { app, base } = await up(dir);
  const make = async (name: string, open: unknown) => ((await (await fetch(`http://${base}/api/rooms`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, open }) })).json()) as { code: string }).code;
  const list = async () => ((await (await fetch(`http://${base}/api/rooms`)).json()) as { rooms: { code: string; name: string; people: number; full: boolean }[] }).rooms;
  try {
    const plaza = await make('Plaza', true), secret = await make('Secreta', false), odd = await make('Rara', 'sí'), last = await make('Vacía', true);
    assert.deepEqual((await list()).map((r) => r.code).sort(), [plaza, last].sort(), 'las privadas no salen'); assert.ok(odd);
    const a = connect(base, plaza); await a.until(() => a.last('hello')); a.send({ type: 'player.join', name: 'Ana', look, token: 'token-secreto-de-ana' }); await a.until(() => a.last('joined'));
    assert.deepEqual((await list())[0], { code: plaza, name: 'Plaza', people: 1, full: false }); assert.ok(!JSON.stringify(await list()).includes('Ana'));
    const s = connect(base, secret); await s.until(() => s.last('hello')); s.send({ type: 'player.join', name: 'Beto', look, token: 'token-secreto-de-beto' }); await s.until(() => s.last('joined')); assert.equal((await list()).length, 2);
    a.send({ type: 'room.open', open: false }); await a.until(() => a.last('state')?.state.open === false); s.send({ type: 'room.open', open: true }); await s.until(() => s.last('state')?.state.open === true);
    await app.close(); ({ app, base } = await up(dir));
    assert.deepEqual((await list()).map((r) => r.name).sort(), ['Secreta', 'Vacía']);
  } finally { await app.close(); await rm(dir, { recursive: true, force: true }); }
});

test('un video se entrega entero o por partes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-'));
  try {
    await writeFile(join(dir, 'a.mp4'), '0123456789');
    const app = await createApp({ rooms: new Rooms(dir), webDir: dir }); await new Promise<void>((r) => app.http.listen(0, '127.0.0.1', r));
    const get = async (range?: string) => { const r = await fetch(`http://127.0.0.1:${(app.http.address() as AddressInfo).port}/a.mp4`, { headers: range ? { range } : {} }); return [r.status, await r.text(), r.headers.get('content-range'), r.headers.get('content-type')]; };
    assert.deepEqual(await get(), [200, '0123456789', null, 'video/mp4']);
    assert.deepEqual(await get('bytes=0-1'), [206, '01', 'bytes 0-1/10', 'video/mp4']); assert.deepEqual(await get('bytes=7-'), [206, '789', 'bytes 7-9/10', 'video/mp4']); assert.deepEqual(await get('bytes=-2'), [206, '89', 'bytes 8-9/10', 'video/mp4']);
    assert.equal((await get('bytes=10-'))[0], 416); await app.close();
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('rechaza salas que no existen, sitios ajenos y abusos', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), { app, base } = await up(dir);
  try {
    const x = connect(base, 'ZZZZZZ'); assert.equal(await x.until(() => x.closed()), 4404); assert.equal(x.last('bye')?.code, 4404);
    const y = connect(base, '../../a'); assert.equal(await y.until(() => y.closed()), 4404);
    const { code } = (await (await create(base)).json()) as { code: string };
    const evil = connect(base, code, 'https://malo.example'); await evil.until(() => evil.closed()); assert.ok(!evil.last('hello'));
    assert.equal((await create(base, 'x', { origin: 'https://malo.example' })).status, 403); assert.equal((await create(base, '  ')).status, 400);
    const z = connect(base, code); await z.until(() => z.last('hello'));
    z.ws.send('basura'); assert.match((await z.until(() => z.last('rejected'))).reason, /no válido/);
    z.send({ type: 'room.rename', name: 'hackeada' }); await z.until(() => z.got.filter((m) => m.type === 'rejected').length === 2);
    let last = 0; for (let i = 0; i < 14; i++) last = (await create(base)).status; assert.equal(last, 429);
  } finally { await app.close(); await rm(dir, { recursive: true, force: true }); }
});

test('los personajes que estaban en las salas se mudan sin perderse', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), token = 'token-secreto-de-ana', card = (coins: number, seen: number) => ({ name: 'Ana', look, coins, items: {}, wardrobe: ['extra-1'], day: '', earned: { order: 0, fish: 0 }, done: { order: 1, fish: 0 }, seen });
  try {
    for (const [code, coins] of [['AAAAAA', 300], ['BBBBBB', 100]] as const) await writeFile(join(dir, `${code}.json`), JSON.stringify({ code, name: code, desks: [], playlist: [], people: { [ownerIn(code, token)]: card(coins, Date.now() - coins) } }));
    for (let i = 0; i < 2; i++) { const r = new Rooms(dir); await r.start(); assert.equal(r.people.size, 2); assert.ok(!(await readFile(join(dir, 'AAAAAA.json'), 'utf8')).includes('coins')); }
    const r = new Rooms(dir); await r.start(); const p = r.people.get(r.cardOf(token))!; assert.equal(p.coins, 150); assert.equal(p.done.order, 2); assert.equal(r.people.size, 1); await r.savePeople();
    const again = new Rooms(dir); await again.start(); assert.equal(again.people.get(again.cardOf(token))!.coins, 150);
    await writeFile(join(dir, 'personajes.json'), '{roto'); await new Rooms(dir).start(); assert.ok((await readdir(dir)).some((f) => f.includes('dañado')));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('la voz que pasa por el servidor le llega solo a quien está cerca y en la voz', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), { app, base } = await up(dir);
  try {
    const { code } = (await (await create(base)).json()) as { code: string }, all = ['ana', 'beto', 'caro', 'dani'].map((n) => ({ n, heard: [] as Buffer[], ...connect(base, code) }));
    for (const c of all) { c.ws.on('message', (d, bin) => { if (bin) c.heard.push(d as Buffer); }); await c.until(() => c.last('hello')); c.send({ type: 'player.join', name: c.n, look, token: `token-secreto-de-${c.n}`, ...(c.n === 'caro' ? { x: 8.5, y: 16 } : { x: 38.5, y: 16 }) }); await c.until(() => c.last('joined')); if (c.n !== 'dani') c.send({ type: 'player.voice', voice: 'open' }); }
    const [a, b, c, d] = all; await a.until(() => a.last('players')?.players.filter((p) => p.voice).length === 3);
    const ids = all.map((x) => x.last('hello')!.you), pack = (to: string[], size = 640) => Buffer.concat([Buffer.from([to.length]), Buffer.from(to.join(''), 'latin1'), Buffer.alloc(size, 7)]);
    a.ws.send(Buffer.from([])); a.ws.send(Buffer.from([200, 1])); a.ws.send(pack(ids, 5000)); a.ws.send(pack(ids)); await b.until(() => b.heard.length); await new Promise((r) => setTimeout(r, 100));
    assert.equal(b.heard.length, 1); assert.equal(b.heard[0].toString('latin1', 0, 8), ids[0]); assert.equal(b.heard[0].length, 648);
    assert.equal(c.heard.length + d.heard.length + a.heard.length, 0);
  } finally { await app.close(); await rm(dir, { recursive: true, force: true }); }
});

test('al arrancar, las casas que eran de cada sala pasan a su dueño, con copia de lo anterior', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), token = 'codigo-de-ana-0001'; let { app, base } = await up(dir);
  try {
    await fetch(`http://${base}/api/me`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, name: 'Ana', look }) });
    const codes: string[] = []; for (const n of ['una', 'dos']) codes.push(((await (await create(base, n)).json()) as { code: string }).code); await app.close();
    // Como quedaban guardadas antes
    const file = join(dir, 'personajes.json'), all = JSON.parse(await readFile(file, 'utf8')), ana = Object.values(all)[0] as Record<string, unknown>; ana.homes = { [codes[0]]: { home: 'kCasah', paid: 250 }, [codes[1]]: { home: 'kCasaa', paid: 700 }, ZZZZZZ: { home: 'kCasab', paid: 600 } }; await writeFile(file, JSON.stringify(all));
    const plant = { id: 1, kind: 'plant', at: { level: 1, x: 5, y: 5, turn: 0 } };
    for (const [i, h] of [{ home: 'kCasah', items: [] }, { home: 'kCasaa', items: [plant] }].entries()) { const at = join(dir, `${codes[i]}.json`), room = JSON.parse(await readFile(at, 'utf8')); room.homes = [{ ...h, owner: ownerIn(codes[i], token), name: 'Ana', locked: i === 1 }]; await writeFile(at, JSON.stringify(room)); }
    for (let turn = 0; turn < 2; turn++) {
      ({ app, base } = await up(dir)); const a = connect(base, codes[0]); await a.until(() => a.last('hello')); a.send({ type: 'player.join', name: 'Ana', look, token });
      const mine = await a.until(() => a.last('homes')?.homes[0]); assert.deepEqual([mine.home, mine.locked, mine.items, mine.owner], ['kCasaa', true, [plant], a.last('joined')!.owner]);
      const p = (await a.until(() => a.last('profile'))).profile; assert.equal(p.coins, 250 + 250 + 600); assert.equal(p.house!.paid, 700); assert.ok(!JSON.stringify(p).includes('plant')); assert.deepEqual((a.last('hello')!.state as { homes?: unknown }).homes, []);
      await app.close();
    }
    const kept = Object.values(JSON.parse(await readFile(join(dir, 'personajes.antes-de-las-casas.json'), 'utf8')))[0] as { homes: object }; assert.equal(Object.keys(kept.homes).length, 3);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('en ninguna sala alguien recibe la dirección de otro, y a quien sacan no vuelve ni con otro personaje', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), app = await createApp({ rooms: new Rooms(dir), songTitle: async () => null, behindProxy: true }); await new Promise<void>((r) => app.http.listen(0, '127.0.0.1', r)); const base = `127.0.0.1:${(app.http.address() as AddressInfo).port}`;
  const from = (ip: string, code: string) => { const ws = new WebSocket(`ws://${base}/ws?sala=${code}&pasos`, { headers: { 'x-forwarded-for': ip } }), got: ServerMessage[] = [], bin: Buffer[] = []; ws.on('message', (d, b) => { if (b) bin.push(d as Buffer); else got.push(JSON.parse(String(d))); }); ws.on('error', () => {}); const until = async <T>(f: () => T | undefined | false | null): Promise<T> => { for (let i = 0; i < 150; i++) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`no llegó: ${JSON.stringify(got.slice(-3))}`); }; return { ws, got, bin, until, send: (m: ClientMessage) => ws.send(JSON.stringify(m)), last: <K extends ServerMessage['type']>(k: K) => got.findLast((m) => m.type === k) as Extract<ServerMessage, { type: K }> | undefined }; };
  const enter = async (ip: string, code: string, name: string, token: string) => { const c = from(ip, code); await c.until(() => c.last('hello')); c.send({ type: 'player.join', name, look, token }); await c.until(() => c.last('joined') || c.last('bye')); return c; };
  const make = async (open: boolean) => ((await (await fetch(`http://${base}/api/rooms`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'x', open, token: 'token-secreto-de-ana' }) })).json()) as { code: string }).code;
  try {
    for (const open of [true, false]) {
      const code = await make(open), a = await enter('1.1.1.1', code, 'Ana', 'token-secreto-de-ana'), b = await enter('2.2.2.2', code, 'Beto', 'token-secreto-de-beto'); for (const x of [a, b]) x.send({ type: 'player.voice', voice: 'open' });
      await a.until(() => a.got.some((m) => JSON.stringify(m).includes('"voice":"open"'))); const idA = a.last('hello')!.you, idB = b.last('hello')!.you; await new Promise((r) => setTimeout(r, 200));
      b.send({ type: 'voice.signal', to: idA, data: { n: 'x', kind: 'ice', candidate: 'candidate: 2.2.2.2', mid: '0', line: 0 } } as never);
      b.ws.send(Buffer.concat([Buffer.from([1]), Buffer.from(idA, 'latin1'), Buffer.alloc(640, 7)])); await a.until(() => a.bin.length); assert.equal(a.bin[0].toString('latin1', 0, 8), idB);
      assert.ok(!JSON.stringify(a.got).includes('2.2.2.2')); assert.ok(!b.last('rejected'));
      assert.equal(a.last('hello')!.state.host, ownerIn(code, 'token-secreto-de-ana')); assert.ok(!JSON.stringify(b.got).includes('token-secreto'));
      b.send({ type: 'room.kick', id: idA }); await b.until(() => b.last('rejected')); a.send({ type: 'room.kick', id: idB }); assert.equal((await b.until(() => b.last('bye'))).code, 4403); await a.until(() => a.last('outs')?.outs.length === 1);
      for (const [ip, token] of [['2.2.2.2', 'token-secreto-de-beto'], ['9.9.9.9', 'token-secreto-de-beto'], ['2.2.2.2', 'token-nuevo-de-beto-2']]) assert.equal((await enter(ip, code, 'Beto', token)).last('bye')?.code, 4403, `${ip} ${token}`);
      const caro = await enter('3.3.3.3', code, 'Caro', 'token-secreto-de-caro'); assert.ok(caro.last('joined'));
      a.send({ type: 'room.pardon', owner: a.last('outs')!.outs[0].owner }); await a.until(() => a.last('outs')?.outs.length === 0); assert.ok((await enter('2.2.2.2', code, 'Beto', 'token-secreto-de-beto')).last('joined'));
    }
  } finally { await app.close(); await rm(dir, { recursive: true, force: true }); }
});
