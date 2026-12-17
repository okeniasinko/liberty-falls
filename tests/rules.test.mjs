// Checks the match rules directly, without a browser or server.  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../shared/sim.js';
import { TICK, ROLE_IDS, GADGET_IDS, RULES, GADGETS } from '../shared/config.js';
import { wallDist, riverDist } from '../shared/map.js';

const run = (g, s) => { for (let i = 0; i < s / TICK; i++) g.step(TICK); };
const hero = (g, team, role) => g.heroes.find((h) => h.team === team && h.role === role);
const put = (h, x, z) => { h.x = x; h.z = z; };
// A quiet arena: nobody else around, no monsters, open ground.
function arena() {
  const g = new Game(); for (const c of g.camps) c.at = 1e9; g.mobs.length = 0; g.nextSwarm = 1e9; g.pickups.length = 0;
  for (const h of g.heroes) put(h, h.team ? -100 : 100, h.team ? 100 : -100);
  let spot; for (let x = -70; x < 70 && !spot; x += 3) for (let z = -70; z < 70; z += 3) if (wallDist(x, z) > 9 && riverDist(x, z) > 9 && g.structs.every((s) => Math.hypot(s.x - x, s.z - z) > 26)) { spot = [x, z]; break; }
  assert.ok(spot, 'the map has open ground'); return { g, x: spot[0], z: spot[1] };
}

for (const role of ROLE_IDS) test(`${role}: attack, dodge, ultimate, gadgets, death and respawn`, () => {
  const { g, x, z } = arena(), h = hero(g, 0, role), foe = hero(g, 1, 'tank'), mate = hero(g, 0, 'tank' === role ? 'medic' : 'tank');
  put(h, x, z); put(foe, x + 3, z); put(mate, x, z + 3); run(g, 0.3);
  Object.assign(h.input, { aim: 0, ax: foe.x, az: foe.z, atk: true }); let hp = foe.hp; run(g, 1.5); assert.ok(foe.hp < hp, 'attack does damage'); h.input.atk = false;
  mate.hp = mate.maxHp * 0.4; hp = foe.hp; const low = mate.hp; h.ultCd = 0; h.acts.push({ k: 'ult' }); run(g, 2.8); assert.ok(h.ultCd > 0);
  if (role === 'medic') assert.ok(mate.hp > low + 100, 'the medic heals'); else assert.ok(foe.hp < hp || foe.dead, 'the ultimate does damage');
  const at = [h.x, h.z]; h.dodgeCd = 0; h.stunUntil = 0; h.input.aim = Math.PI; h.acts.push({ k: 'dodge' }); run(g, 0.5); assert.ok(h.dodgeCd > 0); assert.ok(Math.hypot(h.x - at[0], h.z - at[1]) > 2, 'the dodge moves you');
  for (const k of GADGET_IDS) { h.gadgets[k] = 1; h.acts.push({ k: 'gadget', v: k }); run(g, 0.1); assert.equal(h.gadgets[k], 0, k); }
  h.safeUntil = h.shield = 0; g.hurt(h, 1e6, foe); assert.ok(h.dead); run(g, h.respawnTime + 0.2); assert.ok(!h.dead && h.hp === h.maxHp);
});

test('cooldowns shrink as you level', () => { const { g } = arena(), h = g.heroes[0], a = g.cdMul(h); h.lv = 10; assert.ok(g.cdMul(h) < a); });

test('a lost base adds 3 s to respawn and weakens the main base; deliveries undo the penalty', () => {
  const { g } = arena(), h = hero(g, 1, 'power'), foe = hero(g, 0, 'tank'), main = g.base(1, 'main').core;
  const respawn = () => { g.killHero(h, foe, 0); return h.respawnTime; }, dent = () => { const a = main.hp; main.shield = 0; g.hurt(main, 100, foe); return a - main.hp; };
  const r0 = respawn(), d0 = dent(); g.hurt(g.base(1, 'farm').core, 1e9, foe); g.base(1, 'farm').towers.forEach((t) => g.hurt(t, 1e9, foe)); if (g.base(1, 'farm').alive) g.hurt(g.base(1, 'farm').core, 1e9, foe);
  assert.equal(g.teams[1].lost, 1); assert.equal(+(respawn() - r0).toFixed(3), 3); assert.ok(dent() > d0);
  g.addSupplies(1, RULES.buybackCost); assert.equal(+(respawn() - r0).toFixed(3), 0);
});

test('the mystic dragon gives the whole faction +0.8x base attack', () => {
  const { g } = arena(), h = hero(g, 0, 'attacker'), before = g.dmgMul(h), m = g.addMob('dragon', -78, -78); m.camp = { again: 210 }; g.hurt(m, 1e9, h);
  assert.ok(Math.abs(g.dmgMul(h) - before - 0.8) < 1e-9); assert.ok(g.has(hero(g, 0, 'medic'), 'mystic')); assert.ok(!g.has(hero(g, 1, 'medic'), 'mystic'));
});

test('beaten swarm creatures join you, up to the limit', () => {
  const { g, x, z } = arena(), h = hero(g, 0, 'tank'); put(h, x, z);
  const l = []; for (let i = 0; i < RULES.maxThralls + 2; i++) { const m = g.addMob('goblin', x + 1, z); l.push(m); g.hurt(m, 1e6, h); }
  assert.equal(l.filter((m) => m.team === 0 && m.leader === h.id && !m.dead).length, RULES.maxThralls);
});

test('smoke hides you from enemies but not from your own side', () => {
  const { g, x, z } = arena(), a = hero(g, 0, 'attacker'), b = hero(g, 1, 'tank'); put(a, x, z); put(b, x + 10, z); run(g, 0.5); assert.ok(g.sees(0, b));
  b.gadgets.smoke = 1; b.input.ax = b.x; b.input.az = b.z; b.acts.push({ k: 'gadget', v: 'smoke' }); run(g, 2); assert.ok(!g.sees(0, b)); assert.ok(g.sees(1, b));
  assert.ok(!g.snapshot(a, []).u.some((u) => u[0] === b.id), 'the hidden hero is never sent to the enemy browser');
});

test('gadgets cost parts, and weapons wear out and can be repaired', () => {
  const { g, x, z } = arena(), h = hero(g, 0, 'attacker'); put(h, x, z); h.acts.push({ k: 'gadget', v: 'mine' }); run(g, 0.1); assert.equal(h.gadgets.mine, 0);
  Object.assign(h.res, GADGETS.mine.cost); h.acts.push({ k: 'gadget', v: 'mine' }); run(g, 0.1); assert.ok(h.gadgets.mine > 0);
  h.res.metal = 2; h.weapons[0].dur = 20; h.acts.push({ k: 'fix' }); run(g, 0.1); assert.equal(h.weapons[0].dur, 75);
});

test('a fallen tower can be rebuilt with supplies while its base stands', () => {
  const { g } = arena(), b = g.bases.find((q) => q.team === 0 && q.type === 'oil'), t = b.towers[0], h = hero(g, 0, 'support'); g.hurt(t, 1e9, hero(g, 1, 'tank')); assert.ok(t.dead);
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { put(h, t.x + Math.cos(a * 0.785) * (t.r + 1.5), t.z + Math.sin(a * 0.785) * (t.r + 1.5)); g.step(TICK); if (h.prompt?.k === 'rebuild') break; }
  assert.equal(h.prompt?.k, 'rebuild'); h.res.scrap = 12; h.input.use = true; run(g, 3); assert.ok(!t.dead);
});

test('destroying the main base wins the match', () => {
  const { g } = arena(), a = hero(g, 0, 'tank'); const b = g.base(1, 'main'); for (const t of b.towers) g.hurt(t, 1e9, a); g.hurt(b.core, 1e9, a); assert.equal(g.over?.winner, 0);
});
