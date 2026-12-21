// Base and tower models. Each base type has its own silhouette so it reads at a glance.
import * as THREE from 'three';
import { BASES, DEPOTS } from '/shared/map.js';
import { Kit, toon, rng, trs } from './kit.js';

export const TC = [{ a: '#ee7f2d', b: '#b9501c', roof: '#d9652a', glow: '#ffb347' }, { a: '#3f8fe0', b: '#24589f', roof: '#2f62b5', glow: '#7fe3ff' }];
const wood = '#9a6b42', wood2 = '#b98554', steel = '#8f8d84', dark = '#4b4743', pale = '#e6dbc3';

const legs = (k, r, h, c, n = 4) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.785; k.bar([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * 0.75, h, Math.sin(a) * r * 0.75], 0.2, c); } };
function roof(k, r, h, y, c, n = 8, x = 0, z = 0) { // flared tiled roof, after the harbour lighthouse reference
  k.cyl(0.06, r, h, c, x, y + h / 2, z, 0, 0, 0, n).cyl(r, r * 1.18, 0.28, c, x, y - 0.05, z, 0, 0, 0, n).cyl(r * 1.05, r * 0.95, 0.12, '#6d4a30', x, y - 0.22, z, 0, 0, 0, n);
}
const flag = (k, t, x, y, z, s = 1) => k.cyl(0.06 * s, 0.06 * s, 2.6 * s, '#7a5638', x, y + 1.3 * s, z, 0, 0, 0, 6).box(1.3 * s, 0.7 * s, 0.05, TC[t].a, x + 0.7 * s, y + 2.15 * s, z, 0, 0.2).box(1.3 * s, 0.14 * s, 0.07, '#fff3dc', x + 0.7 * s, y + 2.15 * s, z, 0, 0.2);

const make = {
  main(k, t) { // rebuilt city hall with a beacon
    const c = TC[t]; k.cyl(7, 7.5, 1.1, '#b5a88f', 0, 0.55, 0, 0, 0, 0, 20).cyl(6.6, 6.6, 0.2, pale, 0, 1.15, 0, 0, 0, 0, 20);
    k.cyl(4.6, 5.1, 3.4, pale, 0, 2.8, 0, 0, 0, 0, 12); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.283; k.box(0.5, 1.9, 0.5, i % 3 ? '#3d4a50' : wood, Math.cos(a) * 4.75, 2.5, Math.sin(a) * 4.75, 0, -a); k.box(0.5, 3.5, 0.5, '#cdbfa4', Math.cos(i / 12 * 6.283) * 4.95, 2.8, Math.sin(i / 12 * 6.283) * 4.95, 0, -i / 12 * 6.283); }
    roof(k, 5.6, 2.2, 4.7, c.roof, 12); k.cyl(1.9, 2.5, 5.6, '#f3ead6', 0, 8, 0, 0, 0, 0, 14).torus(2.15, 0.14, c.a, 0, 8.6, 0, Math.PI / 2).torus(2.35, 0.14, c.a, 0, 6.9, 0, Math.PI / 2);
    k.cyl(2.6, 2.1, 0.5, wood, 0, 10.9, 0, 0, 0, 0, 12); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.cyl(0.1, 0.1, 1.9, wood2, Math.cos(a) * 1.9, 12, Math.sin(a) * 1.9, 0, 0, 0, 6); } roof(k, 2.7, 2.3, 13, c.roof, 8); k.ball(0.35, '#ffd76a', 0, 15.5, 0);
    for (const a of [0.6, 2.2, 3.7, 5.3]) { const x = Math.cos(a) * 6, z = Math.sin(a) * 6; k.cyl(0.95, 1.1, 3.4, '#d9ccb0', x, 1.9, z, 0, 0, 0, 10); roof(k, 1.2, 1.3, 3.7, c.roof, 8, x, z); }
    k.box(2.4, 2.6, 0.6, wood, 0, 2.4, 4.9).box(3, 0.4, 1.2, '#6d4a30', 0, 3.8, 5).box(2.6, 0.35, 1.6, pale, 0, 1, 7).box(3, 0.35, 1.6, pale, 0, 0.55, 8); flag(k, t, -3.4, 4.4, 3.4, 1.2); flag(k, t, 3.2, 4.4, 3.4, 1.2);
  },
  oil(k, t) { // orange offshore platform with a derrick
    const c = TC[t], o = '#e8842e'; for (const [x, z] of [[2.3, 2.3], [-2.3, 2.3], [2.3, -2.3], [-2.3, -2.3]]) k.cyl(0.75, 0.85, 1.9, o, x, 1, z).cyl(0.88, 0.92, 0.55, dark, x, 0.28, z);
    k.box(7, 0.5, 7, '#5b5a52', 0, 2.1, 0).box(7.2, 0.28, 7.2, o, 0, 1.8, 0); for (let i = -3; i <= 3; i += 1.5) for (const s of [-1, 1]) { k.box(0.1, 0.8, 0.1, o, i, 2.7, s * 3.4).box(0.1, 0.8, 0.1, o, s * 3.4, 2.7, i); } for (const s of [-1, 1]) k.box(7, 0.1, 0.1, o, 0, 3.1, s * 3.4).box(0.1, 0.1, 7, o, s * 3.4, 3.1, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, b = a + Math.PI / 2, P = (q, r, y) => [Math.cos(q) * r - 0.9, y, Math.sin(q) * r - 0.9]; k.bar(P(a, 1.9, 2.3), P(a, 0.5, 9), 0.13, o); for (let j = 0; j < 4; j++) { const y = 2.3 + j * 1.67, R = 1.9 - j * 0.35; k.bar(P(a, R, y), P(b, R - 0.35, y + 1.67), 0.07, c.b, 5).bar(P(a, R, y), P(b, R, y), 0.07, o, 5); } }
    k.box(1.3, 0.5, 1.3, c.a, -0.9, 9.1, -0.9).cyl(0.9, 0.9, 2, pale, 2.1, 3.3, 0.4).cyl(0.7, 0.7, 1.6, '#b9b1a0', 2.2, 3.1, 2.3).cyl(0.92, 0.92, 0.25, c.a, 2.1, 3.7, 0.4).cyl(0.16, 0.16, 3.2, steel, 2.1, 5, -2).box(2, 1.5, 1.6, '#a9a492', -2, 3.1, 2).box(2.1, 0.2, 1.7, c.a, -2, 3.9, 2).bar([3.4, 2, -2], [5, 0, -2], 0.2, steel); flag(k, t, 3, 2.3, -3);
  },
  farm(k, t) { // barn, glasshouse and crop beds
    const c = TC[t], red = t ? '#4a77a8' : '#b9493a'; k.box(5, 2.8, 4, red, -0.6, 1.4, -1); for (const s of [-1, 1]) k.box(3.1, 0.25, 4.5, c.roof, -0.6 + s * 1.25, 3.55, -1, 0, 0, -s * 0.66); for (const z of [-2.9, 0.9]) k.add(new THREE.CylinderGeometry(1.9, 1.9, 0.2, 3), red, -0.6, 3.3, z, Math.PI / 2, Math.PI, 0);
    k.box(1.7, 2, 0.12, '#f0e6cf', -0.6, 1, 1.03).box(0.14, 2.3, 0.16, red, -0.6, 1, 1.1, 0, 0, 0.7).box(0.14, 2.3, 0.16, red, -0.6, 1, 1.1, 0, 0, -0.7).cyl(1, 1, 5, '#c9c0ab', 3, 2.5, -2, 0, 0, 0, 14).add(new THREE.SphereGeometry(1.02, 14, 7, 0, 6.3, 0, 1.6), c.a, 3, 5, -2).torus(1.02, 0.06, steel, 3, 2, -2, Math.PI / 2).torus(1.02, 0.06, steel, 3, 3.6, -2, Math.PI / 2);
    const r = rng(6); for (const [x, z, n] of [[-5.5, 4.2, 3], [2.2, 4.8, 4], [-6.4, -2.6, 2]]) for (let i = 0; i < n; i++) { const zz = z + i * 0.95; k.box(4.4, 0.24, 0.6, '#7b5233', x, 0.12, zz); for (let j = 0; j < 8; j++) { const px = x - 1.95 + j * 0.56; k.ball(0.25, ['#7fb23c', '#97c24a', '#6aa035'][j % 3], px, 0.42 + r(0.1), zz, [1, 1.3, 1], 1); if (r() < 0.45) k.ball(0.11, i % 2 ? '#e9523a' : '#ffc93f', px + 0.1, 0.66, zz + 0.12, 1, 1); } }
    flag(k, t, 1.9, 0, 2.2);
  },
  weapons(k, t) { // sandbagged armoury
    const c = TC[t]; k.box(5.4, 2.7, 4.6, '#7f8a73', 0, 1.35, -0.4); for (let x = -2.5; x <= 2.5; x += 0.5) k.box(0.2, 2.5, 4.75, '#6f7a64', x, 1.35, -0.4); k.box(5.8, 0.35, 5, c.a, 0, 2.85, -0.4).box(3.4, 1.5, 3, '#8d977f', -0.6, 3.7, -0.8).box(3.7, 0.25, 3.3, c.b, -0.6, 4.5, -0.8).box(1.7, 2, 0.15, dark, 0.8, 1, 1.95).box(0.5, 2, 0.2, '#e8c04a', -0.4, 1, 1.95);
    for (let i = 0; i < 3; i++) k.cyl(0.28, 0.28, 2.6, '#b9493a', -2.4 + i * 0.72, 3.9 - 0.4, 1.5 + 0.9, Math.PI / 2 - 0.3).cone(0.28, 0.6, '#efe3c6', -2.4 + i * 0.72, 3.97, 3.93, Math.PI / 2 - 0.3); k.box(2.4, 0.4, 1.6, dark, -1.7, 3.1, 2.1);
    for (let i = 0; i < 16; i++) { const a = 0.35 + i / 15 * 2.45; for (let j = 0; j < 2; j++) k.ball(0.42, j ? '#c7af82' : '#b59c70', Math.cos(a + j * 0.08) * 4.3, 0.25 + j * 0.42, Math.sin(a + j * 0.08) * 4.1, [1.25, 0.6, 0.85], 1); }
    k.box(1.1, 0.8, 0.8, '#6e7d4f', 3.6, 0.4, 0.5).box(1.1, 0.8, 0.8, '#7c8b5a', 3.7, 1.2, 0.3, 0, 0.3).cyl(0.08, 0.08, 3, steel, 2.2, 4.4, -2); flag(k, t, -2.9, 4.6, -2);
  },
  power(k, t) { // beacon reactor
    const c = TC[t]; k.cyl(3.6, 4, 1, '#b5a88f', 0, 0.5, 0, 0, 0, 0, 16).cyl(2, 2.9, 5.2, '#f1e8d4', 0, 3.5, 0, 0, 0, 0, 16).torus(2.5, 0.16, c.a, 0, 4.2, 0, Math.PI / 2).torus(2.8, 0.16, c.a, 0, 2.4, 0, Math.PI / 2).cyl(2.7, 2.1, 0.5, wood, 0, 6.3, 0, 0, 0, 0, 14).box(1.1, 1.8, 0.3, wood, 0, 1.9, 2.75);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.cyl(0.1, 0.1, 1.9, steel, Math.cos(a) * 1.8, 7.4, Math.sin(a) * 1.8, 0, 0, 0, 6); } roof(k, 2.6, 2, 8.4, c.roof, 8); for (const a of [0.9, 2.6, 4.7]) { const x = Math.cos(a) * 3.4, z = Math.sin(a) * 3.4; k.cyl(0.5, 0.6, 2, steel, x, 1.4, z); for (let j = 0; j < 4; j++) k.torus(0.56, 0.09, '#c98a4b', x, 0.9 + j * 0.42, z, Math.PI / 2, 0, 0, 6.283, 12); k.bar([x, 2.4, z], [x * 0.6, 4.5, z * 0.6], 0.07, dark, 5); } flag(k, t, 0, 10.2, 0, 0.8);
  },
  mini(k, t) { plinth(k, t, 1.7, 1.7); k.cyl(0.55, 0.7, 0.35, dark, 0, 2.2, 0, 0, 0, 0, 8); },
  small(k, t) { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.ball(0.42, i % 2 ? '#c7af82' : '#b59c70', Math.cos(a) * 1.45, 0.25, Math.sin(a) * 1.45, [1.15, 0.62, 1.05], 1); } plinth(k, t, 1.8, 1.5); k.cyl(0.6, 0.75, 0.3, dark, 0, 2, 0, 0, 0, 0, 8); },
  mage(k, t) { // toxic tank: a glowing green vat with pipes
    const c = TC[t]; k.cyl(1.7, 1.9, 0.6, '#8c8a80', 0, 0.3, 0, 0, 0, 0, 6).cyl(1.45, 1.6, 0.5, c.b, 0, 0.85, 0, 0, 0, 0, 6).cyl(0.95, 1.05, 3.4, '#dcd6c6', 0, 2.75, 0, 0, 0, 0, 8);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; k.box(0.5, 2.2, 0.12, '#9be64a', Math.cos(a) * 0.98, 2.7, Math.sin(a) * 0.98, 0, -a + 1.571).box(0.14, 3.2, 0.2, dark, Math.cos(a + 0.785) * 1.02, 2.7, Math.sin(a + 0.785) * 1.02, 0, -a); }
    k.torus(1.06, 0.12, c.a, 0, 1.4, 0, Math.PI / 2).torus(1.06, 0.12, c.a, 0, 4.1, 0, Math.PI / 2).cyl(1.15, 0.75, 0.6, steel, 0, 4.7, 0, 0, 0, 0, 8).cyl(0.42, 0.55, 0.6, dark, 0, 5.3, 0, 0, 0, 0, 8);
    k.bar([1.3, 0.9, 0.7], [1.15, 3.6, 0.55], 0.13, '#c98a4b', 6).bar([-1.25, 0.9, -0.6], [-1.1, 3.2, -0.5], 0.13, '#c98a4b', 6); for (let i = 0; i < 5; i++) k.ball(0.38, '#86ab35', Math.cos(i * 1.3) * 1.9, 0.5, Math.sin(i * 1.3) * 1.9, 1, 1); },
  volt(k, t) { // tesla coil on a blocky capacitor base
    const c = TC[t]; k.box(2.8, 0.7, 2.8, '#7b7970', 0, 0.35, 0).box(2.3, 0.6, 2.3, c.b, 0, 1, 0); for (const [x, z] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) k.box(0.6, 1.1, 0.6, '#5d6b78', x, 1.1, z).box(0.64, 0.14, 0.64, '#ffcf4d', x, 1.55, z);
    k.cyl(0.55, 0.8, 4.3, steel, 0, 3.4, 0, 0, 0, 0, 10); for (let i = 0; i < 7; i++) k.torus(0.95 - i * 0.06, 0.12, i % 2 ? '#c98a4b' : '#e0a05a', 0, 1.8 + i * 0.52, 0, Math.PI / 2, 0, 0, 6.283, 14); k.cyl(1.2, 0.5, 0.35, dark, 0, 5.55, 0, 0, 0, 0, 12).torus(1.2, 0.09, c.a, 0, 5.6, 0, Math.PI / 2); },
  mid(k, t) { // fortified pulse cannon
    const c = TC[t]; k.box(4.4, 0.6, 4.4, '#8d877a', 0, 0.3, 0); plinth(k, t, 3.4, 3.9, 0.6); for (const [x, z] of [[1.75, 1.75], [-1.75, 1.75], [1.75, -1.75], [-1.75, -1.75]]) k.box(0.7, 0.7, 0.7, '#a59d8c', x, 4.65, z).box(0.76, 0.12, 0.76, c.a, x, 5.05, z);
    flag(k, t, 1.75, 5.1, -1.75, 1.1); },
};
function plinth(k, t, w, h, y0 = 0) { // chunky turret base with team trim and hazard stripes
  const c = TC[t]; k.box(w + 0.5, 0.35, w + 0.5, '#6d6a62', 0, y0 + 0.17, 0).box(w, h, w, '#a09a8c', 0, y0 + 0.35 + h / 2, 0).box(w + 0.14, 0.26, w + 0.14, c.a, 0, y0 + 0.35 + h - 0.13, 0).box(w + 0.1, 0.12, w + 0.1, c.b, 0, y0 + 0.35 + h * 0.45, 0);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box(0.26, h + 0.1, 0.26, '#6d6a62', x * w / 2, y0 + 0.35 + h / 2, z * w / 2);
  const n = 6; for (let i = 0; i < n; i++) for (const [sx, sz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, 1.571], [-1, 0, 1.571]]) { const o = -w / 2 + (i + 0.5) * w / n; k.box(w / n * 0.55, 0.28, 0.05, i % 2 ? '#e8c04a' : dark, sx ? sx * (w / 2 + 0.03) : o, y0 + 0.62, sz ? sz * (w / 2 + 0.03) : o, 0, ry, 0.6); }
}
const headOf = { // swivelling guns, after the blocky turret sheet
  mini: (k, t) => { k.box(0.5, 0.5, 0.6, dark, 0, 0.2, 0).box(1.25, 0.85, 1.1, TC[t].a, 0, 0.75, 0).box(1.3, 0.16, 1.15, TC[t].b, 0, 1.2, 0); for (const [x, y] of [[-0.3, 0.55], [0.3, 0.55], [-0.3, 0.95], [0.3, 0.95]]) k.cyl(0.17, 0.17, 0.5, '#3d4650', x, y, 0.72, Math.PI / 2, 0, 0, 8).cone(0.13, 0.22, '#e8584a', x, y, 0.95, Math.PI / 2, 0, 0, 8); k.box(0.12, 0.6, 0.7, '#5d6b78', 0.7, 0.75, -0.1).box(0.12, 0.6, 0.7, '#5d6b78', -0.7, 0.75, -0.1); },
  small: (k, t) => { k.box(0.5, 0.45, 0.5, dark, 0, 0.2, 0).box(1.1, 0.6, 1.2, '#6f7a64', 0, 0.65, 0).box(1.5, 0.9, 0.14, TC[t].a, 0, 0.7, 0.62).box(0.6, 0.14, 0.16, dark, 0, 0.85, 0.66); for (const x of [-0.26, 0.26]) k.cyl(0.1, 0.1, 1.6, dark, x, 0.6, 1.2, Math.PI / 2, 0, 0, 8).cyl(0.14, 0.14, 0.2, '#e8c04a', x, 0.6, 1.95, Math.PI / 2, 0, 0, 8); k.box(0.4, 0.45, 0.6, '#6e7d4f', 0.75, 0.55, -0.2); },
  mid: (k, t) => { k.cyl(1.1, 1.3, 0.6, steel, 0, 0.3, 0, 0, 0, 0, 10).box(2, 1.2, 1.9, TC[t].a, 0, 1.1, -0.1).box(2.1, 0.2, 2, TC[t].b, 0, 1.75, -0.1).box(0.3, 1.1, 1.7, '#5d6b78', 1.15, 1.1, -0.1).box(0.3, 1.1, 1.7, '#5d6b78', -1.15, 1.1, -0.1).cyl(0.4, 0.48, 2.6, dark, 0, 1.1, 1.9, Math.PI / 2, 0, 0, 10).cyl(0.56, 0.56, 0.4, TC[t].glow, 0, 1.1, 3.2, Math.PI / 2, 0, 0, 12).cyl(0.13, 0.13, 1.6, steel, 0.6, 1.6, 1.3, Math.PI / 2, 0, 0, 6); },
};
const HEAD_Y = { mini: 2.35, small: 2.15, mid: 4.85 }, ORB = { mage: [6.1, 0.62], volt: [6.35, 0.75], power: [7.4, 0.95], main: [12, 1.15] };

export class Building {
  constructor(scene, s) {
    this.s = s; this.g = new THREE.Group(); this.g.position.set(s.x, 0, s.z); scene.add(this.g); this.hit = 0; this.level = 1;
    const k = new Kit(); make[s.type](k, s.team); this.body = k.mesh(toon()); this.g.add(this.body);
    if (headOf[s.type]) { const h = new Kit(); headOf[s.type](h, s.team); this.head = h.mesh(toon()); this.head.position.y = HEAD_Y[s.type]; this.g.add(this.head); this.aim = s.team ? -0.8 : 2.4; }
    if (ORB[s.type]) { const [y, r] = ORB[s.type], c = s.type === 'mage' ? '#b6f25a' : TC[s.team].glow; this.orb = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), toon({ color: c, vc: false, glow: c, glowK: 0.55, flat: true })); this.orb.position.y = y; this.orb.userData.y = y; this.g.add(this.orb); }
    if (s.type === 'farm') { const w = new Kit(); w.cyl(0.18, 0.18, 0.5, dark, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) { w.at(0, 0, 0.15, 0, 1, 0, i * 1.571); w.box(0.12, 2.6, 0.08, wood, 0, 1.3, 0).box(0.75, 1.9, 0.05, pale, 0.32, 1.6, 0); } this.spin = w.mesh(); this.spin.position.set(3, 5.2, -0.8); this.g.add(this.spin); }
    if (s.type === 'oil') { const w = new Kit(); w.box(0.35, 0.4, 3.6, '#e8842e', 0, 0, 0).add(new THREE.BoxGeometry(0.5, 1.1, 0.6), TC[s.team].a, 0, -0.15, 1.8).cyl(0.06, 0.06, 2, steel, 0, -1.2, 1.9); this.pump = w.mesh(); this.pump.position.set(1, 4.6, -2); this.g.add(this.pump); const p = new Kit(); p.bar([0.7, 2.3, -2.6], [1, 4.6, -2], 0.12, '#e8842e').bar([1.3, 2.3, -1.5], [1, 4.6, -2], 0.12, '#e8842e'); this.g.add(p.mesh()); }
    const q = new Kit(), r = rng(s.x * 3 + s.z); for (let i = 0; i < 7 + s.r * 3; i++) { const a = r(6.28), d = r(s.r * 1.1); r() < 0.5 ? q.rock(r(0.3, 0.45) * Math.sqrt(s.r), '#a89c88', Math.cos(a) * d, 0.1, Math.sin(a) * d, r(40)) : q.box(r(0.2, 0.5), 0.25, r(0.8, 1.6) * Math.sqrt(s.r), r() < 0.4 ? TC[s.team].b : '#6d5442', Math.cos(a) * d, r(0.1, 0.8), Math.sin(a) * d, r(-0.6, 0.6), r(6), r(-0.5, 0.5)); }
    this.ruin = q.mesh(toon({ moss: 0.2 })); this.ruin.visible = false; this.g.add(this.ruin); this.setDead(s.dead);
  }
  setDead(d) { this.dead = d; for (const o of this.g.children) o.visible = o === this.ruin ? d : !d; this.fall = 0; }
  setLevel(n) { // prosperity: upgraded bases gain lanterns, gardens and scaffolds
    if (n <= this.level || n > 3) { this.level = n || this.level; return; } this.level = n;
    const k = new Kit(), t = this.s.team, R = this.s.r + 1.1;
    if (this.s.r < 4) { const w = { mini: 1.7, small: 1.8, mid: 3.4 }[this.s.type] || 2.2, y = this.s.type === 'mid' ? 2.4 : 1.1; for (let i = 0; i < n - 1; i++) for (const [sx, sz, ry] of [[0, 1, 0], [0, -1, 3.14], [1, 0, 1.571], [-1, 0, -1.571]]) { const x = sx * (w / 2 + 0.06), z = sz * (w / 2 + 0.06), yy = y + i * 0.32; k.box(0.5, 0.13, 0.06, '#ffcf4d', x + (sz ? -0.18 : 0), yy, z + (sx ? 0.18 : 0), 0, ry, 0.6).box(0.5, 0.13, 0.06, '#ffcf4d', x + (sz ? 0.18 : 0), yy, z + (sx ? -0.18 : 0), 0, ry, -0.6); } const m = k.mesh(); this.g.add(m); m.visible = !this.dead; return; } // gold chevrons, one per level
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + n * 0.5, x = Math.cos(a) * R, z = Math.sin(a) * R; if (n === 2) { k.cyl(0.07, 0.09, 1.9, wood, x, 0.95, z, 0, 0, 0, 6).box(0.36, 0.42, 0.36, '#ffdf8a', x, 2, z).cone(0.36, 0.3, TC[t].roof, x, 2.35, z, 0, 0.785, 0, 4); } else { k.box(1, 0.4, 0.6, wood2, x, 0.2, z, 0, -a); for (let j = -1; j < 2; j++) k.ball(0.26, ['#86ab35', '#f39a8b', '#a3c548'][j + 1], x + Math.cos(a + 1.57) * j * 0.3, 0.55, z + Math.sin(a + 1.57) * j * 0.3, 1, 1); } }
    const m = k.mesh(); this.g.add(m); m.visible = !this.dead;
  }
  update(dt, t) {
    if (this.dead) return;
    if (this.hit > 0) { this.hit -= dt; this.body.position.x = Math.sin(t * 70) * 0.05 * Math.max(0, this.hit * 5); }
    if (this.head) { let d = (this.aim - this.head.rotation.y) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; this.head.rotation.y += d * Math.min(1, dt * 9); this.kick = Math.max(0, (this.kick || 0) - dt * 5); this.head.position.z = -Math.cos(this.head.rotation.y) * this.kick * 0.3; this.head.position.x = -Math.sin(this.head.rotation.y) * this.kick * 0.3; }
    if (this.orb) { this.orb.position.y = this.orb.userData.y + Math.sin(t * 2 + this.s.x) * 0.12; this.orb.scale.setScalar(1 + Math.sin(t * 5 + this.s.z) * 0.05 + (this.kick || 0) * 0.4); if (!this.head) this.kick = Math.max(0, (this.kick || 0) - dt * 4); }
    if (this.spin) this.spin.rotation.z = t * 0.8; if (this.pump) this.pump.rotation.x = Math.sin(t * 1.6) * 0.28;
  }
}

// Neutral salvage yards: the flag takes the colour of whoever holds it.
export class Yard {
  constructor(scene, [x, z]) {
    const k = new Kit(); k.at(x, 0, z); k.cyl(1.2, 1.35, 0.35, '#a99d86', 0, 0.17, 0, 0, 0, 0, 10).cyl(0.11, 0.13, 5, '#7a5638', 0, 2.6, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.box(0.9, 0.22, 0.3, i % 2 ? '#e8c04a' : dark, Math.cos(a) * 4.7, 0.1, Math.sin(a) * 4.7, 0, -a + 1.571); } k.box(1.4, 0.9, 1, '#8c8a80', 2, 0.45, -1.6, 0, 0.4).box(0.9, 0.7, 0.8, '#b8603c', 2.2, 1.2, -1.7, 0, 0.9).cyl(0.4, 0.4, 0.9, '#6f9a6a', -2.2, 0.45, -1.4).torus(0.5, 0.2, '#3b3736', -1.9, 0.2, 1.2, 1.571);
    scene.add(k.mesh(toon({ rust: 0.3 }))); this.mat = new THREE.MeshToonMaterial({ color: '#d9d0bb', side: THREE.DoubleSide }); this.f = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.2, 8, 1).translate(1.1, 0, 0), this.mat); this.f.position.set(x, 4.3, z); this.f.castShadow = true; scene.add(this.f); this.owner = 2;
  }
  set(o) { if (o !== this.owner) { this.owner = o; this.mat.color.set(o < 2 ? TC[o].a : '#d9d0bb'); } }
  update(t) { const p = this.f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3 - t * 5) * 0.16 * x); } p.needsUpdate = true; }
}
export { BASES, DEPOTS, trs };
