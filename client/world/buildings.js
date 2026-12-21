// Base and tower models. Old stone and brass that people have just started living in again: every tower is a stack of
// drums that meet edge to edge (nothing passes through anything else), with ivy at the foot and fresh timber on top.
import * as THREE from 'three';
import { BASES, DEPOTS } from '/shared/map.js';
import { Kit, toon, rng, trs } from './kit.js';

export const TC = [{ a: '#ee7f2d', b: '#b9501c', roof: '#d9652a', glow: '#ffb347' }, { a: '#3f8fe0', b: '#24589f', roof: '#2f62b5', glow: '#7fe3ff' }];
const SHARD = [['#c8400f', '#ffd98a'], ['#1670c0', '#bdf6ff']]; // crystal colours, base to tip
const wood = '#8a5f3b', fresh = '#d6a868', fresh2 = '#c08d50', steel = '#8f8d84', dark = '#3f3c40', white = '#ede3cd', stone = '#d3c7ac', stone2 = '#b5a98e', stoneD = '#8e8672', brass = '#dba63f', brass2 = '#a56f2b', slit = '#33424c';
const TAU = Math.PI * 2, around = (n, off, f) => { for (let i = 0; i < n; i++) { const a = off + i / n * TAU; f(a, Math.cos(a), Math.sin(a), i); } };

const flag = (k, t, x, y, z, s = 1) => k.cyl(0.06 * s, 0.06 * s, 2.6 * s, wood, x, y + 1.3 * s, z, 0, 0, 0, 6).box(1.3 * s, 0.7 * s, 0.05, TC[t].a, x + 0.72 * s, y + 2.15 * s, z, 0, 0.2).box(0.3 * s, 0.7 * s, 0.07, '#fff3dc', x + 0.5 * s, y + 2.15 * s, z + 0.03, 0, 0.2);
// slim dark windows set into a round wall, with a pale sill
const slits = (k, n, off, r, y, h = 1, w = 0.3) => around(n, off, (a, c, z) => k.box(w, h, 0.2, slit, c * r, y, z * r, 0, -a + 1.571).box(w + 0.2, 0.12, 0.3, '#f4ecda', c * r, y - h / 2 - 0.08, z * r, 0, -a + 1.571));
// a few raised blocks where the plaster has come away
function blocks(k, seed, y0, y1, r0, r1, n) { const r = rng(seed); for (let i = 0; i < n; i++) { const t = r(), a = r(TAU), R = r0 + (r1 - r0) * t; k.box(r(0.35, 0.65), r(0.18, 0.28), 0.14, [stone, stone2, '#f6eedb'][(r() * 3) | 0], Math.cos(a) * R, y0 + (y1 - y0) * t, Math.sin(a) * R, 0, -a + 1.571); } }
// ivy and rubble gathering at the foot of a wall and climbing it
function overgrow(k, seed, R, Rtop, H, n = 5) {
  const r = rng(seed), g = ['#2f6f4c', '#3f8a4c', '#5da046', '#8fbf4a'];
  for (let i = 0; i < n; i++) { const a = r(TAU), top = r(0.45, 1) * H; for (let j = 0; j < 7; j++) { const t = j / 6, y = t * top, q = R + (Rtop - R) * (y / H) - 0.05, b = a + Math.sin(j * 1.7 + i) * 0.16 / Math.max(1, q * 0.5), s = (1 - t * 0.65) * r(0.4, 0.58); k.ball(s, g[Math.min(3, (j / 2 + r(1.4)) | 0)], Math.cos(b) * q, y + 0.1, Math.sin(b) * q, [1, 0.8, 1], 1); } }
  for (let i = 0; i < n * 2; i++) { const a = r(TAU); k.rock(r(0.25, 0.5), i % 2 ? stone2 : stoneD, Math.cos(a) * (R + 0.35), 0.1, Math.sin(a) * (R + 0.35), r(40)); }
}
const banner = (k, t, a, r, y, w = 0.9, h = 2.3) => { const x = Math.cos(a) * r, z = Math.sin(a) * r, ry = -a + 1.571; k.box(w, h, 0.07, TC[t].a, x, y, z, 0, ry).box(w * 0.34, h * 0.99, 0.09, '#fff1d6', x, y, z, 0, ry).box(w + 0.24, 0.12, 0.16, wood, x, y + h / 2 + 0.05, z, 0, ry); };
function vane(k, c, L = 4.1, W = 1.45) { // ribbed sail shaped like a feather
  const prof = [0.42, 0.74, 0.92, 1, 1, 0.96, 0.88, 0.76, 0.58, 0.34], d = L / 10; prof.forEach((q, i) => k.box(d * 0.84, 0.07, W * q, i % 2 ? c.a : c.b, 0.75 + (i + 0.5) * d, 0, 0)); k.bar([0, 0.09, 0], [0.75 + L, 0.09, 0], 0.075, wood); for (const s of [-1, 1]) k.bar([0.75, 0.06, s * W * 0.2], [0.75 + L * 0.42, 0.06, s * W * 0.5], 0.045, wood, 5).bar([0.75 + L * 0.42, 0.06, s * W * 0.5], [0.75 + L, 0.06, s * W * 0.14], 0.045, wood, 5);
}

const make = {
  main(k, t) { // the Heart: a healing crystal in a brass cup, on a broad stepped plinth
    let y = k.stack([[0.5, 7.4, 7.2, stoneD], [0.14, 7.3, 7.3, stone], [0.5, 6.3, 6.1, stone2], [0.14, 6.2, 6.2, white], [0.5, 5.2, 5, stone2], [0.14, 5.1, 5.1, white]], 0, 24);
    around(8, 0.39, (a, c, s) => k.box(1, 0.9, 1.5, stone, c * 6.1, 1.05, s * 6.1, 0, -a + 1.571).ball(0.5, white, c * 6.55, 1.75, s * 6.55, 1, 2)); around(4, 0, (a, c, s) => { for (let i = 0; i < 3; i++) k.box(2, 0.3, 0.7, white, c * (5.6 + i * 0.75), 1.5 - i * 0.5, s * (5.6 + i * 0.75), 0, -a + 1.571); });
    y = k.stack([[0.7, 3.4, 3.1, brass2], [0.22, 3.2, 3.2, brass], [1, 2.3, 1.5, brass2], [0.3, 1.75, 1.75, brass], [1.5, 1.5, 3, brass2], [0.34, 3.15, 3.15, brass]], y, 18);
    around(6, 0.3, (a, c, s) => k.tube([[c * 2.9, y - 0.5, s * 2.9], [c * 4, y + 0.7, s * 4], [c * 4, y + 2, s * 4], [c * 3.4, y + 3.1, s * 3.4]], 0.34, 0.1, brass, '#f0cb74', 10, 6)); around(12, 0, (a, c, s) => k.box(0.26, 0.5, 0.12, t ? '#2f62b5' : '#d9652a', c * 3.17, 2.35, s * 3.17, 0, -a + 1.571));
    overgrow(k, 5 + t, 7.3, 7, 1.2, 11); for (const a of [0.785, 2.356, 3.927, 5.498]) flag(k, t, Math.cos(a) * 6.9, 0.6, Math.sin(a) * 6.9, 1.35);
  },
  oil(k, t) { // a derrick on an old round pump house, burning off gas at the top
    const c = TC[t], rust = '#b0643a', y = k.stack([[0.6, 3.75, 3.6, stoneD], [1.5, 3.3, 3.1, stone2], [0.26, 3.75, 3.75, c.a], [0.2, 3.75, 3.75, fresh]], 0, 12); slits(k, 6, 0.26, 3.22, 1.45, 0.7, 0.5);
    around(12, 0.26, (a, C, S) => k.box(0.12, 0.8, 0.12, wood, C * 3.6, y + 0.4, S * 3.6)); k.torus(3.6, 0.06, fresh2, 0, y + 0.8, 0, Math.PI / 2, 0, 0, TAU, 24);
    const P = (i, h) => { const a = i * 1.571 + 0.785, r = 2 - h / 6.2 * 1.35; return [Math.cos(a) * r, y + h, Math.sin(a) * r]; };
    for (let i = 0; i < 4; i++) { k.bar(P(i, 0), P(i, 6.2), 0.15, rust, 6); for (let j = 0; j < 4; j++) { const h = j * 1.55; if (j) k.bar(P(i, h), P(i + 1, h), 0.08, rust, 5); k.bar(j % 2 ? P(i, h) : P(i + 1, h), j % 2 ? P(i + 1, h + 1.55) : P(i, h + 1.55), 0.06, c.b, 5); } }
    k.cyl(0.24, 0.24, 6.2, steel, 0, y + 3.1, 0, 0, 0, 0, 8).stack([[0.24, 1.15, 1.15, fresh], [0.3, 0.7, 0.55, dark]], y + 6.2, 8);
    k.stack([[1.5, 0.72, 0.72, white], [0.2, 0.8, 0.8, c.a], [0.35, 0.72, 0.2, white]], y, 14, 2.75, 0); k.box(1.25, 1.2, 1.5, '#cbb48c', -2.75, y + 0.6, 0).box(1.5, 0.16, 1.8, c.roof, -2.75, y + 1.32, 0, 0, 0, 0.12).box(0.08, 0.5, 0.6, slit, -3.4, y + 0.7, 0);
    k.tube([[2.75, y + 0.4, 0.75], [2.9, y + 0.4, 2.2], [2.7, y - 0.2, 3.9], [2.7, 0.35, 4.3], [2.9, 0.2, 6]], 0.24, 0.24, rust, '#8f5334', 16, 8); overgrow(k, 11 + t, 3.55, 3.3, 2, 6);
  },
  farm(k, t) { // a whitewashed windmill with feather sails
    const c = TC[t], y = k.stack([[0.5, 3.3, 3.15, stoneD], [5.4, 2.75, 1.75, white], [0.34, 2, 2, c.a], [1.1, 1.65, 1.5, white], [0.2, 1.8, 1.8, fresh]], 0, 18);
    k.add(new THREE.SphereGeometry(1.5, 16, 7, 0, TAU, 0, 1.571), brass, 0, y, 0).cyl(0.13, 0.17, 0.9, dark, 0, y + 1.8, 0, 0, 0, 0, 8); slits(k, 3, 0.5, 2.28, 3.3, 0.85); slits(k, 4, 1.2, 1.6, 6.85, 0.5, 0.26); blocks(k, 3, 1, 5.5, 2.7, 1.8, 26);
    k.box(1.5, 2.2, 0.5, wood, 0, 1.55, 2.62, -0.1).box(1.05, 1.75, 0.2, dark, 0, 1.4, 2.86, -0.1).box(2, 0.24, 0.9, fresh, 0, 2.8, 2.7).box(2.2, 0.2, 1.2, fresh2, 0, 0.42, 3.55);
    banner(k, t, 0.35, 2.4, 3.6, 0.8, 1.9); banner(k, t, 2.8, 2.4, 3.6, 0.8, 1.9); overgrow(k, 21 + t, 3.05, 2, 4.2, 6);
    const r = rng(6); for (const [x, z, n] of [[-6.2, 1.2, 3], [6.1, 1, 3]]) for (let i = 0; i < n; i++) { const zz = z + i * 1.15; k.box(3.2, 0.26, 0.66, '#6f4a30', x, 0.13, zz); for (let j = 0; j < 6; j++) { const px = x - 1.35 + j * 0.54; k.ball(0.26, ['#4f9a4a', '#7fb544', '#3a7f4c'][j % 3], px, 0.44 + r(0.08), zz, [1, 1.25, 1], 1); if (r() < 0.45) k.ball(0.13, i % 2 ? '#ee5a4a' : '#ffc93f', px + 0.1, 0.72, zz + 0.12, 1, 1); } }
  },
  weapons(k, t) { // a squat keep with one huge gun and a market awning
    const c = TC[t], y = k.stack([[0.6, 3.75, 3.6, stoneD], [2.9, 3.35, 3.05, stone], [0.3, 3.45, 3.45, c.a], [0.24, 3.6, 3.6, stone2]], 0, 14); around(9, 0, (a, C, S, i) => k.box(1.15, i % 4 === 3 ? 0.4 : 0.8, 0.5, i % 2 ? stone : white, C * 3.3, y + (i % 4 === 3 ? 0.2 : 0.4), S * 3.3, 0, -a + 1.571)); k.stack([[0.35, 2.1, 2, fresh], [0.75, 1.6, 1.3, dark]], y, 12);
    blocks(k, 9, 0.8, 3.2, 3.32, 3.1, 24); slits(k, 5, 2.4, 3.16, 2.1, 0.95); k.box(1.5, 2, 0.4, wood, 0, 1.6, 3.2).box(1.1, 1.7, 0.16, dark, 0, 1.5, 3.4);
    for (let i = 0; i < 6; i++) k.box(0.52, 0.1, 1.7, i % 2 ? '#fff1d6' : c.a, -1.3 + i * 0.52, 2.85, 4.05, 0.42); for (const x of [-1.5, 1.5]) k.bar([x, 0, 4.8], [x, 2.55, 4.8], 0.07, wood);
    around(5, 2.75, (a, C, S) => { k.cyl(0.52, 0.52, 0.16, brass2, C * 3.32, 1.25, S * 3.32, 1.571, 0, -a + 1.571 + Math.PI, 12); }); for (let i = 0; i < 3; i++) k.cyl(0.22, 0.22, 1.5, '#b9493a', 3.9 + (i % 2) * 0.1, 0.75, 1.1 - i * 0.55, 0, 0, 0, 8).cone(0.22, 0.45, white, 3.9 + (i % 2) * 0.1, 1.72, 1.1 - i * 0.55);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) k.ball(0.42, j ? '#cdb588' : '#b8a071', -4.5 + (i + j * 0.5) * 0.02, 0.26 + j * 0.42, -2.6 + (i + j * 0.5) * 0.62, [0.85, 0.6, 1.2], 1); overgrow(k, 31 + t, 3.55, 3.1, 3, 6);
  },
  power(k, t) { // the observatory: a fluted column with a brass cage and a star gun
    const c = TC[t]; let y = k.stack([[0.5, 3.7, 3.5, stoneD], [0.5, 3.1, 2.9, stone2], [0.2, 3.05, 3.05, white]], 0, 8); k.stack([[4, 1.75, 1.6, stone]], y, 16); around(8, 0.39, (a, C, S) => k.box(0.42, 3.9, 0.42, white, C * 1.75, y + 1.95, S * 1.75, 0.0, -a + 1.571)); slits(k, 8, 0, 1.68, y + 2.3, 1.9, 0.26); banner(k, t, 1.571, 2.1, y + 2.2, 1, 2.6); banner(k, t, -1.571, 2.1, y + 2.2, 1, 2.6);
    y += 4; y = k.stack([[0.3, 2.05, 2.05, brass], [1.5, 1.45, 2.7, '#3d5266'], [0.24, 3.8, 3.8, brass]], y, 20); around(10, 0, (a, C, S) => k.tube([[C * 1.95, y - 1.75, S * 1.95], [C * 2.2, y - 1.1, S * 2.2], [C * 3.2, y - 0.75, S * 3.2], [C * 3.3, y - 0.25, S * 3.3]], 0.1, 0.1, brass, '#f0cb74', 8, 5));
    around(8, 0.2, (a, C, S) => k.ball(0.3, '#f0cb74', C * 3.25, y + 0.34, S * 3.25)); y = k.stack([[0.66, 2.75, 2.75, brass2], [0.22, 3.45, 3.45, c.a], [0.12, 3.2, 3.2, brass]], y, 20); for (let i = 0; i < 4; i++) k.torus(2.6, 0.1, brass, 0, y, 0, 0, i * 0.785, 0, Math.PI, 18); k.torus(1.85, 0.08, brass2, 0, y + 1.8, 0, 1.571, 0, 0, TAU, 20); overgrow(k, 41 + t, 3.4, 3, 1, 8);
  },
  small(k, t) { // whitewashed watchtower with a pointed hat
    const c = TC[t], y = k.stack([[0.4, 1.45, 1.35, stoneD], [2.7, 1.1, 0.82, white], [0.28, 0.98, 0.98, c.a], [0.36, 0.86, 1.12, fresh2], [0.14, 1.25, 1.25, fresh]], 0, 12); slits(k, 3, 0.6, 0.98, 2.1, 0.6, 0.22); blocks(k, 13, 0.7, 2.8, 1.1, 0.88, 10); k.box(0.62, 1, 0.2, wood, 0, 0.95, 1.1, -0.1); around(3, 0.5, (a, C, S) => k.cyl(0.05, 0.05, 1.7, wood, C * 1.02, y + 0.85, S * 1.02, 0, 0, 0, 5));
    k.stack([[0.12, 1.5, 1.5, c.b], [0.42, 1.5, 1.08, c.roof], [0.08, 1.2, 1.2, c.b], [0.42, 1.14, 0.68, c.roof], [0.08, 0.78, 0.78, c.b], [0.62, 0.72, 0.05, c.roof]], y + 1.55, 10); k.ball(0.14, brass, 0, y + 3.35, 0, 1, 1); overgrow(k, 51 + t, 1.3, 0.95, 2.4, 3);
  },
  mid(k, t) { // round bastion, half rebuilt: new timber around old stone
    const c = TC[t], y = k.stack([[0.5, 2.1, 1.98, stoneD], [3.5, 1.75, 1.45, stone], [0.3, 1.62, 1.62, c.a], [0.4, 1.5, 1.95, fresh2], [0.18, 2.1, 2.1, fresh]], 0, 14); blocks(k, 17, 0.8, 3.7, 1.74, 1.5, 18); slits(k, 4, 0.785, 1.6, 2.4, 0.8, 0.26); banner(k, t, 1.571, 1.74, 2.6, 0.9, 1.9); banner(k, t, -1.571, 1.74, 2.6, 0.9, 1.9);
    for (const a of [2.8, 3.45]) k.bar([Math.cos(a) * 2.15, 0, Math.sin(a) * 2.15], [Math.cos(a) * 2.15, 4, Math.sin(a) * 2.15], 0.08, fresh); for (const h of [1.3, 2.6]) k.box(0.7, 0.1, 1.9, fresh2, -2.05, h, 0); around(10, 0, (a, C, S) => k.box(0.12, 0.6, 0.12, wood, C * 1.95, y + 0.3, S * 1.95)); overgrow(k, 61 + t, 1.95, 1.6, 3.2, 4);
  },
};
const headOf = { // the part that turns and shoots
  small: (k, t) => { k.box(0.4, 0.3, 0.4, dark, 0, 0.15, 0).box(0.7, 0.44, 1, TC[t].a, 0, 0.52, 0.05); for (const x of [-0.2, 0.2]) k.cyl(0.1, 0.1, 1, dark, x, 0.54, 1.02, 1.571, 0, 0, 8).cyl(0.14, 0.14, 0.18, brass, x, 0.54, 1.5, 1.571, 0, 0, 8); },
  mid: (k, t) => { k.stack([[0.35, 1.15, 1, dark]], 0, 12); k.box(1.5, 1, 1.6, TC[t].a, 0, 0.86, -0.1).box(1.62, 0.16, 1.7, TC[t].b, 0, 1.44, -0.1).cyl(0.36, 0.44, 1.9, dark, 0, 0.88, 1.6, 1.571, 0, 0, 12).cyl(0.52, 0.52, 0.34, brass, 0, 0.88, 2.65, 1.571, 0, 0, 12).cyl(0.3, 0.3, 0.06, TC[t].glow, 0, 0.88, 2.84, 1.571, 0, 0, 12).cyl(0.11, 0.11, 1.3, steel, 0.62, 1.3, 1.1, 1.571, 0, 0, 6); },
  weapons: (k, t) => { k.stack([[0.4, 1.5, 1.35, steel]], 0, 14); k.box(2, 1.3, 2.2, TC[t].a, 0, 1.06, -0.3).box(2.14, 0.2, 2.3, TC[t].b, 0, 1.81, -0.3).box(0.24, 1.5, 1.9, '#6f7a64', 1.13, 1.1, -0.1).box(0.24, 1.5, 1.9, '#6f7a64', -1.13, 1.1, -0.1); for (const x of [-0.45, 0.45]) k.cyl(0.32, 0.4, 2.9, dark, x, 1.12, 2.2, 1.571, 0, 0, 12).cyl(0.46, 0.46, 0.4, brass, x, 1.12, 3.7, 1.571, 0, 0, 12).cyl(0.28, 0.28, 0.06, '#1b1a1f', x, 1.12, 3.92, 1.571, 0, 0, 12); },
  power: (k, t) => { k.at(0, 0, 0, 0, 1, -0.42).cyl(0.62, 0.5, 3.2, brass, 0, 0, 1.9, 1.571, 0, 0, 14).cyl(0.74, 0.74, 0.34, '#f0cb74', 0, 0, 3.55, 1.571, 0, 0, 14).cyl(0.56, 0.56, 0.08, TC[t].glow, 0, 0, 3.75, 1.571, 0, 0, 14).cyl(0.66, 0.66, 0.24, brass2, 0, 0, 1.4, 1.571, 0, 0, 14); },
  oil: (k, t) => { k.stack([[0.3, 0.55, 0.75, brass2], [0.3, 0.75, 1, brass]], 0, 12); k.cyl(0.26, 0.34, 1.3, dark, 0, 0.35, 1.2, 1.35, 0, 0, 10).cyl(0.38, 0.38, 0.2, TC[t].a, 0, 0.5, 1.85, 1.35, 0, 0, 10); },
};
const HEAD_Y = { small: 3.9, mid: 4.9, weapons: 5.12, power: 10.1, oil: 9.3 };
const ORB = { farm: [10.1, 0.6, '#b6f25a'], power: [9.7, 0.95], oil: [10.25, 0.7, '#ffa02e'] };
const TOP = { main: 14.5, oil: 11.8, power: 12.6, farm: 11.4, weapons: 8.4, small: 7.4, mid: 7.4 }; // where the health bar floats
export { TOP };

// Signs of people moving back in: a patched tent, a fire, washing on a line. It all goes when the base falls.
function camp(k, t, R) {
  const c = TC[t], q = R > 5 ? 9.3 : 6.9, A = [q, q], B = [-q, -q];
  k.at(A[0], 0, A[1], 0.7); const cloth = (w, L, col, x, ry) => k.box(w, 0.09, L, col, x, 1.02, 0, 0, 0, ry); cloth(2.05, 2.8, '#efe0c2', -0.72, 0.95); cloth(2.05, 2.8, c.a, 0.72, -0.95); k.box(0.7, 0.11, 0.8, '#7fb0a4', -0.8, 1.0, 0.5, 0, 0, 0.95).bar([0, 0, 1.45], [0, 2.1, 1.45], 0.06, wood).bar([0, 0, -1.45], [0, 2.1, -1.45], 0.06, wood).bar([0, 1.92, -1.6], [0, 1.92, 1.6], 0.05, wood);
  around(7, 0, (a, C, S) => k.rock(0.24, stoneD, -2.6 + C * 0.62, 0.1, 1.2 + S * 0.62, a)); k.bar([-3, 0.1, 1.2], [-2.2, 0.35, 1.2], 0.1, wood).bar([-2.6, 0.1, 0.8], [-2.6, 0.35, 1.6], 0.1, wood).cone(0.26, 0.7, '#ff9a2b', -2.6, 0.55, 1.2, 0, 0, 0, 6).cone(0.14, 0.42, '#ffe27a', -2.6, 0.5, 1.33, 0, 0, 0, 6);
  k.at(B[0], 0, B[1], 0.7); k.bar([-2.3, 0, 0], [-2.3, 2.5, 0], 0.09, wood).bar([2.3, 0, 0], [2.3, 2.5, 0], 0.09, wood); k.tube([[-2.3, 2.4, 0], [-1, 2.12, 0], [1, 2.12, 0], [2.3, 2.4, 0]], 0.03, 0.03, '#efe6d2', '#efe6d2', 8, 4);
  [['#b58fd0', 0.6, 1], ['#efe0c2', 0.8, 0.8], [c.a, 0.7, 0.95], ['#6fc2b4', 0.55, 1.1]].forEach(([col, w, h], i) => { const x = -1.6 + i * 1.05; k.box(w, h, 0.06, col, x, 2.15 - h / 2, 0, 0.08); if (i % 2) k.box(w + 0.5, 0.26, 0.05, col, x, 2.02, 0, 0.08); });
  k.cyl(0.42, 0.36, 1, fresh2, 2.9, 0.5, 0.9, 0, 0, 0, 12).torus(0.41, 0.045, dark, 2.9, 0.74, 0.9, 1.571, 0, 0, TAU, 12).box(0.95, 0.95, 0.95, fresh, -3, 0.48, 0.8, 0, 0.3).box(1, 0.13, 1, fresh2, -3, 0.9, 0.8, 0, 0.3);
}

export class Building {
  constructor(scene, s) {
    this.s = s; this.g = new THREE.Group(); this.g.position.set(s.x, 0, s.z); scene.add(this.g); this.hit = 0; this.level = 1; const T = s.team, add = (o, y = 0) => { o.position.y = y; this.g.add(o); return o; };
    const k = new Kit(); make[s.type](k, T); this.body = add(k.mesh(toon({ moss: 0.2 })));
    if (s.r >= 4) { const q = new Kit(); camp(q, T, s.r); add(q.mesh(toon({ flat: true }))); }
    if (headOf[s.type]) { const h = new Kit(); headOf[s.type](h, T); this.head = add(h.mesh(toon()), HEAD_Y[s.type]); this.aim = T ? -0.8 : 2.4; }
    if (ORB[s.type]) { const [y, r, col] = ORB[s.type], c = col || TC[T].glow; this.orb = add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), toon({ color: c, vc: false, glow: c, glowK: 0.55, flat: true })), y); this.orb.userData.y = y; if (s.type === 'oil') { const p = this.orb.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / r; if (yy > 0) { const w = Math.max(0.05, 1 - yy * 0.95); p.setXYZ(i, p.getX(i) * w + yy * yy * 0.18, yy * r * 1.25, p.getZ(i) * w); } } this.orb.geometry.computeVertexNormals(); } }
    if (s.type === 'farm') { const w = new Kit(); for (let i = 0; i < 3; i++) { w.at(0, 0, 0, i * TAU / 3, 1, 0, 0.16); vane(w, TC[T]); } w.at(0, 0, 0); w.cyl(0.34, 0.34, 0.4, brass2, 0, 0, 0, 0, 0, 0, 10); this.spin = add(w.mesh(toon({ flat: true })), 9.35); }
    if (s.type === 'main') { // the crystal and its slow rings
      const c = new Kit(), [d, l] = SHARD[T]; c.crystal(1.35, 9.6, 0, 0, 0, 0, 0, d, l); around(5, 0.2, (a, C, S) => c.crystal(0.85, 5.6, C * 1.15, 0, S * 1.15, S * 0.2, -C * 0.2, d, l)); around(7, 0.6, (a, C, S) => c.crystal(0.62, 3.5, C * 1.9, 0, S * 1.9, S * 0.36, -C * 0.36, d, l));
      this.heart = add(c.mesh(toon({ flat: true, glow: TC[T].b, glowK: 0.55 })), 5.3); this.rings = [[4.9, 0.2, 9, 0.24, 5], [2.9, 0.15, 12.2, -0.3, 3]].map(([R, th, y, tilt, n], i) => { const q = new Kit(), g = new THREE.Group(); q.torus(R, th, brass, 0, 0, 0, 1.571, 0, 0, TAU, 40); around(n, i, (a, C, S) => q.crystal(0.34, 1.7, C * R, -0.6, S * R, 0, 0, d, l).cyl(th * 1.9, th * 1.9, 0.5, brass2, C * R, 0, S * R, 1.571, 0, -a + 1.571, 8)); const m = q.mesh(toon({ flat: true })); g.add(m); g.rotation.z = tilt; g.position.y = y; this.g.add(g); return m; });
    }
    const q = new Kit(), r = rng(s.x * 3 + s.z), w = s.r * (s.r >= 4 ? 0.8 : 0.85); q.stack([[0.5, w, w * 0.96, stoneD], [r(0.6, 1), w * 0.82, w * 0.74, s.type === 'small' || s.type === 'farm' ? white : stone]], 0, 12); // broken stump and rubble
    for (let i = 0; i < 7 + s.r * 3; i++) { const a = r(6.28), d = r(w * 0.5, s.r * 1.15); r() < 0.6 ? q.rock(r(0.3, 0.45) * Math.sqrt(s.r), i % 2 ? stone : stone2, Math.cos(a) * d, r(0.1, 0.9), Math.sin(a) * d, r(40)) : q.box(r(0.2, 0.5), 0.22, r(0.8, 1.6) * Math.sqrt(s.r), r() < 0.4 ? TC[T].b : wood, Math.cos(a) * d, r(0.3, 1.3), Math.sin(a) * d, r(-0.6, 0.6), r(6), r(-0.5, 0.5)); }
    this.ruin = q.mesh(toon({ moss: 0.5 })); this.ruin.visible = false; this.g.add(this.ruin); this.setDead(s.dead);
  }
  setDead(d) { this.dead = d; for (const o of this.g.children) o.visible = o === this.ruin ? d : !d; this.fall = 0; }
  setLevel(n) { // prosperity: gold bands on the tower, lanterns and flower boxes around it
    if (n <= this.level || n > 3) { this.level = n || this.level; return; } this.level = n;
    const k = new Kit(), t = this.s.team, R = this.s.r + 1.1, B = { small: [1.07, 1.1, 0.42], mid: [1.76, 1.2, 0.5], farm: [2.62, 1.3, 0.5], power: [1.98, 2, 0.5], weapons: [3.38, 0.9, 0.4], oil: [3.34, 0.9, 0.4], main: [3.45, 2.2, 0.4] }[this.s.type];
    k.torus(B[0], 0.09, '#ffcf4d', 0, B[1] + (n - 2) * B[2], 0, 1.571, 0, 0, TAU, 28);
    if (this.s.r >= 4) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + n * 0.5, x = Math.cos(a) * R, z = Math.sin(a) * R; if (n === 2) { k.cyl(0.07, 0.09, 1.9, wood, x, 0.95, z, 0, 0, 0, 6).box(0.36, 0.42, 0.36, '#ffdf8a', x, 2, z).cone(0.36, 0.3, TC[t].roof, x, 2.35, z, 0, 0.785, 0, 4); } else { k.box(1, 0.4, 0.6, fresh, x, 0.2, z, 0, -a); for (let j = -1; j < 2; j++) k.ball(0.26, ['#5da046', '#f08a8a', '#8fbf4a'][j + 1], x + Math.cos(a + 1.57) * j * 0.3, 0.55, z + Math.sin(a + 1.57) * j * 0.3, 1, 1); } }
    const m = k.mesh(); this.g.add(m); m.visible = !this.dead;
  }
  update(dt, t) {
    if (this.dead) return;
    if (this.hit > 0) { this.hit -= dt; this.body.position.x = Math.sin(t * 70) * 0.05 * Math.max(0, this.hit * 5); }
    this.kick = Math.max(0, (this.kick || 0) - dt * (this.head ? 5 : 4));
    if (this.head) { let d = (this.aim - this.head.rotation.y) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; this.head.rotation.y += d * Math.min(1, dt * 9); this.head.position.z = -Math.cos(this.head.rotation.y) * this.kick * 0.3; this.head.position.x = -Math.sin(this.head.rotation.y) * this.kick * 0.3; }
    if (this.orb) { const f = this.s.type === 'oil' ? 1.5 + Math.sin(t * 11 + this.s.x) * 0.2 : 1, q = 1 + Math.sin(t * 5 + this.s.z) * 0.05 + this.kick * 0.4; this.orb.position.y = this.orb.userData.y + Math.sin(t * 2 + this.s.x) * 0.1; this.orb.scale.set(q, q * f, q); }
    if (this.spin) this.spin.rotation.y = t * 0.7;
    if (this.rings) { this.rings[0].rotation.y = t * 0.25; this.rings[1].rotation.y = -t * 0.4; this.heart.scale.setScalar(1 + Math.sin(t * 1.7) * 0.012 + this.kick * 0.05); }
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
