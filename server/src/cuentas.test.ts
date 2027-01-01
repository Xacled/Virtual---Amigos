import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Me } from '@la-ofi/core';
import { createApp } from './app';
import { doorsFrom } from './cuentas';
import { Rooms } from './rooms';

const look = { skin: 0, hair: 0, style: 0, outfit: 0, color: 0 }, ANA = 'codigo-de-ana-0001', BETO = 'codigo-de-beto-001';
/** Un Google y un Discord de mentira: el permiso que dan es el número de la persona. */
async function fake() {
  const http = createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += c; const q = new URLSearchParams(body), code = q.get('code') ?? '';
    res.setHeader('content-type', 'application/json');
    if (req.url === '/yo') return void res.end(JSON.stringify({ id: req.headers.authorization!.slice(7) }));
    if (q.get('client_secret') !== 'secreta' || code === 'malo') { res.statusCode = 400; return void res.end('{}'); }
    res.end(JSON.stringify({ access_token: code, id_token: `x.${Buffer.from(JSON.stringify({ sub: code, aud: code === 'ajeno' ? 'otro-juego' : 'juego' })).toString('base64url')}.x` }));
  });
  await new Promise<void>((r) => http.listen(0, '127.0.0.1', r)); return { http, url: `http://127.0.0.1:${(http.address() as AddressInfo).port}` };
}

test('sin las dos claves no hay botón', () => {
  assert.deepEqual(Object.keys(doorsFrom({ GOOGLE_CLIENT_ID: 'a', DISCORD_CLIENT_ID: 'b', DISCORD_CLIENT_SECRET: 'c' })), ['discord']);
});

test('con una cuenta se sigue en otro dispositivo, y nadie se queda con la de otro', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ofi-')), f = await fake(), door = { id: 'juego', secret: 'secreta', ask: `${f.url}/permiso`, scope: 'x', swap: `${f.url}/cambio`, who: `${f.url}/yo` };
  let base = ''; const start = async () => { const a = await createApp({ rooms: new Rooms(dir), doors: { google: door, discord: door }, base: 'https://juego.test' }); await new Promise<void>((r) => a.http.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${(a.http.address() as AddressInfo).port}`; return a; };
  let app = await start();
  const post = (path: string, body: object, cookie = '') => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
  const me = async (token: string, name?: string) => (await (await post('/api/me', { token, ...(name && { name, look }) })).json()) as Me;
  const leave = async (d: string, token: string, room?: string) => { const r = await post('/api/cuenta/salir', { door: d, token, room }), { url } = (await r.json()) as { url: string }; return { url: new URL(url), set: r.headers.get('set-cookie')!, cookie: r.headers.get('set-cookie')!.split(';')[0] }; };
  const back = async (d: string, q: string, cookie: string) => (await fetch(`${base}/api/cuenta/${d}?${q}`, { redirect: 'manual', headers: { cookie } })).headers.get('location')!;
  const enter = async (d: string, token: string, who: string) => { const t = await leave(d, token); assert.equal(await back(d, `code=${who}&state=${t.url.searchParams.get('state')}`, t.cookie), '/?cuenta=si'); const r = await post('/api/cuenta/recibir', {}, t.cookie); return (await r.json()) as { token: string; keep: boolean }; };
  try {
    await me(ANA, 'Ana'); assert.equal((await me(ANA)).link, null); assert.deepEqual((await me(ANA)).doors, ['google', 'discord']);
    // La primera vez, la cuenta se queda con el personaje de ese navegador.
    assert.deepEqual(await enter('google', ANA, '111'), { token: ANA, keep: false, door: 'google' }); assert.equal((await me(ANA)).link, 'google');
    // Desde otro dispositivo vuelve Ana, y se avisa que ahí había alguien más.
    await me(BETO, 'Beto'); const other = await enter('google', BETO, '111'); assert.equal(other.token, ANA); assert.equal(other.keep, true); assert.equal((await me(other.token)).profile!.name, 'Ana');
    assert.equal((await me(BETO)).link, null);
    // Cada personaje es de una sola cuenta: otro Google, o un Discord, en el navegador de Ana no se lo llevan.
    for (const [d, who] of [['google', '222'], ['discord', '111']] as const) { const guest = await enter(d, ANA, who); assert.notEqual(guest.token, ANA); assert.equal((await me(guest.token)).profile, null); assert.equal(guest.keep, false); assert.equal((await me(ANA)).link, 'google'); }

    // Solo sirve en el navegador que empezó, con su sello, y una sola vez.
    const t = await leave('google', BETO, 'AAAAAA'), state = t.url.searchParams.get('state');
    assert.match(t.set, /HttpOnly; SameSite=Lax.*Secure/); assert.equal(t.url.searchParams.get('redirect_uri'), 'https://juego.test/api/cuenta/google'); assert.ok(!t.url.href.includes(BETO));
    assert.equal(await back('google', `code=333&state=${state}`, ''), '/?cuenta=no'); assert.equal(await back('google', 'code=333&state=otro', t.cookie), '/?cuenta=no&sala=AAAAAA'); assert.equal(await back('discord', `code=333&state=${state}`, t.cookie), '/?cuenta=no&sala=AAAAAA');
    assert.equal((await post('/api/cuenta/recibir', {}, t.cookie)).status, 404);
    assert.equal(await back('google', `code=333&state=${state}`, t.cookie), '/?cuenta=si&sala=AAAAAA'); assert.equal(await back('google', `code=444&state=${state}`, t.cookie), '/?cuenta=no&sala=AAAAAA');
    assert.equal((await post('/api/cuenta/recibir', {}, t.cookie)).status, 200); assert.equal((await post('/api/cuenta/recibir', {}, t.cookie)).status, 404);
    // Si dice que no, el permiso no sirve o es para otro juego, no entra.
    for (const q of ['error=access_denied', 'code=malo', 'code=ajeno']) { const x = await leave('google', BETO); assert.equal(await back('google', `${q}&state=${x.url.searchParams.get('state')}`, x.cookie), '/?cuenta=no'); assert.equal((await post('/api/cuenta/recibir', {}, x.cookie)).status, 404); }
    assert.equal((await post('/api/cuenta/salir', { door: 'constructor', token: ANA })).status, 400); assert.equal((await post('/api/cuenta/salir', { door: 'google', token: 'x' })).status, 400);

    // Después de reiniciar sigue todo, y en el disco no queda el número de nadie.
    await app.close(); app = await start(); assert.equal((await me(ANA)).link, 'google'); assert.equal((await enter('google', BETO.replace('1', '2'), '111')).token, ANA);
    assert.ok(!/111|222|333/.test(Object.keys(JSON.parse(await readFile(join(dir, 'cuentas.json'), 'utf8'))).join().replace(/[a-f0-9]{32}/g, '')));
  } finally { await app.close(); f.http.close(); f.http.closeAllConnections(); await rm(dir, { recursive: true, force: true }); }
});
