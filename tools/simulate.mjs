// Plays bot-only matches at full speed and prints balance numbers.  npm run simulate -- 10
import { Game } from '../shared/sim.js';
import { stepBots } from '../shared/bots.js';
import { TICK, ROLE_IDS } from '../shared/config.js';

const n = +process.argv[2] || 6, wins = [0, 0], len = [], boss = { dragon: 0, titan: 0 }; let worst = 0, unfinished = 0;
const roles = Object.fromEntries(ROLE_IDS.map((r) => [r, { k: 0, d: 0, a: 0, dmg: 0, heal: 0, build: 0, lv: 0 }]));
for (let i = 0; i < n; i++) {
  const g = new Game(), log = []; let tame = 0, upg = 0, bought = 0, reloads = 0;
  while (!g.over && g.t < 40 * 60) {
    const t0 = performance.now(); stepBots(g, TICK); g.step(TICK); worst = Math.max(worst, performance.now() - t0);
    for (const e of g.events) {
      if (e.e === 'lost') log.push(`${(g.t / 60).toFixed(1)}m ${['Rust', 'Tide'][e.team]} -${e.name}`);
      if (e.e === 'boss') { boss[e.type]++; log.push(`${(g.t / 60).toFixed(1)}m ${['Rust', 'Tide'][e.team]} +${e.type}`); }
      if (e.e === 'tame') tame++; if (e.e === 'upg') upg++; if (e.e === 'bought') bought++; if (e.e === 'reload') reloads++;
    }
    g.events.length = 0;
    for (const h of g.heroes) if (!Number.isFinite(h.x + h.hp + h.xp)) throw new Error('NaN in hero ' + h.role);
  }
  if (g.over) wins[g.over.winner]++; else unfinished++;
  len.push(g.t / 60);
  for (const h of g.heroes) { const r = roles[h.role]; r.k += h.k; r.d += h.d; r.a += h.a; r.dmg += h.stats.dmg; r.heal += h.stats.heal; r.build += h.stats.build + h.stats.delivered; r.lv += h.lv; }
  console.log(`items ${bought} reloads ${reloads} | match ${i + 1}: ${(g.t / 60).toFixed(1)} min, winner ${g.over ? g.over.winner : 'none'}, kills ${g.teams.map((x) => x.kills)}, city ${g.teams.map((x) => x.city)}, tamed ${tame}, base upgrades ${upg}\n   ${log.join(' | ')}`);
}
console.log('wins', wins, 'unfinished', unfinished, 'average minutes', (len.reduce((a, b) => a + b) / n).toFixed(1), 'bosses', boss, 'slowest tick ms', worst.toFixed(1));
console.table(Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, +(b / n / 2).toFixed(1)]))])));
