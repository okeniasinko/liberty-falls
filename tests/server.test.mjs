// Starts the real server on a spare port and joins it with ordinary clients.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
const PORT = 4188; let srv; const wait = (t) => new Promise((r) => setTimeout(r, t));
before(async () => { srv = spawn(process.execPath, ['server/index.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, PORT } }); await new Promise((r) => srv.stdout.once('data', r)); });
after(() => srv.kill());
async function client(room, hello) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/?room=${room}`), c = { ws, n: 0, send: (o) => ws.send(typeof o === 'string' ? o : JSON.stringify(o)) };
  ws.on('message', (r) => { const d = JSON.parse(r); if (d.m === 's') { c.snap = d; c.n++; c.bytes = r.length; } else c[d.m] = d; });
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); if (hello) c.send({ m: 'join', ...hello }); await wait(80); return c;
}
test('two players share one match and can move', async () => {
  const a = await client('duo', { name: 'Ann<b>', team: 0, role: 'attacker' }), b = await client('duo', { name: 'Bea', team: 0, role: 'tank' }); await wait(300);
  assert.ok(a.lobby.slots.some((s) => s.name === 'Annb' && !s.bot)); assert.ok(a.snap.u.some((u) => u[0] === b.init.me), 'team mates see each other');
  const x = a.snap.me.x, z = a.snap.me.z; for (let q = 1; q < 25; q++) { a.send({ m: 'i', q, x: -1, z: 1, a: 2, ax: 0, az: 0 }); await wait(33); } await wait(100);
  assert.ok(Math.hypot(a.snap.me.x - x, a.snap.me.z - z) > 2); assert.ok(a.snap.me.q > 0); const n = a.n; await wait(1000); assert.ok(a.n - n >= 13 && a.n - n <= 17, `snapshots a second: ${a.n - n}`); assert.ok(a.bytes < 12000, `${a.bytes} bytes`);
  b.ws.close(); await wait(150); assert.ok(a.lobby.slots.filter((s) => !s.bot).length === 1, 'a bot takes the empty seat'); a.ws.close();
});
test('ten seats, and the eleventh player is told the match is full', async () => {
  const l = []; for (let i = 0; i < 11; i++) l.push(await client('crowd', { name: 'p' + i }));
  assert.equal(new Set(l.slice(0, 10).map((c) => c.init.me)).size, 10); assert.ok(l[10].full); assert.equal(l.slice(0, 10).filter((c) => c.init.team === 0).length, 5); l.forEach((c) => c.ws.close());
});
test('bad messages and addresses do not break the match', async () => {
  const c = await client('bad', { name: { a: 1 }, team: 'x', role: '__proto__' });
  for (const m of ['{{{', 'null', '[]', { m: 'i', x: 'a', z: 1e99, a: null }, { m: 'act', k: 'gadget', v: '__proto__' }, { m: 'act', k: 'buy', v: 'constructor' }, { m: 'act' }]) c.send(m);
  await wait(300); assert.ok(Number.isFinite(c.snap.me.x)); c.ws.close();
  const odd = new WebSocket(`ws://127.0.0.1:${PORT}//`); odd.on('error', () => {}); await wait(200); odd.close();
  for (const p of ['/package.json', '/server/index.js', '/client/..%2fpackage.json', '/%']) assert.equal((await fetch(`http://127.0.0.1:${PORT}${p}`)).status, 404, p);
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/`)).status, 200);
});
