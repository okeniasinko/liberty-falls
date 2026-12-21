// Everything drawn on top of the world: score and power balance, minimap, home healing, skill and gadget buttons,
// the workbench, hover help, health bars, activity labels and floating numbers.
import { ROLES, WEAPONS, GADGETS, GADGET_IDS, RES, RES_INFO, TEAMS, BUFFS, RULES, STRUCT, BASE_BONUS, ITEMS, ITEM_IDS, ITEM_SLOTS, TIER_COST, TIER_DMG, BASE_HEAL } from '/shared/config.js';
import { BASES, WALLS, BRUSH, HALF, riverDist, DRAGON, TITAN } from '/shared/map.js';
import { ROADS } from './world/ground.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ULT = { tank: 'M24 6v22M14 18l10 12 10-12M6 40h36M12 34l-4 6M36 34l4 6', attacker: 'M8 24h30M28 14l10 10-10 10M8 12h14M8 36h14', power: 'M28 4L12 27h11l-4 17 17-24H25z', medic: 'M24 8v32M8 24h32', support: 'M24 6l16 6v12c0 10-7 15-16 18C15 39 8 34 8 24V12z' };
const LETTER = { oil: 'O', farm: 'F', weapons: 'W', power: 'E', mid: 'M', main: 'H' };
const RES_NAME = { energy: 'Energy', scrap: 'Scrap', metal: 'Metal', wires: 'Wires', ammo: 'Ammo' };
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class Hud {
  constructor(icons, act) {
    this.icons = icons; this.act = act; this.nums = []; this.cx = $('over').getContext('2d'); this.mx = $('map').getContext('2d'); this.bg = this.mapBackground(); this.last = {}; this.alarms = []; this.peek = null;
    const I = (k, cls = '') => `<img class="${cls}" alt="" src="${icons[k]}">`; this.I = I;
    this.recipe = (cost, have) => Object.entries(cost).map(([r, n]) => `<span class="chip ${have && have[RES.indexOf(r)] < n ? 'short' : ''}">${I(r)}${n}</span>`).join('<i class="plus">+</i>');
    $('gadgets').innerHTML = GADGET_IDS.map((g, i) => `<button data-g="${g}" data-tip="g:${g}" aria-label="${GADGETS[g].name}">${I(g)}<kbd>${i + 1}</kbd><b></b><span class="cost">${this.recipe(GADGETS[g].cost)}</span></button>`).join('');
    $('res').innerHTML = RES.map((r) => `<div data-tip="r:${r}">${I(r)}<span></span></div>`).join('') + '<div class="full" hidden>Full</div>';
    for (const t of [0, 1]) $('b' + t).innerHTML = BASES.map((b, i) => (b.team === t ? `<i data-i="${i}" data-tip="b:${i}">${LETTER[b.type]}</i>` : '')).join('');
    $('home').innerHTML = `<div class="hh" data-tip="home">${I('heal')}<span>Home healing</span><b id="healT"></b></div><div id="flows"></div>`;
    $('kWeapon').dataset.tip = 'w'; $('kDodge').dataset.tip = 'dodge'; $('kUlt').dataset.tip = 'ult'; $('oShop').dataset.tip = 'bench'; $('power').dataset.tip = 'power';
    $('help').innerHTML = `<h2>How to play</h2>
      <div class="cols"><dl>
      <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Move</dd><dt><kbd>Mouse</kbd></dt><dd>Aim. Hold the left button to attack</dd><dt><kbd>X</kbd></dt><dd>Reload (also automatic when empty)</dd><dt><kbd>Space</kbd></dt><dd>Dodge. You can't be hurt while dodging</dd><dt><kbd>R</kbd> / right button</dt><dd>Ultimate</dd>
      <dt><kbd>E</kbd> hold</dt><dd>Deliver, repair, rebuild or upgrade where you stand</dd><dt><kbd>1</kbd>–<kbd>6</kbd></dt><dd>Tap to assemble a gadget, then hold to aim and release to throw</dd><dt><kbd>Q</kbd> <kbd>V</kbd></dt><dd>Switch weapon, repair weapon</dd><dt><kbd>C</kbd></dt><dd>Workbench: buy items at your Main Base</dd><dt><kbd>B</kbd> <kbd>Tab</kbd></dt><dd>Recall home, scoreboard</dd><dt>Minimap</dt><dd>Click to look anywhere. Move to come back</dd></dl>
      <div class="loop"><b>The loop</b><ol><li>${I('scrap')} Pick up parts around the city.</li><li>${I('heal')} Bring them home: deliver to grow your city, or buy items at the workbench.</li><li>${I('power')} Push with your team: towers, then bases, then their Main Base.</li></ol></div></div>
      <p><b>Win</b> by destroying the enemy Main Base. It blocks 15% of damage for every other position its faction still holds, so take the surrounding bases first.</p>
      <p><b>Home healing:</b> your Main Base, where you respawn, is the only place that heals you. Supply trucks from your bases feed it, so every base you lose makes it weaker.</p>
      <p><b>Lost bases</b> add 3 seconds to your respawns. Deliver ${RULES.buybackCost} supplies to remove each penalty; after that, supplies grow your city.</p>
      <p><b>Bases</b> are armed: the main building is a big tower, and two watchtowers beside it cover the rest. Clear the watchtowers first, because the main building takes 70% less damage while one stands.</p>
      <p><b>Beat a swarm creature</b> and it fights for you, up to ${RULES.maxThralls}. <b>The Mystic Dragon</b> gives your faction +0.8x base attack. <b>The Scrap Titan</b> wrecks buildings faster. <b>Golden reeds</b> hide you until you attack.</p>
      <p><b>Survivors drop parts</b> when they fall. Grab them.</p><button class="close">Got it</button>`;
    $('help').querySelector('.close').onclick = () => this.toggle('help', false);
    this.tips();
  }

  // ---------- hover help ----------
  tips() {
    const tip = $('tip'); let on = null;
    addEventListener('pointerover', (e) => { const el = e.target.closest?.('[data-tip]'); if (!el || el === on) return; on = el; const html = this.tipFor(el.dataset.tip); if (!html) { tip.hidden = true; return; } tip.innerHTML = html; tip.hidden = false; const b = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2))}px`; tip.style.top = `${b.top - h - 10 < 8 ? b.bottom + 10 : b.top - h - 10}px`; });
    addEventListener('pointerout', (e) => { if (on && !on.contains(e.relatedTarget)) { on = null; tip.hidden = true; } });
  }
  tipFor(k) {
    const s = this.s, me = s?.me, [kind, id] = k.split(':');
    if (kind === 'g') { const g = GADGETS[id], n = me ? me.g[GADGET_IDS.indexOf(id)] : 0; return `<h4>${this.I(id)}${g.name}</h4><p>${g.desc}</p><div class="rec">${this.recipe(g.cost, me?.res)}<i class="plus">→</i><span class="chip">${this.I(id)}×2</span></div><small>${n ? `You hold ${n}. Hold the key to aim, release to throw.` : 'Tap once to assemble two from the parts shown.'}</small>`; }
    if (kind === 'r') return `<h4>${this.I(id)}${RES_NAME[id]}</h4><p>${RES_INFO[id]}</p><small>Deliver any part to your Main Base, or spend it at the workbench.</small>`;
    if (kind === 'b') { const b = BASES[+id], lv = s?.b[+id], B = BASE_BONUS[b.type]; return `<h4>${STRUCT[b.type].name}</h4><p>${!lv ? 'Destroyed.' : b.type === 'main' ? 'The faction falls with it.' : b.type === 'mid' ? 'Mid Tower: holds the centre.' : `Level ${lv}. Gives its faction +${Math.round(B.per * lv * 100)}% ${B.text} and sends supply trucks home.`}</p>`; }
    if (kind === 'home') { const tm = s?.tm[this.team]; return `<h4>${this.I('heal')}Home healing</h4><p>Within ${BASE_HEAL.r} m of your Main Base you heal ${tm ? (tm[4] / 10).toFixed(1) : '?'}% of your health every second.</p><p>Each base's trucks feed it. Bars show how much each base sent lately; a lost base sends nothing.</p>`; }
    if (kind === 'power') return `<h4>${this.I('power')}Power balance</h4><p>Who is ahead right now: bases held and their levels, city level, survivor levels and takedowns.</p>`;
    if (kind === 'w' && me) { const w = me.w[me.cur], W = WEAPONS[w[0]]; return `<h4>${W.name}${me.tier ? ` <em>tier ${me.tier + 1}</em>` : ''}</h4><p>${W.mag ? `${w[2]} of ${W.mag} in the magazine. ${w[3] < 0 ? 'Endless spare rounds.' : `${w[3]} spare. When they run out, each reload uses 1 ${W.refill} you carry.`}` : 'Melee: no ammunition.'} Wear ${w[1]}%: press V to repair with 2 parts.</p><small>Q swaps weapons. X reloads.</small>`; }
    if (kind === 'dodge') return `<h4>${ROLES[this.role].dodge.name}</h4><p>${ROLES[this.role].dodge.desc}</p>`;
    if (kind === 'ult') return `<h4>${ROLES[this.role].ult.name}</h4><p>${ROLES[this.role].ult.desc}</p>`;
    if (kind === 'bench') return `<h4>Workbench</h4><p>Buy items and weapon tiers with the parts you carry. Works within ${BASE_HEAL.r} m of your Main Base, or while you are down.</p>`;
    if (kind === 'item') { const it = ITEMS[id]; return `<h4>${this.I(id)}${it.name}</h4><p>${it.desc}</p>`; }
    return '';
  }

  toggle(id, on = $(id).hidden) { for (const p of ['shop', 'help']) $(p).hidden = p !== id || !on; if (id === 'shop' && on) this.shop(true); document.activeElement?.blur?.(); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  html(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).innerHTML = v; } }
  setRole(role, team) { this.role = role; this.team = team; $('ultIcon').setAttribute('d', ULT[role]); }

  power(s) { // a simple read of who is ahead
    const lv = [0, 0]; s.sc.forEach((r, i) => { lv[i < 5 ? 0 : 1] += r[1]; });
    return [0, 1].map((t) => { let p = s.tm[t][3] * 8 + s.tm[t][0] * 1.2 + lv[t] * 1.5; BASES.forEach((b, i) => { if (b.team === t && s.b[i]) p += b.type === 'main' ? 10 : 6 + s.b[i] * 3; }); return p; });
  }
  // Your five survivors: portrait, health, and a red flash with the amount lost while someone is being hit.
  team5(s, my) {
    const box = $('team5'), key = `${my.id}`; if (box.dataset.k !== key) { box.dataset.k = key; this.tm5 = new Map(); box.innerHTML = [...my.roster.values()].filter((h) => h.team === my.team).map((h) => `<button data-id="${h.id}" class="${h.id === my.id ? 'me' : ''}"><img alt="" src="${this.icons[h.role + h.team]}"><b class="l"></b><span class="n"></span><i class="hb"><s></s><em></em></i><span class="q"></span></button>`).join(''); }
    for (const el of box.children) {
      const id = +el.dataset.id, u = s.u.find((q) => q[0] === id), r = s.sc.find((q) => q[0] === id), hp = u ? u[5] : 0, max = u ? u[6] : 1, m = this.tm5.get(id) || { hp, hits: [] }; if (hp < m.hp && u) m.hits.push([s.t, m.hp - hp]); m.hp = hp; m.hits = m.hits.filter((q) => s.t - q[0] < 2 && s.t >= q[0]); this.tm5.set(id, m);
      const lost = Math.round(m.hits.reduce((a, q) => a + q[1], 0)), f = hp / max, dead = !!r[5], cls = `${id === my.id ? 'me ' : ''}${dead ? 'dead' : f < 0.3 ? 'low' : ''}${lost && !dead ? ' hit' : ''}`; if (el.className !== cls) el.className = cls;
      el.querySelector('em').style.width = el.querySelector('s').style.width = `${f * 100}%`; const t = [r[1], r[7], dead ? `Back in ${r[5]}s` : lost ? `-${lost}` : `${Math.round(f * 100)}%`]; ['.l', '.n', '.q'].forEach((c, i) => { const e = el.querySelector(c); if (e.textContent !== String(t[i])) e.textContent = t[i]; });
    }
  }
  update(s, my) { // once per server snapshot
    this.team5(s, my);
    const me = s.me, row = s.sc.find((r) => r[0] === my.id); this.s = s;
    this.set('k0', s.tm[0][0]); this.set('k1', s.tm[1][0]); this.set('clock', clock(s.t)); this.set('lv', row[1]);
    document.querySelectorAll('.bases i').forEach((e) => { const i = +e.dataset.i, dead = !s.b[i]; e.classList.toggle('x', dead); e.style.setProperty('--h', `${(my.baseHp[i] ?? 1) * 100}%`); });
    const [p0, p1] = this.power(s), pf = p0 / (p0 + p1); $('pw').style.width = `${pf * 100}%`; const lead = my.team ? 1 - pf : pf; this.set('pwT', lead > 0.53 ? 'You are ahead' : lead < 0.47 ? 'The enemy is ahead' : 'Even fight'); $('power').className = lead > 0.53 ? 'up' : lead < 0.47 ? 'down' : '';
    const [, sup, pen, city, heal] = s.tm[my.team], goal = pen > 0 ? RULES.buybackCost : RULES.cityCost[city - 1] || 0;
    this.set('cityName', pen > 0 ? 'Clear respawn penalty' : city < 4 ? `City level ${city}` : 'City fully rebuilt'); $('cityBar').style.width = goal ? `${Math.min(100, sup / goal * 100)}%` : '100%'; this.set('cityNote', pen > 0 ? `${sup}/${goal} supplies, +${pen * 3}s respawn` : goal ? `${sup}/${goal} supplies` : ''); $('cityNote').className = pen > 0 ? 'warn' : '';
    this.set('healT', `${(heal / 10).toFixed(1)}%/s`); $('home').classList.toggle('in', !!me.bench && !me.dead);
    this.html('flows', BASES.map((b, i) => (b.team === my.team && b.type !== 'main' && b.type !== 'mid' ? `<i class="${s.b[i] ? '' : 'x'}" title="${STRUCT[b.type].name}"><em style="height:${Math.min(100, s.bf[i] / 30 * 100)}%"></em><span>${LETTER[b.type]}</span></i>` : '')).join(''));
    const boss = s.boss.map((b, i) => `<div class="${b ? '' : 'up'}"><span>${['Dragon', 'Titan'][i]}</span><b>${b ? clock(b) : 'Here'}</b></div>`).join(''); this.html('boss', boss);
    const total = me.res.reduce((a, b) => a + b, 0), cells = $('res').children;
    me.res.forEach((n, i) => { const c = cells[i]; if (c._n !== n) { if (n > (c._n || 0)) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } c._n = n; c.lastChild.textContent = n; c.classList.toggle('z', !n); } }); cells[5].hidden = total < ROLES[this.role].carry;
    const unit = s.u.find((u) => u[0] === my.id), hp = unit ? unit[5] : 0, max = unit ? unit[6] : 1, sh = unit ? unit[10] : 0;
    $('hp').style.width = `${hp / max * 100}%`; $('sh').style.left = `${Math.min(100, hp / max * 100)}%`; $('sh').style.width = `${Math.min(100 - hp / max * 100, sh / max * 100)}%`; document.querySelector('.hp').classList.toggle('low', hp / max < 0.3); this.set('hpT', me.dead ? 'Down' : `${Math.min(hp, max)} / ${max}`); $('xp').style.width = `${Math.min(100, me.xp / me.xpN * 100)}%`;
    this.html('buffs', me.buffs.map(([b, t]) => `<span title="${BUFFS[b].desc}">${BUFFS[b].name} ${t}</span>`).join('') + me.items.map((i) => `<span class="item" data-tip="item:${i}">${this.I(i)}</span>`).join(''));
    for (const [id, c, m] of [['kDodge', me.dc, me.dm], ['kUlt', me.uc, me.um]]) { const e = $(id); e.querySelector('.cd').style.setProperty('--p', `${c / m * 100}%`); const t = c > 0 ? (c < 1 ? c.toFixed(1) : Math.ceil(c)) : ''; if (e._t !== t) { e._t = t; e.querySelector('b').textContent = t; e.classList.toggle('ready', !t); } }
    // weapon: picture, magazine, spare, reload ring, wear
    const w = me.w[me.cur], W = WEAPONS[w[0]], kw = $('kWeapon'); if (this.last.w !== w[0]) { this.last.w = w[0]; kw.querySelector('img').src = this.icons[w[0]]; $('ammoI').hidden = !W.mag; if (W.mag) $('ammoI').src = this.icons[`a_${w[0]}`]; $('pips').className = `p_${w[0]}`; }
    const d = kw.querySelector('.dur'); d.firstChild.style.width = `${w[1]}%`; d.classList.toggle('low', w[1] < 30);
    this.set('ammo', !W.mag ? 'Melee' : me.rl ? 'Reloading' : `${w[2]}/${w[3] < 0 ? '∞' : w[3]}`); $('ammo').className = W.mag && !me.rl && w[2] <= Math.ceil(W.mag * 0.25) ? 'low' : '';
    kw.querySelector('.rl').style.setProperty('--p', me.rl ? `${(1 - me.rl[0] / me.rl[1]) * 100}%` : '0%'); kw.classList.toggle('reloading', !!me.rl);
    $('pips').innerHTML = W.mag && W.mag <= 30 ? Array.from({ length: W.mag }, (_, i) => `<i class="${i < w[2] ? 'on' : ''}"></i>`).join('') : '';
    const other = me.w[1 - me.cur]; this.html('alt', other ? `<img alt="" src="${this.icons[other[0]]}"><kbd>Q</kbd>` : '');
    document.querySelectorAll('#gadgets button').forEach((b, i) => { const g = GADGETS[GADGET_IDS[i]], n = me.g[i], can = Object.entries(g.cost).every(([r, q]) => me.res[RES.indexOf(r)] >= q); b.className = n ? 'own' : can ? 'can' : ''; b.querySelector('b').textContent = n || ''; });
    const buyable = me.bench && (ITEM_IDS.some((i) => !me.items.includes(i) && me.items.length < ITEM_SLOTS && Object.entries(ITEMS[i].cost).every(([r, q]) => me.res[RES.indexOf(r)] >= q)) || (me.tier < TIER_COST.length && Object.entries(TIER_COST[me.tier]).every(([r, q]) => me.res[RES.indexOf(r)] >= q)));
    $('oShop').classList.toggle('can', !!buyable); $('oShop').classList.toggle('near', !!me.bench); if (!$('shop').hidden) this.shop();
    const pr = me.pr && !me.dead ? me.pr.join('|') : me.recall ? 'rc' + me.recall.toFixed(1) : ''; if (pr !== this.last.pr) {
      this.last.pr = pr; const p = $('prompt'); p.hidden = !pr;
      if (pr) { if (me.recall) { p.className = ''; p.innerHTML = `<span>Returning home in ${me.recall.toFixed(1)}s</span>`; } else { p.className = me.pr[1] ? 'no' : ''; p.innerHTML = `<span>${me.pr[1] ? '' : '<kbd>Hold E</kbd>'}${esc(me.pr[0])}${me.pr[1] ? ` · ${esc(me.pr[1])}` : ''}</span>${me.pr[2] ? `<small>${esc(me.pr[2])}</small>` : ''}`; } }
    }
    $('hide').hidden = !(me.cover && !me.seen) || me.dead; $('dead').hidden = !me.dead || !!s.over;
    if (me.dead) { this.set('resp', Math.ceil(me.resp)); this.set('respWhy', pen > 0 ? `${pen * 3} extra seconds from lost bases. Deliver supplies to clear it.` : 'You can use the workbench while you wait.'); }
    if (!$('score').hidden) this.score(s, my);
  }

  // ---------- workbench: recipes laid out like a crafting table ----------
  shop(force) {
    const me = this.s?.me; if (!me) return; const sig = [me.res, me.items, me.tier, me.bench, me.g].join('|'); if (!force && sig === this.last.shop) return; this.last.shop = sig;
    const has = (cost) => Object.entries(cost).every(([r, n]) => me.res[RES.indexOf(r)] >= n), full = me.items.length >= ITEM_SLOTS;
    const card = (id, icon, name, desc, cost, state, btn) => `<div class="card ${state}"><div class="top">${this.I(icon)}<div><b>${name}</b><span>${desc}</span></div></div><div class="rec">${cost ? this.recipe(cost, me.res) : ''}</div>${btn}</div>`;
    const items = ITEM_IDS.map((id) => { const it = ITEMS[id], own = me.items.includes(id), ok = me.bench && !own && !full && has(it.cost); return card(id, id, it.name, it.desc, it.cost, own ? 'own' : ok ? 'ok' : '', own ? '<em>Owned</em>' : `<button data-buy="${id}" ${ok ? '' : 'disabled'}>Buy</button>`); }).join('');
    const t = me.tier, tierCard = t >= TIER_COST.length ? card('tier', 'tier', 'Weapon tier 3', `+${TIER_DMG * 200}% damage. Maxed.`, null, 'own', '<em>Maxed</em>') : card('tier', 'tier', `Weapon tier ${t + 2}`, `+${Math.round(TIER_DMG * 100)}% damage on every weapon and a full repair`, TIER_COST[t], me.bench && has(TIER_COST[t]) ? 'ok' : '', `<button data-buy="tier" ${me.bench && has(TIER_COST[t]) ? '' : 'disabled'}>Upgrade</button>`);
    const gad = GADGET_IDS.map((g, i) => card(g, g, GADGETS[g].name, GADGETS[g].desc, GADGETS[g].cost, me.g[i] ? 'own' : has(GADGETS[g].cost) ? 'ok' : '', me.g[i] ? `<em>Holding ${me.g[i]}</em>` : `<button data-g="${g}" ${has(GADGETS[g].cost) ? '' : 'disabled'}>Assemble 2</button>`)).join('');
    const slots = Array.from({ length: ITEM_SLOTS }, (_, i) => `<i>${me.items[i] ? this.I(me.items[i]) : ''}</i>`).join('');
    $('shop').innerHTML = `<header><h2>Workbench</h2><p class="${me.bench ? 'ok' : 'warn'}">${me.bench ? 'You are at your Main Base. Spend the parts you carry.' : `Walk within ${BASE_HEAL.r} m of your Main Base to buy items. Gadgets can be assembled anywhere.`}</p></header>
      <div class="have">${RES.map((r, i) => `<span class="chip" data-tip="r:${r}">${this.I(r)}${me.res[i]}</span>`).join('')}<span class="slots">${slots}</span></div>
      <h3>Items <small>${me.items.length}/${ITEM_SLOTS} slots</small></h3><div class="grid">${items}${tierCard}</div><h3>Gadgets <small>keys 1 to 6</small></h3><div class="grid">${gad}</div><button class="close">Close</button>`;
    $('shop').querySelectorAll('[data-buy]').forEach((b) => { b.onclick = () => this.act('buy', b.dataset.buy); }); $('shop').querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => this.act('gadget', b.dataset.g); });
    $('shop').querySelector('.close').onclick = () => this.toggle('shop', false);
  }
  score(s, my) {
    const end = s.over ? `<div class="end" style="color:${s.over.winner === my.team ? 'var(--good)' : 'var(--bad)'}">${s.over.winner === my.team ? 'Victory' : 'Defeat'}</div>` : '';
    const rows = (t) => s.sc.filter((_, i) => (i < 5 ? 0 : 1) === t).map((r) => `<tr class="t${t} ${r[0] === my.id ? 'me' : ''}"><td>${esc(r[7])} ${r[8] ? '<span class="bot">bot</span>' : ''}</td><td>${ROLES[r[6]].title}</td><td>${r[1]}</td><td>${r[2]} / ${r[3]} / ${r[4]}</td><td>${r[9].toLocaleString()}</td><td>${r[10].toLocaleString()}</td><td>${r[11]}</td><td>${r[5] ? r[5] + 's' : ''}</td></tr>`).join('');
    $('score').innerHTML = `${end}<table><tr><th>Player</th><th>Role</th><th>Level</th><th>Kills / Deaths / Assists</th><th>Damage</th><th>Healing</th><th>Built</th><th>Down</th></tr>${rows(0)}${rows(1)}</table>${s.over ? '<p class="note">A new match starts in a few seconds.</p>' : ''}`;
  }
  feed(html) { const d = document.createElement('div'); d.innerHTML = html; $('feed').prepend(d); while ($('feed').children.length > 5) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 6500); }
  banner(text, sub = '', tone = '') { const b = $('banner'); b.className = ''; void b.offsetWidth; b.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : ''); b.className = 'on ' + tone; }
  toast(t) { const e = $('toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(this.tt); this.tt = setTimeout(() => { e.style.opacity = 0; }, 2200); }
  num(x, y, z, text, color, size = 20) { if (this.nums.length > 70) this.nums.shift(); const n = this.nums.filter((q) => q.age < 0.45 && Math.abs(q.x0 - x) < 2.5 && Math.abs(q.z - z) < 2.5).length; this.nums.push({ x0: x, x: x + [0, 1.3, -1.3, 0.7, -0.7, 2][n % 6], y: y + (n % 3) * 0.75, z, text, color, size, age: 0 }); }
  alarm(x, z) { this.alarms.push({ x, z, age: 0 }); }

  // ---------- minimap ----------
  toWorld(e) { const b = $('map').getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 * HALF - HALF, ((e.clientY - b.top) / b.height) * 2 * HALF - HALF]; }
  mapBackground() {
    const c = document.createElement('canvas'); c.width = c.height = 440; const g = c.getContext('2d'), P = (v) => (v + HALF) / (2 * HALF) * 440;
    g.fillStyle = '#86a24c'; g.fillRect(0, 0, 440, 440); const im = g.getImageData(0, 0, 440, 440);
    for (let j = 0; j < 440; j++) for (let i = 0; i < 440; i++) { const d = riverDist(i / 440 * 2 * HALF - HALF, j / 440 * 2 * HALF - HALF), o = (j * 440 + i) * 4; if (d < 0) im.data.set([58, 142, 150], o); else if (d < 1.8) im.data.set([206, 186, 140], o); } g.putImageData(im, 0, 0);
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#6a6460'; g.lineWidth = 15; for (const R of ROADS) { g.beginPath(); R.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.stroke(); }
    g.strokeStyle = '#e8c14a'; g.lineWidth = 1.5; g.setLineDash([5, 6]); for (const R of ROADS) { g.beginPath(); R.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.stroke(); } g.setLineDash([]);
    g.fillStyle = '#e0c45e'; for (const b of BRUSH) { g.beginPath(); g.ellipse(P(b.x), P(b.z), b.rx * 1.83, b.rz * 1.83, b.a, 0, 7); g.fill(); }
    for (const [w, col] of [[4, '#231b26'], [0, '#8f8474']]) { g.strokeStyle = col; for (const q of WALLS) { g.lineWidth = q.r * 3.67 + w; g.beginPath(); q.pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.stroke(); } } return c;
  }
  drawMap(my, view, dt) {
    const s = this.s, g = this.mx, P = (v) => (v + HALF) / (2 * HALF) * 440; if (!s) return; g.drawImage(this.bg, 0, 0); g.lineWidth = 4; g.strokeStyle = '#231b26';
    const dot = (x, z, r, c, sq) => { g.fillStyle = c; g.beginPath(); if (sq) g.rect(P(x) - r, P(z) - r, r * 2, r * 2); else g.arc(P(x), P(z), r, 0, 7); g.stroke(); g.fill(); }, tc = (t) => TEAMS[t]?.color || '#d9d0bb';
    const home = BASES.find((b) => b.team === my.team && b.type === 'main'); g.fillStyle = 'rgba(123,227,138,.22)'; g.beginPath(); g.arc(P(home.x), P(home.z), BASE_HEAL.r / (2 * HALF) * 440, 0, 7); g.fill();
    s.d.forEach(([o], i) => { const [x, z] = my.depots[i]; g.save(); g.translate(P(x), P(z)); g.rotate(0.785); g.fillStyle = tc(o); g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); });
    BASES.forEach((b, i) => { if (s.b[i]) dot(b.x, b.z, b.type === 'main' ? 15 : b.type === 'mid' ? 8 : 11, tc(b.team), true); else { g.save(); g.globalAlpha = 0.6; g.beginPath(); const x = P(b.x), y = P(b.z); g.moveTo(x - 8, y - 8); g.lineTo(x + 8, y + 8); g.moveTo(x + 8, y - 8); g.lineTo(x - 8, y + 8); g.stroke(); g.restore(); } });
    if (!s.boss[0]) dot(DRAGON.x, DRAGON.z, 11, '#b98cff'); if (!s.boss[1]) dot(TITAN.x, TITAN.z, 11, '#eba52f');
    for (const u of s.u) if (u[1] === 1 && u[9] < 2) dot(u[2], u[3], 3.5, tc(u[9])); else if (u[1] === 2) dot(u[2], u[3], 5, tc(u[8]), true);
    for (const u of s.u) if (u[1] === 0 && u[0] !== my.id) { const h = my.roster.get(u[0]); dot(u[2], u[3], 9, tc(h.team)); if (h.team !== my.team) { g.strokeStyle = '#ff3b2f'; g.beginPath(); g.arc(P(u[2]), P(u[3]), 12, 0, 7); g.stroke(); g.strokeStyle = '#231b26'; } }
    if (!s.me.dead) { dot(my.x, my.z, 10, '#ffffff'); g.fillStyle = tc(my.team); g.beginPath(); g.arc(P(my.x), P(my.z), 5, 0, 7); g.fill(); }
    g.strokeStyle = this.peek ? '#ffcf4d' : 'rgba(255,255,255,.75)'; g.lineWidth = this.peek ? 5 : 3; g.beginPath(); view.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.closePath(); g.stroke();
    this.alarms = this.alarms.filter((a) => (a.age += dt) < 4); for (const a of this.alarms) { g.strokeStyle = '#ff3b2f'; g.lineWidth = 5; g.globalAlpha = 1 - (a.age % 1); g.beginPath(); g.arc(P(a.x), P(a.z), 8 + (a.age % 1) * 26, 0, 7); g.stroke(); g.globalAlpha = 1; }
  }

  // ---------- bars, activity labels and floating numbers ----------
  drawOver(items, project, dt, dpr) {
    const g = this.cx, W = g.canvas.width, H = g.canvas.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const o of items) {
      const p = project(o.x, o.y, o.z); if (!p) continue; const w = o.w, h = o.h, x = Math.round(p.x - w / 2), y = Math.round(p.y);
      g.fillStyle = '#231b26'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = o.c; g.fillRect(x, y, w * Math.max(0, o.f), h); if (o.sh) { g.fillStyle = '#a9ebff'; const a = w * Math.min(1, o.f); g.fillRect(x + a, y, Math.min(w - a, w * o.sh), h); if (o.f >= 0.99) g.fillRect(x, y, w * Math.min(1, o.sh), 2); }
      if (o.ticks) { g.fillStyle = 'rgba(35,27,38,.65)'; for (let i = 1; i < o.ticks; i++) g.fillRect(x + w * i / o.ticks, y, 1, h * 0.6); }
      if (o.lv) { g.fillStyle = '#231b26'; g.beginPath(); g.arc(x - 9, y + h / 2, 10, 0, 7); g.fill(); g.fillStyle = '#ffcf4d'; g.font = '13px Lilita'; g.fillText(o.lv, x - 9, y + h / 2 + 4.5); }
      if (o.name) { g.font = '700 13px Barlow'; g.lineWidth = 3.5; g.strokeStyle = '#231b26'; g.strokeText(o.name, p.x, y - 6); g.fillStyle = o.nc || '#f7ecd6'; g.fillText(o.name, p.x, y - 6); }
      if (o.act) { // what this survivor is doing right now
        g.font = '700 12px Barlow'; const t = o.act, tw = g.measureText(t).width + 16, ty = y - (o.name ? 30 : 14); g.fillStyle = o.ac || '#231b26'; g.beginPath(); g.roundRect(p.x - tw / 2, ty - 14, tw, 19, 9); g.fill(); g.fillStyle = '#fff6df'; g.fillText(t, p.x, ty);
        if (o.ap !== undefined) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(p.x - tw / 2 + 6, ty + 2, (tw - 12) * o.ap, 2); }
      }
    }
    this.nums = this.nums.filter((n) => (n.age += dt) < 0.9);
    for (const n of this.nums) { const p = project(n.x, n.y + n.age * 2.2, n.z); if (!p) continue; const k = n.age < 0.1 ? 0.6 + n.age * 6 : 1.2 - Math.min(0.2, n.age - 0.1); g.globalAlpha = n.age > 0.6 ? (0.9 - n.age) / 0.3 : 1; g.font = `${n.size * k}px Lilita`; g.lineWidth = 4; g.strokeStyle = '#231b26'; g.strokeText(n.text, p.x, p.y); g.fillStyle = n.color; g.fillText(n.text, p.x, p.y); g.globalAlpha = 1; }
  }
}
export { esc, $ };
