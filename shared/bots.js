// Bot players. They read only what their faction can see and press the same buttons a human does.
import { WEAPONS, GADGET_IDS } from './config.js';
import { SPAWN, dist } from './map.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export function stepBots(game, dt) {
  for (const h of game.heroes) if (h.bot) {
    h.ai.think = (h.ai.think ?? Math.random() * 0.3) - dt;
    if (h.ai.think <= 0) { h.ai.think = rnd(0.16, 0.28); think(game, h); }
    steer(game, h);
  }
}

// One shared call per faction, so bots group up for pushes and bosses.
function plan(game, team) {
  const tm = game.teams[team]; if (tm.plan && tm.plan.until > game.t) return tm.plan;
  const alive = game.heroes.filter((h) => h.team === team && !h.dead).length, foes = game.heroes.filter((h) => h.team !== team && !h.dead).length;
  let p = { kind: 'spread', until: game.t + 14 };
  const boss = game.camps.filter((c) => c.mob && (c.type === 'dragon' || c.type === 'titan')), roll = Math.random();
  if (game.t > 200 && boss.length && alive >= 4 && roll < 0.4) {
    const c = boss[(Math.random() * boss.length) | 0]; p = { kind: 'boss', mob: c.mob, until: game.t + 45 };
  } else if (game.t > 150 && alive >= 3 && (roll < 0.8 || alive > foes + 1)) {
    let best = null, bs = 1e9; const standing = game.standing(1 - team);
    for (const b of game.bases) {
      if (b.team === team || !b.alive || (b.type === 'main' && standing > 2)) continue;
      const s = dist(b, SPAWN[team]) + rnd(0, 70) + b.core.hp / b.core.maxHp * 30 + (b.type === 'main' ? -90 : 0);
      if (s < bs) { bs = s; best = b; }
    }
    if (best) p = { kind: 'push', base: best, until: game.t + 40 };
  }
  return (tm.plan = p);
}

const BUILD = { tank: ['vest', 'rations', 'boots', 'tier', 'battery', 'drill', 'tier'], attacker: ['trigger', 'blade', 'boots', 'tier', 'fangs', 'vest', 'tier'], power: ['battery', 'blade', 'boots', 'tier', 'rations', 'trigger', 'tier'], medic: ['boots', 'rations', 'battery', 'tier', 'vest', 'fangs', 'tier'], support: ['boots', 'drill', 'vest', 'tier', 'rations', 'battery', 'tier'] };
function think(game, h) {
  const A = h.ai, I = h.input, t = game.t; I.use = false; I.atk = false; I.auto = false;
  if (t > (A.shop || 0) && game.atBench(h)) { // at the workbench: buy the next item on the role's list if the parts are there
    A.shop = t + 1; const list = BUILD[h.role], next = list.find((i) => i === 'tier' ? h.tier < 2 : !h.items.includes(i));
    if (next && (next !== 'tier' || h.items.length >= 2)) h.acts.push({ k: 'buy', v: next });
  }
  if (h.dead) { A.goal = null; A.flee = false; return; }
  const frac = h.hp / h.maxHp, P = plan(game, h.team), home = SPAWN[h.team];
  const near = (R) => game.heroes.filter((u) => !u.dead && dist(u, h) < R);
  const foes = near(19).filter((u) => u.team !== h.team && game.sees(h.team, u)).sort((a, b) => dist(a, h) - dist(b, h)), mates = near(17).filter((u) => u.team === h.team);
  const w = WEAPONS[h.weapons[h.cur].id], gun = h.weapons[1];
  if (h.weapons[h.cur].dur < 35 && game.carried(h) > 3) h.acts.push({ k: 'fix' });
  if (gun && h.cur === 0 && gun.dur > 5) { if (gun.clip > 0 || gun.spare > 0 || h.res[WEAPONS[gun.id].refill] >= 1) h.acts.push({ k: 'swap' }); }
  const tower = game.structs.find((s) => !s.dead && s.team !== h.team && s.def.dmg && dist(s, h) < s.def.range + 1.5);
  const thralls = game.mobs.filter((m) => m.leader === h.id).length;
  const ability = (k, at, v) => { I.ax = at.x; I.az = at.z; h.acts.push({ k, v }); };

  // 1. survive
  if (frac < (A.flee ? 0.7 : 0.22)) {
    A.flee = true; A.goal = { ...home };
    if (foes.length) {
      const f = foes[0], d = dist(f, h);
      shootAt(h, f, w, I);
      if (h.dodgeCd <= 0 && d < 10) h.acts.push({ k: 'dodge' });
      if (h.gadgets.smoke && d < 9) ability('gadget', h, 'smoke');
      else if (h.role === 'medic' && h.ultCd <= 0) ability('ult', h);
    } else if (!tower && t - h.lastHurt > 2.5 && dist(h, home) > 45) { A.goal = null; if (!h.recall) h.acts.push({ k: 'recall' }); }
    return;
  }
  A.flee = false;

  // 2. fight heroes when the numbers are fair
  const power = (l) => l.reduce((s, u) => s + u.hp / u.maxHp * (1 + u.lv * 0.12), 0), mine = power(mates) * 1.4 + thralls * 0.15, theirs = power(foes);
  const diving = foes.length && P.kind !== 'push' && mates.length < 4 && game.structs.some((s) => !s.dead && s.team !== h.team && s.def.dmg && dist(s, foes[0]) < s.def.range);
  if (foes.length && mine >= theirs && !diving && !(tower && mates.length < 3 && frac < 0.7)) {
    const score = (u) => u.hp / u.maxHp + dist(u, h) * 0.05, tgt = foes.reduce((a, b) => (score(b) < score(a) ? b : a)), d = dist(tgt, h) || 0.1;
    shootAt(h, tgt, w, I);
    const keep = w.range * (w.type === 'melee' ? 0.6 : 0.8), ux = (h.x - tgt.x) / d, uz = (h.z - tgt.z) / d;
    if (t > (A.side || 0)) { A.side = t + rnd(0.6, 1.4); A.dir = Math.random() < 0.5 ? 1 : -1; }
    A.goal = d > keep ? { x: tgt.x, z: tgt.z } : { x: h.x + ux * 2 - uz * 3 * A.dir, z: h.z + uz * 2 + ux * 3 * A.dir };
    const weak = tgt.hp / tgt.maxHp, hurt = mates.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), h);
    if (h.ultCd <= 0) {
      const r = h.role;
      if ((r === 'tank' && d < 5.5 && (foes.length > 1 || frac < 0.6)) || (r === 'attacker' && d < 10 && weak < 0.8) || (r === 'power' && d < 14 && (foes.length > 1 || weak < 0.6))) ability('ult', tgt);
      else if ((r === 'medic' && hurt.hp / hurt.maxHp < 0.6) || (r === 'support' && d < w.range + 1)) ability('ult', hurt);
    } else if (d < 13 && Math.random() < 0.07) { const g = ['flash', 'fire'].find((x) => h.gadgets[x]); if (g) ability('gadget', tgt, g); }
    if (h.dodgeCd <= 0 && (h.role === 'tank' ? d > 4 && d < 10 : d < 5) && Math.random() < 0.4) h.acts.push({ k: 'dodge' });
    return;
  }
  if (foes.length && dist(foes[0], h) < 13 && mine < theirs * 0.8) { A.goal = { ...home }; shootAt(h, foes[0], w, I); return; }

  // 3. assemble gadgets from spare parts, and drop traps while walking
  if (Math.random() < 0.05) { const g = GADGET_IDS[(Math.random() * 6) | 0]; if (!h.gadgets[g] || ['spikes', 'snare', 'mine'].includes(g)) ability('gadget', h, g); }

  // 4. defend a building that is being hit
  const hit = game.structs.filter((s) => !s.dead && s.team === h.team && s.base && t - s.lastHurt < 4).sort((a, b) => dist(a, h) - dist(b, h))[0];
  if (hit && dist(hit, h) < (P.kind === 'push' ? 70 : 130)) {
    const e = game.heroes.find((u) => u.team !== h.team && !u.dead && game.sees(h.team, u) && dist(u, hit) < 18) || game.mobs.find((m) => m.team === 1 - h.team && dist(m, hit) < 12);
    A.goal = e ? { x: e.x, z: e.z } : { x: hit.x, z: hit.z };
    if (e) { shootAt(h, e, w, I); return; }
  }

  // 5. repair, upgrade and deliver when standing in the right place
  const carry = game.carried(h), c = h.prompt;
  if (c && !c.need && c.k !== 'swap' && carry >= 1 && (c.k !== 'invest' || carry >= 3 || A.giving)) { A.giving = carry > 1; I.use = true; A.goal = null; return; }
  A.giving = false;
  if (carry > h.def.carry * (h.role === 'support' ? 0.4 : 0.75)) {
    const tm = game.teams[h.team], broken = (b) => b.towers.find((x) => x.dead || x.hp < x.maxHp * 0.7);
    const cost = (b) => dist(b, h) - (b.type === 'main' && tm.lost > tm.bought ? 60 : 0);
    const g = game.bases.filter((b) => b.team === h.team && b.alive && b.type !== 'mid' && (b.type === 'main' || b.level < 3 || broken(b))).sort((a, b) => cost(a) - cost(b))[0];
    if (g && (dist(g, h) < 70 || P.kind === 'spread')) { const tw = broken(g) || g.core; toward(h, tw, tw.r + 1.8); return; }
  }

  // 6. shared plan
  if (P.kind === 'boss' && P.mob.dead) game.teams[h.team].plan = null;
  else if (P.kind === 'boss' && frac > 0.5) {
    const m = P.mob, d = dist(m, h), group = mates.filter((u) => dist(u, m) < 26).length;
    if (d > 20 || group >= 3) { if (d - m.r < w.range) { A.goal = null; shootAt(h, m, w, I); if (h.ultCd <= 0 && h.role !== 'tank') ability('ult', m); } else toward(h, m, m.r + w.range * 0.75); } else A.goal = null;
    return;
  }
  if (P.kind === 'push' && !P.base.alive) game.teams[h.team].plan = null;
  else if (P.kind === 'push') {
    const alive = P.base.towers.filter((x) => !x.dead), list = alive.length ? alive : [P.base.core], s = list.reduce((a, b) => (dist(b, h) < dist(a, h) ? b : a)), d = dist(s, h) - s.r;
    if (d < 24 && d > w.range && mates.length < 3 && thralls < 4) { A.wait = A.wait || t; if (t - A.wait < 9) { A.goal = null; engage(game, h, w, I, A); return; } } else A.wait = 0; // wait for the group
    if (frac < 0.48 && t - h.lastHurt < 1.5) { A.goal = { ...home }; return; }
    if (d < w.range) {
      A.goal = null; shootAt(h, s, w, I);
      if (h.ultCd <= 0 && (h.role === 'support' || h.role === 'attacker')) ability('ult', s); else if (h.gadgets.fire && Math.random() < 0.2) ability('gadget', s, 'fire');
    } else { toward(h, s, s.r + w.range * 0.8); engage(game, h, w, I, A, true); }
    return;
  }

  // 7. roam: scavenge, hunt camps, capture yards, recruit the swarm
  if (engage(game, h, w, I, A)) return;
  if (!A.job || A.job.until < t || A.job.done()) A.job = chooseJob(game, h);
  if (!A.job) return;
  A.goal = { x: A.job.x(), z: A.job.z() };
  const m = A.job.mob;
  if (m) { if (dist(m, h) - m.r < w.range) { shootAt(h, m, w, I); A.goal = null; } } else if (A.job.hold && dist(h, A.goal) < 3) A.goal = null;
}

function engage(game, h, w, I, A, keepMoving) {
  let best = null, bd = 1e9;
  for (const u of game.foes(h, h.x, h.z, w.range + 2)) {
    if (u.kind === 'hero' || !game.sees(h.team, u) || (u.camp && !u.foe) || (u.kind === 'struct' && u.r > 1.5 && h.lv < 5)) continue;
    const d = dist(u, h); if (d < bd) { bd = d; best = u; }
  }
  if (!best) return false;
  shootAt(h, best, w, I);
  if (!keepMoving) A.goal = bd - best.r > w.range * 0.9 ? { x: best.x, z: best.z } : null;
  return true;
}

function chooseJob(game, h) {
  const opts = [], t = game.t, S = SPAWN[h.team], mid = h.role === 'tank' || h.role === 'power';
  const danger = (x, z) => game.structs.some((s) => !s.dead && s.team !== h.team && s.def.dmg && Math.hypot(s.x - x, s.z - z) < s.def.range + 2);
  const add = (score, o) => {
    const x = o.x(), z = o.z(); if (danger(x, z)) return;
    opts.push([score - Math.hypot(x - h.x, z - h.z) * 0.55 - Math.hypot(x - S.x, z - S.z) * 0.06 + rnd(0, 14), { until: t + 22, ...o }]);
  };
  const full = game.carried(h) > h.def.carry * 0.85;
  for (const p of game.pickups) {
    if ((full && p.type === 'res') || (p.type === 'weapon' && h.weapons[1])) continue;
    add(p.type === 'weapon' ? 42 : 14 + p.n * 2 + (h.role === 'support' ? 10 : 0), { x: () => p.x, z: () => p.z, done: () => !game.pickups.includes(p) });
  }
  for (const c of game.camps) if (c.mob && c.type !== 'dragon' && c.type !== 'titan' && (h.lv >= 2 || h.role === 'tank')) {
    const m = c.mob; add(h.role === 'medic' ? 30 : 44, { mob: m, x: () => m.x, z: () => m.z, done: () => m.dead });
  }
  for (const d of game.depots) if (d.owner !== h.team) add(50, { hold: true, x: () => d.x, z: () => d.z, done: () => d.owner === h.team });
  const gob = game.mobs.filter((m) => m.team === 2 && !m.camp);
  if (gob.length) add(mid ? 60 : 32, { x: () => gob[0].x, z: () => gob[0].z, done: () => gob.every((m) => m.dead || m.team !== 2) });
  if (h.role === 'medic') { const m = game.heroes.find((x) => x.team === h.team && x.role === 'attacker'); if (!m.dead) add(40, { x: () => m.x + (h.team ? -3 : 3), z: () => m.z + (h.team ? 2.5 : -2.5), done: () => m.dead }); }
  opts.sort((a, b) => b[0] - a[0]);
  return opts.length ? opts[0][1] : null;
}

function toward(h, s, R) { const dx = h.x - s.x, dz = h.z - s.z, d = Math.hypot(dx, dz) || 1; h.ai.goal = { x: s.x + dx / d * R, z: s.z + dz / d * R }; }
function shootAt(h, u, w, I) { I.aim = Math.atan2(u.z - h.z, u.x - h.x); I.ax = u.x; I.az = u.z; I.atk = dist(u, h) - u.r < w.range + 0.3; }

function steer(game, h) {
  const I = h.input, g = h.ai.goal; I.mx = I.mz = 0;
  if (h.dead || !g || h.recall || Math.hypot(g.x - h.x, g.z - h.z) < 0.8) return;
  if (game.walk(h, g.x, g.z, 0, 0)) { I.mx = h.ai.dx; I.mz = h.ai.dz; if (!I.atk) I.aim = Math.atan2(I.mz, I.mx); }
}
