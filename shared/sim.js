// Server-side match simulation. No rendering, no network: it can run headless for balance tests.
import {
  ROLES, ROLE_IDS, WEAPONS, FOUND_WEAPONS, GADGETS, GADGET_IDS, GADGET_MAX, ITEMS, ITEM_SLOTS, TIER_COST, TIER_DMG, BASE_HEAL, STRUCT,
  BASE_BONUS, BASE_UP_COST, RULES, MOBS, RES, MAX_LEVEL, xpNeed,
} from './config.js';
import { BASES, SPAWN, CAMPS, DRAGON, TITAN, SWARM, DEPOTS, WEAPON_SPOTS, Nav, dist, resolve, brushAt, wallDist } from './map.js';

const TAU = Math.PI * 2;
const angDiff = (a, b) => Math.abs(((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sumRes = (r) => RES.reduce((s, k) => s + r[k], 0);
const noRes = () => ({ energy: 0, scrap: 0, metal: 0, wires: 0, ammo: 0 });
// A weapon in hand: wear, rounds in the magazine, and spare rounds (null = endless).
const arm = (id, dur = 100) => { const w = WEAPONS[id]; return { id, dur, clip: w.mag || 0, spare: w.mag && w.spare !== undefined ? w.spare : null }; };
const BOSS = (u) => u.type === 'dragon' || u.type === 'titan';
export const BOT_NAMES = [['Rusty', 'Bolt', 'Cinder', 'Pike', 'Ash'], ['Brine', 'Harbor', 'Squall', 'Reef', 'Cobalt']];

export class Game {
  constructor() {
    this.t = 0; this.id = 1; this.over = null; this.events = [];
    this.heroes = []; this.mobs = []; this.structs = []; this.carts = []; this.projs = []; this.zones = []; this.traps = []; this.pickups = [];
    this.nav = new Nav();
    this.teams = [0, 1].map(() => ({ supplies: 0, lost: 0, bought: 0, city: 1, kills: 0, vision: new Set() }));
    this.bases = BASES.map((b, i) => {
      const base = { i, type: b.type, team: b.team, x: b.x, z: b.z, level: 1, invested: 0, alive: true, towers: [], nextCart: 25 + (i % 5) * 8, flow: b.type === 'main' || b.type === 'mid' ? 0 : BASE_HEAL.start / 4 };
      base.core = this.addStruct(b.type, b.team, b.x, b.z, base);
      base.towers = b.towers.map(([t, x, z]) => this.addStruct(t, b.team, x, z, base));
      return base;
    });
    this.depots = DEPOTS.map(([x, z], i) => ({ i, x, z, owner: 2, cap: 0, next: 0 }));
    for (let team = 0; team < 2; team++) ROLE_IDS.forEach((role, i) => this.heroes.push(this.makeHero(team, role, i)));
    this.camps = CAMPS.map(([type, x, z]) => ({ type, x, z, at: 20, mob: null }));
    this.camps.push({ type: 'dragon', ...DRAGON, at: MOBS.dragon.first, mob: null }, { type: 'titan', ...TITAN, at: MOBS.titan.first, mob: null });
    this.nextSwarm = 12; this.nextRes = 0; this.nextWeapon = 15; this.nextVision = 0;
    this.refreshNav();
    for (let i = 0; i < 46; i++) this.spawnResource();
  }

  // ---------- creation ----------
  addStruct(type, team, x, z, base) {
    const d = STRUCT[type];
    const s = { id: this.id++, kind: 'struct', type, team, x, z, r: d.r, hp: d.hp, maxHp: d.hp, def: d, base, atkCd: 0, blindUntil: 0, rebuilt: 0, dead: false, lastHurt: -99 };
    this.structs.push(s); return s;
  }
  makeHero(team, role, i) {
    const d = ROLES[role];
    const h = {
      id: this.id++, kind: 'hero', team, role, def: d, slot: i, name: BOT_NAMES[team][i], bot: true, x: 0, z: 0, r: 0.7, face: 0,
      lv: 1, xp: 0, hp: d.hp, maxHp: d.hp, dead: false, respawnAt: 0, shield: 0, shieldUntil: 0,
      input: { mx: 0, mz: 0, aim: 0, ax: 0, az: 0, atk: false, use: false, auto: false }, acts: [],
      atkCd: 0, dodgeCd: 0, ultCd: 12, dodgeMax: d.dodge.cd, ultMax: d.ult.cd, dash: null, safeUntil: 0, stormUntil: 0, nextStorm: 0, crits: 0,
      stunUntil: 0, slowUntil: 0, slow: 0, hasteUntil: 0, revealUntil: 0, cover: -1, recall: 0, lastHurt: -99, lastFight: -99, lastAtk: -9, buffs: {},
      res: noRes(), items: [], tier: 0, doing: null, reloadAt: 0, reloadT: 0, toss: null, gadgets: Object.fromEntries(GADGET_IDS.map((g) => [g, 0])),
      weapons: [arm(d.weapon), null], cur: 0, useCd: 0, target: 0, hurtBy: new Map(),
      k: 0, d: 0, a: 0, stats: { dmg: 0, heal: 0, build: 0, delivered: 0 }, prompt: null, ai: {},
    };
    this.place(h); return h;
  }
  place(h) {
    const s = SPAWN[h.team], a = h.slot / 5 * TAU;
    h.x = s.x + Math.cos(a) * 3; h.z = s.z + Math.sin(a) * 3; h.face = h.team ? -Math.PI / 4 : Math.PI * 3 / 4;
  }
  addMob(type, x, z, team = 2) {
    const d = MOBS[type], k = 1 + this.t / 60 * 0.06;
    const m = { id: this.id++, kind: 'mob', type, def: d, team, x, z, hx: x, hz: z, r: d.r, hp: d.hp * k, maxHp: d.hp * k, dmg: d.dmg * k, atkCd: rnd(0, 1), face: rnd(0, TAU), dead: false, stunUntil: 0, slowUntil: 0, slow: 0, revealUntil: 0, cover: -1, lastHurt: -99, foe: 0, leader: 0, ai: {} };
    this.mobs.push(m); return m;
  }
  addPickup(p) { p.id = this.id++; p.born = this.t; this.pickups.push(p); return p; }
  openSpot() {
    for (let i = 0; i < 60; i++) {
      const x = rnd(-112, 112), z = rnd(-112, 112);
      if (wallDist(x, z) > 2 && this.nav.free(x, z) && this.bases.every((b) => Math.hypot(b.x - x, b.z - z) > 9)) return { x, z };
    }
    return { x: 0, z: 12 };
  }
  spawnResource() { // always in mirrored pairs so scavenging stays fair
    const p = this.openSpot(), res = pick(RES), n = 2 + ((Math.random() * 3) | 0);
    this.addPickup({ type: 'res', res, n, x: p.x, z: p.z }); this.addPickup({ type: 'res', res, n, x: -p.x, z: -p.z });
  }

  // ---------- helpers ----------
  emit(e) { this.events.push(e); }
  say(text, team = -1, tone = '') { this.emit({ e: 'say', text, team, tone, all: 1 }); }
  refreshNav() {
    this.blocks = this.structs.filter((s) => !s.dead && s.type !== 'sentry');
    this.nav.setBlocks(this.blocks);
  }
  base(team, type) { return this.bases.find((b) => b.team === team && b.type === type); }
  bonus(team, type) { const b = this.base(team, type); return b && b.alive ? BASE_BONUS[type].per * b.level : 0; }
  has(h, b) { return (h.buffs[b] || 0) > this.t; }
  stat(h, k) { let s = 0; for (const i of h.items) s += ITEMS[i][k] || 0; return s; }
  healRate(team) { const f = this.bases.reduce((s, b) => s + (b.team === team && b.alive ? b.flow : 0), 0); return BASE_HEAL.min + this.bonus(team, 'farm') + Math.min(BASE_HEAL.max, f * BASE_HEAL.per); }
  atBench(h) { const m = this.base(h.team, 'main'); return h.dead || (m.alive && dist(h, m) < BASE_HEAL.r); }
  loot(h, n) { for (let i = 0; i < n; i++) this.gain(h, pick(RES), 1); }
  cdMul(h) { return Math.max(0.42, (1 - RULES.cooldownPerLevel * (h.lv - 1)) * (1 - this.stat(h, 'cd')) * (1 - this.bonus(h.team, 'power')) * (this.has(h, 'wire') ? 0.8 : 1)); }
  atk(h) { return h.def.atk + h.def.atkLv * (h.lv - 1); }
  dmgMul(h) {
    return 1 + this.stat(h, 'dmg') + h.tier * TIER_DMG + this.bonus(h.team, 'weapons') + (this.has(h, 'fury') ? 0.18 : 0)
      + (this.teams[h.team].city - 1) * 0.04 + (this.has(h, 'mystic') ? RULES.dragonBonus : 0);
  }
  speed(h) {
    let s = h.def.speed * (1 + this.stat(h, 'speed') + this.bonus(h.team, 'oil'));
    if (h.slowUntil > this.t) s *= 1 - h.slow;
    if (h.hasteUntil > this.t) s *= 1.3;
    if (h.stormUntil > this.t) s *= 0.55;
    return s;
  }
  recalcHp(h) {
    const max = (h.def.hp + h.def.hpLv * (h.lv - 1)) * (1 + this.stat(h, 'hp') + (this.teams[h.team].city - 1) * 0.04);
    if (!h.dead) h.hp = Math.min(max, h.hp + Math.max(0, max - h.maxHp));
    h.maxHp = max;
  }
  *foes(a, x, z, R) { // every damageable enemy of a whose edge is inside R
    for (const list of [this.heroes, this.mobs, this.carts, this.structs]) for (const u of list) {
      if (!u.dead && u.team !== a.team && Math.hypot(u.x - x, u.z - z) - u.r <= R) yield u;
    }
  }
  sees(team, u) { return team === 2 || u.kind === 'struct' || this.teams[team].vision.has(u.id); }
  standing(team) { return this.bases.filter((b) => b.team === team && b.type !== 'main' && b.alive).length; }
  carried(h) { return sumRes(h.res); }
  hero(id) { return this.heroes.find((h) => h.id === id); }
  byId(id) { return this.hero(id) || this.mobs.find((m) => m.id === id) || this.carts.find((c) => c.id === id) || this.structs.find((s) => s.id === id); }

  giveXp(h, n) {
    if (h.lv >= MAX_LEVEL) return;
    h.xp += n;
    while (h.lv < MAX_LEVEL && h.xp >= xpNeed(h.lv)) { h.xp -= xpNeed(h.lv); h.lv++; this.recalcHp(h); this.emit({ e: 'lvl', id: h.id, x: h.x, z: h.z }); }
  }
  shareXp(team, x, z, n) {
    const near = this.heroes.filter((h) => h.team === team && !h.dead && Math.hypot(h.x - x, h.z - z) < 22);
    const each = n * [0, 1, 0.65, 0.5, 0.42, 0.36][near.length];
    for (const h of near) this.giveXp(h, each);
  }
  buff(h, name, secs) { h.buffs[name] = this.t + secs; }
  gain(h, res, n) {
    const g = Math.min(Math.floor(h.def.carry - this.carried(h)), n);
    if (g > 0) h.res[res] += g;
    return Math.max(0, g);
  }

  // ---------- damage ----------
  hurt(u, amount, src, o = {}) {
    if (u.dead || amount <= 0 || this.over) return 0;
    const owner = src && (src.kind === 'hero' ? src : src.leader ? this.hero(src.leader) : src.owner);
    if (u.kind === 'hero') {
      if (u.safeUntil > this.t) { this.emit({ e: 'miss', id: u.id, x: u.x, z: u.z }); return 0; }
      amount *= 1 - Math.min(0.7, u.def.armor + this.stat(u, 'armor') + (this.has(u, 'shell') ? 0.18 : 0));
      u.recall = 0;
    } else if (u.kind === 'struct') {
      if (o.siege) amount *= o.siege;
      if (owner && this.has(owner, 'siege')) amount *= 1.6;
      if (owner && owner.items) amount *= 1 + this.stat(owner, 'siege');
      if (u.type === 'main') amount *= 1 - RULES.mainShieldPer * this.standing(u.team);
      else if (u.base && u === u.base.core && u.base.towers.some((t) => !t.dead)) amount *= 0.3;
      if (this.t > RULES.collapseAt) amount *= 1 + (this.t - RULES.collapseAt) / 60 * 0.35;
      if (this.t - u.lastHurt > 12 && u.type !== 'sentry') this.emit({ e: 'alarm', team: u.team, name: u.def.name, x: u.x, z: u.z, all: 1 });
    }
    if (u.shield > 0 && u.shieldUntil > this.t) { const a = Math.min(u.shield, amount); u.shield -= a; amount -= a; }
    u.lastHurt = this.t;
    if (u.kind === 'mob' && src && src.kind !== 'struct') { u.foe = src.id; u.provoked = this.t; }
    if (owner) {
      owner.stats.dmg += amount;
      if (src === owner) { owner.revealUntil = Math.max(owner.revealUntil, this.t + 1); if (u.kind === 'hero') owner.hitHero = this.t; }
      if (u.hurtBy) u.hurtBy.set(owner.id, this.t);
    }
    if (amount <= 0) return 0;
    u.hp -= amount;
    if (owner && owner.items && u.kind !== 'struct' && !owner.dead) { const l = this.stat(owner, 'leech'); if (l) owner.hp = Math.min(owner.maxHp, owner.hp + amount * l); }
    this.emit({ e: 'hit', id: u.id, x: u.x, z: u.z, n: Math.round(amount), by: owner ? owner.id : 0, c: o.crit ? 1 : 0, q: o.quiet ? 1 : 0 });
    if (u.hp <= 0) this.kill(u, src, owner);
    return amount;
  }
  heal(h, n, by) {
    if (h.dead || h.hp >= h.maxHp) return;
    const g = Math.min(h.maxHp - h.hp, n); h.hp += g;
    if (by) { by.stats.heal += g; if (g > 8) this.emit({ e: 'heal', id: h.id, x: h.x, z: h.z, n: Math.round(g), by: by.id }); }
  }
  stun(u, secs) {
    u.stunUntil = Math.max(u.stunUntil || 0, this.t + secs);
    if (u.kind === 'struct') u.blindUntil = Math.max(u.blindUntil, this.t + secs * 2.5);
    this.emit({ e: 'stun', id: u.id, x: u.x, z: u.z, s: secs });
  }
  slowed(u, k, secs) { u.slow = k; u.slowUntil = this.t + secs; }

  kill(u, src, owner) {
    u.hp = 0; u.dead = true;
    const killer = owner || null, team = src ? src.team : 2;
    if (u.kind === 'hero') this.killHero(u, killer, team);
    else if (u.kind === 'mob') this.killMob(u, killer, team);
    else if (u.kind === 'struct') this.killStruct(u, killer, team);
    else if (u.kind === 'cart') {
      this.emit({ e: 'boom', x: u.x, z: u.z, r: 2 });
      for (let i = 0; i < 4; i++) this.addPickup({ type: 'res', res: pick(RES), n: 3, x: u.x + rnd(-2, 2), z: u.z + rnd(-2, 2) });
      if (killer) { this.giveXp(killer, 60); this.loot(killer, 3); }
      this.say('Supply truck destroyed', u.team, 'bad');
    }
  }
  killHero(u, killer, team) {
    u.d++; u.dash = null; u.recall = 0; u.stormUntil = 0;
    const tm = this.teams[u.team];
    const secs = Math.min(RULES.respawnMax, RULES.respawnBase + RULES.respawnPerLevel * u.lv + RULES.respawnPerMinute * this.t / 60 + RULES.respawnPerLostBase * (tm.lost - tm.bought));
    u.respawnAt = this.t + secs; u.respawnTime = secs;
    for (const r of RES) {
      const drop = Math.floor(u.res[r] / 2);
      if (drop > 0) { u.res[r] -= drop; this.addPickup({ type: 'res', res: r, n: drop, x: u.x + rnd(-1.6, 1.6), z: u.z + rnd(-1.6, 1.6) }); }
    }
    const assists = [];
    for (const [id, t] of u.hurtBy) {
      const h = this.hero(id);
      if (h && h !== killer && h.team !== u.team && this.t - t < RULES.assistTime) { h.a++; this.giveXp(h, 70 + u.lv * 8); assists.push(h.id); }
    }
    u.hurtBy.clear();
    if (team < 2 && team !== u.team) this.teams[team].kills++;
    if (killer) { killer.k++; this.giveXp(killer, 140 + u.lv * 14); }
    const bounty = 3 + Math.floor(u.lv / 3); // a fallen survivor always spills a few parts for whoever is there
    for (let i = 0; i < bounty; i++) { const a = i / bounty * TAU; this.addPickup({ type: 'res', res: pick(RES), n: 2, bounty: 1, x: u.x + Math.cos(a) * 1.4, z: u.z + Math.sin(a) * 1.4 }); }
    this.emit({ e: 'drop', all: 1, x: u.x, z: u.z, n: bounty * 2 });
    this.emit({ e: 'kill', all: 1, v: u.id, k: killer ? killer.id : 0, kt: team, a: assists, x: u.x, z: u.z });
  }
  killMob(m, killer, team) {
    const d = m.def;
    if (m.camp) { m.camp.mob = null; m.camp.at = this.t + (d.again || 62); }
    if (team < 2) this.shareXp(team, m.x, m.z, d.xp);
    if (!m.camp && m.team === 2 && killer && !killer.dead) { // beaten swarm creatures switch sides
      const mine = this.mobs.filter((x) => !x.dead && x.leader === killer.id);
      if (mine.length < RULES.maxThralls) {
        m.dead = false; m.team = killer.team; m.leader = killer.id; m.hp = m.maxHp; m.foe = 0; m.slot = mine.length; m.stunUntil = this.t + 0.5; m.ai = {};
        this.emit({ e: 'tame', id: m.id, x: m.x, z: m.z, team: m.team }); return;
      }
    }
    this.emit({ e: 'die', x: m.x, z: m.z, type: m.type, r: m.r });
    if (d.buff && killer) {
      this.buff(killer, d.buff, RULES.campBuffTime);
      for (let i = 0; i < 4; i++) this.addPickup({ type: 'res', res: pick(['scrap', 'metal', 'wires']), n: 3, x: m.x + rnd(-2, 2), z: m.z + rnd(-2, 2) });
      this.emit({ e: 'buff', id: killer.id, b: d.buff, x: m.x, z: m.z });
    }
    if ((m.type === 'dragon' || m.type === 'titan') && team < 2) {
      const dragon = m.type === 'dragon';
      for (const h of this.heroes) if (h.team === team) { this.buff(h, dragon ? 'mystic' : 'siege', dragon ? RULES.dragonTime : RULES.titanTime); this.loot(h, 4); }
      if (!dragon) { this.addSupplies(team, 30); for (let i = 0; i < 9; i++) this.addPickup({ type: 'res', res: pick(RES), n: 4, x: m.x + rnd(-5, 5), z: m.z + rnd(-5, 5) }); }
      this.emit({ e: 'boss', all: 1, type: m.type, team });
    }
  }
  killStruct(s, killer, team) {
    this.emit({ e: 'fall', all: 1, x: s.x, z: s.z, r: s.r * 2, id: s.id });
    if (s.type === 'sentry') return;
    const isCore = s === s.base.core;
    if (team < 2) { this.shareXp(team, s.x, s.z, isCore ? 260 : s.r > 1.6 ? 160 : 70); if (killer) this.loot(killer, isCore ? 6 : 2); }
    if (isCore) {
      const b = s.base, tm = this.teams[s.team]; b.alive = false;
      for (const t of b.towers) if (!t.dead) { t.dead = true; t.hp = 0; this.emit({ e: 'fall', all: 1, x: t.x, z: t.z, r: 3, id: t.id }); }
      if (b.type === 'main') { this.over = { winner: 1 - s.team, at: this.t }; this.emit({ e: 'over', all: 1, winner: 1 - s.team }); } else {
        tm.lost++;
        this.emit({ e: 'lost', all: 1, team: s.team, name: s.def.name, x: s.x, z: s.z });
        for (const h of this.heroes) if (h.team !== s.team) this.giveXp(h, 110);
      }
    }
    this.refreshNav();
  }

  // ---------- economy ----------
  addSupplies(team, n) {
    const tm = this.teams[team], main = this.base(team, 'main').core; tm.supplies += n;
    if (!main.dead) main.hp = Math.min(main.maxHp, main.hp + n * 25);
    for (;;) {
      if (tm.lost > tm.bought) {
        if (tm.supplies < RULES.buybackCost) break;
        tm.supplies -= RULES.buybackCost; tm.bought++; this.say('Respawn penalty cleared: 3 seconds faster', team, 'good');
      } else if (tm.city < 4) {
        const c = RULES.cityCost[tm.city - 1]; if (tm.supplies < c) break;
        tm.supplies -= c; tm.city++;
        main.maxHp *= 1.1; main.hp = Math.min(main.maxHp, main.hp * 1.1 + 500);
        for (const h of this.heroes) if (h.team === team) this.recalcHp(h);
        this.emit({ e: 'city', all: 1, team, level: tm.city });
      } else break;
    }
  }
  spendAny(h, order = ['scrap', 'metal', 'wires', 'energy', 'ammo']) { for (const r of order) if (h.res[r] >= 1) { h.res[r]--; return r; } return null; }

  // Works out what "Use" does where the hero is standing. Doubles as the on-screen prompt.
  context(h) {
    const total = RES.reduce((s, r) => s + Math.floor(h.res[r]), 0), need = total < 1 ? 'You need resources' : null;
    const gun = h.weapons[1] && this.pickups.find((p) => p.type === 'weapon' && Math.hypot(p.x - h.x, p.z - h.z) < 2.4);
    if (gun) return { k: 'swap', text: `Swap for ${WEAPONS[gun.w].name}`, gun };
    let best = null, bd = 99;
    for (const s of this.structs) {
      if (s.team !== h.team || !s.base || !s.base.alive) continue;
      const d = Math.hypot(s.x - h.x, s.z - h.z) - s.r;
      if (s.dead) { if (d < 3.2 && d - 2 < bd) { best = s; bd = d - 2; } } else if (s.type !== 'main' && s.hp < s.maxHp - 20 && d < 4 && d < bd) { best = s; bd = d; }
    }
    if (best) return { k: best.dead ? 'rebuild' : 'repair', text: best.dead ? `Rebuild ${best.def.name} (${best.rebuilt}/8)` : `Repair ${best.def.name}`, s: best, need, info: best.dead ? 'Each part you put in is one of eight. It comes back at 45% health.' : 'Each part restores 150 health.' };
    for (const b of this.bases) {
      if (b.team !== h.team || !b.alive) continue;
      const d = dist(b, h);
      if (b.type === 'main' && d < 14 && total > 0) return { k: 'deliver', text: `Deliver supplies (${total})`, b, info: 'Delivered parts repair the Main Base, clear respawn penalties, then grow your city. Keep some to buy items at the workbench.' };
      if (b.type !== 'main' && b.type !== 'mid' && d < 8.5 && b.level < 3) { const B = BASE_BONUS[b.type], p = (n) => Math.round(B.per * n * 1000) / 10; return { k: 'invest', text: `Upgrade ${STRUCT[b.type].name} to level ${b.level + 1} (${b.invested}/${BASE_UP_COST[b.level]})`, b, need, info: `Its towers: +15% damage, +22% health, 35% repaired. Your faction's ${B.text}: +${p(b.level)}% → +${p(b.level + 1)}%. Trucks carry 3 more supplies.` }; }
    }
    return null;
  }
  doUse(h, c) {
    h.useCd = h.role === 'support' ? 0.1 : 0.2; h.doing = { k: c.k, until: this.t + 0.5 };
    if (c.k === 'swap') { this.takeWeapon(h, c.gun); h.useCd = 0.8; return; }
    if (c.k === 'deliver') {
      let n = 0; while (n < 2 && this.spendAny(h)) n++;
      if (n) { this.addSupplies(h.team, n); h.stats.delivered += n; this.giveXp(h, n * 4); this.emit({ e: 'give', id: h.id, x: h.x, z: h.z, tx: c.b.x, tz: c.b.z }); }
      return;
    }
    if (!this.spendAny(h)) return;
    this.giveXp(h, 4); h.stats.build++;
    if (c.s) {
      const s = c.s; this.emit({ e: 'fix', x: s.x, z: s.z, sid: s.id });
      if (!s.dead) s.hp = Math.min(s.maxHp, s.hp + 150);
      else if (++s.rebuilt >= 8) { s.dead = false; s.rebuilt = 0; s.hp = s.maxHp * 0.45; this.refreshNav(); this.emit({ e: 'rise', all: 1, sid: s.id, x: s.x, z: s.z }); }
      return;
    }
    const b = c.b; this.emit({ e: 'give', id: h.id, x: h.x, z: h.z, tx: b.x, tz: b.z });
    if (++b.invested >= BASE_UP_COST[b.level]) {
      b.invested = 0; b.level++;
      for (const s of [b.core, ...b.towers]) { s.maxHp *= 1.22; if (!s.dead) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.35); }
      this.giveXp(h, 60);
      this.emit({ e: 'upg', all: 1, team: b.team, name: STRUCT[b.type].name, level: b.level, x: b.x, z: b.z });
    }
  }
  takeWeapon(h, p) {
    const o = h.weapons[1]; if (o) this.addPickup({ type: 'weapon', w: o.id, dur: o.dur, clip: o.clip, spare: o.spare, x: h.x, z: h.z });
    h.weapons[1] = arm(p.w, p.dur ?? 100); if (p.clip !== undefined) Object.assign(h.weapons[1], { clip: p.clip, spare: p.spare }); h.cur = 1; h.reloadAt = 0;
    this.pickups.splice(this.pickups.indexOf(p), 1);
    this.emit({ e: 'gun', id: h.id, w: p.w, x: h.x, z: h.z });
  }

  // ---------- hero actions ----------
  act(h, a) {
    if (a.k === 'buy') return this.buy(h, String(a.v));
    if (h.dead || h.stunUntil > this.t) return;
    if (a.k === 'swap') { if (h.weapons[1]) { h.cur = 1 - h.cur; h.atkCd = Math.max(h.atkCd, 0.25); h.reloadAt = 0; } }
    else if (a.k === 'reload') this.reload(h);
    else if (a.k === 'fix') this.fixWeapon(h);
    else if (a.k === 'recall') { if (!h.recall) { h.recall = this.t + 5; this.emit({ e: 'recall', id: h.id, x: h.x, z: h.z }); } }
    else if (a.k === 'gadget' && Object.hasOwn(GADGETS, a.v)) this.gadget(h, a.v);
    else if (a.k === 'dodge') this.dodge(h);
    else if (a.k === 'ult') this.ult(h);
  }
  // Workbench at the Main Base: items and weapon tiers, paid for in carried parts.
  buy(h, id) {
    const tier = id === 'tier'; if (!tier && !Object.hasOwn(ITEMS, id)) return;
    if (!this.atBench(h)) return this.deny(h, 'Buy at the workbench beside your Main Base');
    if (tier ? h.tier >= TIER_COST.length : h.items.includes(id)) return;
    if (!tier && h.items.length >= ITEM_SLOTS) return this.deny(h, 'All six item slots are full');
    const cost = tier ? TIER_COST[h.tier] : ITEMS[id].cost;
    for (const r in cost) if (h.res[r] < cost[r]) return this.deny(h, `Needs ${Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ')}`);
    for (const r in cost) h.res[r] -= cost[r];
    if (tier) { h.tier++; for (const w of h.weapons) if (w) w.dur = 100; } else h.items.push(id);
    this.recalcHp(h); this.emit({ e: 'bought', id: h.id, item: id, x: h.x, z: h.z });
  }
  reload(h) {
    const slot = h.weapons[h.cur], w = WEAPONS[slot.id]; if (!w.mag || h.reloadAt || slot.clip >= w.mag) return;
    if (slot.spare !== null && slot.spare <= 0) {
      if (h.res[w.refill] >= 1) { h.res[w.refill]--; slot.spare += w.mag; this.emit({ e: 'refill', to: h.id, res: w.refill }); }
      else { this.deny(h, `${w.name} is out of rounds. Carry 1 ${w.refill} to load another magazine.`); if (h.cur === 1 && slot.clip <= 0) { h.cur = 0; } return; }
    }
    h.reloadT = w.reload / (1 + this.stat(h, 'rate')); h.reloadAt = this.t + h.reloadT; this.emit({ e: 'reload', id: h.id, x: h.x, z: h.z });
  }
  endReload(h) {
    const slot = h.weapons[h.cur], w = WEAPONS[slot.id]; h.reloadAt = 0; if (!w.mag) return;
    const take = slot.spare === null ? w.mag - slot.clip : Math.min(w.mag - slot.clip, slot.spare); slot.clip += take; if (slot.spare !== null) slot.spare -= take;
  }
  deny(h, text) { this.emit({ e: 'deny', to: h.id, text }); }
  fixWeapon(h) {
    const w = h.weapons[h.cur].dur <= h.weapons[1 - h.cur]?.dur || !h.weapons[1 - h.cur] ? h.weapons[h.cur] : h.weapons[1 - h.cur]; // the more worn one
    if (w.dur > 92) return;
    if (Math.floor(h.res.metal) + Math.floor(h.res.scrap) + Math.floor(h.res.wires) < 2) return this.deny(h, 'Weapon repair needs 2 scrap, metal or wires');
    for (let i = 0; i < 2; i++) this.spendAny(h, ['metal', 'wires', 'scrap']);
    w.dur = Math.min(100, w.dur + 55); this.emit({ e: 'wfix', id: h.id, x: h.x, z: h.z });
  }
  gadget(h, g) {
    const d = GADGETS[g];
    if (!h.gadgets[g]) { // assemble
      for (const r in d.cost) if (h.res[r] < d.cost[r]) return this.deny(h, `${d.name} needs ${Object.entries(d.cost).map(([k, v]) => `${v} ${k}`).join(' + ')}`);
      for (const r in d.cost) h.res[r] -= d.cost[r];
      h.gadgets[g] = Math.min(GADGET_MAX, 2); this.emit({ e: 'craft', id: h.id, g, x: h.x, z: h.z }); return;
    }
    h.gadgets[g]--; h.recall = 0; h.doing = { k: 'throw', until: this.t + 0.5 }; this.emit({ e: 'throw', id: h.id, g, x: h.x, z: h.z });
    const dx = h.input.ax - h.x, dz = h.input.az - h.z, L = Math.hypot(dx, dz) || 1, k = Math.min(L, d.throw) / L;
    const x = h.x + dx * k, z = h.z + dz * k;
    if (d.throw < 5) {
      const mine = this.traps.filter((t) => t.owner === h); if (mine.length >= 5) this.traps.splice(this.traps.indexOf(mine[0]), 1);
      this.traps.push({ id: this.id++, kind: 'trap', type: g, x, z, r: 0.8, team: h.team, owner: h, arm: this.t + 1, until: this.t + 150, hits: g === 'spikes' ? 5 : 1 });
      this.emit({ e: 'place', x, z, id: h.id });
    } else this.projs.push({ id: this.id++, type: 'lob', g, x: h.x, z: h.z, sx: h.x, sz: h.z, tx: x, tz: z, born: this.t, life: 0.25 + L * k / 24, team: h.team, src: h });
  }
  detonate(p) {
    const z = { id: this.id++, x: p.tx, z: p.tz, team: p.team, src: p.src };
    if (p.g === 'smoke') this.zones.push({ ...z, type: 'smoke', r: 6, until: this.t + 9, tick: 99, next: 1e9 });
    if (p.g === 'fire') this.zones.push({ ...z, type: 'fire', r: 4.2, until: this.t + 6, tick: 0.5, next: this.t });
    if (p.g === 'flash') {
      this.emit({ e: 'flash', all: 1, x: p.tx, z: p.tz, r: 6, team: p.team });
      for (const u of this.foes(p.src, p.tx, p.tz, 6)) if (!BOSS(u)) this.stun(u, 1.4);
    }
    if (p.g === 'snare') { // shock grenade: throws everyone nearby outwards and stuns them
      this.emit({ e: 'shock', x: p.tx, z: p.tz, r: 6 }); const A = this.atk(p.src);
      for (const u of [...this.foes(p.src, p.tx, p.tz, 6)]) {
        if (u.kind === 'struct' || BOSS(u)) continue; this.hurt(u, 60 + A * 0.5, p.src);
        const d = Math.hypot(u.x - p.tx, u.z - p.tz), a = d > 0.2 ? Math.atan2(u.z - p.tz, u.x - p.tx) : rnd(0, TAU), push = 7 - Math.min(6, d) * 0.6;
        this.toss(u, u.x + Math.cos(a) * push, u.z + Math.sin(a) * push, 0.45, 1.3); this.stun(u, 1.2 + 0.45);
      }
    }
  }
  dodge(h) {
    if (h.dodgeCd > 0) return;
    const D = h.def.dodge, { mx, mz, aim } = h.input, L = Math.hypot(mx, mz);
    const dx = L > 0.1 ? mx / L : Math.cos(aim), dz = L > 0.1 ? mz / L : Math.sin(aim);
    h.dodgeMax = h.dodgeCd = D.cd * this.cdMul(h); h.recall = 0;
    this.emit({ e: 'dodge', id: h.id, role: h.role, x: h.x, z: h.z, dx, dz });
    if (h.role === 'power') { h.x += dx * D.dist; h.z += dz * D.dist; resolve(h, h.r, this.blocks); h.safeUntil = this.t + 0.25; this.emit({ e: 'blink', id: h.id, x: h.x, z: h.z }); return; }
    const T = h.role === 'tank' ? 0.32 : 0.24;
    h.dash = { vx: dx * D.dist / T, vz: dz * D.dist / T, until: this.t + T, hit: new Set() }; h.safeUntil = this.t + T + 0.06;
    if (h.role === 'attacker') h.crits = 3;
    if (h.role === 'medic') for (const a of this.heroes) if (a.team === h.team && dist(a, h) < 7) this.heal(a, 120 + this.atk(h) * 1.1, h);
    if (h.role === 'support') for (const a of this.heroes) if (a.team === h.team && dist(a, h) < 8) a.hasteUntil = this.t + 2.5;
  }
  ult(h) {
    if (h.ultCd > 0) return;
    const A = this.atk(h) * this.dmgMul(h), U = h.def.ult;
    h.ultMax = h.ultCd = U.cd * this.cdMul(h); h.recall = 0; h.revealUntil = this.t + 1.5;
    const dx = h.input.ax - h.x, dz = h.input.az - h.z, L = Math.hypot(dx, dz) || 1, k = Math.min(L, U.range) / L, x = h.x + dx * k, z = h.z + dz * k;
    this.emit({ e: 'ult', id: h.id, role: h.role, x: h.x, z: h.z, tx: x, tz: z });
    if (h.role === 'tank') {
      for (const u of this.foes(h, h.x, h.z, 7)) { this.hurt(u, A * 2.4, h); if (u.kind !== 'struct' && u.type !== 'dragon' && u.type !== 'titan') this.stun(u, 1.25); }
      h.shield = h.maxHp * 0.28; h.shieldUntil = this.t + 6;
    } else if (h.role === 'attacker') { h.stormUntil = this.t + 2.5; h.nextStorm = this.t; }
    else if (h.role === 'power') this.zones.push({ id: this.id++, type: 'storm', x, z, r: 6, team: h.team, src: h, dmg: A * 0.62, until: this.t + 3, tick: 0.3, next: this.t + 0.35 });
    else if (h.role === 'medic') this.zones.push({ id: this.id++, type: 'heal', x, z, r: 6.5, team: h.team, src: h, until: this.t + 6, tick: 0.5, next: this.t });
    else if (h.role === 'support') {
      const s = this.addStruct('sentry', h.team, x, z, null); s.owner = h; s.until = this.t + 14; s.maxHp = s.hp = 900 + h.lv * 90; s.dmgK = 1 + h.lv * 0.09;
      for (const a of this.heroes) if (a.team === h.team && !a.dead && dist(a, h) < 9) { a.shield = a.maxHp * 0.2; a.shieldUntil = this.t + 6; }
    }
  }

  // Target assist: nearest foe around where you aim. Without an aim (touch), prefers weak heroes in range.
  findTarget(h, range) {
    const { aim, auto } = h.input; let best = null, bs = 1e9;
    for (const u of this.foes(h, h.x, h.z, range)) {
      if (!this.sees(h.team, u)) continue;
      const d = Math.hypot(u.x - h.x, u.z - h.z) - u.r; let s;
      if (auto) s = d + (u.kind === 'hero' ? -14 + u.hp / u.maxHp * 4 : u.kind === 'struct' ? 2 : 0);
      else {
        const a = angDiff(Math.atan2(u.z - h.z, u.x - h.x), aim), w = Math.atan2(u.r + 0.8, d + u.r);
        if (a > 0.55 + w && d > 1.6) continue;
        s = d * 0.6 + Math.max(0, a - w) * 14 + (u.kind === 'hero' ? -2 : 0);
      }
      if (s < bs) { bs = s; best = u; }
    }
    return best;
  }
  attack(h) {
    if (h.reloadAt) return;
    let slot = h.weapons[h.cur], w = WEAPONS[slot.id];
    if (h.cur === 1 && slot.dur <= 0) { this.deny(h, `${w.name} is broken. Press V to repair it.`); h.cur = 0; slot = h.weapons[0]; w = WEAPONS[slot.id]; }
    if (w.mag && slot.clip <= 0) return this.reload(h);
    if (w.mag) slot.clip--;
    h.atkCd = 1 / (w.rate * (1 + this.stat(h, 'rate'))); h.recall = 0;
    const sig = WEAPONS[h.def.weapon], worn = slot.dur <= 0 ? 0.55 : 1;
    let dmg = this.atk(h) * this.dmgMul(h) * worn * (w.sig ? 1 : sig.rate * w.mul / w.rate), crit = false;
    if (h.crits > 0) { h.crits--; dmg *= 1.5; crit = true; }
    slot.dur = Math.max(0, slot.dur - w.wear);
    const t = this.findTarget(h, w.range), a = t ? Math.atan2(t.z - h.z, t.x - h.x) : h.input.aim;
    h.face = a; h.target = t ? t.id : 0; h.lastAtk = this.t; h.revealUntil = Math.max(h.revealUntil, this.t + 0.8);
    this.emit({ e: 'atk', id: h.id, w: slot.id, x: h.x, z: h.z, a, d: t ? Math.hypot(t.x - h.x, t.z - h.z) : w.range });
    const o = { crit, siege: w.siege };
    if (w.type === 'melee' || w.type === 'cone') {
      for (const u of this.foes(h, h.x, h.z, w.range)) {
        const d = Math.hypot(u.x - h.x, u.z - h.z);
        if (angDiff(Math.atan2(u.z - h.z, u.x - h.x), a) > w.arc / 2 + Math.atan2(u.r, d)) continue;
        this.hurt(u, dmg * (w.type === 'cone' ? 1.15 - 0.5 * Math.min(1, d / w.range) : u === t ? 1 : 0.7), h, o);
      }
    } else if (w.type === 'beam') {
      for (const u of this.foes(h, h.x, h.z, w.range)) {
        const dx = u.x - h.x, dz = u.z - h.z, f = dx * Math.cos(a) + dz * Math.sin(a), s = Math.abs(-dx * Math.sin(a) + dz * Math.cos(a));
        if (f > 0 && s < u.r + 0.35) this.hurt(u, dmg, h, o);
      }
    } else this.shoot(h, t, a, { dmg, speed: w.speed, range: w.range, aoe: w.aoe, look: slot.id, o, leech: w.leech });
    if (w.mag && slot.clip <= 0) this.reload(h);
  }
  // Flung through the air (shock grenade, scrap mine). Bosses and buildings stay put.
  toss(u, tx, tz, T, H) {
    if (u.kind === 'struct' || u.kind === 'cart' || BOSS(u) || (u.kind === 'mob' && !u.def.speed) || u.dead) return;
    let x = tx, z = tz; for (let i = 0; i < 6 && !(wallDist(x, z) > 1.2 && this.nav.free(x, z)); i++) { x = (x + u.x) / 2; z = (z + u.z) / 2; }
    u.toss = { sx: u.x, sz: u.z, tx: x, tz: z, t0: this.t, T, H }; u.dash = null; u.recall = 0; this.emit({ e: 'toss', id: u.id, x: u.x, z: u.z, tx: x, tz: z, T });
  }
  stepToss(u) { const q = u.toss, k = Math.min(1, (this.t - q.t0) / q.T); u.x = q.sx + (q.tx - q.sx) * k; u.z = q.sz + (q.tz - q.sz) * k; u.air = Math.sin(Math.PI * k) * q.H; if (k >= 1) { u.toss = null; u.air = 0; resolve(u, u.r, this.blocks); this.emit({ e: 'land', x: u.x, z: u.z }); } }
  shoot(src, target, a, p) {
    this.projs.push({ id: this.id++, type: 'shot', x: src.x + Math.cos(a) * 0.9, z: src.z + Math.sin(a) * 0.9, vx: Math.cos(a) * p.speed, vz: Math.sin(a) * p.speed, t: target, team: src.team, src, life: (p.range + 3) / p.speed + 0.25, born: this.t, ...p });
  }

  // ---------- main loop ----------
  step(dt) {
    this.t += dt;
    if (this.over) { this.projs.length = 0; return; }
    if (this.t >= this.nextVision) { this.nextVision = this.t + 0.1; this.updateVision(); }
    this.spawnStuff();
    const fade = Math.exp(-dt * Math.LN2 / BASE_HEAL.halfLife); for (const b of this.bases) b.flow *= fade;
    for (const h of this.heroes) this.stepHero(h, dt);
    for (const s of this.structs) this.stepStruct(s, dt);
    for (const m of this.mobs) if (!m.dead) this.stepMob(m, dt);
    this.spread(dt);
    this.stepCarts(dt); this.stepProjs(dt); this.stepZones(); this.stepDepots(dt);
    this.mobs = this.mobs.filter((m) => !m.dead); this.carts = this.carts.filter((c) => !c.dead);
    this.structs = this.structs.filter((s) => s.type !== 'sentry' || (!s.dead && s.until > this.t));
  }
  updateVision() {
    const cover = (u) => {
      const b = brushAt(u.x, u.z); if (b >= 0) return b;
      for (const z of this.zones) if (z.type === 'smoke' && Math.hypot(u.x - z.x, u.z - z.z) < z.r) return 1000 + z.id;
      return -1;
    };
    for (const u of [...this.heroes, ...this.mobs]) u.cover = u.dead ? -1 : cover(u);
    for (let team = 0; team < 2; team++) {
      const set = this.teams[team].vision; set.clear();
      const eyes = [...this.heroes.filter((h) => h.team === team && !h.dead).map((h) => [h, RULES.vision]),
        ...this.structs.filter((s) => s.team === team && !s.dead).map((s) => [s, s.type === 'main' ? 30 : RULES.towerVision]),
        ...this.mobs.filter((m) => m.team === team).map((m) => [m, 12]), ...this.carts.filter((c) => c.team === team).map((c) => [c, 12])];
      for (const u of [...this.heroes, ...this.mobs, ...this.carts]) {
        if (u.dead) continue;
        if (u.team === team) { set.add(u.id); continue; }
        for (const [e, R] of eyes) {
          const d = Math.hypot(e.x - u.x, e.z - u.z); if (d > R) continue;
          if (u.cover >= 0 && u.revealUntil < this.t && e.cover !== u.cover && !(e.kind === 'hero' && d < 3.2)) continue;
          set.add(u.id); break;
        }
      }
    }
  }
  spawnStuff() {
    const t = this.t;
    for (const c of this.camps) if (!c.mob && t >= c.at) {
      c.mob = this.addMob(c.type, c.x, c.z); c.mob.camp = c;
      if (c.type === 'dragon' || c.type === 'titan') this.say(`${c.mob.def.name} has appeared`, -1, 'boss');
    }
    if (t >= this.nextSwarm) {
      this.nextSwarm = t + 26;
      const wild = this.mobs.filter((m) => m.team === 2 && !m.camp).length;
      for (let i = wild; i < 9; i++) { const a = rnd(0, TAU), r = rnd(2, SWARM.r); this.addMob(i === 7 ? 'brute' : 'goblin', Math.cos(a) * r, Math.sin(a) * r); }
    }
    if (t >= this.nextRes) {
      this.nextRes = t + 2.2;
      if (this.pickups.filter((p) => p.type === 'res').length < 110) this.spawnResource();
      this.pickups = this.pickups.filter((p) => t - p.born < 150 || p.type === 'weapon');
    }
    if (t >= this.nextWeapon) {
      this.nextWeapon = t + 22;
      const taken = (x, z) => this.pickups.some((p) => p.type === 'weapon' && Math.hypot(p.x - x, p.z - z) < 3);
      const open = WEAPON_SPOTS.filter(([x, z]) => !taken(x, z));
      if (open.length) { const [x, z] = pick(open), w = pick(FOUND_WEAPONS); for (const s of [1, -1]) if (!taken(x * s, z * s)) this.addPickup({ type: 'weapon', w, dur: 100, x: x * s, z: z * s }); }
    }
    for (const b of this.bases) if (b.alive && b.type !== 'mid' && b.type !== 'main' && t >= b.nextCart) {
      b.nextCart = t + 42;
      const m = this.base(b.team, 'main'), a = Math.atan2(m.z - b.z, m.x - b.x), hp = 1000 + t * 1.2;
      this.carts.push({ id: this.id++, kind: 'cart', team: b.team, from: b.type, load: 5 + b.level * 3, x: b.x + Math.cos(a) * 7, z: b.z + Math.sin(a) * 7, r: 1.4, hp, maxHp: hp, face: a, dead: false, ai: {}, cover: -1, revealUntil: 0, lastHurt: -99 });
    }
  }
  stepHero(h, dt) {
    const t = this.t, I = h.input;
    for (const a of h.acts) this.act(h, a); h.acts.length = 0;
    if (h.dead) {
      h.prompt = null; if (t < h.respawnAt) return;
      h.dead = false; this.place(h); this.recalcHp(h); h.hp = h.maxHp; h.stunUntil = 0; h.safeUntil = t + 1.5; h.shield = 0; h.target = 0;
      this.emit({ e: 'spawn', id: h.id, x: h.x, z: h.z });
    }
    if (h.toss) { this.stepToss(h); h.prompt = null; return; }
    if (h.reloadAt && t >= h.reloadAt) this.endReload(h);
    h.atkCd -= dt; h.dodgeCd = Math.max(0, h.dodgeCd - dt); h.ultCd = Math.max(0, h.ultCd - dt); h.useCd -= dt;
    this.giveXp(h, 2.2 * dt);
    const home = this.base(h.team, 'main'); // the only place on the map that heals
    if (home.alive && dist(h, home) < BASE_HEAL.r) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * this.healRate(h.team) * dt);
    if (this.has(h, 'moss') && t >= (h.nextMoss || 0)) { h.nextMoss = t + 10; if (h.shieldUntil < t || h.shield < h.maxHp * 0.12) { h.shield = h.maxHp * 0.12; h.shieldUntil = t + 10; } }
    if (h.dash) return this.stepDash(h, dt);
    if (h.stunUntil > t) { h.recall = 0; return; }
    const L = Math.hypot(I.mx, I.mz);
    if (L > 0.1) {
      const s = this.speed(h) * Math.min(1, L) * dt; h.x += I.mx / L * s; h.z += I.mz / L * s; h.recall = 0;
      if (t - h.lastAtk > 0.35) h.face = Math.atan2(I.mz, I.mx);
      resolve(h, h.r, this.blocks);
    }
    if (h.recall && t >= h.recall) { h.recall = 0; this.emit({ e: 'blink', id: h.id, x: h.x, z: h.z }); this.place(h); this.emit({ e: 'spawn', id: h.id, x: h.x, z: h.z }); }
    if (h.stormUntil > t) {
      h.face = I.aim;
      if (t >= h.nextStorm) {
        h.nextStorm = t + 0.1; const a = I.aim + rnd(-0.26, 0.26);
        this.shoot(h, null, a, { dmg: this.atk(h) * this.dmgMul(h) * 0.62, speed: 44, range: 13, look: 'smg', o: {} });
        this.emit({ e: 'atk', id: h.id, w: 'smg', x: h.x, z: h.z, a, d: 13 });
      }
    } else if (I.atk && h.atkCd <= 0) this.attack(h);
    this.collect(h);
    const c = h.prompt = this.context(h);
    if (I.use && c && !c.need && h.useCd <= 0) this.doUse(h, c);
  }
  stepDash(h, dt) {
    for (let i = 0; i < 3; i++) { h.x += h.dash.vx * dt / 3; h.z += h.dash.vz * dt / 3; resolve(h, h.r, this.blocks); }
    if (h.role === 'tank') for (const u of this.foes(h, h.x, h.z, 1.6)) if (!h.dash.hit.has(u)) {
      h.dash.hit.add(u); this.hurt(u, this.atk(h) * 0.9 * this.dmgMul(h), h);
      if (u.kind === 'hero' || (u.kind === 'mob' && u.def.speed)) { u.x += h.dash.vx * 0.09; u.z += h.dash.vz * 0.09; resolve(u, u.r, this.blocks); this.stun(u, 0.45); }
    }
    if (this.t >= h.dash.until) h.dash = null;
  }
  collect(h) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i]; if (Math.abs(p.x - h.x) > 2 || Math.hypot(p.x - h.x, p.z - h.z) > 1.8) continue;
      if (p.type === 'res') {
        const g = this.gain(h, p.res, p.n); if (!g) continue;
        p.n -= g; this.giveXp(h, g * 3); this.emit({ e: 'got', id: h.id, res: p.res, n: g, x: p.x, z: p.z }); if (p.n <= 0) this.pickups.splice(i, 1);
      } else if (!h.weapons[1]) this.takeWeapon(h, p);
    }
  }
  stepStruct(s, dt) {
    if (s.dead || !s.def.dmg) return;
    if (s.atkCd > 0) s.atkCd -= dt;
    if (s.atkCd > 0 || s.blindUntil > this.t) return;
    let best = null, bs = 1e9;
    for (const u of this.foes(s, s.x, s.z, s.def.range)) {
      if (u.kind === 'struct' || u.team === 2 || !this.sees(s.team, u)) continue;
      const diving = u.kind === 'hero' && u.hitHero > this.t - 2; // attacking a hero under a tower draws its fire
      const sc = dist(s, u) + (diving ? -60 : u.kind === 'hero' ? 20 : 0) + (u.id === s.focus ? -6 : 0);
      if (sc < bs) { bs = sc; best = u; }
    }
    s.focus = best ? best.id : 0; if (!best) return;
    s.atkCd = 1 / s.def.rate;
    const k = (s.dmgK || 1) * (1 + ((s.base ? s.base.level : 1) - 1) * 0.15) * (s.type === 'main' ? 0.55 + this.standing(s.team) * 0.075 : 1) * (1 + this.t / 60 * 0.03);
    const a = Math.atan2(best.z - s.z, best.x - s.x);
    this.shoot(s, best, a, { dmg: s.def.dmg * k, speed: s.def.speed, range: 24, aoe: s.def.aoe, look: s.type, slow: s.def.slow, o: {} });
    if (s.def.second) this.shoot(s, best, a, { dmg: s.def.second * k, speed: 28, range: 24, look: 'small', o: {} });
    this.emit({ e: 'twr', sid: s.id, x: s.x, z: s.z, a });
  }
  walk(u, x, z, speed, dt) { // path-following used by mobs, trucks and bots
    const A = u.ai;
    if (!A.path || A.until < this.t || Math.hypot(A.gx - x, A.gz - z) > 3) { A.path = this.nav.path(u.x, u.z, x, z); A.i = 0; A.until = this.t + rnd(0.8, 1.2); A.gx = x; A.gz = z; }
    let w = A.path[A.i];
    while (A.i < A.path.length - 1 && Math.hypot(w.x - u.x, w.z - u.z) < 0.9) w = A.path[++A.i];
    const dx = w.x - u.x, dz = w.z - u.z, d = Math.hypot(dx, dz); if (d < 0.1) return 0;
    if (dt > 0) { const s = Math.min(d, speed * dt); u.x += dx / d * s; u.z += dz / d * s; u.face = Math.atan2(dz, dx); }
    A.dx = dx / d; A.dz = dz / d; return d;
  }
  closest(m, R, skip) { let foe = null, bd = R; for (const u of this.foes(m, m.x, m.z, R)) { if (skip(u)) continue; const q = dist(u, m); if (q < bd) { bd = q; foe = u; } } return foe; }
  stepMob(m, dt) {
    const t = this.t, d = m.def; m.atkCd -= dt;
    if (m.toss) return this.stepToss(m);
    if (m.stunUntil > t) return;
    const speed = d.speed * (m.slowUntil > t ? 1 - m.slow : 1), leader = m.leader ? this.hero(m.leader) : null;
    let foe = m.foe ? this.byId(m.foe) : null; if (foe && (foe.dead || foe.team === m.team || (m.team < 2 && !this.sees(m.team, foe)))) foe = null;
    if (leader) {
      if (!leader.dead) {
        const lt = leader.target && t - leader.lastAtk < 2.5 ? this.byId(leader.target) : null;
        if (lt && !lt.dead && lt.team !== m.team && dist(lt, m) < 20) foe = lt;
        if (dist(m, leader) > 22) foe = null;
      }
      if (!foe && t > (m.ai.look || 0)) { m.ai.look = t + 0.4; foe = this.closest(m, 9, (u) => (u.kind === 'mob' && u.camp) || !this.sees(m.team, u)); }
    } else {
      const far = Math.hypot(m.x - m.hx, m.z - m.hz);
      if (far > (m.camp ? 14 : 24)) { m.home = true; foe = null; }
      if (foe && d.speed === 0 && dist(foe, m) > d.range + 8) foe = null;
      if (m.home) { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.25 * dt); foe = null; if (far < 2.5) m.home = false; }
      else if (!foe && (!m.camp || t - (m.provoked || -99) < 6)) foe = this.closest(m, d.aggro + (m.camp ? 3 : 0), (u) => u.kind === 'struct' || u.kind === 'cart');
      if (m.camp && !foe && t - m.lastHurt > 5) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.06 * dt);
    }
    m.foe = foe ? foe.id : 0;
    if (foe) {
      if (dist(foe, m) - foe.r > d.range) { if (d.speed) this.walk(m, foe.x, foe.z, speed, dt); }
      else {
        m.face = Math.atan2(foe.z - m.z, foe.x - m.x);
        if (m.atkCd <= 0) {
          m.atkCd = 1 / d.rate; this.emit({ e: 'matk', mid: m.id, x: m.x, z: m.z });
          if (d.shot) this.shoot(m, foe, m.face, { dmg: m.dmg, speed: 20, range: 20, aoe: d.aoe, look: m.type, o: {} });
          else if (d.aoe) { this.emit({ e: 'slam', x: foe.x, z: foe.z, r: d.aoe }); for (const u of this.foes(m, foe.x, foe.z, d.aoe)) if (u.kind !== 'struct') this.hurt(u, m.dmg, m); }
          else this.hurt(foe, m.dmg, m);
        }
      }
    } else if (leader && !leader.dead) {
      const a = leader.face + Math.PI + (m.slot - 2) * 0.55, gx = leader.x + Math.cos(a) * 3.4, gz = leader.z + Math.sin(a) * 3.4;
      if (Math.hypot(gx - m.x, gz - m.z) > 1) this.walk(m, gx, gz, speed * 1.35, dt);
    } else if (leader) { // leader is down: march on the closest enemy building
      let g = null, bd = 1e9; for (const s of this.structs) if (!s.dead && s.team !== m.team) { const q = dist(s, m); if (q < bd) { bd = q; g = s; } }
      if (g) this.walk(m, g.x, g.z, speed, dt);
    } else if (d.speed) {
      if (Math.hypot(m.x - m.hx, m.z - m.hz) > 2) this.walk(m, m.hx, m.hz, speed, dt);
      else if (!m.camp && t > (m.ai.idle || 0)) { m.ai.idle = t + rnd(2, 6); const a = rnd(0, TAU), r = rnd(1, SWARM.r); m.hx = Math.cos(a) * r; m.hz = Math.sin(a) * r; }
    }
    if (d.speed) resolve(m, m.r * 0.8, this.blocks);
  }
  spread(dt) {
    const M = this.mobs;
    for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) {
      const a = M[i], b = M[j], dx = b.x - a.x, dz = b.z - a.z, R = a.r + b.r; if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
      const d = Math.hypot(dx, dz) || 0.01; if (d >= R) continue;
      const p = (R - d) * 0.5 * Math.min(1, dt * 10); if (a.def.speed) { a.x -= dx / d * p; a.z -= dz / d * p; } if (b.def.speed) { b.x += dx / d * p; b.z += dz / d * p; }
    }
  }
  stepCarts(dt) {
    for (const c of this.carts) {
      const m = this.base(c.team, 'main');
      if (dist(c, m) < 12) { c.dead = true; this.addSupplies(c.team, c.load); const from = this.base(c.team, c.from); if (from) from.flow += c.load; this.emit({ e: 'cart', x: c.x, z: c.z, team: c.team, n: c.load }); for (const h of this.heroes) if (h.team === c.team) this.giveXp(h, 14); continue; }
      this.walk(c, m.x, m.z, 5.4, dt);
    }
  }
  stepProjs(dt) {
    for (const p of this.projs) {
      if (p.type === 'lob') { if (this.t - p.born >= p.life) { p.gone = true; this.detonate(p); } continue; }
      p.life -= dt; if (p.life <= 0) { p.gone = true; if (p.aoe && !p.t) this.burst(p, null); continue; }
      if (p.t && !p.t.dead && p.t.team !== p.team) { // basic attacks home in, as in other MOBAs
        const dx = p.t.x - p.x, dz = p.t.z - p.z, d = Math.hypot(dx, dz) || 0.01; p.vx = dx / d * p.speed; p.vz = dz / d * p.speed;
        if (d - p.t.r < p.speed * dt) { p.gone = true; p.x = p.t.x; p.z = p.t.z; this.land(p, p.t); continue; }
      } else p.t = null;
      p.x += p.vx * dt; p.z += p.vz * dt;
      if (!p.t) for (const u of this.foes(p, p.x, p.z, 0.45)) { if (p.team === 2 && u.kind === 'struct') continue; p.gone = true; this.land(p, u); break; }
    }
    this.projs = this.projs.filter((p) => !p.gone);
  }
  land(p, u) {
    if (p.aoe) this.burst(p, u); else this.hurt(u, p.dmg, p.src, p.o);
    if (p.slow && u.kind !== 'struct') this.slowed(u, p.slow, 1.2);
    if (p.leech && u.kind !== 'struct') {
      let best = null; for (const h of this.heroes) if (h.team === p.team && !h.dead && dist(h, p.src) < 14 && h.hp < h.maxHp && (!best || h.hp / h.maxHp < best.hp / best.maxHp)) best = h;
      if (best) { this.heal(best, p.dmg * p.leech + 22, p.src); this.emit({ e: 'link', x: u.x, z: u.z, id: best.id }); }
    }
  }
  burst(p, main) {
    this.emit({ e: 'boom', x: p.x, z: p.z, r: p.aoe, look: p.look });
    for (const u of this.foes(p, p.x, p.z, p.aoe)) {
      if (u.kind === 'struct' && (p.team === 2 || p.src.kind === 'struct')) continue;
      this.hurt(u, p.dmg * (u === main ? 1 : 0.65), p.src, p.o); if (p.slow && u.kind !== 'struct') this.slowed(u, p.slow, 1.2);
    }
  }
  stepZones() {
    const t = this.t;
    for (const z of this.zones) while (t >= z.next && z.next < z.until) {
      z.next += z.tick;
      if (z.type === 'heal') { for (const h of this.heroes) if (h.team === z.team && !h.dead && dist(h, z) < z.r) this.heal(h, h.maxHp * 0.032 + this.atk(z.src) * 0.3, z.src); }
      else if (z.type === 'storm') {
        this.emit({ e: 'bolt', x: z.x + rnd(-4, 4), z: z.z + rnd(-4, 4) });
        for (const u of this.foes(z, z.x, z.z, z.r)) { this.hurt(u, z.dmg * (u.kind === 'struct' ? 0.5 : 1), z.src, { quiet: 1 }); if (u.kind !== 'struct') this.slowed(u, 0.3, 0.5); }
      } else if (z.type === 'fire') for (const u of this.foes(z, z.x, z.z, z.r)) this.hurt(u, (26 + this.atk(z.src) * 0.24) * (u.kind === 'struct' ? 2 : 1), z.src, { quiet: 1 });
    }
    this.zones = this.zones.filter((z) => z.until > t);
    for (const tr of this.traps) {
      if (t < tr.arm || tr.closed) continue;
      for (const u of this.foes(tr, tr.x, tr.z, 1.1)) {
        if (u.kind === 'struct' || u.team === 2) continue;
        const A = this.atk(tr.owner);
        if (tr.type === 'spikes') { // bear trap: the jaws close and hold
          u.x = tr.x; u.z = tr.z; u.dash = null; this.stun(u, 1.8); this.hurt(u, 140 + A * 1.1, tr.owner); u.revealUntil = t + 3; tr.closed = 1; tr.until = t + 2.5; this.emit({ e: 'snap', id: tr.id, x: tr.x, z: tr.z });
        }
        if (tr.type === 'mine') {
          this.emit({ e: 'boom', x: tr.x, z: tr.z, r: 4, look: 'mine' }); tr.until = 0;
          for (const v of [...this.foes(tr, tr.x, tr.z, 4)]) { this.hurt(v, 230 + A * 1.8, tr.owner); if (v.dead || v.kind === 'struct') continue; const a = rnd(0, TAU), r = rnd(5, 9); this.toss(v, tr.x + Math.cos(a) * r, tr.z + Math.sin(a) * r, 0.8, 4); this.stun(v, 1.1); }
        }
        break;
      }
    }
    this.traps = this.traps.filter((x) => x.until > t);
  }
  stepDepots(dt) {
    for (const d of this.depots) {
      const n = [0, 0]; for (const h of this.heroes) if (!h.dead && Math.hypot(h.x - d.x, h.z - d.z) < 5) n[h.team]++;
      const dir = n[0] && !n[1] ? -1 : n[1] && !n[0] ? 1 : 0;
      if (dir) d.cap = clamp(d.cap + dir * dt / 5 * (0.7 + 0.3 * Math.max(...n)), -1, 1);
      else if (!n[0] && !n[1]) { const rest = d.owner === 0 ? -1 : d.owner === 1 ? 1 : 0; d.cap += clamp(rest - d.cap, -dt / 8, dt / 8); }
      const now = d.cap <= -1 ? 0 : d.cap >= 1 ? 1 : (d.owner === 0 && d.cap > 0) || (d.owner === 1 && d.cap < 0) ? 2 : d.owner;
      if (now !== d.owner) {
        d.owner = now; d.next = this.t + 6;
        if (now < 2) { this.emit({ e: 'depot', all: 1, team: now, x: d.x, z: d.z }); for (const h of this.heroes) if (h.team === now && Math.hypot(h.x - d.x, h.z - d.z) < 6) { this.giveXp(h, 70); } }
      }
      if (d.owner < 2 && this.t >= d.next) {
        d.next = this.t + 12; this.addSupplies(d.owner, 2);
        if (this.pickups.filter((p) => p.yard && Math.hypot(p.x - d.x, p.z - d.z) < 5).length < 4) this.addPickup({ type: 'res', res: pick(RES), n: 4, yard: 1, x: d.x + rnd(-3, 3), z: d.z + rnd(-3, 3) });
      }
    }
  }

  doingCode(h) { const t = this.t; return h.toss ? 'air' : h.stunUntil > t ? 'stun' : h.reloadAt ? 'reload' : h.recall ? 'recall' : h.doing && h.doing.until > t ? h.doing.k : ''; }

  // ---------- what one player is allowed to know ----------
  init(me) {
    return { m: 'init', me: me.id, team: me.team, t: this.t,
      heroes: this.heroes.map((h) => ({ id: h.id, team: h.team, role: h.role, name: h.name, bot: h.bot })),
      structs: this.structs.filter((s) => s.base).map((s) => ({ id: s.id, type: s.type, team: s.team, x: s.x, z: s.z, r: s.r, b: s.base.i, hp: s.hp / s.maxHp, dead: s.dead })) };
  }
  snapshot(me, events) {
    const R = 46, t = this.t, near = (u) => Math.abs(u.x - me.x) < R && Math.abs(u.z - me.z) < R, see = (u) => this.sees(me.team, u), f = (v) => Math.round(v * 100) / 100;
    const st = (u) => (u.stunUntil > t ? 1 : 0) | (u.slowUntil > t ? 2 : 0) | (u.shield > 0 && u.shieldUntil > t ? 4 : 0) | (u.cover >= 0 ? 8 : 0) | (u.buffs && this.has(u, 'mystic') ? 16 : 0)
      | (u.stormUntil > t ? 32 : 0) | (u.recall ? 64 : 0) | (u.safeUntil > t ? 128 : 0) | (u.hasteUntil > t ? 256 : 0) | (u.buffs && this.has(u, 'fury') ? 512 : 0) | (u.toss ? 1024 : 0);
    const u = [];
    for (const h of this.heroes) if (!h.dead && see(h)) u.push([h.id, 0, f(h.x), f(h.z), f(h.face), Math.ceil(h.hp), Math.round(h.maxHp), st(h), h.lv, h.weapons[h.cur].id, h.shieldUntil > t ? Math.round(h.shield) : 0, this.doingCode(h), f(h.air || 0)]);
    for (const m of this.mobs) if (see(m) && (near(m) || m.team < 2 || m.camp)) u.push([m.id, 1, f(m.x), f(m.z), f(m.face), Math.ceil(m.hp), Math.round(m.maxHp), st(m), m.type, m.team, m.leader === me.id ? 1 : 0, f(m.air || 0)]);
    for (const c of this.carts) if (see(c)) u.push([c.id, 2, f(c.x), f(c.z), f(c.face), Math.ceil(c.hp), Math.round(c.maxHp), 0, c.team]);
    for (const s of this.structs) if (s.type === 'sentry' && near(s)) u.push([s.id, 3, f(s.x), f(s.z), 0, Math.ceil(s.hp), s.maxHp, 0, s.team]);
    const p = me.prompt;
    const canHear = (e) => {
      if (e.to) return e.to === me.id;
      if (e.all) return e.e !== 'say' || e.team < 0 || e.team === me.team;
      if (!near(e)) return false;
      const who = e.id && this.hero(e.id); return !who || who.team === me.team || see(who) || e.by === me.id;
    };
    return { m: 's', t: f(t), u,
      p: this.projs.filter(near).map((q) => (q.type === 'lob' ? [q.id, f(q.sx), f(q.sz), 'lob_' + q.g, q.team, f(q.tx), f(q.tz), f((t - q.born) / q.life)] : [q.id, f(q.x), f(q.z), q.look, q.team, f(q.vx), f(q.vz)])),
      z: this.zones.filter(near).map((z) => [z.id, z.type, f(z.x), f(z.z), z.r, z.team, f(z.until - t)]),
      k: this.pickups.filter(near).map((q) => [q.id, q.type === 'res' ? q.res : 'w_' + q.w, f(q.x), f(q.z), q.n || 1, q.bounty ? 1 : 0]),
      tr: this.traps.filter((q) => near(q) && (q.team === me.team || Math.hypot(q.x - me.x, q.z - me.z) < 4.5)).map((q) => [q.id, q.type, f(q.x), f(q.z), q.team, q.closed ? 1 : 0]),
      d: this.depots.map((d) => [d.owner, f(d.cap)]),
      s: this.structs.filter((s) => s.base).map((s) => (s.dead ? -s.rebuilt : Math.max(1, Math.ceil(s.hp / s.maxHp * 1000)))),
      b: this.bases.map((b) => (b.alive ? b.level : 0)), bf: this.bases.map((b) => Math.round(b.flow)),
      tm: this.teams.map((x, i) => [x.kills, Math.floor(x.supplies), x.lost - x.bought, x.city, Math.round(this.healRate(i) * 1000)]),
      boss: ['dragon', 'titan'].map((k) => { const c = this.camps.find((q) => q.type === k); return c.mob ? 0 : Math.ceil(c.at - t); }),
      sc: this.heroes.map((h) => [h.id, h.lv, h.k, h.d, h.a, h.dead ? Math.ceil(h.respawnAt - t) : 0, h.role, h.name, h.bot ? 1 : 0, Math.round(h.stats.dmg), Math.round(h.stats.heal), h.stats.build + h.stats.delivered]),
      me: {
        q: me.seq || 0, x: f(me.x), z: f(me.z), dead: me.dead, resp: me.dead ? f(me.respawnAt - t) : 0, respT: me.respawnTime || 0, sp: f(this.speed(me)), lock: me.dash || me.stunUntil > t ? 1 : 0,
        xp: Math.floor(me.xp), xpN: xpNeed(me.lv), dc: f(me.dodgeCd), dm: f(me.dodgeMax), uc: f(me.ultCd), um: f(me.ultMax),
        res: RES.map((r) => Math.floor(me.res[r] + 0.001)), w: me.weapons.map((w) => w && [w.id, Math.ceil(w.dur), w.clip, w.spare ?? -1]), cur: me.cur, rl: me.reloadAt ? [f(me.reloadAt - t), f(me.reloadT)] : 0,
        items: me.items, tier: me.tier, bench: this.atBench(me) ? 1 : 0,
        g: GADGET_IDS.map((g) => me.gadgets[g]), buffs: Object.entries(me.buffs).filter(([, e]) => e > t).map(([b, e]) => [b, Math.ceil(e - t)]),
        pr: p ? [p.text, p.need || '', p.info || ''] : null, recall: me.recall ? f(me.recall - t) : 0, cover: me.cover >= 0 ? 1 : 0, seen: this.teams[1 - me.team].vision.has(me.id) ? 1 : 0,
      },
      ev: events.filter(canHear),
      over: this.over };
  }
}
