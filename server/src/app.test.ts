import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { ClientMessage, ServerMessage } from '@la-ofi/core';
import { WebSocket } from 'ws';
import { createApp } from './app';
import { Rooms } from './rooms';

const look = { skin: 0, hair: 0, style: 0, outfit: 0, color: 0 };
async function up(dir: string) {
  const app = await createApp({ rooms: new Rooms(dir), songTitle: async () => 'Un tema' });
  await new Promise<void>((r) => app.http.listen(0, '127.0.0.1', r));
  return { app, base: `127.0.0.1:${(app.http.address() as AddressInfo).port}` };
}
function connect(base: string, code: string, origin?: string) {
  const ws = new WebSocket(`ws://${base}/ws?sala=${code}`, { origin }), got: ServerMessage[] = []; let closed = 0;
  ws.on('message', (d) => got.push(JSON.parse(String(d)))); ws.on('close', (c) => { closed = c; }); ws.on('error', () => {});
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
    const s = b.last('state')!.state; assert.equal(s.chat[0].text, 'hola'); assert.equal(s.desks[0].title, 'Jefa');
    b.ws.close(); await a.until(() => a.last('players')?.players.length === 1);
    assert.ok(!c.last('state') && c.last('players')!.players.length === 1, 'las salas no se mezclan');
    assert.ok(!JSON.stringify(a.got).includes('token-secreto'), 'la clave no se comparte');
    await app.close();

    ({ app, base } = await up(dir));
    const d = connect(base, code), h = await d.until(() => d.last('hello'));
    assert.equal(h.state.name, 'Los pibes'); assert.equal(h.state.desks[0].name, 'Ana'); assert.equal(h.state.playlist.length, 1);
    // Con la misma clave recupera su puesto
    d.send({ type: 'player.join', name: 'Anita', look, token: 'token-secreto-de-ana' });
    assert.equal((await d.until(() => d.last('joined'))).owner, h.state.desks[0].owner);
    await d.until(() => d.last('state')?.state.desks[0].name === 'Anita');
    await app.close();
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('rechaza salas que no existen, sitios ajenos y abusos', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), { app, base } = await up(dir);
  try {
    const x = connect(base, 'ZZZZZZ'); assert.equal(await x.until(() => x.closed()), 4404);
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
