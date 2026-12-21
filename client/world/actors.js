// Everything that moves: the five survivors per faction, monsters, trucks and pickups.
// Heroes are one big head-and-body block on thin legs, like the reference cartoon cast.
import * as THREE from 'three';
import { Kit, toon, loft, rng } from './kit.js';
import { TC } from './buildings.js';

const skin = '#f2c39b', ink = '#2b2526', bone = '#f5ecd9';
const PI = Math.PI;
const mat = () => toon({ flat: true });

function eyes(k, y, z, gap = 0.25, s = 1, look = 0.03) { for (const x of [-gap, gap]) k.ball(0.17 * s, '#ffffff', x, y, z, [1, 1.08, 0.55]).ball(0.065 * s, ink, x + look, y - 0.01, z + 0.085 * s, [1, 1, 0.6]); }
// The block: [bottom of shirt, shirt, neck line, face, top]
function block(k, w, d, h, shirt, c = skin, top = 0.86) {
  k.loft([[0, 0.02, 0.02, shirt], [0, w * 1.04, d * 1.02, shirt], [0.08, w * 1.1, d * 1.08, shirt], [h * 0.3, w * 1.04, d * 1.04, shirt], [h * 0.31, w * 1.0, d, c], [h * 0.6, w * 0.97, d * 0.98, c], [h * 0.93, w * top, d * top, c], [h, w * top * 0.8, d * top * 0.8, c], [h * 1.01, 0.02, 0.02, c]]);
}
const nose = (k, y, z, s, c = '#eab489') => k.ball(0.2 * s, c, 0, y, z + 0.1, [0.95, 1.2, 0.95]);
const ears = (k, y, w, c = skin) => { for (const s of [-1, 1]) k.ball(0.17, c, s * (w + 0.03), y, -0.02, [0.55, 1.1, 0.8]); };

const LOOK = {
  tank: { // beanie pulled over the eyes, skull shirt
    w: 0.82, d: 0.62, h: 2.0, pants: '#3d3a40', body(k, t) {
      const c = t ? '#2f4f8f' : '#8d2442'; block(k, 0.82, 0.62, 2.0, '#34313a'); ears(k, 1.12, 0.8); nose(k, 1.04, 0.62, 1.55); k.box(0.42, 0.055, 0.05, ink, 0.02, 0.76, 0.62, 0, 0, 0.06);
      k.loft([[1.28, 0.9, 0.7, c], [1.34, 0.96, 0.76, c], [1.56, 0.96, 0.76, c], [1.6, 0.86, 0.67, c], [2.15, 0.78, 0.6, c], [2.4, 0.5, 0.4, c], [2.46, 0.03, 0.03, c]]); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; k.box(0.05, 0.2, 0.05, t ? '#24407a' : '#701a33', Math.cos(a) * 0.95, 1.45, Math.sin(a) * 0.75); }
      k.ball(0.16, t ? '#24407a' : '#701a33', 0, 2.5, 0); k.ball(0.16, bone, 0, 0.36, 0.66, [1, 0.95, 0.35]).box(0.14, 0.1, 0.06, bone, 0, 0.22, 0.68).ball(0.045, ink, -0.06, 0.38, 0.72).ball(0.045, ink, 0.06, 0.38, 0.72);
      k.box(0.5, 0.36, 0.9, TC[t].a, 0.86, 0.62, 0, 0, 0, -0.35).box(0.5, 0.36, 0.9, TC[t].a, -0.86, 0.62, 0, 0, 0, 0.35);
    } },
  attacker: { // sharp suit, black glasses
    w: 0.6, d: 0.46, h: 2.05, pants: '#26242b', body(k, t) {
      block(k, 0.6, 0.46, 2.05, '#2c2a33', '#eebb92', 0.94); ears(k, 1.3, 0.59, '#eebb92'); nose(k, 1.17, 0.46, 1.1, '#e5aa7f');
      k.loft([[1.62, 0.62, 0.48, '#1f1c20'], [1.72, 0.66, 0.52, '#1f1c20'], [2.05, 0.64, 0.5, '#2f2b31'], [2.22, 0.45, 0.36, '#2f2b31'], [2.24, 0.02, 0.02, '#2f2b31']]).box(0.1, 0.5, 0.3, '#1f1c20', 0.58, 1.5, 0).box(0.1, 0.5, 0.3, '#1f1c20', -0.58, 1.5, 0);
      for (const x of [-0.26, 0.26]) k.box(0.42, 0.27, 0.1, '#15141a', x, 1.44, 0.48).box(0.12, 0.05, 0.12, '#8ea4b8', x - 0.08, 1.5, 0.49); k.box(1.18, 0.06, 0.08, '#15141a', 0, 1.53, 0.44); k.box(0.32, 0.045, 0.05, ink, 0, 0.88, 0.47);
      k.box(0.34, 0.5, 0.05, '#f4efe6', 0, 0.38, 0.49).box(0.13, 0.46, 0.06, TC[t].a, 0, 0.34, 0.52).box(0.16, 0.14, 0.08, TC[t].b, 0, 0.57, 0.52);
    } },
  power: { // lecturer with a live pointer
    w: 0.66, d: 0.5, h: 2.0, pants: '#4a3728', body(k, t) {
      block(k, 0.66, 0.5, 2.0, '#6a4a32'); ears(k, 1.24, 0.64); nose(k, 1.08, 0.5, 1.75); k.box(0.3, 0.05, 0.05, ink, 0.1, 0.78, 0.5);
      eyes(k, 1.42, 0.45, 0.23); for (const x of [-0.23, 0.23]) k.torus(0.21, 0.03, '#39333a', x, 1.42, 0.55, 0, 0, 0, 2 * PI, 14);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.ball(0.2, '#ece7de', s * (0.6 + (i % 2) * 0.1), 1.45 + i * 0.15, -0.22 + (i % 2) * 0.1, 1, 1); for (let i = 0; i < 4; i++) k.torus(0.5, 0.025, '#d9d3c8', 0, 1.8 + i * 0.05, -0.12 + i * 0.06, 0.4, 0, 0, PI, 10);
      k.box(0.36, 0.42, 0.05, '#f4efe6', 0, 0.4, 0.53); for (const s of [-1, 1]) k.cone(0.11, 0.2, TC[t].a, s * 0.11, 0.56, 0.57, 0, 0, s * PI / 2, 4); k.ball(0.05, TC[t].b, 0, 0.56, 0.58); k.loft([[0.02, 0.76, 0.58, TC[t].b], [0.1, 0.78, 0.6, TC[t].b], [0.13, 0.7, 0.53, TC[t].b]]);
    } },
  medic: { // blonde pigtails, round glasses
    w: 0.62, d: 0.48, h: 1.85, pants: '#7c3a4c', body(k, t) {
      block(k, 0.62, 0.48, 1.85, t ? '#8fd0ee' : '#f29bb4'); nose(k, 0.98, 0.48, 0.55); eyes(k, 1.14, 0.44, 0.23); for (const x of [-0.23, 0.23]) k.torus(0.21, 0.032, '#7d4b2b', x, 1.14, 0.54, 0, 0, 0, 2 * PI, 14); k.torus(0.13, 0.025, ink, 0, 0.84, 0.47, 0, 0, PI, PI, 8);
      const y = '#f6cf3d', y2 = '#e3b322'; k.loft([[1.3, 0.68, 0.36, y2, 3, 0, -0.16], [1.42, 0.72, 0.52, y], [1.75, 0.74, 0.56, y], [2.02, 0.55, 0.44, y], [2.12, 0.02, 0.02, y]]).box(1.36, 1.1, 0.24, y, 0, 1.2, -0.42).ball(0.36, y, 0.3, 1.6, 0.36, [1.1, 0.6, 0.6]).ball(0.36, y, -0.34, 1.62, 0.34, [1.1, 0.6, 0.6]);
      for (const s of [-1, 1]) k.ball(0.13, TC[t].a, s * 0.78, 1.4, -0.12).ball(0.28, y, s * 1.0, 1.28, -0.14, [1, 0.8, 0.8]).ball(0.24, y, s * 1.18, 1.02, -0.14, [0.8, 1.1, 0.8]).cone(0.17, 0.4, y2, s * 1.26, 0.74, -0.14, PI, 0, s * 0.25);
      k.box(0.34, 0.12, 0.05, '#ffffff', 0, 0.32, 0.53).box(0.12, 0.34, 0.06, '#ffffff', 0, 0.32, 0.53).box(0.7, 0.6, 0.3, '#f4efe6', 0, 0.55, -0.62).box(0.3, 0.1, 0.05, '#d9402f', 0, 0.56, -0.79).box(0.1, 0.3, 0.05, '#d9402f', 0, 0.56, -0.79);
    } },
  support: { // bald builder, pencil behind the ear, goatee
    w: 0.68, d: 0.52, h: 2.02, pants: '#4d5a6b', body(k, t) {
      block(k, 0.68, 0.52, 2.02, t ? '#2d78c0' : '#d9752c', skin, 0.88); ears(k, 1.28, 0.66); nose(k, 1.16, 0.52, 0.95); for (const x of [-0.25, 0.25]) k.ball(0.055, ink, x, 1.38, 0.52).box(0.36, 0.22, 0.03, '#cfe6ea', x, 1.38, 0.555).box(0.4, 0.045, 0.05, '#ffffff', x, 1.5, 0.56).box(0.4, 0.045, 0.05, '#ffffff', x, 1.27, 0.56); k.box(0.2, 0.05, 0.05, ink, -0.26, 1.62, 0.49, 0, 0, 0.25).box(0.2, 0.05, 0.05, ink, 0.26, 1.62, 0.49, 0, 0, -0.25);
      const b = '#a5572c'; k.box(0.46, 0.1, 0.1, b, 0, 0.97, 0.52).box(0.1, 0.36, 0.1, b, -0.22, 0.82, 0.52).box(0.1, 0.36, 0.1, b, 0.22, 0.82, 0.52).box(0.4, 0.2, 0.12, b, 0, 0.72, 0.52); k.torus(0.6, 0.11, '#f4efe6', 0, 0.62, 0, PI / 2);
      k.cyl(0.06, 0.06, 0.75, '#f3b62f', 0.72, 1.52, 0.1, PI / 2 - 0.2, 0, 0, 6).cone(0.06, 0.15, '#f1d6ae', 0.72, 1.61, 0.53, PI / 2 - 0.2, 0, 0, 6); k.box(0.95, 0.85, 0.45, '#7a5638', 0, 0.65, -0.72).box(0.8, 0.24, 0.5, TC[t].a, 0, 1.1, -0.72).cyl(0.05, 0.05, 0.9, '#8f8d84', 0.35, 1.3, -0.72, 0, 0, 0.2).torus(0.13, 0.05, '#8f8d84', 0.26, 1.75, -0.72);
    } },
};

// Weapons point along +z from the grip.
const GUN = {
  hammer: (k) => k.cyl(0.06, 0.07, 1.9, '#9a6b42', 0, 0, 0.6, PI / 2).box(0.95, 0.52, 0.52, '#8f8d84', 0, 0, 1.6).box(0.2, 0.58, 0.58, '#6b665f', 0.42, 0, 1.6).box(0.2, 0.58, 0.58, '#6b665f', -0.42, 0, 1.6),
  smg: (k) => k.box(0.16, 0.24, 0.7, '#3a3a42', 0, 0.08, 0.25).cyl(0.05, 0.05, 0.4, '#1f1f24', 0, 0.12, 0.75, PI / 2).box(0.12, 0.42, 0.16, '#55525b', 0, -0.16, 0.28),
  arcwand: (k) => k.cyl(0.035, 0.06, 1.3, '#4a3728', 0, 0, 0.55, PI / 2).torus(0.15, 0.04, '#c98a4b', 0, 0, 1.2).ball(0.12, '#9ff0ff', 0, 0, 1.22),
  syringe: (k) => k.cyl(0.13, 0.13, 0.65, '#e9f4f2', 0, 0.05, 0.35, PI / 2).cyl(0.135, 0.135, 0.3, '#ff6f7d', 0, 0.05, 0.42, PI / 2).cyl(0.025, 0.03, 0.35, '#a9b3b5', 0, 0.05, 0.84, PI / 2).box(0.1, 0.3, 0.12, '#59606b', 0, -0.14, 0.12).cyl(0.16, 0.16, 0.05, '#59606b', 0, 0.05, 0.02, PI / 2),
  nailgun: (k) => k.box(0.22, 0.28, 0.66, '#f0b429', 0, 0.08, 0.28).box(0.13, 0.36, 0.14, '#3a3a42', 0, -0.16, 0.1).cyl(0.06, 0.06, 0.26, '#3a3a42', 0, 0.1, 0.7, PI / 2).cyl(0.14, 0.14, 0.2, '#3a3a42', 0, -0.06, 0.45),
  blade: (k) => k.box(0.09, 0.26, 1.7, '#c3ccd0', 0, 0, 1.05).box(0.05, 0.08, 1.72, '#eef4f5', 0, 0.12, 1.05).cone(0.17, 0.4, '#c3ccd0', 0, 0, 2.05, PI / 2, 0, 0, 4).box(0.5, 0.12, 0.12, '#c98a4b', 0, 0, 0.2).cyl(0.06, 0.06, 0.4, '#5b3a26', 0, 0, -0.05, PI / 2),
  rocket: (k) => k.cyl(0.21, 0.21, 1.7, '#6e7d4f', 0, 0.2, 0.2, PI / 2).cyl(0.28, 0.21, 0.3, '#59663f', 0, 0.2, -0.75, PI / 2).cone(0.18, 0.5, '#d9402f', 0, 0.2, 1.25, PI / 2).box(0.1, 0.3, 0.12, '#3a3a42', 0, -0.1, 0.3).box(0.08, 0.2, 0.2, '#3a3a42', 0.1, 0.48, 0.3),
  laser: (k) => k.box(0.2, 0.26, 1.2, '#e9e4d8', 0, 0.06, 0.4).cyl(0.07, 0.07, 0.8, '#62f0dd', 0, 0.22, 0.5, PI / 2).box(0.24, 0.1, 0.4, '#3a3a42', 0, 0.06, 1.05).box(0.11, 0.3, 0.14, '#3a3a42', 0, -0.16, 0.1),
  scrapgun: (k) => k.cyl(0.3, 0.16, 0.7, '#b8693c', 0, 0.08, 0.75, PI / 2).cyl(0.16, 0.18, 0.7, '#8f8d84', 0, 0.08, 0.2, PI / 2).box(0.2, 0.34, 0.16, '#5b3a26', 0, -0.16, 0).torus(0.3, 0.05, '#6b665f', 0, 0.08, 1.1),
};
const geoCache = new Map();
const cached = (key, f) => { if (!geoCache.has(key)) { const k = new Kit(); f(k); geoCache.set(key, k.geo()); } return geoCache.get(key); };
const part = (key, f, m) => { const o = new THREE.Mesh(cached(key, f), m || mat()); o.castShadow = true; return o; };
export const gunMesh = (id) => part('gun' + id, GUN[id], toon({ flat: true }));

const aura = { mystic: '#b98cff', fury: '#ff7a3c' };
// Heroes behind a building show as a flat silhouette: drawn after the world and before the heroes, only where something is in front.
const ghosts = [0, 1].map((t) => new THREE.MeshBasicMaterial({ color: ['#ff9a5c', '#7cc3ff'][t], depthFunc: THREE.GreaterDepth, depthWrite: false }));
function seeThrough(root, team) {
  const l = []; root.traverse((o) => { if (o.isMesh && !o.material.transparent && !o.userData.ghost && o.renderOrder !== 2) l.push(o); });
  for (const o of l) { o.renderOrder = 2; const g = new THREE.Mesh(o.geometry, ghosts[team]); g.renderOrder = 1; g.userData.ghost = true; o.add(g); }
}

export class Hero {
  constructor(scene, role, team) {
    const L = LOOK[role]; this.role = role; this.team = team; this.L = L; this.g = new THREE.Group(); this.r = new THREE.Group(); this.g.add(this.r); scene.add(this.g);
    this.body = new THREE.Group(); this.body.position.y = 0.62; this.r.add(this.body); this.body.add(part(`h${role}${team}`, (k) => L.body(k, team)));
    this.legs = [-1, 1].map((s) => { const l = part('leg' + role, (k) => k.cyl(0.085, 0.08, 0.6, L.pants, 0, -0.27, 0, 0, 0, 0, 7).ball(0.17, ink, 0, -0.58, 0.07, [0.9, 0.6, 1.5], 1)); l.position.set(s * L.w * 0.42, 0.68, 0); this.r.add(l); return l; });
    this.arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.add(part('arm' + role, (k) => k.cyl(0.085, 0.08, 0.5, role === 'tank' ? skin : role === 'power' ? '#6a4a32' : role === 'attacker' ? '#2c2a33' : skin, 0, 0, 0.22, PI / 2, 0, 0, 7).ball(0.14, skin, 0, 0, 0.52, 1, 1))); a.position.set(s * (L.w + 0.1), 0.42, 0.05); this.body.add(a); return a; });
    this.grip = new THREE.Group(); this.grip.position.set(0, 0, 0.52); this.arms[1].add(this.grip); this.gun = null; this.walk = 0; this.swing = 0; this.recoil = 0; this.roll = 0; this.face = 0; this.pop = 0;
    this.halo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 6, 28).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: aura.mystic, transparent: true, opacity: 0.85 })); this.halo.position.y = 0.25; this.halo.visible = false; this.g.add(this.halo);
    this.bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 3), new THREE.MeshBasicMaterial({ color: '#8fe6ff', transparent: true, opacity: 0.2, depthWrite: false })); this.bubble.position.y = 1.35; this.bubble.visible = false; this.g.add(this.bubble); seeThrough(this.r, team);
  }
  setGun(id) { if (this.gunId === id) return; this.gunId = id; this.grip.clear(); this.grip.add(gunMesh(id)); if (this.off) { this.arms[0].remove(this.off); this.off = null; } if (id === 'smg') { this.off = gunMesh(id); this.off.position.z = 0.52; this.arms[0].add(this.off); } seeThrough(this.r, this.team); }
  attack(w) { if (w === 'hammer' || w === 'blade') this.swing = 1; else this.recoil = 1; }
  throwIt() { this.thr = 1; }
  update(dt, t, speed, st, doing = '', air = 0) {
    const run = Math.min(1, speed / 6), big = 1.14; this.walk += speed * dt * 1.55; const w = this.walk;
    this.legs[0].rotation.x = Math.sin(w) * 0.95 * run; this.legs[1].rotation.x = -Math.sin(w) * 0.95 * run;
    const bob = Math.abs(Math.sin(w)) * 0.16 * run + Math.sin(t * 2.6 + this.team) * 0.02; this.body.position.y = 0.62 + bob; this.body.rotation.z = Math.sin(w) * 0.07 * run; this.body.rotation.x = run * 0.1;
    this.swing = Math.max(0, this.swing - dt * 3.6); this.recoil = Math.max(0, this.recoil - dt * 7); const melee = this.gunId === 'hammer' || this.gunId === 'blade', s = this.swing;
    const R = this.arms[1], L = this.arms[0];
    if (melee) { // wind-up, strike, follow-through
      const k = 1 - s, e = (v) => v * v * (3 - 2 * v), wind = s > 0 ? e(Math.min(1, k / 0.28)) : 0, hit = s > 0 ? e(Math.max(0, Math.min(1, (k - 0.28) / 0.22))) : 0, back = s > 0 ? e(Math.max(0, (k - 0.6) / 0.4)) : 1, rest = -1.0 + Math.sin(w) * 0.2 * run;
      R.rotation.set(s > 0 ? (rest - wind * 1.1 + hit * 1.9) * (1 - back) + rest * back : rest, s > 0 ? (-0.2 - wind * 1.2 + hit * 2.8) * (1 - back) + 0.1 * back : 0.1, 0); L.rotation.set(-0.2 - Math.sin(w) * 0.6 * run - wind * 0.4, 0.3, 0);
      this.body.rotation.y = s > 0 ? (wind * 0.6 - hit * 1.2) * (1 - back) : 0; this.body.position.z = s > 0 ? hit * (1 - back) * 0.25 : 0; }
    else { R.rotation.set(-0.05 - this.recoil * 0.35 + Math.sin(w) * 0.1 * run, -0.12, 0); L.rotation.set(this.off ? -0.05 - this.recoil * 0.3 : 0.5 - Math.sin(w) * 0.7 * run, this.off ? 0.12 : 0.1, 0); this.body.rotation.y = 0; this.body.position.z = -this.recoil * 0.06; }
    if (doing === 'reload' && !melee) { R.rotation.x = 0.55; R.rotation.y = 0.5; L.rotation.set(-0.9 + Math.sin(t * 14) * 0.25, 0.6, 0); }
    if (this.thr > 0) { this.thr = Math.max(0, this.thr - dt * 3.2); const k = 1 - this.thr; L.rotation.set(k < 0.45 ? -k / 0.45 * 2.7 : -2.7 + (k - 0.45) / 0.55 * 2.4, 0.2, 0); this.body.rotation.y = k < 0.45 ? k * 0.8 : 0.36 - (k - 0.45) * 1.6; }
    if (this.roll > 0) { this.roll = Math.max(0, this.roll - dt * 3.6); this.r.rotation.x = (1 - this.roll) * PI * 2; this.r.position.y = Math.sin((1 - this.roll) * PI) * 1.1; } else { this.r.rotation.x = 0; this.r.position.y = 0; }
    this.pop = Math.max(0, this.pop - dt * 5); const sq = 1 + this.pop * 0.14; this.r.scale.set(big * sq, big * (2 - sq), big * sq);
    if (st & 1) { this.body.rotation.z = Math.sin(t * 9) * 0.14; }
    if (st & 32) { this.body.rotation.y = Math.sin(t * 40) * 0.06; }
    this.halo.visible = !!(st & (16 | 512)); if (this.halo.visible) { this.halo.material.color.set(st & 16 ? aura.mystic : aura.fury); this.halo.scale.setScalar(1 + Math.sin(t * 6) * 0.06); this.halo.position.y = 0.25 + ((t * 0.9) % 1) * 1.6; this.halo.material.opacity = 0.9 - ((t * 0.9) % 1) * 0.8; }
    this.bubble.visible = !!(st & 4); this.bubble.scale.setScalar(1 + Math.sin(t * 4) * 0.02); this.g.scale.setScalar(st & 8 ? 0.97 : 1);
  }
  dispose(scene) { scene.remove(this.g); }
}

// ---------- monsters ----------
const G = '#86a83f', G2 = '#6b8a30';
const MOB = {
  goblin(k) { k.loft([[0, 0.02, 0.02, '#7a5638'], [0, 0.42, 0.32, '#7a5638'], [0.25, 0.45, 0.34, '#8d6644'], [0.27, 0.42, 0.32, G], [0.8, 0.46, 0.36, G], [1.1, 0.36, 0.28, G], [1.18, 0.02, 0.02, G]]); for (const s of [-1, 1]) k.cone(0.15, 0.75, G2, s * 0.72, 0.85, 0, 0, 0, -s * 1.3, 5); eyes(k, 0.78, 0.33, 0.17, 0.85); k.ball(0.14, G2, 0, 0.6, 0.4, [0.8, 1, 1.4]).box(0.36, 0.07, 0.06, ink, 0, 0.42, 0.35).box(0.06, 0.12, 0.06, bone, 0.1, 0.45, 0.38).box(0.06, 0.12, 0.06, bone, -0.1, 0.45, 0.38).cyl(0.36, 0.42, 0.2, '#8f8d84', 0, 1.15, 0).ball(0.3, '#a5a298', 0, 1.22, 0, [1, 0.6, 1]); },
  brute(k) { k.loft([[0, 0.02, 0.02, '#5d4a3a'], [0, 0.85, 0.6, '#5d4a3a'], [0.5, 0.95, 0.7, '#6e5844'], [0.52, 0.92, 0.68, '#6d8f45'], [1.3, 0.98, 0.72, '#7fa04c'], [1.9, 0.6, 0.5, '#7fa04c'], [2.0, 0.02, 0.02, '#7fa04c']]); eyes(k, 1.42, 0.62, 0.24, 0.9); k.box(0.8, 0.13, 0.12, '#5d7a36', 0, 1.62, 0.6).box(0.7, 0.1, 0.08, ink, 0, 1.0, 0.7); for (const s of [-1, 1]) k.cone(0.09, 0.32, bone, s * 0.26, 1.1, 0.74).cone(0.15, 0.6, '#d9c79f', s * 0.55, 2.0, 0, 0, 0, -s * 0.5).ball(0.42, '#7fa04c', s * 1.1, 0.95, 0.1).ball(0.32, '#6d8f45', s * 1.25, 0.4, 0.3); k.torus(0.6, 0.18, '#3b3736', 0, 1.75, -0.1, 1.2); },
  crab(k) { // hermit crab wearing a recycling bin
    k.ball(0.95, '#e0693f', 0, 0.5, 0.35, [1.1, 0.5, 0.8]); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) k.bar([s * 0.8, 0.5, -0.3 + i * 0.4], [s * 1.5, 0.85, -0.45 + i * 0.5], 0.11, '#d25c35').bar([s * 1.5, 0.85, -0.45 + i * 0.5], [s * 1.75, 0, -0.5 + i * 0.55], 0.09, '#b84c2a'); k.ball(0.5, '#ec7a4c', s * 1.2, 0.6, 1.25, [0.8, 0.8, 1.1]).cone(0.2, 0.6, '#f4a582', s * 1.1, 0.7, 1.85, PI / 2).cone(0.16, 0.5, '#f4a582', s * 1.36, 0.45, 1.8, PI / 2); k.cyl(0.05, 0.05, 0.5, '#d25c35', s * 0.25, 1, 0.95, 0.3).ball(0.17, '#fff', s * 0.25, 1.25, 1.05).ball(0.08, ink, s * 0.25, 1.27, 1.19); }
    k.at(0, 1.1, -0.4, 0, 1, -0.5); k.box(1.7, 1.9, 1.6, '#4f8a4d', 0, 0.75, 0).box(1.85, 0.22, 1.75, '#3d703c', 0, 1.75, 0).box(0.8, 0.12, 0.1, '#d7efc9', 0, 1.05, 0.82, 0, 0, 0.9).box(0.8, 0.12, 0.1, '#d7efc9', 0.1, 0.75, 0.82, 0, 0, -0.3).box(0.6, 0.12, 0.1, '#d7efc9', -0.2, 0.75, 0.82, 0, 0, -1.2);
  },
  hound(k) { k.loft([[0.6, 0.02, 0.02, '#8f4a2c'], [0.6, 0.45, 0.9, '#8f4a2c', 4], [1.2, 0.5, 1, '#a85a35', 4], [1.4, 0.35, 0.8, '#a85a35', 4], [1.42, 0.02, 0.02, '#a85a35']]); k.box(0.75, 0.62, 0.8, '#b8693c', 0, 1.5, 1.15).box(0.5, 0.32, 0.6, '#8f8d84', 0, 1.35, 1.7).box(0.46, 0.1, 0.5, ink, 0, 1.17, 1.7); for (const s of [-1, 1]) { k.cone(0.15, 0.5, '#8f4a2c', s * 0.28, 2, 1, 0, 0, 0, 4).ball(0.11, '#ffd23f', s * 0.22, 1.6, 1.56); for (const z of [-0.65, 0.65]) k.cyl(0.14, 0.1, 0.8, '#6b665f', s * 0.42, 0.42, z).ball(0.17, ink, s * 0.42, 0.1, z + 0.08, [1, 0.6, 1.3], 1); for (let i = 0; i < 3; i++) k.cone(0.06, 0.2, bone, s * 0.18, 1.18, 1.55 + i * 0.16, PI, 0, 0, 4); } for (let i = 0; i < 5; i++) k.cone(0.12, 0.45, '#8f8d84', 0, 1.6, 0.6 - i * 0.35, -0.4, 0, 0, 4); k.bar([0, 1.2, -0.9], [0, 1.9, -1.6], 0.08, '#6b665f'); },
  golem(k) { const t = (r, x, y, z, rx = PI / 2, ry = 0) => k.torus(r, r * 0.4, '#45403f', x, y, z, rx, ry).torus(r, r * 0.2, '#6b6462', x, y + r * 0.02, z, rx, ry); t(0.85, 0, 0.9, 0); t(1.0, 0, 1.5, 0); t(0.85, 0, 2.1, 0); k.cyl(0.7, 0.7, 1.4, '#5f7a35', 0, 1.5, 0); t(0.55, 0, 2.75, 0.1, 0.1); k.ball(0.45, '#6f8f3d', 0, 2.75, 0.05); eyes(k, 2.82, 0.42, 0.18, 1); for (const s of [-1, 1]) { t(0.42, s * 1.35, 1.9, 0, PI / 2, 0); t(0.42, s * 1.5, 1.35, 0.2); t(0.5, s * 1.55, 0.75, 0.4); t(0.45, s * 0.5, 0.25, 0); } for (let i = 0; i < 6; i++) k.ball(0.3, i % 2 ? '#86ab35' : '#a3c548', Math.cos(i * 1.2) * 0.8, 2.3 + (i % 2) * 0.2, Math.sin(i * 1.2) * 0.8 - 0.2, 1, 1); },
  wisp(k) { const r = rng(9); k.ball(0.5, '#b9fff2', 0, 1.5, 0); for (let i = 0; i < 9; i++) k.torus(0.62 + r(0.22), 0.055, ['#d9402f', '#3b7fc4', '#e8c04a', '#45403f'][i % 4], 0, 1.5, 0, r(6), r(6), r(6), r(3, 6), 14); eyes(k, 1.58, 0.52, 0.2, 1); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; k.bar([Math.cos(a) * 0.45, 1.1, Math.sin(a) * 0.45], [Math.cos(a) * 0.7, 0.3, Math.sin(a) * 0.7], 0.045, ['#d9402f', '#3b7fc4', '#45403f'][i % 3], 5).box(0.12, 0.2, 0.12, '#c98a4b', Math.cos(a) * 0.7, 0.28, Math.sin(a) * 0.7); } },
  dragon(k) { // coiled around its hoard below Liberty's crown
    const a = '#6f5bb5', b = '#8b74d4', belly = '#e7d7a8', N = 34, P = [];
    for (let i = 0; i <= N; i++) { const t = i / N, q = t * 8.2; const R = 4.3 - t * 2.4; P.push(t < 0.78 ? [Math.cos(q) * R, 0.7 + t * 2.2, Math.sin(q) * R, 0.35 + Math.sin(Math.min(1, t * 2) * 1.57) * 0.75] : null); }
    const last = P.findLastIndex(Boolean), L = P[last], n = N - last; for (let i = last + 1; i <= N; i++) { const t = (i - last) / n; P[i] = [L[0] * (1 - t) + Math.sin(t * 3) * 0.3, L[1] + t * 3.6 - Math.max(0, t - 0.75) * 2.2, L[2] * (1 - t) + t * t * 2.1, 1.1 - t * 0.4]; }
    P.forEach(([x, y, z, r], i) => { k.ball(r, i % 2 ? a : b, x, y, z, 1, 2); k.ball(r * 0.8, belly, x * 0.9, y - r * 0.3, z * 0.9 + 0.1, 1, 1); if (i > 3) k.cone(r * 0.3, r * 0.9, '#62f0dd', x, y + r * 1.15, z, 0, 0, 0, 4); });
    const H = P[N]; k.at(H[0], H[1] + 0.25, H[2] + 0.7); k.loft([[-0.6, 0.02, 0.02, a, 3], [-0.6, 0.7, 1.1, a, 3], [0, 0.95, 1.25, b, 3], [0.5, 0.75, 0.85, b, 3, 0, -0.2], [0.7, 0.02, 0.02, b, 3, 0, -0.3]]).box(1.1, 0.3, 1.2, belly, 0, -0.62, 0.5, 0.15).ball(0.22, a, 0.32, 0.15, 1.3).ball(0.22, a, -0.32, 0.15, 1.3);
    for (const s of [-1, 1]) { k.ball(0.26, '#fff6b8', s * 0.62, 0.42, 0.65, [0.6, 1, 1]).box(0.07, 0.36, 0.1, ink, s * 0.8, 0.42, 0.7).bar([s * 0.5, 0.6, -0.4], [s * 1, 1.6, -1.3], 0.16, bone).bar([s * 1, 1.6, -1.3], [s * 0.9, 2.3, -1.3], 0.09, bone); for (let i = 0; i < 4; i++) k.cone(0.09, 0.3, bone, s * 0.5, -0.4, 0.4 + i * 0.25, PI, 0, 0, 4); k.bar([s * 0.6, 0.1, 1.2], [s * 1.5, 0.5, 1.9], 0.05, '#62f0dd'); }
    k.at(0, 3, -0.4); for (const s of [-1, 1]) { const tri = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...p.slice(0, 3), ...p.slice(6, 9), ...p.slice(3, 6)], 3)); g.computeVertexNormals(); k.add(g, c); }; const T = [s * 5.6, 4.1, -1.2], J = [s * 2.6, 3.2, -0.8], B = [s * 0.6, 0, 0]; k.bar(B, J, 0.2, a).bar(J, T, 0.14, a); const E = [[s * 5.4, 1.2, -1.6], [s * 3.6, 0.6, -1.5], [s * 1.6, -0.6, -1]]; tri([...J, ...T, ...E[0]], '#9b6fd0'); tri([...J, ...E[0], ...E[1]], '#8a5fc2'); tri([...J, ...E[1], ...E[2]], '#9b6fd0'); tri([...J, ...E[2], ...B], '#8a5fc2'); for (const e of E) k.bar(J, e, 0.08, a, 5); }
  },
  titan(k) { // feral excavator with a wrecking ball, after the junkyard crane
    const y = '#eba52f', y2 = '#c98322'; for (const s of [-1, 1]) { k.box(1.2, 1.3, 5, '#3b3736', s * 1.7, 0.65, 0); for (let i = 0; i < 5; i++) k.cyl(0.42, 0.42, 1.3, '#8f8d84', s * 1.7, 0.6, -1.8 + i * 0.9, 0, 0, PI / 2); } k.box(4.2, 1.9, 4, y, 0, 2.3, -0.2).box(4.3, 0.3, 4.1, y2, 0, 1.5, -0.2).loft([[3.2, 1.7, 1.5, y], [4.6, 1.4, 1.2, y], [4.9, 1.1, 0.9, y2], [4.92, 0.02, 0.02, y2]], 0, 0, 0.2);
    for (const s of [-1, 1]) k.ball(0.42, '#fff1c9', s * 0.6, 4.1, 1.4, [1, 1, 0.5]).ball(0.17, '#d9402f', s * 0.6, 4.1, 1.62).box(0.9, 0.16, 0.2, '#3b3736', s * 0.6, 4.62, 1.45, 0, 0, s * 0.35); k.box(2.6, 0.7, 0.3, '#3b3736', 0, 2.5, 1.85); for (let i = 0; i < 7; i++) k.cone(0.16, 0.4, bone, -1.1 + i * 0.37, 2.75, 1.95, PI, 0, 0, 4).cone(0.16, 0.4, bone, -0.95 + i * 0.32, 2.3, 1.95, 0, 0, 0, 4);
    k.ball(0.45, '#ff6a2b', 0, 5.1, 0.2, [1, 1.2, 1]).bar([1.5, 3.2, 0], [2.4, 8, 1.2], 0.42, y, 4).bar([2.4, 8, 1.2], [1.3, 6.4, 5], 0.32, y, 4).cyl(0.55, 0.55, 1, '#3b3736', 2.4, 8, 1.2, 0, 0, PI / 2); for (let i = 0; i < 6; i++) k.torus(0.17, 0.06, '#3b3736', 1.3, 6.1 - i * 0.36, 5, 0, i % 2 * 1.571, 0, 2 * PI, 8); k.ball(1.05, '#5f5752', 1.3, 3.1, 5).torus(1.05, 0.08, '#453f3c', 1.3, 3.1, 5, PI / 2); for (let i = 0; i < 3; i++) k.cyl(0.14, 0.16, 1.1, '#6b665f', -1.2 + i * 0.5, 3.8, -1.7);
  },
};
export class Mob {
  constructor(scene, type, team) {
    this.type = type; this.g = new THREE.Group(); this.r = new THREE.Group(); this.g.add(this.r); scene.add(this.g); this.m = part('mob' + type, MOB[type], type === 'dragon' ? toon({}) : type === 'wisp' ? mat() : toon({ rust: type === 'titan' ? 0.35 : 0, flat: type !== 'titan' })); this.r.add(this.m); this.walk = rng(Date.now() % 1000)(6); this.hitT = 0; this.atk = 0; this.setTeam(team);
    if (type === 'goblin' || type === 'brute') { const s = type === 'brute' ? 1.8 : 1; this.legs = [-1, 1].map((q) => { const l = part('gl' + type, (k) => k.cyl(0.09 * s, 0.08 * s, 0.4 * s, type === 'brute' ? '#6d8f45' : G2, 0, -0.15 * s, 0, 0, 0, 0, 6).ball(0.14 * s, G2, 0, -0.34 * s, 0.06 * s, [1, 0.6, 1.4], 1)); l.position.set(q * 0.22 * s, 0.42 * s, 0); this.g.add(l); return l; }); this.base = 0.38 * s; const c = part('club' + type, (k) => k.cyl(0.16, 0.07, 1.1, '#8a6038', 0, 0.45, 0).cone(0.07, 0.25, '#b9b1a2', 0.18, 0.8, 0, 0, 0, -1.5, 4).cone(0.07, 0.25, '#b9b1a2', -0.18, 0.65, 0, 0, 0, 1.5, 4)); c.position.set(0.55 * s, 0.35 * s, 0.25); c.scale.setScalar(s * 0.85); this.r.add(c); this.club = c; } else this.base = 0;
  }
  setTeam(t) { if (this.team === t) return; this.team = t; if (this.band) this.r.remove(this.band); if (t < 2) { const s = this.type === 'brute' ? 1.7 : 1; this.band = part('band' + t + s, (k) => k.torus(0.44 * s, 0.09 * s, TC[t].a, 0, 0.95 * s, 0, PI / 2).box(0.1, 0.5 * s, 0.3 * s, TC[t].a, 0, 0.75 * s, -0.5 * s, 0.4)); this.r.add(this.band); } }
  update(dt, t, speed, st) {
    this.walk += speed * dt * 2.1; const run = Math.min(1, speed / 4), w = this.walk; this.atk = Math.max(0, this.atk - dt * 3); const p = Math.sin((1 - this.atk) * PI) * (this.atk > 0 ? 1 : 0); this.hitT = Math.max(0, this.hitT - dt * 6);
    const y = this.type === 'wisp' ? Math.sin(t * 2.4) * 0.2 : this.base + Math.abs(Math.sin(w)) * 0.13 * run; this.r.position.y = y; this.r.rotation.z = Math.sin(w) * 0.09 * run + (st & 1 ? Math.sin(t * 9) * 0.15 : 0); this.r.rotation.x = p * (this.type === 'dragon' ? 0.07 : this.type === 'titan' ? 0.05 : 0.4);
    if (this.legs) { this.legs[0].rotation.x = Math.sin(w) * run; this.legs[1].rotation.x = -Math.sin(w) * run; } if (this.club) this.club.rotation.x = 0.35 + p * 1.6; const b = 1 + Math.sin(t * 2 + w) * 0.015 + this.hitT * 0.06; this.r.scale.set(b, 2 - b, b); if (this.type === 'wisp') this.m.rotation.y = Math.sin(t) * 0.3;
  }
  dispose(scene) { scene.remove(this.g); }
}

export class Cart {
  constructor(scene, team) {
    this.g = new THREE.Group(); scene.add(this.g); const c = TC[team];
    this.g.add(part('cart' + team, (k) => { k.box(1.9, 0.9, 1.3, c.a, 0, 1.1, 1.5).box(1.75, 0.7, 1, '#3d4c54', 0, 1.75, 1.35).box(1.8, 0.14, 1.2, c.b, 0, 2.15, 1.35).box(2, 0.25, 4.3, '#6d675c', 0, 0.62, 0).box(2, 0.6, 0.12, '#a87a48', 0, 1.05, -2).box(0.12, 0.6, 2.7, '#a87a48', 0.95, 1.05, -0.7).box(0.12, 0.6, 2.7, '#a87a48', -0.95, 1.05, -0.7).box(0.9, 0.9, 0.9, '#c89a5f', -0.35, 1.2, -0.3).box(0.75, 0.75, 0.75, '#b98554', 0.4, 1.12, -1.2, 0, 0.3).cyl(0.34, 0.34, 1, '#6f9a6a', 0.5, 1.25, 0).ball(0.5, '#d9c79f', -0.35, 1.2, -1.35, [1, 0.8, 0.9], 1).box(0.3, 0.18, 0.08, '#ffe9a6', 0.6, 1, 2.17).box(0.3, 0.18, 0.08, '#ffe9a6', -0.6, 1, 2.17); for (const x of [0.95, -0.95]) for (const z of [1.3, -1.3]) k.cyl(0.46, 0.46, 0.34, '#34302f', x, 0.46, z, 0, 0, PI / 2).cyl(0.2, 0.2, 0.36, c.a, x, 0.46, z, 0, 0, PI / 2, 8); k.bar([-0.8, 1, -1.9], [-0.8, 3, -1.9], 0.05, '#7a5638').box(0.04, 0.5, 0.9, c.a, -0.8, 2.7, -2.35); }));
  }
  update(dt, t) { this.g.children[0].position.y = Math.sin(t * 17) * 0.025; }
  dispose(scene) { scene.remove(this.g); }
}
export function sentryMesh(team) { const g = new THREE.Group(); g.add(part('sentry' + team, (k) => { for (let i = 0; i < 3; i++) { const a = i * 2.094; k.bar([Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75], [0, 0.9, 0], 0.08, '#6b665f'); } k.box(0.8, 0.6, 0.9, TC[team].a, 0, 1.25, 0).cyl(0.09, 0.09, 1, ink, 0.2, 1.3, 0.8, PI / 2).cyl(0.09, 0.09, 1, ink, -0.2, 1.3, 0.8, PI / 2).ball(0.14, '#62f0dd', 0, 1.65, 0); })); return g; }

// ---------- pickups, traps and shots ----------
export const RES_COLOR = { energy: '#4fe0d2', scrap: '#c98a5b', metal: '#b9c3cc', wires: '#e8584a', ammo: '#f0b429', token: '#ffd76a' };
const LOOT = {
  energy: (k) => k.cyl(0.24, 0.24, 0.62, '#4fe0d2', 0, 0.4, 0).cyl(0.28, 0.28, 0.14, '#3b4a52', 0, 0.08, 0).cyl(0.28, 0.28, 0.14, '#3b4a52', 0, 0.72, 0).cyl(0.1, 0.1, 0.12, '#b9b1a2', 0, 0.84, 0),
  scrap: (k) => k.box(0.5, 0.12, 0.4, '#b8693c', 0, 0.14, 0, 0.2, 0.3).torus(0.2, 0.07, '#8f8d84', 0.12, 0.38, 0.05, 1.1, 0.4).box(0.12, 0.5, 0.12, '#a0552f', -0.16, 0.36, -0.05, 0, 0, 0.5).box(0.3, 0.1, 0.3, '#c98a5b', 0.1, 0.24, -0.2, 0.5),
  metal: (k) => { for (const [x, y, a] of [[-0.18, 0.12, 0], [0.18, 0.12, 0], [0, 0.34, 0]]) k.loft([[-0.11, 0.02, 0.02, '#93a0ab'], [-0.11, 0.17, 0.34, '#93a0ab', 6], [0.11, 0.12, 0.29, '#cbd5dc', 6], [0.11, 0.02, 0.02, '#cbd5dc']], x, y, a); },
  wires: (k) => k.torus(0.28, 0.08, '#e8584a', 0, 0.12, 0, PI / 2).torus(0.26, 0.07, '#3b7fc4', 0, 0.26, 0, PI / 2 + 0.15).torus(0.22, 0.06, '#e8c04a', 0.02, 0.37, 0, PI / 2 - 0.2).cyl(0.05, 0.05, 0.3, '#c98a4b', 0.3, 0.4, 0, 0, 0, 0.6),
  ammo: (k) => { k.box(0.62, 0.34, 0.4, '#6e7d4f', 0, 0.18, 0); for (let i = 0; i < 4; i++) k.cyl(0.055, 0.055, 0.3, '#f0b429', -0.2 + i * 0.13, 0.46, 0).cone(0.055, 0.13, '#b8603c', -0.2 + i * 0.13, 0.67, 0); },
  token: (k) => k.cyl(0.36, 0.36, 0.1, '#ffcf4d', 0, 0.5, 0, PI / 2, 0, 0, 18).cyl(0.26, 0.26, 0.12, '#f0b429', 0, 0.5, 0, PI / 2, 0, 0, 18).cone(0.1, 0.22, '#fff3c4', 0, 0.54, 0.07, 0, 0, 0, 5),
};
export function lootMesh(id) { const g = new THREE.Group(); if (id.startsWith('w_')) { const m = gunMesh(id.slice(2)); m.scale.setScalar(1.25); m.position.y = 0.9; g.add(m); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 3.4, 18, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); b.position.y = 1.7; b.userData.beam = 1; g.add(b); } else { const m = part('loot' + id, LOOT[id], toon({ flat: true })); m.scale.setScalar(1.25); g.add(m); } return g; }
const TRAP = {
  spikes: (k) => { k.cyl(0.42, 0.48, 0.1, '#57524c', 0, 0.06, 0, 0, 0, 0, 14).cyl(0.26, 0.26, 0.06, '#b8432f', 0, 0.13, 0, 0, 0, 0, 14).box(1.9, 0.08, 0.1, '#6b665f', 0, 0.1, 0); for (const x of [-0.92, 0.92]) k.cyl(0.13, 0.13, 0.34, '#8f8a82', x, 0.12, 0, 0, 0, Math.PI / 2, 10).torus(0.12, 0.035, '#c9d4dc', x, 0.12, 0.12, 0, Math.PI / 2); },
  jaw: (k) => { k.torus(0.74, 0.07, '#a9b5bd', 0, 0, 0, 0, 0, 0, Math.PI, 18); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; k.cone(0.07, 0.24, '#e6edf0', Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0, 0, 0, a + Math.PI / 2, 4); } },
  snare: (k) => k.torus(0.65, 0.09, '#c98a4b', 0, 0.1, 0, PI / 2).cyl(0.3, 0.35, 0.22, '#3b4a52', 0, 0.12, 0).ball(0.18, '#62f0dd', 0, 0.32, 0),
  mine: (k) => k.cyl(0.5, 0.6, 0.22, '#6e7d4f', 0, 0.12, 0, 0, 0, 0, 12).cyl(0.2, 0.2, 0.12, '#d9402f', 0, 0.28, 0),
};
export function trapMesh(type, team, closed = 0) { const g = new THREE.Group(); g.add(part('trap' + type, TRAP[type])); if (type === 'spikes') { g.userData.jaws = [1, -1].map((s) => { const p = new THREE.Group(); p.position.y = 0.12; p.add(part('trapjaw', TRAP.jaw)); p.userData.s = s; p.rotation.x = s * (closed ? 0.06 : 1.48); g.add(p); return p; }); g.userData.closed = closed; } const r = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.1, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: TC[team].a, transparent: true, opacity: 0.8 })); r.position.y = 0.05; g.add(r); return g; }

const SHOT = {
  smg: ['#ffe9a0', 0.09, 0.9], nailgun: ['#e6edf0', 0.07, 0.7], syringe: ['#ff8fa0', 0.12, 0.7], arcwand: ['#8ff0ff', 0.34, 0], rocket: ['#e8584a', 0.2, 1.1], mini: ['#ffb347', 0.17, 0.6], small: ['#ffd76a', 0.15, 0.7], mage: ['#b6f25a', 0.5, 0], volt: ['#7fe3ff', 0.36, 0], mid: ['#fff1c9', 0.42, 0], main: ['#ffd76a', 0.5, 0], sentry: ['#62f0dd', 0.12, 0.7], dragon: ['#b98cff', 0.65, 0], wisp: ['#9ffcf0', 0.28, 0],
  lob_smoke: ['#c9ccd1', 0.26, 0], lob_fire: ['#ff8a2b', 0.26, 0], lob_flash: ['#fffbe0', 0.22, 0], lob_snare: ['#4fb4ff', 0.24, 0], lob_spikes: ['#a9b5bd', 0.24, 0], lob_mine: ['#8a9b62', 0.26, 0],
};
const shotG = new Map();
export function shotMesh(look) {
  const [c, r, l] = SHOT[look] || SHOT.smg; if (!shotG.has(look)) shotG.set(look, [l ? new THREE.CapsuleGeometry(r, l, 3, 7).rotateX(PI / 2) : new THREE.IcosahedronGeometry(r, 1), new THREE.MeshBasicMaterial({ color: c })]); const [g, m] = shotG.get(look); return new THREE.Mesh(g, m);
}
export { loft };
