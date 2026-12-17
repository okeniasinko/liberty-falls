// The ruined city around the lanes: Liberty, walls, hiding spots, wrecks and the overgrown skyline.
import * as THREE from 'three';
import { WALLS, WRECKS, SOLIDS, BRUSH, BASES, DEPOTS, DRAGON, TITAN, SWARM, CAMPS, WEAPON_SPOTS, riverDist, wallDist, brushAt } from '/shared/map.js';
import { Kit, toon, Scatter, leafClump, bladeTuft, rng, trs, shared, NOISE } from './kit.js';
import { groundY, ROADS, WATER_Y } from './ground.js';
import { statueData } from '../assets.js';

const stone = ['#b9ad98', '#a89c88', '#c7bba4', '#9c9384'], brick = ['#b5654a', '#a3573f', '#c27a58'];
const near = (x, z, list, r) => list.some((p) => Math.hypot((p.x ?? p[0]) - x, (p.z ?? p[1]) - z) < r);
const onRoad = (x, z, w = 5.5) => ROADS.some((R) => R.some((a, i) => { const b = R[i + 1]; if (!b) return false; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w; }));

// The swarm's camp in the middle of the river: scrap totems with skulls, rags and tyres.
function nest(kit, r) {
  const k = kit(1, 1), wood = '#6b4a32', bone = '#efe3c4', rag = ['#b6472f', '#7fa04c', '#e0a83a'];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283 + 0.3, x = SWARM.x + Math.cos(a) * 13, z = SWARM.z + Math.sin(a) * 13, y = groundY(x, z), h = r(4.2, 6), lx = r(-0.5, 0.5), lz = r(-0.5, 0.5), tx = x + lx, ty = y + h, tz = z + lz;
    k.bar([x, y - 0.5, z], [tx, ty, tz], 0.17, wood).bar([tx - 0.9, ty - 1, tz], [tx + 0.9, ty - 0.8, tz], 0.1, wood);
    k.ball(0.46, bone, tx, ty + 0.2, tz, [1, 0.95, 1], 1).box(0.5, 0.26, 0.4, bone, tx, ty - 0.16, tz + 0.1); for (const s of [-1, 1]) k.ball(0.13, '#231b26', tx + s * 0.17, ty + 0.22, tz + 0.4, 1, 1).cone(0.12, 0.7, bone, tx + s * 0.55, ty + 0.5, tz, 0, 0, -s * 0.8, 5);
    k.box(0.5, 1.1, 0.06, rag[i % 3], tx - 0.6, ty - 1.5, tz, 0, 0, 0.1).box(0.4, 0.8, 0.06, rag[(i + 1) % 3], tx + 0.6, ty - 1.25, tz, 0, 0, -0.12); k.torus(0.75, 0.28, '#45403f', x + 0.7, y + 0.25, z + 0.5, Math.PI / 2, 0);
  }
}

export async function buildScenery(scene) {
  const S = new Scatter(scene), r = rng(11), big = new Map();
  const kit = (x, z) => { const k = `${Math.floor(x / 60)}|${Math.floor(z / 60)}`; return big.get(k) || big.set(k, new Kit()).get(k); };
  const bush = (x, y, z, s, tint) => S.put(Math.max(Math.abs(x), Math.abs(z)) > 123 ? 'far' : 'leaf' + ((r() * 2) | 0), trs(x, y, z, r(-0.2, 0.2), r(6.28), r(-0.2, 0.2), [s * r(0.9, 1.2), s * r(0.75, 1), s * r(0.9, 1.2)]), tint || ['#ffffff', '#e9f5d0', '#fff3cf', '#d5e8c8'][(r() * 4) | 0]);

  walls(kit, bush, r); brush(S, r); border(kit, bush, S, r); skyline(scene, bush, r); wrecks(kit, bush, r); scatter(S, bush, r); nest(kit, r);
  for (const k of big.values()) if (k.parts.length) scene.add(k.mesh(toon({ moss: 0.3, rust: 0.12 })));

  const leaf = toon({ wind: 0.035, flat: true, double: true });
  S.build({
    leaf0: { geo: leafClump(92, 0.27, 3), mat: leaf }, leaf1: { geo: leafClump(80, 0.3, 8, '#4a7729', '#7aa53c', '#bcd559'), mat: leaf }, far: { geo: leafClump(46, 0.4, 5, '#4f7b2a', '#84a93a', '#c3d65a'), mat: leaf, shadow: false },
    reed: { geo: bladeTuft(12, 2.3, 0.75, '#a08a3a', '#f3dd86', 5, 0.11), mat: toon({ wind: 0.1, flat: true, double: true }) },
    tuft: { geo: bladeTuft(7, 0.6, 0.36, '#7f9c38', '#c9d96a', 9, 0.07), mat: toon({ wind: 0.12, flat: true, double: true }), shadow: false },
    trunk: { geo: new Kit().cyl(0.16, 0.3, 2.6, '#7a5638', 0, 1.3, 0).bar([0, 1.6, 0], [0.7, 2.6, 0.2], 0.09, '#7a5638').geo(), mat: toon() },
    stone: { geo: new Kit().rock(0.5, '#b3a892', 0, 0.12, 0, 3).geo(), mat: toon({ moss: 0.3 }) },
    flower: { geo: flower(), mat: toon({ wind: 0.1, flat: true, double: true }), shadow: false },
    paper: { geo: new Kit().box(0.4, 0.02, 0.3, '#efe7d3', 0, 0.04, 0).box(0.26, 0.02, 0.34, '#dccfb4', 0.35, 0.05, 0.2, 0, 0.5).geo(), mat: toon({ flat: true }), shadow: false },
  });
  return liberty(scene, r);
}

function flower() { const k = new Kit(); for (const [x, z, c] of [[0, 0, '#fff4df'], [0.3, 0.15, '#ffd35a'], [-0.2, 0.25, '#f39a8b']]) { k.cyl(0.015, 0.015, 0.4, '#5f8029', x, 0.2, z, 0, 0, 0, 4); k.ball(0.09, c, x, 0.42, z, [1, 0.6, 1], 1); } return k.geo(); }

// Jungle walls: broken facades, rubble and boulders, all under 3 m so they never hide a fight.
function walls(kit, bush, r) {
  for (const w of WALLS) for (let i = 0; i < w.pts.length - 1; i++) {
    const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az), river = w.r < 2;
    for (let s = 0; s <= L; s += 2.1) {
      const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L, y = groundY(x, z), k = kit(x, z);
      if (river) { // collapsed embankment: concrete slabs standing in a row
        const h = r(1.5, 2.5); k.at(x, y, z, a + r(-0.06, 0.06), 1, 0, r(-0.07, 0.07));
        k.box(2.3, h, 2.15, stone[(r() * 4) | 0], 0, h / 2, 0).box(2.6, 0.3, 2.2, '#d3c8b2', 0, h + 0.1, 0);
        if (r() < 0.4) k.box(0.2, 0.55, 1.2, '#4a453f', r() < 0.5 ? 1.17 : -1.17, h * 0.55, 0);
        for (let j = 0; j < 2; j++) k.rock(r(0.5, 0.9), stone[(r() * 4) | 0], r() < 0.5 ? 1.5 : -1.5, 0.2, r(-1, 1), r(50));
        if (r() < 0.35) bush(x + r(-0.6, 0.6), y + h + 0.15, z + r(-0.6, 0.6), r(0.6, 1));
      } else {
        const h = r(2, 3.5), c = r() < 0.5 ? brick[(r() * 3) | 0] : stone[(r() * 4) | 0]; k.at(x, y, z, a + r(-0.12, 0.12));
        if (r() < 0.8) {
          k.box(0.75, h, 2.1, c, r(-0.6, 0.6), h / 2, 0); const wx = r() < 0.5 ? 0.42 : -0.42;
          if (h > 1.9) k.box(0.5, 0.95, 0.8, '#3f4a4d', wx, h * 0.52, 0).box(0.62, 0.14, 1.1, '#d8ccb4', wx, h * 0.52 - 0.55, 0);
          k.box(0.7, r(0.3, 0.9), 0.8, c, r(-0.4, 0.4), h, r(-0.6, 0.6), 0, r(1), 0.2);
        }
        for (let j = 0; j < 3; j++) k.rock(r(0.7, 1.5), r() < 0.25 ? brick[0] : stone[(r() * 4) | 0], r(-w.r * 0.75, w.r * 0.75), r(0, 0.5), r(-1, 1), r(50));
        if (r() < 0.75) bush(x + r(-1.6, 1.6), y + r(0.3, 1.2), z + r(-1.2, 1.8), r(0.7, 1.25)); if (r() < 0.3) bush(x, y + h, z, r(0.6, 0.9));
      }
    }
  }
}

function brush(S, r) { // golden reeds mark every hiding spot from the sketch
  for (const b of BRUSH) {
    const n = Math.round(b.rx * b.rz * 2.5);
    for (let i = 0; i < n; i++) { const a = r(6.283), d = Math.sqrt(r()), u = Math.cos(a) * d * b.rx, v = Math.sin(a) * d * b.rz, x = b.x + u * b.c - v * b.s, z = b.z + u * b.s + v * b.c; S.put('reed', trs(x, groundY(x, z), z, 0, r(6.28), 0, r(0.8, 1.15)), ['#ffffff', '#ffe9b0', '#e4f0b8'][(r() * 3) | 0]); }
  }
}

function border(kit, bush, S, r) {
  for (let side = 0; side < 4; side++) for (let s = -124; s <= 124; s += 3.2) {
    const out = 119.5 + r(0, 2.5), [x, z] = [[s, -out], [out, s], [s, out], [-out, s]][side], south = side === 2, k = kit(x, z);
    if (Math.abs(riverDist(x, z)) < 2.5 || riverDist(x, z) < 0) { if (riverDist(x, z) > -3) { k.at(x, groundY(x, z), z); k.rock(r(1.4, 2.4), stone[(r() * 4) | 0], 0, 0, 0, r(50)); } continue; }
    k.at(x, 0, z, [0, Math.PI / 2, 0, Math.PI / 2][side] + r(-0.1, 0.1));
    const h = south ? r(0.8, 1.6) : r(2, 4.6);
    if (r() < 0.6) k.box(3.1, h, 0.8, r() < 0.4 ? brick[(r() * 3) | 0] : stone[(r() * 4) | 0], 0, h / 2, 0).box(1, 0.9, 0.9, '#465054', r(-0.6, 0.6), h * 0.5, 0);
    k.rock(r(0.9, 2), stone[(r() * 4) | 0], r(-1, 1), 0.2, r(-1, 1), r(50));
    for (let j = 0; j < (south ? 1 : 3); j++) bush(x + r(-2, 2), r(0.5, south ? 1 : 3.4), z + r(-2, 2), r(1.1, south ? 1.6 : 2.3));
    if (!south && r() < 0.3) tree(S, bush, r, x + (side === 1 ? 5 : side === 3 ? -5 : 0), z + (side === 0 ? -5 : 0), r(1.4, 2));
  }
}
function tree(S, bush, r, x, z, s) { const y = groundY(x, z); S.put('trunk', trs(x, y, z, 0, r(6.28), 0, s)); bush(x, y + 3 * s, z, 1.5 * s); bush(x + 0.9 * s, y + 2.6 * s, z + 0.3, 1 * s); bush(x - 0.8 * s, y + 2.7 * s, z - 0.3, 1.05 * s); }

// Dead towers outside the play area, with windows painted by the shader and ivy over the roofs.
function skyline(scene, bush, r) {
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0); const list = [];
  const put = (x, z, w, h, d) => { if (Math.hypot(x + 124, z + 124) < 46 || riverDist(x, z) < 4) return; list.push([x, z, w, h, d]); };
  for (let s = -140; s <= 140; s += 15) {
    put(s + r(-3, 3), -136 - r(0, 6), r(10, 14), r(14, 34), r(9, 13)); put(s + r(-3, 3), -156, r(10, 14), r(26, 52), 12);
    put(-139 - r(0, 5), s, r(9, 13), r(8, 22), r(10, 13)); put(139 + r(0, 5), s, r(9, 13), r(8, 22), r(10, 13));
  }
  const m = toon({ moss: 0.5, facade: 1 }).clone();
  const base = toon({ moss: 0.5, facade: 1 }).onBeforeCompile;
  m.onBeforeCompile = (s) => {
    base(s);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(abs(vWN.y)<.5){ float u=abs(vWN.x)>.5?vWP.z:vWP.x; vec2 w=vec2(u/2.3,vWP.y/3.1), id=floor(w), f=fract(w); float rr=h21(id+floor(vWP.xz*.01));
        float win=step(.2,f.x)*step(f.x,.8)*step(.24,f.y)*step(f.y,.80); float fr=step(.14,f.x)*step(f.x,.86)*step(.17,f.y)*step(f.y,.86);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.62,(fr-win)); vec3 gl=mix(vec3(.13,.2,.25),vec3(.36,.5,.52),step(.62,rr)*step(f.x+f.y,1.05)); diffuseColor.rgb=mix(diffuseColor.rgb,gl,win);
        float iv=fbm(vec2(u*.28,vWP.y*.13+3.)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.20,.32,.09),vec3(.42,.55,.16),step(.5,vn(vec2(u,vWP.y)*1.4))),step(.55,iv)); }`);
  };
  m.customProgramCacheKey = () => 'facade'; m.vertexColors = false;
  const im = new THREE.InstancedMesh(geo, m, list.length), c = new THREE.Color();
  list.forEach(([x, z, w, h, d], i) => {
    im.setMatrixAt(i, trs(x, -1, z, 0, r(-0.06, 0.06), r(-0.03, 0.03), [w, h, d])); im.setColorAt(i, c.set(['#cbb99c', '#b98a72', '#a9aba2', '#c9a58b', '#8f9c9a'][(r() * 5) | 0]));
    for (let j = 0; j < 7; j++) bush(x + r(-w / 2, w / 2), h - 1 + r(-0.5, 0.8), z + r(-d / 2, d / 2 + 0.6), r(1.4, 2.6));
    for (let j = 0; j < 6; j++) bush(x + r(-w / 2, w / 2), r(0, 2), z + d / 2 + r(0, 2), r(1.5, 2.6));
  });
  im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; scene.add(im);
}

// ---------- props ----------
export function car(k, c, o = {}) {
  k.box(1.9, 0.55, 4.2, c, 0, 0.62, 0).box(1.65, 0.6, 2, c, 0, 1.15, -0.2).box(1.5, 0.42, 2.06, '#3d4c54', 0, 1.15, -0.2).box(1.71, 0.4, 1.5, '#3d4c54', 0, 1.15, -0.2).box(1.66, 0.1, 1.9, c, 0, 1.47, -0.2);
  k.box(1.95, 0.2, 0.2, '#d9d2c0', 0, 0.48, 2.1).box(1.95, 0.2, 0.2, '#d9d2c0', 0, 0.48, -2.1).box(0.35, 0.2, 0.1, '#ffe9a6', 0.65, 0.72, 2.12).box(0.35, 0.2, 0.1, '#ffe9a6', -0.65, 0.72, 2.12);
  for (const [x, z] of [[0.9, 1.3], [-0.9, 1.3], [0.9, -1.3], [-0.9, -1.3]]) if (!o.flat || z > 0) k.cyl(0.4, 0.4, 0.3, '#34302f', x, 0.38, z, 0, 0, Math.PI / 2).cyl(0.2, 0.2, 0.32, '#a9a295', x, 0.38, z, 0, 0, Math.PI / 2, 8);
}
function van(k, c) { k.box(2.1, 1.7, 3, c, 0, 1.35, -0.7).box(2.05, 0.9, 1.5, c, 0, 0.95, 1.45).box(1.9, 0.75, 0.8, '#3d4c54', 0, 1.72, 1.0, -0.35).box(2.12, 0.2, 4.6, '#857f74', 0, 0.45, 0.05); for (const [x, z] of [[1, 1.4], [-1, 1.4], [1, -1.4], [-1, -1.4]]) k.cyl(0.44, 0.44, 0.32, '#34302f', x, 0.42, z, 0, 0, Math.PI / 2).cyl(0.2, 0.2, 0.34, '#b9b1a2', x, 0.42, z, 0, 0, Math.PI / 2, 8); }
function bus(k) {
  const c = '#b93a2c'; k.box(2.6, 3.4, 8, c, 0, 2.2, 0).box(2.66, 0.75, 7, '#35424a', 0, 1.9, 0.2).box(2.66, 0.7, 7.2, '#35424a', 0, 3.2, 0).box(2.2, 1.1, 0.1, '#35424a', 0, 1.9, 4.02).box(2.2, 0.8, 0.1, '#35424a', 0, 3.2, 4.02).box(2.7, 0.18, 8.1, '#e6d7b0', 0, 2.55, 0);
  for (let z = -3; z <= 3; z += 1.2) k.box(2.7, 2.1, 0.14, c, 0, 2.5, z);
  for (const [x, z] of [[1.2, 2.6], [-1.2, 2.6], [1.2, -2.6], [-1.2, -2.6]]) k.cyl(0.6, 0.6, 0.35, '#34302f', x, 0.6, z, 0, 0, Math.PI / 2).cyl(0.28, 0.28, 0.38, '#b9b1a2', x, 0.6, z, 0, 0, Math.PI / 2, 8);
}
const tyres = (k, n, x = 0, z = 0) => { for (let i = 0; i < n; i++) k.torus(0.48, 0.22, '#3b3736', x + (i % 2) * 0.08, 0.22 + i * 0.4, z, Math.PI / 2); };
const barrel = (k, c, x, z) => k.cyl(0.42, 0.42, 1.15, c, x, 0.58, z).torus(0.43, 0.04, '#5a544c', x, 0.4, z, Math.PI / 2).torus(0.43, 0.04, '#5a544c', x, 0.8, z, Math.PI / 2).cyl(0.36, 0.36, 0.04, '#6b645a', x, 1.17, z);
const crate = (k, s, x, z, y = 0, a = 0) => { k.box(s, s, s, '#c89a5f', x, y + s / 2, z, 0, a); for (const q of [-1, 1]) k.box(s * 1.04, s * 0.14, s * 1.04, '#a37743', x, y + s / 2 + q * s * 0.43, z, 0, a); };
const lamp = (k) => k.cyl(0.07, 0.12, 4.6, '#4f5f5c', 0, 2.3, 0, 0.05).bar([0, 4.5, 0.2], [0.9, 4.8, 0.2], 0.06, '#4f5f5c').box(0.6, 0.16, 0.3, '#6d7c76', 1, 4.75, 0.2).cyl(0.2, 0.26, 0.35, '#4f5f5c', 0, 0.17, 0);
const sign = (k, c) => k.cyl(0.05, 0.05, 2.6, '#8d887c', 0, 1.3, 0, 0, 0, 0.12).box(0.9, 1.1, 0.06, c, -0.3, 2.5, 0, 0, 0, 0.12).box(0.66, 0.12, 0.08, '#f2ead6', -0.3, 2.6, 0, 0, 0, 0.12).box(0.5, 0.12, 0.08, '#f2ead6', -0.28, 2.35, 0, 0, 0, 0.12);
const fence = (k, n) => { for (let i = 0; i <= n; i++) k.box(0.12, 1.7, 0.12, '#8a6038', i * 1.5 - n * 0.75, 0.85, 0); for (let i = 0; i < n; i++) { const x = i * 1.5 - n * 0.75 + 0.75; k.box(1.5, 0.1, 0.07, '#a87a48', x, 1.55, 0).box(1.5, 0.1, 0.07, '#a87a48', x, 0.3, 0); for (let j = 0; j < 5; j++) k.box(0.22, 1.35, 0.05, ['#b98a55', '#a87a48', '#c79a63'][(i + j) % 3], x - 0.6 + j * 0.3, 0.92 - (j * i) % 3 * 0.06, 0.05); } };
function container(k, c) { k.box(2.5, 2.5, 6, c, 0, 1.28, 0); for (let z = -2.7; z <= 2.7; z += 0.45) k.box(2.6, 2.2, 0.16, c, 0, 1.28, z); k.box(2.6, 0.18, 6.1, '#6d675c', 0, 0.1, 0).box(0.08, 2.1, 0.08, '#e2d9c3', 0.4, 1.25, 3.04).box(0.08, 2.1, 0.08, '#e2d9c3', -0.4, 1.25, 3.04); }
function shop(k) { // corner shop with a striped awning, left over from before the fall
  k.box(6, 3.6, 4, '#c7855b', 0, 1.8, 0).box(6.4, 0.35, 4.4, '#8e5a3d', 0, 3.7, 0).box(4.6, 1.8, 0.3, '#34393b', -0.4, 1.5, 1.95).box(4.8, 0.7, 0.9, '#8b5c38', -0.4, 0.5, 2.3);
  for (let i = 0; i < 8; i++) k.box(0.64, 0.12, 1.7, i % 2 ? '#f0e7d0' : '#3f74a8', -2.65 + i * 0.64, 2.65, 2.75, 0.42);
  for (let i = 0; i < 7; i++) k.ball(0.2, ['#d9523c', '#e9b03a', '#86ab35'][i % 3], -2.3 + i * 0.62, 0.98, 2.35);
  k.box(3.4, 0.9, 0.2, '#efe3c6', 0, 3.75, 2.25).box(1, 2.1, 0.12, '#6f4a30', 2.4, 1.05, 2.02);
}
function skull(k, c) { // gas tank with a face painted on it
  k.cyl(1.7, 1.8, 2.6, c, 0, 1.3, 0, 0, 0, 0, 20).cyl(1.2, 1.7, 0.4, c, 0, 2.8, 0, 0, 0, 0, 20).cyl(0.8, 0.8, 0.16, '#93573f', 0.2, 3.05, 0, 0, 0, 0.08);
  for (const x of [-0.62, 0.62]) k.ball(0.42, '#3b2b2a', x, 1.65, 1.6, [1, 1.1, 0.4]).ball(0.12, '#f3ead7', x + 0.12, 1.8, 1.78);
  k.box(0.95, 0.32, 0.16, '#3b2b2a', 0, 0.85, 1.75); for (let i = 0; i < 4; i++) k.box(0.17, 0.2, 0.1, '#efe3c6', -0.33 + i * 0.22, 0.88, 1.83);
}

function wrecks(kit, bush, r) {
  const mk = [(k) => car(k, '#4fae9a'), (k) => car(k, '#d8a13c'), (k) => car(k, '#c65b45'), (k) => car(k, '#d98fa8'), (k) => van(k, '#e6dfcf'), (k) => van(k, '#7fa3a8'), bus, (k) => container(k, '#b8603c'), (k) => container(k, '#4d7f93'), shop, (k) => skull(k, '#d9cdb6'), (k) => skull(k, '#c9b08f'),
    (k) => { barrel(k, '#6f9a6a', 0, 0); barrel(k, '#c9775c', 1, 0.2); barrel(k, '#d1a043', 0.4, 0.9); }, (k) => { crate(k, 1.3, 0, 0); crate(k, 1, 1.35, 0.2, 0, 0.4); crate(k, 0.9, 0.2, 0, 1.3, 0.3); }, (k) => { tyres(k, 4); tyres(k, 2, 1.15, 0.3); }, lamp, (k) => sign(k, '#b9473a'), (k) => sign(k, '#3f7f6b'), (k) => fence(k, 4)];
  const size = [2.4, 2.4, 2.4, 2.4, 2.6, 2.6, 4.2, 3.4, 3.4, 4, 2.4, 2.4, 1.3, 1.5, 1.4, 0.5, 0.5, 2.4];
  const keep = [...BASES.map((b) => [b.x, b.z, b.type === 'main' ? 21 : b.type === 'mid' ? 7 : 15]), ...DEPOTS.map((p) => [...p, 6]), [DRAGON.x, DRAGON.z, 15], [TITAN.x, TITAN.z, 14], [SWARM.x, SWARM.z, 14], ...CAMPS.map(([, x, z]) => [x, z, 6]), ...WEAPON_SPOTS.map((p) => [...p, 3]), ...WRECKS.map((w) => [w.x, w.z, 5])];
  const placed = [];
  // props never block movement, so big ones hug walls and small ones line the streets
  for (let i = 0; i < 2600 && placed.length < 250; i++) {
    let t = (r() * mk.length) | 0; if (t >= 16 && t < 18 && r() < 0.65) t = 12; const R = size[t], x = r(-113, 113), z = r(-113, 113), wd = wallDist(x, z), solid = SOLIDS.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + R), ed = 118 - Math.max(Math.abs(x), Math.abs(z)), bigOne = R > 1.6;
    if (solid || riverDist(x, z) < R + 1 || brushAt(x, z) >= 0 || keep.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + R) || near(x, z, placed, 7.5)) continue;
    if (bigOne ? !((wd > R * 0.1 && wd < R * 0.8) || ed < R + 1.2) : onRoad(x, z, 4.2) || wd < 0.6) continue;
    placed.push([x, z]); const k = kit(x, z); k.at(x, groundY(x, z), z, bigOne ? r(6.28) : r(-0.5, 0.5), t === 6 || t === 9 ? 1 : r(0.95, 1.12), bigOne && t < 6 ? r(-0.08, 0.08) : 0, bigOne && t < 6 ? r(-0.1, 0.1) : 0); mk[t](k);
    if (bigOne) for (let j = 0; j < 3; j++) bush(x + r(-R, R), r(0, 0.4), z + r(-R, R), r(0.6, 1.1));
    if (t === 6 || t === 9) bush(x + r(-1, 1), 3.9, z + r(-1, 1), 1);
  }
  const SOLID = { bus, car: mk[0], van: mk[4], container: mk[7], tank: mk[10], shop }, tint = ['#4fae9a', '#d8a13c', '#c65b45', '#d98fa8', '#7c9fc0'];
  for (const w of WRECKS) {
    const k = kit(w.x, w.z), small = w.type === 'car' || w.type === 'van'; k.at(w.x, groundY(w.x, w.z), w.z, w.a, 1.08, small ? r(-0.07, 0.07) : 0, small ? r(-0.08, 0.08) : 0);
    if (w.type === 'car') car(k, tint[(r() * 5) | 0]); else if (w.type === 'van') van(k, r() < 0.5 ? '#e6dfcf' : '#8fb0ae'); else if (w.type === 'container') container(k, r() < 0.5 ? '#b8603c' : '#4d7f93'); else SOLID[w.type](k);
    for (let j = 0; j < 4; j++) { const a = r(6.28), R = w.type === 'shop' || w.type === 'bus' ? 3.4 : 2; bush(w.x + Math.cos(a) * R, 0.15, w.z + Math.sin(a) * R, r(0.45, 0.8)); }
    bush(w.x + r(-0.5, 0.5), { bus: 4.2, shop: 4.1, container: 2.8, tank: 3.1, van: 2.4, car: 1.6 }[w.type], w.z + r(-0.5, 0.5), r(0.45, 0.8));
  }
}

function scatter(S, bush, r) {
  for (let i = 0; i < 5200; i++) {
    const x = r(-121, 121), z = r(-121, 121), rd = riverDist(x, z); if (rd < 1.5 || near(x, z, BASES, 8)) continue;
    const road = onRoad(x, z, 4.6), t = r();
    if (t < 0.8) { if (!road || r() < 0.25) S.put('tuft', trs(x, 0, z, 0, r(6.28), 0, r(0.8, 1.6)), ['#ffffff', '#ffeeb5', '#dfeec0'][(r() * 3) | 0]); } else if (t < 0.9) S.put('stone', trs(x, 0, z, r(1), r(6.28), 0, r(0.3, 0.8))); else if (t < 0.96) { if (!road) S.put('flower', trs(x, 0, z, 0, r(6.28), 0, r(0.9, 1.4))); } else S.put('paper', trs(x, 0, z, 0, r(6.28), 0, r(0.8, 1.3)));
  }
  for (let i = 0; i < 1500; i++) { // shrubs soften wall feet and river banks
    const x = r(-117, 117), z = r(-117, 117), w = wallDist(x, z), rd = riverDist(x, z);
    if ((w < 0.7 && w > -0.5) || (rd > 1 && rd < 3 && r() < 0.3 && !onRoad(x, z))) bush(x, groundY(x, z) + 0.15, z, r(0.4, 0.85));
  }
  for (let i = 0, n = 0; i < 4000 && n < 70; i++) { const x = r(-116, 116), z = r(-116, 116), w = wallDist(x, z); if (w > 0.4 || w < -1.4 || riverDist(x, z) < 4) continue; n++; tree(S, bush, r, x, z, r(0.75, 1.1)); }
}

// ---------- Liberty ----------
async function liberty(scene, r) {
  const buf = await statueData(), head = new Uint32Array(buf, 0, 4); let o = 16; const parts = [];
  for (let i = 0; i < 2; i++) {
    const n = head[i * 2], m = head[i * 2 + 1], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o, n), 3)); o += n * 4; g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf, o, n), 3)); o += n * 4; g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o, m), 1)); o += m * 4; parts.push(g);
  }
  const copper = toon({ color: '#7fc4ad', vc: false, rust: 0.16, rustScale: 0.22 }), trim = toon({ rust: 0.25, rustScale: 0.3 });
  // head: lies on her side at the source of the river, water runs from her nose
  const H = new THREE.Group(), face = new THREE.Mesh(parts[0], copper); face.castShadow = face.receiveShadow = true; H.add(face);
  const k = new Kit(), tilt = -0.28, cy = 0.62, cz = -0.02; // crown
  k.base = trs(0, cy, cz, tilt);
  k.add(new THREE.CylinderGeometry(0.96, 0.9, 0.1, 40, 1, true), '#6fb39d').add(new THREE.CylinderGeometry(0.955, 0.955, 0.02, 40), '#2c4a48', 0, 0.02);
  k.torus(0.93, 0.05, '#8fd0ba', 0, 0, 0, Math.PI / 2, 0, 0, Math.PI * 2, 44).torus(1.0, 0.055, '#8fd0ba', 0, 0.3, 0, Math.PI / 2, 0, 0, Math.PI * 2, 44);
  k.cyl(0.9, 0.86, 0.28, '#24403f', 0, 0.15, 0, 0, 0, 0, 36);
  for (let i = 0; i < 25; i++) { const a = i / 25 * Math.PI * 2; k.box(0.055, 0.3, 0.07, '#7dc2ac', Math.sin(a) * 0.95, 0.15, Math.cos(a) * 0.95, 0.12 * Math.cos(a), a); }
  for (let i = 0; i < 7; i++) { // seven rays
    const a = (i - 3) * 0.42, g = new THREE.ConeGeometry(0.125, 1.15, 4); g.scale(1, 1, 0.55); g.translate(0, 0.6, 0); g.rotateX(Math.PI / 2 - 0.42); g.rotateY(a);
    k.add(g, '#79bda7', Math.sin(a) * 0.98, 0.3, Math.cos(a) * 0.98);
  }
  const crown = k.mesh(trim); H.add(crown);
  const gaze = new THREE.Vector3(0.42, 0.5, 0.76).normalize(), up = new THREE.Vector3(-0.9, 0.22, -0.1), side = new THREE.Vector3().crossVectors(up, gaze).normalize(); up.crossVectors(gaze, side); // face tipped towards the camera, crown to the left
  H.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, gaze)); H.scale.setScalar(13.5); H.position.set(-104.5, 4, -103.5); scene.add(H); H.updateMatrixWorld(true);
  const nose = new THREE.Vector3(0.05, -0.36, 0.9).applyMatrix4(H.matrixWorld);
  // waterfall
  const fallMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uTime: shared.time }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; ${NOISE} void main(){ float n=fbm(vec2(vUv.x*7.,vUv.y*2.2+uTime*2.4)); vec3 c=mix(vec3(.50,.83,.82),vec3(.95,1.,.97),step(.5,n)); float e=abs(vUv.x-.5)*2.; if(e>.82+(n-.5)*.5) discard; gl_FragColor=vec4(c,.9);
      #include <colorspace_fragment>
    }` });
  const drop = nose.y - WATER_Y, pts = new THREE.QuadraticBezierCurve3(nose, new THREE.Vector3(nose.x + 1.2, nose.y - 0.3, nose.z + 1.2), new THREE.Vector3(nose.x + 2, WATER_Y, nose.z + 2)), fg = new THREE.PlaneGeometry(1, 1, 1, 14), fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const t = 0.5 - fp.getY(i), p = pts.getPoint(t), w = fp.getX(i) * (0.9 + t * 2.2); fp.setXYZ(i, p.x + w * 0.78, p.y, p.z - w * 0.62); }
  fg.computeVertexNormals(); const fall = new THREE.Mesh(fg, fallMat); fall.frustumCulled = false; scene.add(fall);
  // torch hand: bursts out of the mud at the far end of the river
  const T = new THREE.Group(), hand = new THREE.Mesh(parts[1], copper); hand.castShadow = hand.receiveShadow = true; T.add(hand);
  const t = new Kit(); t.cyl(0.13, 0.1, 1.5, '#79bda7', 0, -0.1, 0.06).cyl(0.36, 0.14, 0.4, '#86c9b3', 0, 0.8, 0.06, 0, 0, 0, 16).cyl(0.5, 0.5, 0.08, '#6fb39d', 0, 1.02, 0.06, 0, 0, 0, 20);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; t.cyl(0.025, 0.025, 0.2, '#6fb39d', Math.cos(a) * 0.46, 1.14, Math.sin(a) * 0.46 + 0.06, 0, 0, 0, 5); } t.torus(0.46, 0.03, '#8fd0ba', 0, 1.25, 0.06, Math.PI / 2);
  T.add(t.mesh(trim));
  const flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 2), toon({ color: '#ffc64a', vc: false, glow: '#ff9a1f', glowK: 0.9, flat: true })), fpz = flame.geometry.attributes.position;
  for (let i = 0; i < fpz.count; i++) { const y = fpz.getY(i); fpz.setY(i, y > 0 ? y * 2.1 : y * 0.8); if (y > 0) { const s = 1 - y * 1.5; fpz.setX(i, fpz.getX(i) * Math.max(0.1, s) + Math.sin(y * 9) * 0.05); fpz.setZ(i, fpz.getZ(i) * Math.max(0.1, s)); } } flame.geometry.computeVertexNormals();
  flame.position.set(0, 1.35, 0.06); T.add(flame);
  T.scale.setScalar(6.2); T.position.set(102, 11, 102); T.rotation.set(0.16, 2.9, -0.16); scene.add(T);
  const m = new Kit(); for (let i = 0; i < 46; i++) { const a = i * 2.4, d = Math.sqrt(i / 46) * 11.5; m.rock(r(1.6, 3.4), stone[i % 4], 102 + Math.cos(a) * d, groundY(102 + Math.cos(a) * d, 102 + Math.sin(a) * d) + (1 - d / 13) * 2.4, 102 + Math.sin(a) * d, i); } scene.add(m.mesh(toon({ moss: 0.4 })));
  const m2 = new Kit(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = -102 + Math.cos(a) * 11.6, z = -102 + Math.sin(a) * 11.6; m2.rock(r(1, 2.2), stone[i % 4], x, groundY(x, z) + 0.2, z, i); } scene.add(m2.mesh(toon({ moss: 0.4 })));
  return { flame, nose, splash: new THREE.Vector3(nose.x + 2, WATER_Y, nose.z + 2) };
}
