// Browser client: draws what the server reports, predicts your own movement, sends your inputs.
import * as THREE from 'three';
import { ROLES, ROLE_IDS, TEAMS, GADGETS, GADGET_IDS, MOBS, WEAPONS, STRUCT, RES, BUFFS, ITEMS, RES_INFO } from '/shared/config.js';
import { BASES, DEPOTS, resolve } from '/shared/map.js';
import { shared } from './world/kit.js';
import { buildGround, groundY, Ink } from './world/ground.js';
import { buildScenery } from './world/scenery.js';
import { Building, Yard, TC, TOP } from './world/buildings.js';
import { Hero, Mob, Cart, sentryMesh, gunMesh, lootMesh, trapMesh, shotMesh, RES_COLOR } from './world/actors.js';
import { Kit, toon } from './world/kit.js';
import { Fx } from './world/fx.js';
import { Hud, $, esc } from './hud.js';
import { ICONS } from './icons.js';
import { sfx, unlock, setMuted, muted } from './audio.js';
import { store } from './store.js';
import { SITE, PACKED, SoloSocket } from './solo.js';

const touch = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('touch'); if (touch) document.body.classList.add('isTouch');
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#9fd6d2'); scene.fog = new THREE.Fog('#a9d8cd', 62, 185);
const camera = new THREE.PerspectiveCamera(36, 1, 6, 260), ink = new Ink(renderer);
scene.add(new THREE.HemisphereLight('#d3f3f2', '#8a9466', 1.3));
const sun = new THREE.DirectionalLight('#ffe9c4', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 34, bottom: -34, near: 10, far: 150 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
const SUN = new THREE.Vector3(-34, 62, 30), fx = new Fx(scene), Ld = SUN.clone().normalize(), Lr = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), Ld).normalize(), Lu = new THREE.Vector3().crossVectors(Ld, Lr);

let W = 0, H = 0, dpr = 1, quality = Math.min(devicePixelRatio, touch ? 1.5 : 1.75);
function resize() { W = innerWidth; H = innerHeight; dpr = quality; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); ink.size(Math.floor(W * dpr), Math.floor(H * dpr)); camera.aspect = W / H; camera.fov = W < H ? 48 : 36; camera.updateProjectionMatrix(); const o = $('over'); o.width = W * devicePixelRatio; o.height = H * devicePixelRatio; }
addEventListener('resize', resize); resize();

// ---------- icons rendered from the real models ----------
function renderIcons() {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, 1, 0.1, 50), out = {}; s.add(new THREE.HemisphereLight('#ffffff', '#b09a78', 1.8)); const l = new THREE.DirectionalLight('#fff3dc', 2.4); l.position.set(-3, 5, 5); s.add(l);
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(144, 144);
  const snap = (name, o, ry = 0.5, pad = 1.12, rx = 0.25, crop) => { s.add(o); o.rotation.set(0, ry, 0); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), q = b.getBoundingSphere(new THREE.Sphere()), R = crop ? crop[1] : q.radius, y = crop ? crop[0] : q.center.y, D = R * pad / Math.tan(0.244); c.position.set(q.center.x, y + D * Math.sin(rx), q.center.z + D * Math.cos(rx)); c.lookAt(q.center.x, y, q.center.z); c.near = 0.1; c.far = D + 20; c.updateProjectionMatrix(); r.render(s, c); out[name] = r.domElement.toDataURL(); s.remove(o); };
  for (const id of RES) snap(id, lootMesh(id)); for (const id in WEAPONS) snap(id, gunMesh(id), -1.1, 0.86); for (const id of ['spikes', 'snare', 'mine']) { const t = trapMesh(id, 0); t.children[1].visible = false; snap(id, t, 0.4, 1, 0.7); }
  const bottle = (f) => { const k = new Kit(); f(k); return k.mesh(toon({ flat: true })); };
  snap('smoke', bottle((k) => k.cyl(0.4, 0.4, 1, '#aab3b5', 0, 0.5, 0).cyl(0.42, 0.42, 0.18, '#5d6b70', 0, 0.5, 0).cyl(0.2, 0.3, 0.2, '#5d6b70', 0, 1.1, 0).torus(0.17, 0.04, '#e8c04a', 0.28, 1.15, 0)), 0.5, 0.9); snap('fire', bottle((k) => k.cyl(0.36, 0.4, 0.8, '#5f9a5c', 0, 0.4, 0).cyl(0.14, 0.34, 0.35, '#5f9a5c', 0, 0.96, 0).cyl(0.12, 0.12, 0.3, '#f5ecd9', 0, 1.2, 0).cone(0.22, 0.6, '#ff8a2b', 0, 1.6, 0).cone(0.12, 0.36, '#ffe08a', 0, 1.5, 0.12)), 0.5, 0.9); snap('flash', bottle((k) => k.cyl(0.32, 0.32, 1.1, '#3d4650', 0, 0.55, 0).cyl(0.35, 0.35, 0.14, '#ffe08a', 0, 0.8, 0).cyl(0.35, 0.35, 0.14, '#ffe08a', 0, 0.35, 0).cyl(0.15, 0.22, 0.2, '#b9c3cc', 0, 1.2, 0).torus(0.16, 0.04, '#b9c3cc', 0.25, 1.25, 0)), 0.5, 0.9);
  for (const t of [0, 1]) for (const role of ROLE_IDS) { const h = new Hero(s, role, t); s.remove(h.g); h.setGun(ROLES[role].weapon); h.update(0, 0, 0, 0); snap(role + t, h.g, 0.35, 1.05, 0.12, [1.75, 1.45]); }
  r.dispose(); return out;
}

// ---------- state ----------
const my = { id: 0, team: 0, role: 'attacker', x: 0, z: 0, roster: new Map(), depots: DEPOTS, baseHp: {} };
let snap = null, hud, icons, ws, land, lobby = null, joined = false, seq = 0; const units = new Map(), buildings = new Map(), shots = new Map(), loot = new Map(), traps = new Map(), hist = [];
let structs = [], blocks = [], flash = 0, rings = []; const yards = DEPOTS.map((d) => new Yard(scene, d)); const want = { team: -1, role: store.get('lf-role') || 'attacker' };
const aimRing = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: '#fff6df', transparent: true, opacity: 0.85, depthWrite: false }); aimRing.add(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), m), new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6df', transparent: true, opacity: 0.16, depthWrite: false }))); aimRing.visible = false; aimRing.position.y = 0.15; scene.add(aimRing); }
const foot = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.16, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#86d45a', transparent: true, opacity: 0.9, depthWrite: false })); foot.visible = false; scene.add(foot);
const rangeRing = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6df', transparent: true, opacity: 0.4, depthWrite: false })); rangeRing.visible = false; scene.add(rangeRing);

// ---------- network ----------
// On the website, ?room=ABCDE means a match with friends. Everything else there runs inside the page.
const roomIn = () => new URLSearchParams(location.search).get('room') || '', makeCode = () => [...crypto.getRandomValues(new Uint32Array(5))].map((n) => 'BCDFGHJKLMNPQRSTVWXZ'[n % 20]).join('');
let room = SITE ? (/^[a-z]{5}$/i.test(roomIn()) ? roomIn().toUpperCase() : '') : PACKED ? '' : roomIn() || 'public', tries = 0, note = '';
const solo = () => PACKED && !room, inviteLink = () => `${location.origin}/?room=${room}`;
const WHY = { 4008: 'You were away, so your seat went to a bot. Enter again to keep playing.', 4009: 'This match is full. Start your own with a new link.', 4010: 'You were disconnected. Enter again to keep playing.' };
function connect() {
  const s = ws = solo() ? new SoloSocket() : new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/${SITE ? `api/play/${room}` : `?room=${encodeURIComponent(room)}`}`);
  s.onmessage = (e) => {
    if (s !== ws) return; tries = 0; const d = JSON.parse(e.data);
    if (d.m === 's') onSnap(d); else if (d.m === 'init') onInit(d);
    else if (d.m === 'lobby') { lobby = d; for (const [id, h] of my.roster) { const n = d.slots[[...my.roster.keys()].indexOf(id)]; if (n) { h.name = n.name; h.bot = n.bot; } } drawLobby(); }
    else if (d.m === 'full') menu(WHY[4009]);
  };
  s.onclose = (e) => {
    if (s !== ws) return; snap = null; if (WHY[e.code]) { menu(WHY[e.code]); return; }
    const down = ++tries > 4; note = down && SITE ? 'Online matches are unavailable right now. You can still play with bots.' : 'Lost the server. Trying again…'; drawLobby(); if (joined) hud.toast(note); if (down && joined && SITE) menu(note);
    setTimeout(() => { if (s !== ws) return; connect(); if (joined) { want.team = my.team; want.role = my.role; ws.addEventListener('open', join); } }, Math.min(20000, 1200 * 1.7 ** tries));
  };
}
function menu(text) { joined = false; snap = null; note = text; clearWorld(); $('hud').hidden = true; $('start').hidden = false; drawLobby(); }
function setRoom(code) { if (code === room) return; room = code; note = ''; lobby = null; tries = 0; history.replaceState(null, '', room ? `?room=${room}` : location.pathname); const old = ws; connect(); old.close(); drawLobby(); }
async function copyInvite(b) { const was = b.textContent; try { await navigator.clipboard.writeText(inviteLink()); b.textContent = 'Link copied'; } catch { $('invite').select(); b.textContent = 'Copy the link above'; } setTimeout(() => { b.textContent = was; }, 1800); }
const send = (o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
const act = (k, v) => send({ m: 'act', k, v });
function join() { note = ''; if (ws.readyState > 1) { connect(); ws.addEventListener('open', join); return; } send({ m: 'join', name: $('name').value, team: want.team, role: want.role }); }
function clearWorld() { for (const r of rings) scene.remove(r.g); rings = []; peek(null); for (const m of [units, shots, loot, traps]) { for (const o of m.values()) scene.remove(o.g || o); m.clear(); } for (const b of buildings.values()) scene.remove(b.g); buildings.clear(); fx.setZones([]); }
function onInit(d) {
  clearWorld(); my.id = d.me; my.team = d.team; my.roster = new Map(d.heroes.map((h) => [h.id, h])); my.role = my.roster.get(d.me).role; structs = d.structs; snap = null; hist.length = 0; my.fresh = true;
  for (const s of structs) buildings.set(s.id, new Building(scene, s)); refreshBlocks(); makeRings(); hud.setRole(my.role, my.team); joined = true; $('start').hidden = true; $('hud').hidden = false; $('score').hidden = true;
  if (!store.get('lf-helped')) { store.set('lf-helped', '1'); hud.toggle('help', true); }
  hud.banner(`You fight for ${TEAMS[my.team].name}`, `${ROLES[my.role].title}: ${ROLES[my.role].blurb}`);
}
function makeRings() { // each tower's reach, faint on the ground, brighter when you stand inside an enemy one
  for (const r of rings) scene.remove(r.g); rings = [];
  for (const s of structs) { const S = STRUCT[s.type]; if (!S.range || s.type === 'sentry') continue; const R = S.range + 0.7, g = new THREE.Group(), foe = s.team !== my.team, c = foe ? '#ff5a3c' : '#6fb8ff';
    const line = new THREE.Mesh(new THREE.RingGeometry(R - 0.22, R, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, depthWrite: false })), fill = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.03, depthWrite: false }));
    line.renderOrder = fill.renderOrder = 2; g.add(fill, line); g.position.set(s.x, groundY(s.x, s.z) + 0.07, s.z); scene.add(g); rings.push({ g, s, R, foe, line, fill }); }
}
function refreshBlocks() { blocks = structs.filter((s) => !s.dead); }

function onSnap(s) {
  const now = performance.now() / 1000; snap = s; s.at = now; const live = new Set();
  for (const u of s.u) { live.add(u[0]); let o = units.get(u[0]); if (!o) units.set(u[0], o = makeUnit(u)); o.buf.push([now, u[2], u[3], u[4], u[1] === 0 ? u[12] || 0 : u[1] === 1 ? u[11] || 0 : 0]); if (o.buf.length > 8) o.buf.shift(); o.u = u; o.seen = now; if (u[1] === 1) o.a.setTeam(u[9]); if (u[1] === 0) o.a.setGun(u[9]); }
  for (const [id, o] of units) if (!live.has(id)) { scene.remove(o.g); units.delete(id); }
  structs.forEach((b, i) => { const v = s.s[i], dead = v <= 0; b.hp = dead ? 0 : v / 1000; const m = buildings.get(b.id); if (dead !== b.dead) { b.dead = dead; m.setDead(dead); refreshBlocks(); } if (!dead && m.level !== s.b[b.b] && s.b[b.b]) m.setLevel(s.b[b.b]); });
  my.baseHp = {}; structs.forEach((b) => { if (STRUCT[b.type].r >= 4 || b.type === 'mid') my.baseHp[b.b] = b.hp; });
  s.d.forEach(([o], i) => yards[i].set(o)); fx.setZones(s.z); sync(shots, s.p, (p) => { const m = shotMesh(p[3]); m.position.set(p[1], 1.2, p[2]); return m; }, now); sync(loot, s.k, (k) => { const m = lootMesh(k[1]); if (k[5]) m.add(beacon()); m.position.set(k[2], groundY(k[2], k[3]), k[3]); return m; }); sync(traps, s.tr, (t) => { const m = trapMesh(t[1], t[4], t[5]); m.position.set(t[2], groundY(t[2], t[3]), t[3]); return m; });
  reconcile(s.me); for (const e of s.ev) onEvent(e); hud.update(s, my); if (s.over && $('score').hidden) { $('score').hidden = false; hud.score(s, my); sfx(s.over.winner === my.team ? 'win' : 'lose'); }
}
const beaconG = new THREE.CylinderGeometry(0.5, 0.7, 2.6, 14, 1, true), beaconM = new THREE.MeshBasicMaterial({ color: '#ffcf4d', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
function beacon() { const b = new THREE.Mesh(beaconG, beaconM); b.position.y = 1.3; b.userData.beam = 1; return b; }
function sync(map, list, make, now) { const live = new Set(); for (const d of list) { live.add(d[0]); let m = map.get(d[0]); if (!m) { m = make(d); map.set(d[0], m); scene.add(m); } m.userData.d = d; m.userData.at = now; } for (const [id, m] of map) if (!live.has(id)) { scene.remove(m); map.delete(id); } }
function makeUnit(u) {
  const o = { kind: u[1], buf: [], x: u[2], z: u[3], f: u[4], speed: 0 };
  if (u[1] === 0) { const h = my.roster.get(u[0]); o.a = new Hero(scene, h.role, h.team); o.team = h.team; } else if (u[1] === 1) o.a = new Mob(scene, u[8], u[9]); else if (u[1] === 2) { o.a = new Cart(scene, u[8]); o.team = u[8]; } else { o.g = sentryMesh(u[8]); scene.add(o.g); o.team = u[8]; }
  o.g = o.g || o.a.g; return o;
}
// Your hero moves instantly on your screen; the server's answer gently corrects it.
function reconcile(me) {
  if (me.dead) { my.fresh = true; my.x = me.x; my.z = me.z; return; }
  if (my.fresh) { my.x = me.x; my.z = me.z; my.fresh = false; camera.userData.snap = true; return; }
  const h = hist.find((p) => p[0] >= me.q), ex = me.x - (h ? h[1] : my.x), ez = me.z - (h ? h[2] : my.z), d = Math.hypot(ex, ez);
  if (me.lock) return; if (d > 6) { my.x = me.x; my.z = me.z; hist.length = 0; if (d > 25) camera.userData.snap = true; } else if (d > 0.55) { const k = 0.3 * (d - 0.45) / d; my.x += ex * k; my.z += ez * k; for (const p of hist) { p[1] += ex * k; p[2] += ez * k; } }
}

// ---------- events ----------
const who = (id) => my.roster.get(id), cls = (t) => (t === 0 ? 'r' : t === 1 ? 't' : 'dimmed'), V = (x, y, z) => new THREE.Vector3(x, y, z);
const buildName = (n) => n.replace(/ Base$/, ' Base');
function onEvent(e) {
  const d = e.x === undefined ? 0 : Math.hypot(e.x - my.x, e.z - my.z), o = e.id && units.get(e.id), mine = e.id === my.id;
  switch (e.e) {
    case 'hit': {
      const b = buildings.get(e.id); if (b) b.hit = 0.2; if (o?.a) { o.a.pop = 1; o.a.hitT = 1; } if (d > 42) break; const y = b ? 3.4 : 2.1;
      if (e.by === my.id) { hud.num(e.x, y + 0.8, e.z, e.n, e.c ? '#ffcf4d' : '#ffffff', e.c ? 30 : b ? 18 : 22); sfx('hit', d); } else if (mine) { hud.num(e.x, y, e.z, '-' + e.n, '#ff8a72', 21); sfx('hurt', 0, 0.1); hurt = Math.min(0.55, hurt + 0.18); }
      if (!e.q) fx.spark(e.x, b ? 1.8 : 1.2, e.z, 3, b ? ['#cdbfa6', '#ffd76a'] : ['#fff1c9', '#ff8a5c'], 6); break; }
    case 'miss': hud.num(e.x, 3, e.z, 'Dodged', '#a9ebff', 18); break;
    case 'heal': if (e.by === my.id || mine) hud.num(e.x, 3, e.z, '+' + e.n, '#8fe36a', 19); sfx('heal', d, 0.15); break;
    case 'link': { const t = units.get(e.id); if (t) fx.beam(V(e.x, 1.2, e.z), V(t.x, 1.4, t.z), '#8fe36a', 0.1, 0.22); break; }
    case 'atk': {
      if (o) { o.a.attack(e.w); o.f = e.a; o.hold = 0.28; } const w = WEAPONS[e.w]; sfx(e.w, d, 0.03);
      const px = mine ? my.x : e.x, pz = mine ? my.z : e.z, gx = px + Math.cos(e.a) * 1.5, gz = pz + Math.sin(e.a) * 1.5;
      if (w.type === 'melee') fx.slash(px, pz, e.a, w.range, w.arc, e.w === 'blade' ? '#e6fbff' : '#fff1c9'); else if (w.type === 'beam') { fx.beam(V(gx, 1.4, gz), V(px + Math.cos(e.a) * w.range, 1.1, pz + Math.sin(e.a) * w.range), '#62f0dd', 0.22); } else if (w.type === 'cone') { for (let i = 0; i < 14; i++) { const a = e.a + (Math.random() - 0.5) * w.arc, v = 14 + Math.random() * 14; fx.sparks.add({ x: gx, y: 1.3, z: gz, vx: Math.cos(a) * v, vz: Math.sin(a) * v, size: 0.13, life: 0.3, c: '#ffcf4d', stretch: 5, drag: 3 }); } fx.puff(gx, gz, 3, '#e0d4bd', 0.4, 2, 1.1, 0.35); } else if (e.w !== 'syringe') fx.spark(gx, 1.4, gz, 2, e.w === 'arcwand' ? '#8ff0ff' : '#ffe08a', 5, 0.12, 0.12); break; }
    case 'twr': { const b = buildings.get(e.sid); if (b) { b.aim = Math.PI / 2 - e.a; b.kick = 1; } sfx('tower', d, 0.08); break; }
    case 'matk': { const m = units.get(e.mid); if (m) m.a.atk = 1; break; }
    case 'slam': fx.boom(e.x, e.z, e.r); fx.shake = Math.max(fx.shake, d < 16 ? 0.4 : 0); sfx('boom', d); break;
    case 'boom': fx.boom(e.x, e.z, e.r, e.look); sfx('boom', d + 8, 0.06); break;
    case 'bolt': fx.bolt(e.x, e.z); sfx('bolt', d, 0.05); break;
    case 'flash': { fx.flare(e.x, 1.2, e.z, e.r * 4, '#ffffff', 0.5); fx.star(e.x, 1.2, e.z, e.r * 1.6, '#ffffff', 0.25); fx.ring(e.x, e.z, e.r, '#fffbe0'); fx.dust(e.x, e.z, 6, 1.2, 4); sfx('bolt', d); if (!snap?.me.dead) { const p = project(e.x, 1, e.z), k = e.team === my.team ? 0.35 : d < e.r + 4 ? 1 : p ? 0.75 : d < 34 ? 0.3 : 0; flash = Math.max(flash, k); } break; }
    case 'stun': fx.star(e.x, 3, e.z, 1.2, '#ffe08a', 0.3); fx.spark(e.x, 2.8, e.z, 5, '#ffe08a', 4, 0.14, 0.5); if (mine) hud.toast(`Stunned for ${e.s.toFixed(1)}s`); break;
    case 'shock': fx.shock(e.x, e.z, e.r); sfx('bolt', d); sfx('boom', d + 6, 0.05); break;
    case 'snap': fx.snap(e.x, e.z); { const m = traps.get(e.id); if (m) m.userData.closed = 1; } sfx('hit', d); if (mine) hud.toast('Caught in a bear trap'); break;
    case 'toss': if (o) o.toss = { t0: performance.now() / 1000, T: e.T }; fx.dust(e.x, e.z, 4, 1, 3); break;
    case 'land': fx.dust(e.x, e.z, 6, 1.2, 4); fx.ring(e.x, e.z, 2, '#e3cca6', 0.35); break;
    case 'throw': if (o) { o.a.throwIt(); o.hold = 0.35; } sfx('dodge', d, 0.1); break;
    case 'reload': if (o) o.a.reloadT = 1; if (mine) sfx('craft', 0, 0.2); break;
    case 'refill': hud.toast(`Used 1 ${e.res} for fresh rounds`); break;
    case 'drop': fx.spark(e.x, 1, e.z, 16, ['#ffcf4d', '#4fe0d2', '#e8584a'], 7); fx.ring(e.x, e.z, 3, '#ffcf4d', 0.6); if (d < 30) hud.num(e.x, 3.4, e.z, `${e.n} parts dropped`, '#ffe08a', 20); break;
    case 'dodge': fx.puff(e.x, e.z, 6, '#e0d4bd', 0.45, 3); if (o && e.role !== 'tank' && e.role !== 'power') o.a.roll = 1; if (e.role === 'medic') { fx.ring(e.x, e.z, 7, '#8fe36a'); } if (e.role === 'support') fx.ring(e.x, e.z, 8, '#ffcf4d'); if (e.role === 'power') { fx.boom(e.x, e.z, 1.2, 'arcwand'); } if (d < 20) sfx('dodge'); if (mine) my.dodging = 0.35; break;
    case 'blink': fx.boom(e.x, e.z, 1.3, 'arcwand'); break;
    case 'ult': sfx('ult', d); if (e.role === 'tank') { fx.ring(e.x, e.z, 7.5, '#fff1c9', 0.6, 0.3); fx.puff(e.x, e.z, 24, ['#cdbfa6', '#a89c88'], 0.9, 11); fx.shake = Math.max(fx.shake, d < 18 ? 0.55 : 0); if (o) o.a.roll = 0.6; sfx('boom', d); } else if (e.role === 'support') { fx.puff(e.tx, e.tz, 12, '#e0d4bd', 0.6, 4); fx.ring(e.tx, e.tz, 9, '#8fe6ff'); } else fx.ring(e.x, e.z, 3, '#ffcf4d'); break;
    case 'got': if (mine) { hud.num(e.x, 1.6, e.z, '+' + e.n, RES_COLOR[e.res], 22); sfx('got'); } fx.spark(e.x, 0.6, e.z, 4, RES_COLOR[e.res], 4); break;
    case 'gun': fx.ring(e.x, e.z, 2, '#ffe08a'); if (mine) { hud.toast(`${WEAPONS[e.w].name} picked up`); sfx('craft'); } break;
    case 'craft': if (mine) { hud.toast(`${GADGETS[e.g].name} assembled`); sfx('craft'); } break;
    case 'wfix': fx.spark(e.x, 1.3, e.z, 8, '#ffe08a', 5); if (mine) sfx('craft'); break;
    case 'deny': hud.toast(e.text); sfx('deny', 0, 0.3); break;
    case 'bought': if (mine) { sfx('good'); hud.banner(e.item === 'tier' ? 'Weapon upgraded' : ITEMS[e.item].name, e.item === 'tier' ? 'More damage on every weapon, and fully repaired' : ITEMS[e.item].desc, 'good'); } fx.ring(e.x, e.z, 2.4, '#ffcf4d'); fx.star(e.x, 2.4, e.z, 1.8, '#ffe08a', 0.3); break;
    case 'place': fx.puff(e.x, e.z, 4, '#cdbfa6', 0.3, 2); break;
    case 'give': fx.beam(V(e.x, 1.4, e.z), V(e.tx, 2.6, e.tz), '#ffe08a', 0.16, 0.25); sfx('fix', d, 0.08); break;
    case 'fix': fx.spark(e.x + Math.random() * 2 - 1, 1.6, e.z + 1.5, 4, ['#ffe08a', '#ffffff'], 5); sfx('fix', d, 0.08); break;
    case 'rise': fx.ring(e.x, e.z, 4, '#8fe36a'); fx.puff(e.x, e.z, 10, '#e0d4bd', 0.6, 4); break;
    case 'lvl': fx.ring(e.x, e.z, 3, '#ffcf4d', 0.7, 0.3); if (mine) { const R = ROLES[my.role]; hud.num(e.x, 3.4, e.z, 'Level up', '#ffcf4d', 28); hud.num(e.x, 2.4, e.z, `+${R.hpLv} health  +${R.atkLv} attack`, '#fff1c9', 17); sfx('lvl'); } break;
    case 'tame': fx.ring(e.x, e.z, 2, TC[e.team].a); fx.puff(e.x, e.z, 5, '#b6d66a', 0.35, 3); break;
    case 'die': fx.puff(e.x, e.z, 6 + e.r * 4, ['#8f8474', '#b6a98f'], 0.4 + e.r * 0.2, 3 + e.r); break;
    case 'buff': if (mine) { hud.banner(BUFFS[e.b].name, BUFFS[e.b].desc, 'good'); sfx('good'); } break;
    case 'recall': fx.ring(e.x, e.z, 2.4, '#a9ebff', 1.2); break;
    case 'spawn': fx.ring(e.x, e.z, 3, '#a9ebff'); break;
    case 'cart': if (e.team === my.team && d < 46) hud.num(e.x, 3, e.z, `+${e.n} supplies`, '#ffe08a', 22); break;
    case 'kill': {
      const v = who(e.v), k = who(e.k); fx.puff(e.x, e.z, 12, ['#f7ecd6', '#cdbda6'], 0.5, 4); fx.spark(e.x, 1.4, e.z, 14, ['#ffcf4d', '#f0563f'], 9);
      hud.feed(`<span class="${k ? cls(k.team) : 'dimmed'}">${k ? esc(k.name) : e.kt === 2 ? 'Monsters' : 'A tower'}</span> took down <span class="${cls(v.team)}">${esc(v.name)}</span>`);
      if (e.k === my.id) { hud.banner(`You took down ${v.name}`, '', 'good'); sfx('kill'); } else if (e.v === my.id) { sfx('death'); hurt = 0; } else if (e.a.includes(my.id)) hud.toast(`Assist on ${v.name}`); break; }
    case 'fall': fx.collapse(e.x, e.z, e.r); sfx('boom', d * 0.6); break;
    case 'lost': { const bad = e.team === my.team; hud.banner(`${bad ? 'Your' : 'Enemy'} ${buildName(e.name)} has fallen`, bad ? 'Your faction respawns 3 seconds slower' : 'They respawn 3 seconds slower', bad ? 'bad' : 'good'); sfx(bad ? 'bad' : 'good'); break; }
    case 'alarm': if (e.team === my.team) { hud.alarm(e.x, e.z); hud.feed(`<span class="${cls(e.team)}">${esc(e.name)}</span> is under attack`); sfx('bad', 0, 4); } break;
    case 'upg': if (e.team === my.team) { hud.feed(`<span class="${cls(e.team)}">${esc(e.name)}</span> reached level ${e.level}`); hud.banner(`${e.name} is now level ${e.level}`, 'Its towers: +15% damage, +22% health, 35% repaired. Its faction bonus and supply trucks grow', 'good'); } fx.ring(e.x, e.z, 9, '#ffcf4d', 0.9); fx.puff(e.x, e.z, 14, '#fff1c9', 0.7, 6); break;
    case 'city': if (e.team === my.team) { hud.banner(`Your city is now level ${e.level}`, 'Everyone gains 4% health and damage', 'good'); sfx('good'); } else hud.feed(`<span class="${cls(e.team)}">${TEAMS[e.team].name}</span> grew their city to level ${e.level}`); break;
    case 'depot': hud.feed(`<span class="${cls(e.team)}">${TEAMS[e.team].name}</span> captured a salvage yard`); fx.ring(e.x, e.z, 6, TC[e.team].a, 0.8); break;
    case 'boss': { const us = e.team === my.team; hud.banner(`${us ? 'Your faction' : 'The enemy'} slew the ${MOBS[e.type].name}`, BUFFS[e.type === 'dragon' ? 'mystic' : 'siege'].desc, us ? 'good' : 'bad'); sfx('boss'); break; }
    case 'say': if (e.tone === 'boss') { hud.banner(e.text, '', 'boss'); sfx('boss'); } else hud.feed(esc(e.text)); break;
  }
}

// ---------- input ----------
const keys = new Set(), mouse = { x: 0, y: 0, atk: false, gx: 0, gz: 0 }, stick = { x: 0, z: 0 }, tkeys = { atk: false, use: false }; let aiming = null, hurt = 0;
const panelOpen = () => !$('shop').hidden || !$('help').hidden;
function beginAim(id) { // things with a landing spot: hold to aim, release to use
  if (!snap || snap.me.dead) return; const me = snap.me;
  if (id === 'ult') { if (me.uc > 0) { hud.toast(`${ROLES[my.role].ult.name} is recharging`); return; } const R = ROLES[my.role].ult.range; if (touch || my.role === 'tank' || my.role === 'attacker') { act('ult'); return; } aiming = { id, range: R, r: { power: 6, medic: 6.5, support: 2 }[my.role] }; return; }
  const i = GADGET_IDS.indexOf(id), g = GADGETS[id]; if (!me.g[i] || touch) { act('gadget', id); return; } aiming = { id, range: g.throw, r: { smoke: 6, fire: 4.2, flash: 6, snare: 6 }[id] || 1.1 };
}
function endAim(id) { if (!aiming || aiming.id !== id) return; aiming = null; sendInput(); act(id === 'ult' ? 'ult' : 'gadget', id === 'ult' ? '' : id); }
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') $('play').click(); return; } if (!joined) return; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey) return; keys.add(e.code); unlock();
  const n = /^Digit([1-6])$/.exec(e.code); if (n) beginAim(GADGET_IDS[n[1] - 1]);
  else if (e.code === 'Space') { sendInput(); act('dodge'); } else if (e.code === 'KeyR') beginAim('ult'); else if (e.code === 'KeyQ') act('swap'); else if (e.code === 'KeyX') act('reload'); else if (e.code === 'KeyV') act('fix'); else if (e.code === 'KeyB') act('recall'); else if (e.code === 'KeyC') hud.toggle('shop'); else if (e.code === 'KeyH') hud.toggle('help'); else if (e.code === 'Tab') { $('score').hidden = false; if (snap) hud.score(snap, my); } else if (e.code === 'Escape') { aiming = null; peek(null); $('shop').hidden = $('help').hidden = true; }
});
addEventListener('keyup', (e) => { keys.delete(e.code); const n = /^Digit([1-6])$/.exec(e.code); if (n) endAim(GADGET_IDS[n[1] - 1]); if (e.code === 'KeyR') endAim('ult'); if (e.code === 'Tab' && !snap?.over) $('score').hidden = true; });
addEventListener('blur', () => { keys.clear(); mouse.atk = false; aiming = null; });
addEventListener('contextmenu', (e) => e.preventDefault());
if (!touch) {
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  $('gl').addEventListener('pointerdown', (e) => { unlock(); if (!joined) return; mouse.x = e.clientX; mouse.y = e.clientY; if (panelOpen()) { $('shop').hidden = $('help').hidden = true; return; } if (e.button === 0) { if (aiming) endAim(aiming.id); else mouse.atk = true; } if (e.button === 2) { sendInput(); beginAim('ult'); } });
  addEventListener('pointerup', (e) => { if (e.button === 0) mouse.atk = false; if (e.button === 2) endAim('ult'); });
} else {
  const s = $('stick'), k = s.firstElementChild; s.style.pointerEvents = 'auto'; s.style.touchAction = 'none';
  const mv = (e) => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left - 64) / 50, y = (e.clientY - b.top - 64) / 50, L = Math.max(1, Math.hypot(x, y)); stick.x = x / L; stick.z = y / L; k.style.transform = `translate(${stick.x * 42}px,${stick.z * 42}px)`; };
  s.onpointerdown = (e) => { unlock(); s.setPointerCapture(e.pointerId); mv(e); }; s.onpointermove = (e) => { if (e.buttons) mv(e); }; s.onpointerup = s.onpointercancel = () => { stick.x = stick.z = 0; k.style.transform = ''; };
  for (const [id, key] of [['kAtk', 'atk'], ['kUse', 'use']]) { const b = $(id); b.onpointerdown = (e) => { unlock(); b.setPointerCapture(e.pointerId); tkeys[key] = true; }; b.onpointerup = b.onpointercancel = () => { tkeys[key] = false; }; }
}
$('kDodge').onclick = () => act('dodge'); $('kUlt').onclick = () => act('ult'); $('kWeapon').onclick = () => act('reload'); $('alt').style.pointerEvents = 'auto'; $('alt').onclick = () => act('swap'); $('oShop').onclick = () => hud.toggle('shop'); $('oRecall').onclick = () => act('recall'); $('oFix').onclick = () => act('fix'); $('oHelp').onclick = () => hud.toggle('help'); $('gadgets').onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) act('gadget', b.dataset.g); }; for (const b of document.querySelectorAll('#hud button')) b.tabIndex = -1;
const muteLabel = () => { $('oMute').textContent = muted ? 'Sound off' : 'Sound on'; }; $('oMute').onclick = () => { unlock(); setMuted(!muted); muteLabel(); }; muteLabel();

function peek(p) { if (hud) hud.peek = p; $('back').hidden = !p; }
{ let drag = false; const m = $('map'); m.style.pointerEvents = 'auto';
  m.addEventListener('pointerdown', (e) => { if (!joined) return; e.preventDefault(); drag = true; m.setPointerCapture(e.pointerId); peek(hud.toWorld(e)); });
  m.addEventListener('pointermove', (e) => { if (drag) peek(hud.toWorld(e)); }); m.addEventListener('pointerup', () => { drag = false; });
  $('team5').onclick = (e) => { const b = e.target.closest('[data-id]'), o = b && units.get(+b.dataset.id); if (o) peek(+b.dataset.id === my.id ? null : [o.x, o.z]); };
  $('back').onclick = () => peek(null); $('back').style.pointerEvents = 'auto'; }
function moveVec() { let x = stick.x, z = stick.z; if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1; if (keys.has('KeyW') || keys.has('ArrowUp')) z -= 1; if (keys.has('KeyS') || keys.has('ArrowDown')) z += 1; const L = Math.hypot(x, z); return L > 1 ? [x / L, z / L] : [x, z]; }
let sentKey = '', skipped = false;
function sendInput() {
  if (!joined || !snap) return; const [x, z] = moveVec();
  if (SITE && room) { const k = `${x},${z},${mouse.atk || tkeys.atk},${keys.has('KeyE') || tkeys.use}`; skipped = !skipped && k === sentKey; sentKey = k; if (skipped) return; } // half as many messages online, but changes go at once
  let ax = mouse.gx, az = mouse.gz;
  if (touch) { let best = null, bd = 16; for (const o of units.values()) if (o.kind < 2 && (o.team ?? o.u[9]) !== my.team) { const d = Math.hypot(o.x - my.x, o.z - my.z); if (d < bd) { bd = d; best = o; } } const f = units.get(my.id)?.f || 0; ax = best ? best.x : my.x + Math.cos(f) * 8; az = best ? best.z : my.z + Math.sin(f) * 8; }
  send({ m: 'i', q: ++seq, x, z, a: Math.atan2(az - my.z, ax - my.x), ax, az, k: mouse.atk || tkeys.atk, u: keys.has('KeyE') || tkeys.use, auto: touch }); hist.push([seq, my.x, my.z]); if (hist.length > 90) hist.shift();
}
setInterval(sendInput, 33);

// ---------- frame ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3(), ndc = new THREE.Vector2(), focus = new THREE.Vector3(-88, 0, -84), OFF = new THREE.Vector3(0, 29, 21.5); let vista = 0;
const ground = (nx, ny, out) => { ndc.set(nx, ny); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, out); };
const project = (x, y, z) => { tmp.set(x, y, z).project(camera); if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.15) return null; return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H }; };
const lerpA = (a, b, k) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * k; };
let prev = performance.now() / 1000, mapT = 0, slow = 0, frames = 0; export const dbg = { cam: null, freeze: false };

function frame() {
  requestAnimationFrame(frame); const now = performance.now() / 1000, dt = Math.min(0.05, now - prev); const raw = now - prev; prev = now; shared.time.value = now; tick(now, dt);
  if (frames++ > 60 && document.visibilityState === 'visible') { slow = slow * 0.97 + (raw > 0.024 ? 1 : 0) * 0.03; if (slow > 0.8 && quality > 0.85) { quality = Math.max(0.85, quality - 0.2); slow = 0; resize(); } } // drop resolution on slower machines
}
function tick(now, dt) {
  const bars = [];
  if (joined && snap) {
    const me = snap.me, [mx, mz] = moveVec();
    if (!me.dead) {
      if (me.lock || my.dodging > 0) { my.dodging = Math.max(0, (my.dodging || 0) - dt); const k = 1 - Math.exp(-dt * 22); my.x += (me.x - my.x) * k; my.z += (me.z - my.z) * k; hist.length = 0; }
      else if (mx || mz) { my.x += mx * me.sp * dt; my.z += mz * me.sp * dt; resolve(my, 0.7, blocks); }
    }
    const rt = now - 0.13; // others are shown a moment in the past so they glide between updates
    for (const [id, o] of units) {
      const ox = o.x, oz = o.z;
      if (id === my.id) { o.x = my.x; o.z = my.z; { const B = o.buf, a = B[B.length - 2], b = B[B.length - 1], k = a && b[0] > a[0] ? Math.min(1, (now - b[0]) / (b[0] - a[0])) : 1; o.air = a ? a[4] + (b[4] - a[4]) * k : b[4]; } const t = o.u[4]; if (o.hold > 0) o.hold -= dt; else o.f = lerpA(o.f, mx || mz ? Math.atan2(mz, mx) : t, 1 - Math.exp(-dt * 16)); }
      else { const B = o.buf; let i = B.length - 1; while (i > 0 && B[i - 1][0] > rt) i--; const b = B[i], a = B[i - 1] || b, k = b[0] > a[0] ? Math.max(0, Math.min(1.15, (rt - a[0]) / (b[0] - a[0]))) : 1; o.x = a[1] + (b[1] - a[1]) * k; o.z = a[2] + (b[2] - a[2]) * k; o.air = (a[4] || 0) + ((b[4] || 0) - (a[4] || 0)) * Math.min(1, k); if (o.hold > 0) o.hold -= dt; else o.f = lerpA(o.f, b[3], 1 - Math.exp(-dt * 13)); }
      const v = dt > 0 ? Math.min(14, Math.hypot(o.x - ox, o.z - oz) / dt) : 0; o.speed += (v - o.speed) * Math.min(1, dt * 14); const y = groundY(o.x, o.z); o.g.position.set(o.x, y + (o.air || 0), o.z); o.g.rotation.y = Math.PI / 2 - o.f; o.g.rotation.x = o.air > 0.15 ? Math.sin(now * 9) * 0.5 : 0; if (o.a) o.a.update(dt, now, o.speed, o.u[7], o.kind === 0 ? o.u[11] : '');
      if (y < -0.6 && o.speed > 2 && Math.random() < dt * 9) fx.puff(o.x, o.z, 1, '#e6fbf6', 0.25, 1, -0.3, 0.4);
      bar(o, id, y, bars);
    }
    for (const m of shots.values()) { const d = m.userData.d, T = now - m.userData.at; if (typeof d[3] === 'string' && d[3].startsWith('lob')) { const k = Math.min(1, d[7] + T * 1.6); m.position.set(d[1] + (d[5] - d[1]) * k, 1.3 + Math.sin(k * Math.PI) * 4.5, d[2] + (d[6] - d[2]) * k); m.rotation.x += dt * 12; } else { m.position.set(d[1] + d[5] * T, 1.3, d[2] + d[6] * T); m.rotation.y = Math.atan2(d[5], d[6]); if (['rocket', 'dragon', 'farm', 'oil', 'power', 'arcwand', 'main', 'mid'].includes(d[3]) && Math.random() < dt * 45) fx.cards.add({ sheet: 'smoke', x: m.position.x, y: 1.3, z: m.position.z, size: d[3] === 'rocket' ? 1 : 0.7, life: 0.45, vy: 0.4, color: { rocket: '#e8e0cf', dragon: '#b98cff', farm: '#b6f25a', oil: '#ff9a3c', power: '#8ff0ff', arcwand: '#8ff0ff' }[d[3]] || '#fff1c9', grow: 0.8, alpha: 0.8 }); if (d[3] === 'rocket') fx.flare(m.position.x, 1.3, m.position.z, 1.1, '#ffb347', 0.08); } }
    for (const m of loot.values()) { const g = m.children[0]; g.rotation.y = now * 1.4 + m.position.x; g.position.y = (m.userData.d[1].startsWith('w_') ? 1 : 0.05) + Math.sin(now * 2.6 + m.position.z) * 0.09; }
    for (const b of structs) if (!b.dead && Math.abs(b.x - my.x) < 44 && Math.abs(b.z - my.z) < 34) bars.push({ x: b.x, y: TOP[b.type], z: b.z, w: b.r >= 4 ? 124 : b.r > 1.6 ? 84 : 60, h: b.r > 1.6 ? 8 : 6, f: b.hp, c: b.team === my.team ? '#5fb4ff' : '#f0563f', name: b.r >= 4 ? STRUCT[b.type].name : '' });
    ground(mouse.x / W * 2 - 1, 1 - mouse.y / H * 2, tmp) && (mouse.gx = tmp.x, mouse.gz = tmp.z);
    foot.visible = !me.dead; foot.position.set(my.x, groundY(my.x, my.z) + 0.1, my.z); aimRing.visible = rangeRing.visible = !!aiming && !me.dead;
    if (aiming) { const dx = mouse.gx - my.x, dz = mouse.gz - my.z, L = Math.hypot(dx, dz) || 1, k = Math.min(L, aiming.range) / L; aimRing.position.set(my.x + dx * k, 0.15, my.z + dz * k); aimRing.scale.setScalar(aiming.r); rangeRing.position.set(my.x, 0.14, my.z); rangeRing.scale.setScalar(aiming.range); }
    if (hud.peek && (mx || mz) && !me.dead) peek(null); const fx0 = hud.peek ? hud.peek[0] : my.x, fz0 = hud.peek ? hud.peek[1] : my.z; focus.lerp(tmp.set(fx0, 0, fz0), camera.userData.snap ? 1 : 1 - Math.exp(-dt * (hud.peek ? 7 : 11))); camera.userData.snap = false;
  } else { focus.set(-86 + Math.sin(now * 0.1) * 5, 0, -80 + Math.cos(now * 0.13) * 3); foot.visible = aimRing.visible = rangeRing.visible = false; }
  for (const b of buildings.values()) b.update(dt, now); for (const y of yards) y.update(now); fx.update(dt, now, camera);
  for (const m of traps.values()) { const j = m.userData.jaws; if (!j) continue; const c = m.userData.d?.[5] || m.userData.closed; for (const p of j) p.rotation.x += (p.userData.s * (c ? 0.06 : 1.48) - p.rotation.x) * Math.min(1, dt * (c ? 30 : 6)); }
  for (const r of rings) { const dead = r.s.dead, near = Math.abs(r.s.x - focus.x) < 70 && Math.abs(r.s.z - focus.z) < 55; r.g.visible = joined && !dead && near; if (!r.g.visible) continue; const inside = r.foe && Math.hypot(my.x - r.s.x, my.z - r.s.z) < r.R && !snap?.me.dead; r.line.material.opacity += ((inside ? 0.7 : r.foe ? 0.26 : 0.12) - r.line.material.opacity) * Math.min(1, dt * 6); r.fill.material.opacity = inside ? 0.09 + Math.sin(now * 6) * 0.03 : r.foe ? 0.035 : 0; }
  flash = Math.max(0, flash - dt * 0.55); $('flash').style.opacity = Math.min(1, flash * 1.4).toFixed(3);
  if (land) { land.flame.scale.set(1 + Math.sin(now * 9) * 0.06, 1 + Math.sin(now * 7) * 0.12, 1); if (Math.random() < dt * 14 && focus.x < -50 && focus.z < -50) fx.puff(land.splash.x, land.splash.z, 1, '#eafcf8', 0.7, 2.4, -0.2, 0.6); }
  const sh = fx.shake * fx.shake * 1.6, menu = !joined; const vd = Math.hypot(focus.x + 100, focus.z + 100); vista += (THREE.MathUtils.smoothstep(62 - vd, 0, 34) - vista) * Math.min(1, dt * 3); camera.position.set(focus.x, OFF.y - vista * 5, focus.z + OFF.z + vista * 9); if (menu) camera.position.set(focus.x + 4, 17, focus.z + 30); camera.position.x += Math.sin(now * 61) * sh; camera.position.y += Math.sin(now * 53) * sh; camera.lookAt(menu ? focus.x - 27 : focus.x + Math.sin(now * 61) * sh - vista * 2, menu ? 5 : 0.6 + vista * 2, menu ? focus.z - 8 : focus.z - 0.6 - vista * 5);
  if (dbg.cam) { camera.position.set(...dbg.cam.slice(0, 3)); camera.lookAt(...dbg.cam.slice(3)); focus.set(dbg.cam[3], 0, dbg.cam[5]); }
  { const tx = 88 / sun.shadow.mapSize.x, r = Lr.dot(focus), u = Lu.dot(focus), w = Ld.dot(focus); sun.target.position.copy(Lr).multiplyScalar(Math.round(r / tx) * tx).addScaledVector(Lu, Math.round(u / tx) * tx).addScaledVector(Ld, w); sun.position.copy(sun.target.position).add(SUN); } // snap to whole shadow texels so shadows never crawl camera.updateMatrixWorld();
  hurt = Math.max(0, hurt - dt * 0.9); ink.mat.uniforms.uHurt.value = hurt; const gr = ink.mat.uniforms.uGrey; gr.value += ((snap?.me.dead ? 0.8 : 0) - gr.value) * Math.min(1, dt * 4); ink.render(scene, camera);
  if (hud) { hud.drawOver(joined ? bars : [], project, dt, devicePixelRatio); if (joined && now > mapT) { mapT = now + 0.08; const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const v = ground(a, b, new THREE.Vector3()); return v ? [v.x, v.z] : [my.x, my.z]; }); hud.drawMap(my, c, 0.08); } }
}
const ACT = { deliver: ['Delivering', '#5c7a3a'], repair: ['Repairing', '#5c7a3a'], rebuild: ['Rebuilding', '#5c7a3a'], invest: ['Upgrading base', '#8a6a1c'], swap: ['Taking weapon', '#4a5a6a'], throw: ['Throwing', '#8a4a1c'], reload: ['Reloading', '#6a5a2a'], recall: ['Returning home', '#2f6a8a'], stun: ['Stunned', '#8a2f2f'], air: ['Thrown!', '#8a2f2f'] };
function bar(o, id, y, out) {
  const u = o.u, f = u[5] / u[6];
  if (o.kind === 0) { const h = my.roster.get(id), mine = id === my.id; const A = ACT[u[11]]; out.push({ x: o.x, y: y + 4.1 + (o.air || 0), z: o.z, w: 78, h: 9, f, sh: u[10] / u[6], c: mine ? '#86d45a' : o.team === my.team ? '#5fb4ff' : '#f0563f', ticks: Math.min(14, Math.round(u[6] / 500)), lv: u[8], name: mine ? '' : h.name, act: A?.[0], ac: A?.[1], ap: mine && u[11] === 'reload' && snap.me.rl ? 1 - snap.me.rl[0] / snap.me.rl[1] : undefined }); }
  else if (o.kind === 1) { const big = u[8] === 'dragon' || u[8] === 'titan'; if (f < 0.999 || big || u[9] < 2) out.push({ x: o.x, y: y + { goblin: 2.4, brute: 3.6, crab: 3.9, hound: 3, golem: 4.3, wisp: 3, dragon: 9.5, titan: 9.6 }[u[8]], z: o.z, w: big ? 150 : u[8] === 'goblin' ? 34 : 60, h: big ? 10 : 5, f, c: u[10] ? '#86d45a' : u[9] === my.team ? '#5fb4ff' : u[9] < 2 ? '#f0563f' : '#f0b429', name: big ? MOBS[u[8]].name : '' }); }
  else out.push({ x: o.x, y: y + 3.6, z: o.z, w: 54, h: 5, f, c: o.team === my.team ? '#5fb4ff' : '#f0563f' });
}

// ---------- start screen ----------
function drawLobby() {
  if (!icons) return; if (!lobby) { $('slots').textContent = note || 'Connecting…'; return; } const t = want.team, side = t < 0 ? 0 : t, hum = [0, 1].map((k) => lobby.slots.filter((s) => s.team === k && !s.bot).length);
  $('team').innerHTML = [[-1, 'Either side', ''], [0, 'Rustborn', '#b9571c'], [1, 'Tidewatch', '#2a66b8']].map(([v, n, c]) => `<button role="radio" aria-checked="${v === t}" data-t="${v}" style="--c:${c || '#6b5a70'}">${n}</button>`).join('');
  const taken = (r) => (t < 0 ? [0, 1] : [t]).every((k) => lobby.slots.some((s) => s.team === k && s.role === r && !s.bot));
  $('roles').innerHTML = ROLE_IDS.map((r) => `<button role="radio" aria-checked="${r === want.role}" data-r="${r}" class="${taken(r) ? 'taken' : ''}"><img alt="" src="${icons[r + side]}">${ROLES[r].title}<small>${taken(r) ? 'Taken' : ROLES[r].name}</small></button>`).join('');
  const R = ROLES[want.role]; $('roleInfo').innerHTML = `<p>${R.blurb}</p><p><b>${WEAPONS[R.weapon].name}</b> is your starting weapon.</p><p><b>${R.dodge.name}</b>, ${R.dodge.cd}s: ${R.dodge.desc}</p><p><b>${R.ult.name}</b>, ${R.ult.cd}s: ${R.ult.desc}</p>`;
  $('slots').textContent = note || (solo() ? 'You and nine bots.' : hum[0] + hum[1] ? `${hum[0] + hum[1]} playing. Bots fill the other seats.` : 'Bots fill every empty seat until friends join.');
  if (SITE) { for (const b of $('mode').children) b.setAttribute('aria-checked', String((b.dataset.m === 'friends') === !!room)); $('modeRow').hidden = false; $('inviteRow').hidden = !room; $('invite').value = inviteLink(); $('oInvite').hidden = !room; }
}
$('team').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { want.team = +b.dataset.t; drawLobby(); } }; $('roles').onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) { want.role = b.dataset.r; store.set('lf-role', want.role); drawLobby(); } };
$('mode').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) setRoom(b.dataset.m === 'friends' ? room || makeCode() : ''); }; $('copy').onclick = (e) => copyInvite(e.currentTarget); $('oInvite').onclick = (e) => copyInvite(e.currentTarget); $('invite').onfocus = (e) => e.target.select();
$('name').value = store.get('lf-name') || ''; $('name').placeholder = 'Survivor'; $('play').onclick = () => { unlock(); store.set('lf-name', $('name').value); join(); };

(async () => {
  await Promise.all([document.fonts.load('20px Lilita'), document.fonts.load('700 13px Barlow')]); await new Promise((r) => setTimeout(r, 30));
  buildGround(scene); land = await buildScenery(scene); icons = { ...renderIcons(), ...ICONS }; hud = new Hud(icons, act); connect(); frame(); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 500);
})().catch((e) => { $('loadT').textContent = `Could not start: ${e.message}`; console.error(e); });
window.__lf = { dbg, my, units, scene, renderer, camera, act, send, snap: () => snap, tick, BASES, ink, fx, ev: onEvent, traps, get hud() { return hud; }, trapMesh, shotMesh, Mob, groundY };
