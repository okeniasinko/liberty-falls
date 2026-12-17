// Runs one match and its seats. The online server and the packed single-player page both use this.
import { Game, BOT_NAMES } from './sim.js';
import { stepBots } from './bots.js';
import { TICK, ROLE_IDS } from './config.js';

export class Room {
  constructor(code, onEmpty = () => {}) { this.code = code; this.onEmpty = onEmpty; this.clients = new Set(); this.reset(); this.last = performance.now(); this.acc = 0; this.frame = 0; this.start(); }
  start() { if (this.timer) return; this.last = performance.now(); this.timer = setInterval(() => this.loop(), 1000 / 60); }
  stop() { clearInterval(this.timer); this.timer = 0; }
  reset() { this.game = new Game(); this.queue = []; this.restartAt = 0; }
  loop() {
    const now = performance.now(); this.acc = Math.min(0.25, this.acc + (now - this.last) / 1000); this.last = now;
    while (this.acc >= TICK) {
      this.acc -= TICK;
      stepBots(this.game, TICK); this.game.step(TICK);
      if (this.game.events.length) { this.queue.push(...this.game.events); this.game.events.length = 0; }
      if (++this.frame % 2 === 0) this.broadcast(); // 15 snapshots a second; browsers smooth between them
      if (this.game.over && !this.restartAt) this.restartAt = now + 25000;
    }
    if (this.restartAt && now > this.restartAt) {
      this.reset(); for (const c of this.clients) if (c.hero) { const { team, role } = c.hero; this.seat(c, team, role); }
    }
  }
  broadcast() {
    for (const c of this.clients) if (c.hero && c.ws.readyState === 1 && c.ws.bufferedAmount < 2e5) c.ws.send(JSON.stringify(this.game.snapshot(c.hero, this.queue)));
    this.queue.length = 0;
  }
  humans(team) { return this.game.heroes.filter((h) => h.team === team && !h.bot).length; }
  lobby() { return { m: 'lobby', room: this.code, t: this.game.t, slots: this.game.heroes.map((h) => ({ team: h.team, role: h.role, name: h.name, bot: h.bot })) }; }
  seat(c, team, role) { // take over a bot's hero: the role you asked for, or the closest free one
    if (c.hero && this.game.heroes.includes(c.hero)) this.leaveHero(c);
    if (team !== 0 && team !== 1) team = this.humans(0) < this.humans(1) ? 0 : this.humans(1) < this.humans(0) ? 1 : Math.random() < 0.5 ? 0 : 1;
    const free = (t) => this.game.heroes.filter((h) => h.team === t && h.bot); if (!free(team).length) team = 1 - team;
    const list = free(team), h = list.find((x) => x.role === role) || list[0];
    if (!h) { c.ws.send(JSON.stringify({ m: 'full' })); return; }
    h.bot = false; h.name = c.name; h.ai = {}; h.recall = 0; Object.assign(h.input, { mx: 0, mz: 0, atk: false, use: false }); c.hero = h;
    c.ws.send(JSON.stringify(this.game.init(h))); this.roster();
  }
  leaveHero(c) { const h = c.hero; if (!h) return; h.bot = true; h.name = BOT_NAMES[h.team][h.slot]; h.ai = {}; c.hero = null; }
  roster() { const s = JSON.stringify(this.lobby()); for (const c of this.clients) if (c.ws.readyState === 1) c.ws.send(s); }
  drop(c) { this.leaveHero(c); this.clients.delete(c); if (!this.clients.size) { this.stop(); this.onEmpty(); } else this.roster(); }
}

const num = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);

// One message from a player. Nothing in it is trusted. Returns true when the player actually did something.
export function receive(room, c, raw) {
  let d; try { d = JSON.parse(raw); } catch { return; }
  if (!d || typeof d !== 'object') return;
  if (d.m === 'join') {
    c.name = String(d.name || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14) || 'Survivor';
    room.seat(c, d.team, ROLE_IDS.includes(d.role) ? d.role : 'attacker'); return true;
  } else if (d.m === 'i' && c.hero) {
    const I = c.hero.input, was = `${I.mx},${I.mz},${I.atk},${I.use},${I.aim.toFixed(1)}`;
    I.mx = num(d.x, -1, 1); I.mz = num(d.z, -1, 1); I.aim = num(d.a, -7, 7); I.ax = num(d.ax, -130, 130); I.az = num(d.az, -130, 130);
    c.hero.seq = num(d.q, 0, 1e9); I.atk = !!d.k; I.use = !!d.u; I.auto = !!d.auto;
    return was !== `${I.mx},${I.mz},${I.atk},${I.use},${I.aim.toFixed(1)}`;
  } else if (d.m === 'act' && c.hero && c.hero.acts.length < 8) { c.hero.acts.push({ k: String(d.k), v: String(d.v || '') }); return true; }
  else if (d.m === 'leave') { room.leaveHero(c); room.roster(); }
}
