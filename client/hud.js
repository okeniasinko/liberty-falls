// Everything drawn on top of the world: score, minimap, skill buttons, panels, health bars and numbers.
import { ROLES, WEAPONS, GADGETS, GADGET_IDS, UPGRADES, UPGRADE_IDS, upgradePrice, RES, TEAMS, BUFFS, RULES, STRUCT } from '/shared/config.js';
import { BASES, WALLS, BRUSH, HALF, riverDist, DRAGON, TITAN } from '/shared/map.js';
import { ROADS } from './world/ground.js';
import { RES_COLOR } from './world/actors.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ULT = { tank: 'M24 6v22M14 18l10 12 10-12M6 40h36M12 34l-4 6M36 34l4 6', attacker: 'M8 24h30M28 14l10 10-10 10M8 12h14M8 36h14', power: 'M28 4L12 27h11l-4 17 17-24H25z', medic: 'M24 8v32M8 24h32', support: 'M24 6l16 6v12c0 10-7 15-16 18C15 39 8 34 8 24V12z' };
const LETTER = { oil: 'O', farm: 'F', weapons: 'W', power: 'E', mid: 'M', main: 'H' };
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class Hud {
  constructor(icons, act) {
    this.icons = icons; this.act = act; this.nums = []; this.cx = $('over').getContext('2d'); this.mx = $('map').getContext('2d'); this.bg = this.mapBackground(); this.last = {}; this.alarms = [];
    $('gadgets').innerHTML = GADGET_IDS.map((g, i) => `<button data-g="${g}" aria-label="${GADGETS[g].name}" title="${GADGETS[g].name}: ${GADGETS[g].desc}"><img alt="" src="${icons[g]}"><kbd>${i + 1}</kbd><b></b><span class="cost">${Object.entries(GADGETS[g].cost).map(([r, n]) => `<i style="background:${RES_COLOR[r]}"></i>`.repeat(n)).join('')}</span></button>`).join('');
    $('res').innerHTML = RES.map((r) => `<div title="${r}"><img alt="${r}" src="${icons[r]}"><span></span></div>`).join('') + '<div class="full" hidden>Full</div>';
    for (const t of [0, 1]) $('b' + t).innerHTML = BASES.map((b, i) => (b.team === t ? `<i data-i="${i}" title="${STRUCT[b.type].name}">${LETTER[b.type]}</i>` : '')).join('');
    $('help').innerHTML = `<h2>How to play</h2><dl>
      <dt><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></dt><dd>Move</dd><dt><kbd>Mouse</kbd></dt><dd>Aim, hold left button to attack</dd><dt><kbd>Space</kbd></dt><dd>Dodge. You can't be hurt while dodging.</dd><dt><kbd>R</kbd> or right button</dt><dd>Ultimate</dd>
      <dt><kbd>E</kbd> hold</dt><dd>Deliver, repair, rebuild or upgrade, depending on where you stand</dd><dt><kbd>1</kbd> to <kbd>6</kbd></dt><dd>Tap to assemble a gadget, then hold to aim and release to throw</dd><dt><kbd>Q</kbd> <kbd>V</kbd></dt><dd>Switch weapon, repair weapon</dd><dt><kbd>B</kbd> <kbd>C</kbd> <kbd>Tab</kbd></dt><dd>Recall home, buy upgrades, scoreboard</dd></dl>
      <p><b>Win</b> by destroying the enemy Main Base. It blocks 15% of damage for every other position its faction still holds, so take the surrounding bases first.</p>
      <p><b>Every base you lose</b> adds 3 seconds to your faction's respawns. Deliver ${RULES.buybackCost} supplies to your Main Base to remove each penalty. Supplies after that grow your city, making everyone stronger.</p>
      <p><b>Beat a goblin</b> and it fights for you, up to ${RULES.maxThralls} at once. Towers shoot your goblins before they shoot you.</p>
      <p><b>The Mystic Dragon</b> under Liberty gives your faction +0.8x base attack. <b>The Scrap Titan</b> makes you wreck buildings faster.</p><p><b>Golden reeds</b> hide you from enemy eyes and their minimap until you attack.</p><button class="close">Got it</button>`;
    $('help').querySelector('.close').onclick = () => this.toggle('help', false);
  }
  toggle(id, on = $(id).hidden) { for (const p of ['shop', 'help']) $(p).hidden = p !== id || !on; if (id === 'shop' && on) this.shop(true); document.activeElement?.blur?.(); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  setRole(role, team) { this.role = role; this.team = team; $('ultIcon').setAttribute('d', ULT[role]); $('kUlt').title = `${ROLES[role].ult.name}: ${ROLES[role].ult.desc}`; $('kDodge').title = `${ROLES[role].dodge.name}: ${ROLES[role].dodge.desc}`; }

  update(s, my) { // once per server snapshot
    const me = s.me, row = s.sc.find((r) => r[0] === my.id); this.s = s;
    this.set('k0', s.tm[0][0]); this.set('k1', s.tm[1][0]); this.set('clock', clock(s.t)); this.set('lv', row[1]);
    document.querySelectorAll('.bases i').forEach((e) => { const i = +e.dataset.i, dead = !s.b[i]; e.classList.toggle('x', dead); e.style.setProperty('--h', `${(my.baseHp[i] ?? 1) * 100}%`); });
    const [, sup, pen, city] = s.tm[my.team], goal = pen > 0 ? RULES.buybackCost : RULES.cityCost[city - 1] || 0;
    this.set('cityName', pen > 0 ? 'Clear respawn penalty' : city < 4 ? `City level ${city}` : 'City fully rebuilt'); $('cityBar').style.width = goal ? `${Math.min(100, sup / goal * 100)}%` : '100%'; this.set('cityNote', pen > 0 ? `${sup}/${goal} supplies, +${pen * 3}s respawn` : goal ? `${sup}/${goal} supplies` : ''); $('cityNote').className = pen > 0 ? 'warn' : '';
    const boss = s.boss.map((b, i) => `<div class="${b ? '' : 'up'}"><span>${['Dragon', 'Titan'][i]}</span><b>${b ? clock(b) : 'Here'}</b></div>`).join(''); if (boss !== this.last.boss) $('boss').innerHTML = this.last.boss = boss;
    const total = me.res.reduce((a, b) => a + b, 0), cells = $('res').children;
    me.res.forEach((n, i) => { const c = cells[i]; if (c._n !== n) { if (n > (c._n || 0)) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } c._n = n; c.lastChild.textContent = n; c.classList.toggle('z', !n); } }); cells[5].hidden = total < ROLES[this.role].carry;
    const unit = s.u.find((u) => u[0] === my.id), hp = unit ? unit[5] : 0, max = unit ? unit[6] : 1, sh = unit ? unit[10] : 0;
    $('hp').style.width = `${hp / max * 100}%`; $('sh').style.left = `${Math.min(100, hp / max * 100)}%`; $('sh').style.width = `${Math.min(100 - hp / max * 100, sh / max * 100)}%`; document.querySelector('.hp').classList.toggle('low', hp / max < 0.3); this.set("hpT", me.dead ? "Down" : `${Math.min(hp, max)} / ${max}`); $('xp').style.width = `${Math.min(100, me.xp / me.xpN * 100)}%`;
    const bf = me.buffs.map(([b, t]) => `<span title="${BUFFS[b].desc}">${BUFFS[b].name} ${t}</span>`).join(''); if (bf !== this.last.bf) $('buffs').innerHTML = this.last.bf = bf;
    for (const [id, c, m] of [['kDodge', me.dc, me.dm], ['kUlt', me.uc, me.um]]) { const e = $(id); e.querySelector('.cd').style.setProperty('--p', `${c / m * 100}%`); const t = c > 0 ? (c < 1 ? c.toFixed(1) : Math.ceil(c)) : ''; if (e._t !== t) { e._t = t; e.querySelector('b').textContent = t; e.classList.toggle('ready', !t); } }
    const w = me.w[me.cur]; if (this.last.w !== w[0]) { this.last.w = w[0]; $('kWeapon').querySelector('img').src = this.icons[w[0]]; $('kWeapon').title = WEAPONS[w[0]].name; } const d = $('kWeapon').querySelector('.dur'); d.firstChild.style.width = `${w[1]}%`; d.classList.toggle('low', w[1] < 30);
    document.querySelectorAll('#gadgets button').forEach((b, i) => { const g = GADGETS[GADGET_IDS[i]], n = me.g[i], can = Object.entries(g.cost).every(([r, q]) => me.res[RES.indexOf(r)] >= q); b.className = n ? 'own' : can ? 'can' : ''; b.querySelector('b').textContent = n || ''; });
    const tok = `${me.tok}`; this.set('tok', tok); $('oShop').classList.toggle('can', UPGRADE_IDS.some((_, i) => me.up[i] < 4 && me.tok >= upgradePrice(me.up[i]))); if (!$('shop').hidden) this.shop();
    const pr = me.pr && !me.dead ? me.pr.join('|') : me.recall ? 'rc' + me.recall.toFixed(1) : ''; if (pr !== this.last.pr) { this.last.pr = pr; const p = $('prompt'); p.hidden = !pr; if (pr) { if (me.recall) { p.className = ''; p.textContent = `Returning home in ${me.recall.toFixed(1)}s`; } else { p.className = me.pr[1] ? 'no' : ''; p.innerHTML = me.pr[1] ? esc(`${me.pr[0]}. ${me.pr[1]}.`) : `<kbd>Hold E</kbd>${esc(me.pr[0])}`; } } }
    $('hide').hidden = !(me.cover && !me.seen) || me.dead; $('dead').hidden = !me.dead || !!s.over;
    if (me.dead) { this.set('resp', Math.ceil(me.resp)); this.set('respWhy', pen > 0 ? `${pen * 3} extra seconds from lost bases. Deliver supplies to clear it.` : ''); }
    if (!$('score').hidden) this.score(s, my);
  }
  shop(force) {
    const me = this.s?.me; if (!me) return; const sig = me.tok + '|' + me.up; if (!force && sig === this.last.shop) return; this.last.shop = sig;
    $('shop').innerHTML = `<h2>Upgrades: ${me.tok} ${me.tok === 1 ? 'token' : 'tokens'}</h2><div class="grid">${UPGRADE_IDS.map((u, i) => { const r = me.up[i], p = upgradePrice(r), max = r >= 4; return `<button data-u="${u}" ${max || me.tok < p ? 'disabled' : ''}><b>${UPGRADES[u].name}</b>${UPGRADES[u].desc} per rank<span class="pips">${[0, 1, 2, 3].map((k) => `<i class="${k < r ? 'on' : ''}"></i>`).join('')}<span>${max ? 'Maxed' : `${p} tokens`}</span></span></button>`; }).join('')}</div><button class="close">Close</button>`;
    $('shop').querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => this.act('buy', b.dataset.u); }); $('shop').querySelector('.close').onclick = () => this.toggle('shop', false);
  }
  score(s, my) {
    const end = s.over ? `<div class="end" style="color:${s.over.winner === my.team ? 'var(--good)' : 'var(--bad)'}">${s.over.winner === my.team ? 'Victory' : 'Defeat'}</div>` : '';
    const rows = (t) => s.sc.filter((_, i) => (i < 5 ? 0 : 1) === t).map((r) => `<tr class="t${t} ${r[0] === my.id ? 'me' : ''}"><td>${esc(r[7])} ${r[8] ? '<span class="bot">bot</span>' : ''}</td><td>${ROLES[r[6]].title}</td><td>${r[1]}</td><td>${r[2]} / ${r[3]} / ${r[4]}</td><td>${r[9].toLocaleString()}</td><td>${r[10].toLocaleString()}</td><td>${r[11]}</td><td>${r[5] ? r[5] + 's' : ''}</td></tr>`).join('');
    $('score').innerHTML = `${end}<table><tr><th>Player</th><th>Role</th><th>Level</th><th>Kills / Deaths / Assists</th><th>Damage</th><th>Healing</th><th>Built</th><th>Down</th></tr>${rows(0)}${rows(1)}</table>${s.over ? '<p class="note">A new match starts in a few seconds.</p>' : ''}`;
  }
  feed(html) { const d = document.createElement('div'); d.innerHTML = html; $('feed').prepend(d); while ($('feed').children.length > 5) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 6500); }
  banner(text, sub = '', tone = '') { const b = $('banner'); b.className = ''; void b.offsetWidth; b.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : ''); b.className = 'on ' + tone; }
  toast(t) { const e = $('toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(this.tt); this.tt = setTimeout(() => { e.style.opacity = 0; }, 1800); }
  num(x, y, z, text, color, size = 20) { if (this.nums.length > 70) this.nums.shift(); const n = this.nums.filter((q) => q.age < 0.45 && Math.abs(q.x0 - x) < 2.5 && Math.abs(q.z - z) < 2.5).length; this.nums.push({ x0: x, x: x + [0, 1.3, -1.3, 0.7, -0.7, 2][n % 6], y: y + (n % 3) * 0.75, z, text, color, size, age: 0 }); }
  alarm(x, z) { this.alarms.push({ x, z, age: 0 }); }

  // ---------- minimap ----------
  mapBackground() {
    const c = document.createElement('canvas'); c.width = c.height = 440; const g = c.getContext('2d'), P = (v) => (v + HALF) / (2 * HALF) * 440;
    g.fillStyle = '#7d8f48'; g.fillRect(0, 0, 440, 440); const im = g.getImageData(0, 0, 440, 440);
    for (let j = 0; j < 440; j++) for (let i = 0; i < 440; i++) { const d = riverDist(i / 440 * 2 * HALF - HALF, j / 440 * 2 * HALF - HALF), o = (j * 440 + i) * 4; if (d < 0) im.data.set([60, 138, 136], o); else if (d < 1.8) im.data.set([196, 172, 122], o); } g.putImageData(im, 0, 0);
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#b5ab98'; g.lineWidth = 15; for (const R of ROADS) { g.beginPath(); R.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.stroke(); }
    g.fillStyle = '#d9c25e'; for (const b of BRUSH) { g.beginPath(); g.ellipse(P(b.x), P(b.z), b.rx * 1.83, b.rz * 1.83, b.a, 0, 7); g.fill(); }
    for (const [w, col] of [[4, '#231b26'], [0, '#8f8474']]) { g.strokeStyle = col; for (const q of WALLS) { g.lineWidth = q.r * 3.67 + w; g.beginPath(); q.pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.stroke(); } } return c;
  }
  drawMap(my, view, dt) {
    const s = this.s, g = this.mx, P = (v) => (v + HALF) / (2 * HALF) * 440; if (!s) return; g.drawImage(this.bg, 0, 0); g.lineWidth = 4; g.strokeStyle = '#231b26';
    const dot = (x, z, r, c, sq) => { g.fillStyle = c; g.beginPath(); if (sq) g.rect(P(x) - r, P(z) - r, r * 2, r * 2); else g.arc(P(x), P(z), r, 0, 7); g.stroke(); g.fill(); }, tc = (t) => TEAMS[t]?.color || '#d9d0bb';
    s.d.forEach(([o], i) => { const [x, z] = my.depots[i]; g.save(); g.translate(P(x), P(z)); g.rotate(0.785); g.fillStyle = tc(o); g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); });
    BASES.forEach((b, i) => { if (s.b[i]) dot(b.x, b.z, b.type === 'main' ? 15 : b.type === 'mid' ? 8 : 11, tc(b.team), true); else { g.save(); g.globalAlpha = 0.6; g.beginPath(); const x = P(b.x), y = P(b.z); g.moveTo(x - 8, y - 8); g.lineTo(x + 8, y + 8); g.moveTo(x + 8, y - 8); g.lineTo(x - 8, y + 8); g.stroke(); g.restore(); } });
    if (!s.boss[0]) dot(DRAGON.x, DRAGON.z, 11, '#b98cff'); if (!s.boss[1]) dot(TITAN.x, TITAN.z, 11, '#eba52f');
    for (const u of s.u) if (u[1] === 1 && u[9] < 2) dot(u[2], u[3], 3.5, tc(u[9])); else if (u[1] === 2) dot(u[2], u[3], 5, tc(u[8]), true);
    for (const u of s.u) if (u[1] === 0 && u[0] !== my.id) { const h = my.roster.get(u[0]); dot(u[2], u[3], 9, tc(h.team)); if (h.team !== my.team) { g.strokeStyle = '#ff3b2f'; g.beginPath(); g.arc(P(u[2]), P(u[3]), 12, 0, 7); g.stroke(); g.strokeStyle = '#231b26'; } }
    if (!s.me.dead) { dot(my.x, my.z, 10, '#ffffff'); g.fillStyle = tc(my.team); g.beginPath(); g.arc(P(my.x), P(my.z), 5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); view.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.closePath(); g.stroke();
    this.alarms = this.alarms.filter((a) => (a.age += dt) < 4); for (const a of this.alarms) { g.strokeStyle = '#ff3b2f'; g.lineWidth = 5; g.globalAlpha = 1 - (a.age % 1); g.beginPath(); g.arc(P(a.x), P(a.z), 8 + (a.age % 1) * 26, 0, 7); g.stroke(); g.globalAlpha = 1; }
  }

  // ---------- bars and floating numbers ----------
  drawOver(items, project, dt, dpr) {
    const g = this.cx, W = g.canvas.width, H = g.canvas.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const o of items) {
      const p = project(o.x, o.y, o.z); if (!p) continue; const w = o.w, h = o.h, x = Math.round(p.x - w / 2), y = Math.round(p.y);
      g.fillStyle = '#231b26'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = o.c; g.fillRect(x, y, w * Math.max(0, o.f), h); if (o.sh) { g.fillStyle = '#a9ebff'; const a = w * Math.min(1, o.f); g.fillRect(x + a, y, Math.min(w - a, w * o.sh), h); if (o.f >= 0.99) g.fillRect(x, y, w * Math.min(1, o.sh), 2); }
      if (o.ticks) { g.fillStyle = 'rgba(35,27,38,.65)'; for (let i = 1; i < o.ticks; i++) g.fillRect(x + w * i / o.ticks, y, 1, h * 0.6); }
      if (o.lv) { g.fillStyle = '#231b26'; g.beginPath(); g.arc(x - 9, y + h / 2, 10, 0, 7); g.fill(); g.fillStyle = '#ffcf4d'; g.font = '13px Lilita'; g.fillText(o.lv, x - 9, y + h / 2 + 4.5); }
      if (o.name) { g.font = '700 13px Barlow'; g.lineWidth = 3.5; g.strokeStyle = '#231b26'; g.strokeText(o.name, p.x, y - 6); g.fillStyle = o.nc || '#f7ecd6'; g.fillText(o.name, p.x, y - 6); }
    }
    this.nums = this.nums.filter((n) => (n.age += dt) < 0.9);
    for (const n of this.nums) { const p = project(n.x, n.y + n.age * 2.2, n.z); if (!p) continue; const k = n.age < 0.1 ? 0.6 + n.age * 6 : 1.2 - Math.min(0.2, n.age - 0.1); g.globalAlpha = n.age > 0.6 ? (0.9 - n.age) / 0.3 : 1; g.font = `${n.size * k}px Lilita`; g.lineWidth = 4; g.strokeStyle = '#231b26'; g.strokeText(n.text, p.x, p.y); g.fillStyle = n.color; g.fillText(n.text, p.x, p.y); g.globalAlpha = 1; }
  }
}
export { esc, $ };
