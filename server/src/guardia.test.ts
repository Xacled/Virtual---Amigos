import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { type IncomingMessage, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { People } from '@la-ofi/core';
import { WebSocket } from 'ws';
import { createApp } from './app';
import { type Check, Limit, checkFrom, visitorOf } from './guardia';
import { Rooms } from './rooms';

const look = { skin: 0, hair: 0, style: 0, outfit: 0, color: 0 };
async function up(dir: string, check?: Check) {
  const rooms = new Rooms(dir), app = await createApp({ rooms, check, behindProxy: true }); await new Promise<void>((r) => app.http.listen(0, '127.0.0.1', r));
  const base = `127.0.0.1:${(app.http.address() as AddressInfo).port}`, post = (path: string, body: object, ip = '1.1.1.1') => fetch(`http://${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify(body) });
  const dial = (code: string, ip: string) => new Promise<WebSocket | null>((ok) => { const ws = new WebSocket(`ws://${base}/ws?sala=${code}&pasos`, { headers: { 'cf-connecting-ip': ip } }); ws.on('error', () => ok(null)); ws.on('open', () => ok(ws)); });
  return { rooms, app, base, post, dial };
}

test('reconoce de dónde viene cada uno, sin creerle lo que inventa', () => {
  const from = (headers: object, proxy = true) => visitorOf({ headers, socket: { remoteAddress: '::ffff:9.9.9.9' } } as unknown as IncomingMessage, proxy);
  assert.equal(from({ 'cf-connecting-ip': '5.5.5.5', 'x-forwarded-for': '6.6.6.6, 10.0.0.1' }), '5.5.5.5'); assert.equal(from({ 'x-forwarded-for': 'inventada, 7.7.7.7' }), '7.7.7.7');
  assert.equal(from({ 'cf-connecting-ip': '5.5.5.5' }, false), '9.9.9.9');
  assert.equal(from({ 'cf-connecting-ip': '2001:db8:0:1:aaaa::1' }), from({ 'cf-connecting-ip': '2001:db8::1:bbbb:0:0:2' })); assert.notEqual(from({ 'cf-connecting-ip': '2001:db8:0:1::1' }), from({ 'cf-connecting-ip': '2001:db8:0:2::1' }));
  const l = new Limit(2, 1000); assert.deepEqual([l.ok('a', 0), l.ok('a', 1), l.ok('a', 2), l.ok('b', 2), l.ok('a', 1001)], [true, true, false, true, true]);
  assert.equal(checkFrom({ TURNSTILE_SITE_KEY: 'x' }), undefined);
});

test('por más personajes vacíos que creen, el de quien jugó no se borra', () => {
  const people = new People(); people.ensure('real', 'Ana', look, 1).wardrobe.push('extra-1');
  for (let i = 0; i < 5200; i++) people.ensure(`bot${i}`, 'Bot', look, 1000 + i);
  assert.ok(people.get('real')); assert.ok(people.size <= 5000);
});

test('un solo visitante no puede llenar el juego', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), { rooms, app, base, post, dial } = await up(dir), open: WebSocket[] = [];
  try {
    const codes: string[] = []; let no = 0; for (let i = 0; i < 20; i++) { const r = await post('/api/rooms', { name: 'x' }); if (r.status === 201) codes.push(((await r.json()) as { code: string }).code); else { assert.equal(r.status, 429); no++; } }
    assert.equal(codes.length, 12); assert.equal(no, 8); assert.equal((await post('/api/rooms', { name: 'x' }, '2.2.2.2')).status, 201, 'a los demás no les afecta');
    // Crear personajes por adentro de la sala, cambiando de código en la misma conexión.
    const a = (await dial(codes[0], '3.3.3.3'))!; open.push(a); for (let i = 0; i < 100; i++) a.send(JSON.stringify({ type: 'player.join', name: 'Bot', look, token: `codigo-de-bot-${String(i).padStart(6, '0')}` }));
    await new Promise((r) => setTimeout(r, 300)); assert.ok(rooms.people.size <= 40, `${rooms.people.size}`);
    const many = await Promise.all(Array.from({ length: 30 }, () => dial(codes[1], '4.4.4.4'))); open.push(...many.filter((x) => !!x)); assert.equal(many.filter(Boolean).length, 20);
    open.at(-1)!.close(); await new Promise((r) => setTimeout(r, 100)); const again = await dial(codes[2], '4.4.4.4'); assert.ok(again, 'al irse uno hay lugar'); open.push(again);
    const asks: number[] = []; while (asks.length < 320) asks.push(...(await Promise.all(Array.from({ length: 20 }, () => fetch(`http://${base}/api/rooms`, { headers: { 'cf-connecting-ip': '5.5.5.5' } }).then(async (r) => { await r.text(); return r.status; }))))); assert.equal(asks.filter((s) => s === 429).length, 20);
    const page = await fetch(`http://${base}/api/health`, { headers: { 'cf-connecting-ip': '5.5.5.5' } }); assert.equal(page.status, 200, 'el control de Render siempre pasa'); assert.match(page.headers.get('content-security-policy')!, /frame-ancestors/);
    // Al día se borran las que nadie usó: no la que tiene gente ni aquella en la que jugaron.
    await rooms.sweep((c) => c === codes[1], Date.now() + 25 * 3_600_000); assert.ok(await rooms.get(codes[0])); assert.ok(await rooms.get(codes[1])); assert.equal(await rooms.get(codes[5]), null);
    assert.ok(!(await readdir(dir)).includes(`${codes[5]}.json`));
  } finally { open.forEach((w) => w.terminate()); await app.close(); await rm(dir, { recursive: true, force: true }); }
});

test('con el control de Cloudflare, sin su permiso no se crea nada', async () => {
  let broken = false; const cf = createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; const f = new URLSearchParams(b); if (broken) return void r.destroy(); r.end(JSON.stringify({ success: f.get('secret') === 's' && f.get('response') === 'persona' })); });
  await new Promise<void>((r) => cf.listen(0, '127.0.0.1', r));
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), { rooms, app, post, dial } = await up(dir, { site: 'publica', secret: 's', url: `http://127.0.0.1:${(cf.address() as AddressInfo).port}` }), token = 'codigo-de-ana-0001';
  try {
    for (const human of [undefined, 'bot', 'x'.repeat(3000), 7]) { assert.equal((await post('/api/rooms', { name: 'x', human })).status, 403); assert.equal((await post('/api/me', { token, name: 'Ana', look, human })).status, 403); }
    assert.equal(rooms.people.size, 0); const r = await post('/api/rooms', { name: 'x', human: 'persona' }); assert.equal(r.status, 201); const { code } = (await r.json()) as { code: string };
    const ws = (await dial(code, '1.1.1.1'))!; let said = ''; ws.on('message', (d) => { said += d; }); ws.send(JSON.stringify({ type: 'player.join', name: 'Ana', look, token })); await new Promise((x) => setTimeout(x, 150)); assert.match(said, /Crea tu personaje primero/); ws.terminate();
    const me = await post('/api/me', { token, name: 'Ana', look, human: 'persona' }); assert.equal(me.status, 200); const body = await me.text(); assert.match(body, /"check":"publica"/);
    assert.equal((await post('/api/me', { token, name: 'Anita', look })).status, 200, 'cambiar el propio no lo pide');
    broken = true; assert.equal((await post('/api/rooms', { name: 'x', human: 'algo' })).status, 201, 'si Cloudflare se cae, se juega igual');
  } finally { await app.close(); cf.close(); cf.closeAllConnections(); await rm(dir, { recursive: true, force: true }); }
});
