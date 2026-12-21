// The ruined city around the lanes: Liberty, walls, hiding spots, wrecks and the overgrown skyline.
import * as THREE from 'three';
import { WALLS, WRECKS, SOLIDS, BRUSH, BASES, DEPOTS, DRAGON, TITAN, SWARM, CAMPS, WEAPON_SPOTS, riverDist, wallDist, brushAt } from '/shared/map.js';
import { Kit, toon, Scatter, leafMass, bladeTuft, rng, trs, shared, NOISE } from './kit.js';
import { groundY, ROADS, WATER_Y } from './ground.js';
import { statueData } from '../assets.js';

const stone = ['#a9ada0', '#959c92', '#c0bba8', '#868f89'], brick = ['#a8583f', '#8f4c3a', '#bd7a52'], rusty = ['#a85a32', '#8f4a2c', '#bf7440'], lime = '#7db03f';
const near = (x, z, list, r) => list.some((p) => Math.hypot((p.x ?? p[0]) - x, (p.z ?? p[1]) - z) < r);
const onRoad = (x, z, w = 5.5) => ROADS.some((R) => R.some((a, i) => { const b = R[i + 1]; if (!b) return false; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w; }));

// Coral-red growths that push up through the streets wherever the swarm has been.
const G0 = '#8a2c49', G1 = '#d9525c', G2 = '#ff8b76';
export function growth(k, r, s, n = 6, tall = 1) {
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + r(0.6), d = r(0.2, 0.9) * s, h = r(1.1, 2.3) * s * tall * (i % 3 === 0 ? 1.3 : 0.8), l = r(0.3, 1.1) * s, x = Math.cos(a) * d, z = Math.sin(a) * d, b = a + r(-1.2, 1.2), X = x + Math.cos(b) * l, Z = z + Math.sin(b) * l, R = r(0.2, 0.32) * s, e = [X + Math.cos(b + 1.6) * l * 0.7, h * r(0.72, 1.05), Z + Math.sin(b + 1.6) * l * 0.7];
    k.tube([[x, -0.3, z], [x + (X - x) * 0.2, h * 0.4, z + (Z - z) * 0.2], [X, h * 0.85, Z], e], R, R * 0.6, i % 2 ? G0 : '#a63a52', i % 3 ? G2 : G1, 13, 7, 0.1).ball(R * 0.72, i % 3 ? G2 : G1, ...e, 1, 1);
  }
  for (let i = 0; i < n + 2; i++) { const a = r(6.283), d = r(0.7, 1.7) * s; k.ball(r(0.14, 0.34) * s, i % 2 ? G1 : '#a63a52', Math.cos(a) * d, 0.02, Math.sin(a) * d, [1.3, 0.55, 1.3], 1); }
}
function nest(kit, flesh, r) {
  const bone = '#efe3c4', rag = ['#c8503a', '#5fae9b', '#e0a83a'];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 6.283 + 0.3, x = SWARM.x + Math.cos(a) * 13, z = SWARM.z + Math.sin(a) * 13, y = groundY(x, z), low = Math.sin(a) > 0.3;
    if (i % 2) { const f = flesh(x, z); f.at(x, y, z, a); growth(f, r, low ? 1.25 : 1.9, 6, low ? 0.8 : 1.15); continue; }
    const k = kit(x, z), h = r(3.4, 4.4), tx = x + r(-0.5, 0.5), ty = y + h, tz = z + r(-0.5, 0.5); k.at(0, 0, 0);
    k.bar([x, y - 0.5, z], [tx, ty, tz], 0.16, '#6b4a32').bar([tx - 0.9, ty - 1, tz], [tx + 0.9, ty - 0.8, tz], 0.1, '#6b4a32').ball(0.46, bone, tx, ty + 0.2, tz, [1, 0.95, 1], 1).box(0.5, 0.26, 0.4, bone, tx, ty - 0.16, tz + 0.1); for (const q of [-1, 1]) k.ball(0.13, '#231b26', tx + q * 0.17, ty + 0.22, tz + 0.4, 1, 1).cone(0.12, 0.7, bone, tx + q * 0.55, ty + 0.5, tz, 0, 0, -q * 0.8, 5);
    k.box(0.5, 1.1, 0.06, rag[i % 3], tx - 0.6, ty - 1.5, tz, 0, 0, 0.1).box(0.4, 0.8, 0.06, rag[(i + 1) % 3], tx + 0.6, ty - 1.25, tz, 0, 0, -0.12);
  }
}

export async function buildScenery(scene) {
  const S = new Scatter(scene), r = rng(11), big = new Map();
  const region = (m) => (x, z) => { const k = `${Math.floor(x / 60)}|${Math.floor(z / 60)}`; return m.get(k) || m.set(k, new Kit()).get(k); }, kit = region(big), red = new Map(), flesh = region(red);
  const bush = (x, y, z, s, tint) => S.put(Math.max(Math.abs(x), Math.abs(z)) > 123 ? 'far' : 'leaf' + ((r() * 2) | 0), trs(x, y, z, r(-0.2, 0.2), r(6.28), r(-0.2, 0.2), [s * r(0.9, 1.2), s * r(0.75, 1), s * r(0.9, 1.2)]), tint || ['#ffffff', '#d6efe6', '#fff0c8', '#c3e2da', '#eef3c4'][(r() * 5) | 0]);

  walls(kit, bush, r); brush(S, r); border(kit, bush, S, r); skyline(scene, bush, r); wrecks(kit, bush, S, r); scatter(S, bush, r); yards(S, bush, r); nest(kit, flesh, r); growths(flesh, r); maw(scene, S, r);
  for (const k of big.values()) if (k.parts.length) scene.add(k.mesh(toon({ moss: 0.3, rust: 0.12 })));

  for (const k of red.values()) if (k.parts.length) scene.add(k.mesh(toon({ gore: 1 })));

  const leaf = toon({ wind: 0.03, flat: true, double: true, leafy: 1 });
  S.build({
    leaf0: { geo: leafMass(7, 3), mat: leaf }, leaf1: { geo: leafMass(8, 8, '#2f7450', '#6aa544', 0.85), mat: leaf }, far: { geo: leafMass(6, 5, '#2b6a52', '#569a4a', 1, 14), mat: leaf, shadow: false },
    crown: { geo: leafMass(10, 6, '#24624f', '#58a04b', 0.62, 60), mat: leaf }, vine: { geo: vine(), mat: toon({ wind: 0.05, flat: true, double: true }), shadow: false }, bloom: { geo: bloom(), mat: toon({ wind: 0.03, flat: true, double: true }), shadow: false }, fern: { geo: fern(), mat: toon({ wind: 0.06, flat: true, double: true }) },
    reed: { geo: bladeTuft(12, 2.3, 0.75, '#c4a040', '#ffe996', 5, 0.125), mat: toon({ wind: 0.1, flat: true, double: true }) },
    tuft: { geo: bladeTuft(11, 0.72, 0.42, '#6d9f45', '#c2dc68', 9, 0.085), mat: toon({ wind: 0.12, flat: true, double: true, soft: 1 }), shadow: false },
    long: { geo: bladeTuft(13, 1.15, 0.55, '#5c9446', '#b4d463', 21, 0.1), mat: toon({ wind: 0.12, flat: true, double: true, soft: 1 }), shadow: false },
    trunk: { geo: trunk(), mat: toon({ moss: 0.15 }) },
    stone: { geo: new Kit().rock(0.5, '#a9ada0', 0, 0.12, 0, 3).geo(), mat: toon({ moss: 0.4 }) },
    flower: { geo: flower(), mat: toon({ wind: 0.1, flat: true, double: true, soft: 1 }), shadow: false },
    paper: { geo: new Kit().box(0.4, 0.02, 0.3, '#efe7d3', 0, 0.04, 0).box(0.26, 0.02, 0.34, '#dccfb4', 0.35, 0.05, 0.2, 0, 0.5).geo(), mat: toon({ flat: true }), shadow: false },
  });
  return liberty(scene, r);
}

// Pale, slender trunk with spreading roots and bare lower branches.
function trunk() {
  const k = new Kit(), a = '#7d8068', b = '#cfcdae'; k.tube([[0, -0.2, 0], [0.14, 1.2, 0.05], [-0.1, 2.5, 0], [0.12, 3.8, 0.08]], 0.34, 0.17, a, b, 12, 8, 0.05);
  for (let i = 0; i < 6; i++) { const q = i * 1.05 + 0.3, c = Math.cos(q), s = Math.sin(q); k.tube([[c * 0.1, 0.9, s * 0.1], [c * 0.42, 0.28, s * 0.42], [c * 0.95, -0.06, s * 0.95]], 0.14, 0.05, a, a, 6, 5); }
  k.tube([[0, 2.2, 0], [0.7, 2.9, 0.2], [1.25, 3.5, 0.3]], 0.13, 0.08, b, b, 6, 5).tube([[0, 2.6, 0], [-0.7, 3.1, -0.2], [-1.15, 3.6, -0.4]], 0.12, 0.07, b, b, 6, 5); return k.geo();
}
function vine() { const k = new Kit(); k.tube([[0, 0, 0], [0.1, -0.8, 0.04], [-0.05, -1.7, 0]], 0.035, 0.025, '#3f7d4c', '#7fb84a', 7, 4); for (let i = 0; i < 6; i++) k.ball(0.1, i % 2 ? '#4f9a4a' : '#8fc04a', (i % 2 ? 0.09 : -0.07), -0.3 - i * 0.26, 0.02, [1, 0.6, 1], 1); return k.geo(); }
function bloom() { const k = new Kit(); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.ball(0.15, i % 2 ? '#ff7f92' : '#f2576f', Math.cos(a) * 0.17, 0.04, Math.sin(a) * 0.17, [1, 0.5, 1], 1); } return k.ball(0.09, '#ffe08a', 0, 0.1, 0, 1, 1).geo(); }
function fern() { // big arching leaves in teal and lime
  const k = new Kit(); for (let i = 0; i < 7; i++) { const a = i * 0.898, c = Math.cos(a), s = Math.sin(a), g = new THREE.BufferGeometry(), P = [], n = 5, w = [0.05, 0.2, 0.24, 0.17, 0.01], q = (j, e) => { const t = j / (n - 1), d = t * 1.15, y = Math.sin(t * 2.2) * 0.72 + 0.05; return [c * d - s * w[j] * e, y - Math.abs(e) * 0.05, s * d + c * w[j] * e]; };
    for (let j = 0; j < n - 1; j++) P.push(...q(j, -1), ...q(j, 1), ...q(j + 1, 1), ...q(j, -1), ...q(j + 1, 1), ...q(j + 1, -1)); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, j) => [0, 0.92, 0.38][j % 3]), 3)); k.add(g, ['#2f8067', '#4f9f55', '#8cc04c'][i % 3], 0, 0, 0, 0, 0, 0, 1, 0.3); } return k.geo();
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
        k.box(2.3, h, 2.15, stone[(r() * 4) | 0], 0, h / 2, 0).box(2.6, 0.3, 2.2, '#c5c6b4', 0, h + 0.1, 0);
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
        if (r() < 0.3) { const q = r() < 0.5 ? 1 : -1, pc = rusty[(r() * 3) | 0], py = r(0.7, 1.4); k.cyl(0.34, 0.34, 2.2, pc, q * 1.25, py, 0, Math.PI / 2, 0, 0, 10).cyl(0.44, 0.44, 0.2, '#7a4128', q * 1.25, py, 0.8, Math.PI / 2, 0, 0, 10); }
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
    if (side === 0 && Math.abs(x - 5) < 9.5) { if (r() < 0.6) S.put('fern', trs(x, 0, z + 2, 0, r(6.28), 0, r(1.2, 1.9))); continue; }
    k.at(x, 0, z, [0, Math.PI / 2, 0, Math.PI / 2][side] + r(-0.1, 0.1));
    const h = south ? r(0.8, 1.6) : r(2, 4.6);
    if (r() < 0.6) k.box(3.1, h, 0.8, r() < 0.4 ? brick[(r() * 3) | 0] : stone[(r() * 4) | 0], 0, h / 2, 0).box(1, 0.9, 0.9, '#465054', r(-0.6, 0.6), h * 0.5, 0);
    k.rock(r(0.9, 2), stone[(r() * 4) | 0], r(-1, 1), 0.2, r(-1, 1), r(50));
    for (let j = 0; j < (south ? 1 : 3); j++) bush(x + r(-2, 2), r(0.5, south ? 1 : 3.4), z + r(-2, 2), r(1.1, south ? 1.6 : 2.3));
    if (!south && r() < 0.3) tree(S, bush, r, x + (side === 1 ? 5 : side === 3 ? -5 : 0), z + (side === 0 ? -5 : 0), r(1.4, 2));
  }
}
function tree(S, bush, r, x, z, s) { // flat, layered crowns on a pale trunk, with vines and the odd blossom
  const y = groundY(x, z), a = r(6.28), c = Math.cos(a), d = Math.sin(a), tint = ['#ffffff', '#cdeae2', '#fff0c8'][(r() * 3) | 0]; S.put('trunk', trs(x, y, z, 0, -a, 0, s));
  const top = (ox, oy, oz, k) => { const X = x + (ox * c - oz * d) * s, Z = z + (ox * d + oz * c) * s, Y = y + oy * s; S.put('crown', trs(X, Y, Z, r(-0.08, 0.08), r(6.28), r(-0.08, 0.08), [k * s, k * s * 1.05, k * s]), tint); for (let i = 0; i < 2; i++) { const q = r(6.28); S.put('vine', trs(X + Math.cos(q) * k * s * 0.8, Y - 0.1 * s, Z + Math.sin(q) * k * s * 0.8, 0, r(6), 0, r(0.7, 1.1) * s)); } if (r() < 0.35) { const q = r(6.28); S.put('bloom', trs(X + Math.cos(q) * k * s * 0.5, Y + 0.52 * k * s, Z + Math.sin(q) * k * s * 0.5, r(-0.4, 0.4), 0, r(-0.4, 0.4), 1.3 * s)); } };
  top(0.1, 4.3, 0.1, 1.55); top(1.3, 3.65, 0.35, 1.0); top(-1.2, 3.75, -0.45, 0.95);
}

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
    im.setMatrixAt(i, trs(x, -1, z, 0, r(-0.06, 0.06), r(-0.03, 0.03), [w, h, d])); im.setColorAt(i, c.set(['#a3aa9c', '#8c9a96', '#b9b09a', '#7f8f8e', '#a98f7c'][(r() * 5) | 0]));
    for (let j = 0; j < 7; j++) bush(x + r(-w / 2, w / 2), h - 1 + r(-0.5, 0.8), z + r(-d / 2, d / 2 + 0.6), r(1.4, 2.6));
    for (let j = 0; j < 6; j++) bush(x + r(-w / 2, w / 2), r(0, 2), z + d / 2 + r(0, 2), r(1.5, 2.6));
  });
  im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; scene.add(im);
  const k = new Kit(); for (const [x, y, z, L, R, a] of [[-46, 9, -129, 30, 2.1, 0.1], [-40, 4.2, -127, 24, 1.3, -0.06], [66, 8, -128.5, 34, 1.9, -0.08], [78, 3.6, -126.5, 22, 1.2, 0.05]]) { k.cyl(R, R, L, rusty[(L / 2) % 3 | 0], x, y, z, 0, 0, Math.PI / 2 + a, 14); for (let i = -2; i <= 2; i++) k.cyl(R * 1.14, R * 1.14, 0.7, '#7a4128', x + i * L * 0.2, y - Math.sin(-a) * i * L * 0.2, z, 0, 0, Math.PI / 2 + a, 14); }
  scene.add(k.mesh(toon({ moss: 0.5, rust: 0.6 })));
}

// ---------- props ----------
export function car(k, c, o = {}) {
  k.box(1.9, 0.55, 4.2, c, 0, 0.62, 0).box(1.65, 0.6, 2, c, 0, 1.15, -0.2).box(1.5, 0.42, 2.06, '#3d4c54', 0, 1.15, -0.2).box(1.71, 0.4, 1.5, '#3d4c54', 0, 1.15, -0.2).box(1.66, 0.1, 1.9, c, 0, 1.47, -0.2);
  k.box(1.95, 0.2, 0.2, '#d9d2c0', 0, 0.48, 2.1).box(1.95, 0.2, 0.2, '#d9d2c0', 0, 0.48, -2.1).box(0.35, 0.2, 0.1, '#ffe9a6', 0.65, 0.72, 2.12).box(0.35, 0.2, 0.1, '#ffe9a6', -0.65, 0.72, 2.12);
  for (const [x, z] of [[0.9, 1.3], [-0.9, 1.3], [0.9, -1.3], [-0.9, -1.3]]) if (!o.flat || z > 0) k.cyl(0.4, 0.4, 0.3, '#34302f', x, 0.38, z, 0, 0, Math.PI / 2).cyl(0.2, 0.2, 0.32, '#a9a295', x, 0.38, z, 0, 0, Math.PI / 2, 8);
}
const lawnTop = (k, w, d, y, z = 0) => { k.box(w, 0.12, d, lime, 0, y, z); for (let i = 0; i < 5; i++) k.ball(0.22, i % 2 ? '#5d9a42' : '#96c24c', Math.sin(i * 2.6) * w * 0.4, y + 0.05, z + Math.cos(i * 1.9) * d * 0.42, [1.3, 0.55, 1.3], 1); };
function trafficLight(k) { k.cyl(0.11, 0.17, 5, '#6d4a34', 0, 2.5, 0, 0, 0, 0.07).box(0.7, 0.4, 0.7, '#5a4032', 0, 0.2, 0).bar([-0.17, 4.7, 0], [2.5, 4.95, 0], 0.1, '#6d4a34').box(1.5, 0.5, 0.46, '#a86a34', 1.7, 4.55, 0, 0, 0, 0.09).box(1.4, 0.12, 0.5, lime, 1.7, 4.86, 0, 0, 0, 0.09); ['#e0533f', '#e9b03a', '#57a05a'].forEach((c, i) => k.cyl(0.15, 0.15, 0.08, c, 1.24 + i * 0.46, 4.51 + i * 0.04, 0.26, Math.PI / 2, 0, 0, 10)); }
function bigPipe(k) { k.cyl(1.05, 1.05, 5, rusty[0], 0, 1, 0, Math.PI / 2, 0, 0, 14).cyl(0.84, 0.84, 5.06, '#3b2a26', 0, 1, 0, Math.PI / 2, 0, 0, 14); for (const z of [-2.3, 0.2, 2.3]) k.cyl(1.2, 1.2, 0.3, '#7a4128', 0, 1, z, Math.PI / 2, 0, 0, 14); lawnTop(k, 1, 4.2, 2.06); }
function chimney(k) { k.cyl(0.3, 0.3, 1.6, '#8fa39a', 0, 0.8, 0, 0, 0, 0, 10).torus(0.32, 0.06, '#6d8078', 0, 1, 0, Math.PI / 2).cyl(0.5, 0.3, 0.22, '#7a9088', 0, 1.7, 0, 0, 0, 0, 10).cone(0.68, 0.8, '#5f8f80', 0, 2.5, 0, 0, 0, 0, 10); for (let i = 0; i < 4; i++) k.box(0.07, 0.3, 0.07, '#3f4a48', Math.cos(i * 1.57) * 0.38, 1.95, Math.sin(i * 1.57) * 0.38); }
function washing(k) { k.bar([-2, 0, 0], [-2.1, 2.6, 0], 0.08, '#7a5638').bar([2, 0, 0], [2.1, 2.6, 0], 0.08, '#7a5638').tube([[-2.1, 2.5, 0], [0, 2.2, 0], [2.1, 2.5, 0]], 0.03, 0.03, '#efe6d2', '#efe6d2', 6, 4); ['#5aa7d0', '#efe0c2', '#c98fc4', '#e8a03c'].forEach((c, i) => { const x = -1.45 + i * 0.96, h = [0.9, 1.2, 0.8, 1][i]; k.box(0.55, h, 0.06, c, x, 2.25 - h / 2, 0, 0.1); if (i % 2 === 0) k.box(0.98, 0.26, 0.05, c, x, 2.08, 0, 0.1); else k.box(0.24, 0.24, 0.08, '#c8604a', x + 0.08, 1.75, 0.03, 0.1); }); }
function stall(k) { for (const [x, z, h] of [[-1.5, 1, 2.1], [1.5, 1, 2.1], [-1.5, -1, 2.7], [1.5, -1, 2.7]]) k.bar([x, 0, z], [x, h, z], 0.07, '#5a4032'); for (let i = 0; i < 7; i++) k.box(0.5, 0.09, 2.7, i === 5 ? '#6fb0a4' : i % 2 ? '#f3e6cb' : '#cf4b3c', -1.5 + i * 0.5, 2.45, 0, 0.29).box(0.5, 0.34, 0.06, i % 2 ? '#f3e6cb' : '#cf4b3c', -1.5 + i * 0.5, 1.9, 1.3); k.box(3, 0.14, 1.1, '#b98a55', 0, 0.95, 0.4).box(2.8, 0.7, 0.1, '#8a5f3b', 0, 0.55, 0.85); for (let i = 0; i < 5; i++) k.ball(0.17, ['#e9b03a', '#d9523c', '#7fb544'][i % 3], -1 + i * 0.5, 1.15, 0.4, 1, 1); }
function glassRuin(k) { // a chapel window that outlived its chapel
  for (const x of [-1.35, 1.35]) for (let i = 0; i < 5; i++) k.box(0.62 + (i % 2) * 0.12, 0.62, 0.8, stone[(i + (x > 0 ? 1 : 0)) % 4], x, 0.31 + i * 0.6, 0, 0, (i % 3 - 1) * 0.06); for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; if (i !== 5) k.box(0.72, 0.6, 0.8, stone[i % 4], Math.cos(a) * 1.35, 3 + Math.sin(a) * 1.3, 0, 0, 0, a); }
  const C = ['#ffd65a', '#f2934a', '#6fc6c0', '#4f86c8', '#8f62b8', '#e8604f']; for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const x = -0.78 + i * 0.52, y = 0.35 + j * 0.6; if (j === 5 && (i === 0 || i === 3) || (i * 7 + j * 5) % 11 === 3) continue; k.box(0.47, 0.55, 0.07, C[(i + j * 2 + (j > 3 ? 0 : 3)) % 6], x, y, 0); }
  k.box(2.1, 0.06, 0.12, '#2f2b31', 0, 2.05, 0).box(0.06, 3.4, 0.12, '#2f2b31', 0, 1.85, 0).rock(0.6, stone[1], 1.8, 0.2, 0.8, 4).rock(0.45, stone[2], -1.9, 0.15, 0.7, 9);
}
const caps = (k) => { for (const [x, z, h, R, c] of [[0, 0, 1, 0.55, '#d9525c'], [0.6, 0.3, 0.6, 0.36, '#e8a03c'], [-0.5, 0.35, 0.45, 0.28, '#d9525c']]) { k.cyl(R * 0.24, R * 0.34, h, '#efe3cd', x, h / 2, z, 0, 0, 0, 7).add(new THREE.SphereGeometry(R, 10, 5, 0, 6.283, 0, 1.571), c, x, h - 0.05, z, 0, 0, 0, [1, 0.8, 1]); for (let i = 0; i < 4; i++) k.ball(R * 0.16, '#fff3dc', x + Math.cos(i * 1.7) * R * 0.6, h + R * 0.5, z + Math.sin(i * 1.7) * R * 0.6, [1, 0.6, 1], 1); } };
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

function wrecks(kit, bush, S, r) {
  const mk = [(k) => car(k, '#6fa08c'), (k) => car(k, '#c08a48'), (k) => car(k, '#a85a44'), (k) => car(k, '#8f927c'), (k) => van(k, '#e6dfcf'), (k) => van(k, '#7fa3a8'), bus, (k) => container(k, '#b8603c'), (k) => container(k, '#4d7f93'), shop, (k) => skull(k, '#d9cdb6'), (k) => skull(k, '#c9b08f'),
    (k) => { barrel(k, '#6f9a6a', 0, 0); barrel(k, '#c9775c', 1, 0.2); barrel(k, '#d1a043', 0.4, 0.9); }, (k) => { crate(k, 1.3, 0, 0); crate(k, 1, 1.35, 0.2, 0, 0.4); crate(k, 0.9, 0.2, 0, 1.3, 0.3); }, (k) => { tyres(k, 4); tyres(k, 2, 1.15, 0.3); }, lamp, (k) => sign(k, '#b9473a'), (k) => sign(k, '#3f7f6b'), (k) => fence(k, 4), trafficLight, bigPipe, chimney, washing, stall, glassRuin, caps];
  const size = [2.4, 2.4, 2.4, 2.4, 2.6, 2.6, 4.2, 3.4, 3.4, 4, 2.4, 2.4, 1.3, 1.5, 1.4, 0.5, 0.5, 0.5, 1.5, 0.6, 3, 0.7, 1.5, 1.55, 2, 0.8];
  const grassy = (x, y, z, R, n) => { for (let i = 0; i < n; i++) S.put('tuft', trs(x + r(-R, R), y, z + r(-R, R), 0, r(6.28), 0, r(0.7, 1.05))); };
  const keep = [...BASES.map((b) => [b.x, b.z, b.type === 'main' ? 21 : b.type === 'mid' ? 7 : 15]), ...DEPOTS.map((p) => [...p, 6]), [DRAGON.x, DRAGON.z, 15], [TITAN.x, TITAN.z, 14], [SWARM.x, SWARM.z, 14], ...CAMPS.map(([, x, z]) => [x, z, 6]), ...WEAPON_SPOTS.map((p) => [...p, 3]), ...WRECKS.map((w) => [w.x, w.z, 5])];
  const placed = [];
  // props never block movement, so big ones hug walls and small ones line the streets
  for (let i = 0; i < 2600 && placed.length < 270; i++) {
    let t = (r() * mk.length) | 0; if (t >= 16 && t < 18 && r() < 0.65) t = 25; if (t === 24 && r() < 0.6) t = 21; const R = size[t], x = r(-113, 113), z = r(-113, 113), wd = wallDist(x, z), solid = SOLIDS.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + R), ed = 118 - Math.max(Math.abs(x), Math.abs(z)), bigOne = R > 1.6;
    if (solid || riverDist(x, z) < R + 1 || brushAt(x, z) >= 0 || keep.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + R) || near(x, z, placed, 7.5)) continue;
    if (bigOne ? !((wd > R * 0.1 && wd < R * 0.8) || ed < R + 1.2) : onRoad(x, z, 4.2) || wd < 0.6) continue;
    placed.push([x, z]); const k = kit(x, z); k.at(x, groundY(x, z), z, bigOne ? r(6.28) : r(-0.5, 0.5), t === 6 || t === 9 ? 1 : r(0.95, 1.12), bigOne && t < 6 ? r(-0.08, 0.08) : 0, bigOne && t < 6 ? r(-0.1, 0.1) : 0); mk[t](k);
    if (bigOne) for (let j = 0; j < 3; j++) bush(x + r(-R, R), r(0, 0.4), z + r(-R, R), r(0.6, 1.1));
    if (t === 6 || t === 9) bush(x + r(-1, 1), 3.9, z + r(-1, 1), 1); if (t < 6) grassy(x, t < 4 ? 1.52 : 2.2, z, 0.6, 5); if (r() < 0.4) S.put('fern', trs(x + r(-1.5, 1.5), 0, z + r(-1.5, 1.5), 0, r(6.28), 0, r(0.8, 1.3)));
  }
  const SOLID = { bus, car: mk[0], van: mk[4], container: mk[7], tank: mk[10], shop }, tint = ['#7f9f86', '#b9824a', '#a85f45', '#8f8f78', '#6f95a0'];
  for (const w of WRECKS) {
    const k = kit(w.x, w.z), small = w.type === 'car' || w.type === 'van'; k.at(w.x, groundY(w.x, w.z), w.z, w.a, 1.08, small ? r(-0.07, 0.07) : 0, small ? r(-0.08, 0.08) : 0);
    if (w.type === 'car') car(k, tint[(r() * 5) | 0]); else if (w.type === 'van') van(k, r() < 0.5 ? '#e6dfcf' : '#8fb0ae'); else if (w.type === 'container') container(k, r() < 0.5 ? '#b8603c' : '#4d7f93'); else SOLID[w.type](k);
    for (let j = 0; j < 4; j++) { const a = r(6.28), R = w.type === 'shop' || w.type === 'bus' ? 3.4 : 2; bush(w.x + Math.cos(a) * R, 0.15, w.z + Math.sin(a) * R, r(0.45, 0.8)); }
    const ty = { bus: 4.2, shop: 4.15, container: 2.78, tank: 3.3, van: 2.36, car: 1.62 }[w.type]; bush(w.x + r(-0.5, 0.5), ty, w.z + r(-0.5, 0.5), r(0.4, 0.65)); grassy(w.x, ty, w.z, small ? 0.6 : 1, small ? 6 : 12);
  }
}

function scatter(S, bush, r) {
  for (let i = 0; i < 7600; i++) {
    const x = r(-121, 121), z = r(-121, 121), rd = riverDist(x, z); if (rd < 1.5 || BASES.some((b) => Math.hypot(b.x - x, b.z - z) < (b.type === 'main' ? 8 : b.type === 'mid' ? 2.6 : 4.4))) continue;
    const road = onRoad(x, z, 4.6), t = r(), tint = ['#ffffff', '#fff0b8', '#d3f0da'][(r() * 3) | 0];
    if (t < 0.62) { if (!road || r() < 0.2) S.put('tuft', trs(x, 0, z, 0, r(6.28), 0, r(0.8, 1.5)), tint); } else if (t < 0.77) { if (!road) S.put('long', trs(x, 0, z, 0, r(6.28), 0, r(0.7, 1.15)), tint); } else if (t < 0.85) S.put('stone', trs(x, 0, z, r(1), r(6.28), 0, r(0.3, 0.8))); else if (t < 0.94) { if (!road) S.put('flower', trs(x, 0, z, 0, r(6.28), 0, r(0.9, 1.4))); } else if (t < 0.965) { if (!road) S.put('fern', trs(x, 0, z, 0, r(6.28), 0, r(0.6, 1))); } else S.put('paper', trs(x, 0, z, 0, r(6.28), 0, r(0.8, 1.3)));
  }
  for (let i = 0; i < 1500; i++) { // shrubs soften wall feet and river banks
    const x = r(-117, 117), z = r(-117, 117), w = wallDist(x, z), rd = riverDist(x, z);
    if ((w < 0.7 && w > -0.5) || (rd > 1 && rd < 3 && r() < 0.3 && !onRoad(x, z))) { if (r() < 0.3) S.put('fern', trs(x, groundY(x, z), z, 0, r(6.28), 0, r(0.9, 1.5))); else bush(x, groundY(x, z) + 0.15, z, r(0.4, 0.85)); if (r() < 0.12) S.put('bloom', trs(x, 0.75, z, r(-0.4, 0.4), 0, r(-0.4, 0.4), 1.4)); }
  }
  for (let i = 0, n = 0; i < 4000 && n < 64; i++) { const x = r(-116, 116), z = r(-116, 116), w = wallDist(x, z); if (w > 0.4 || w < -1.4 || riverDist(x, z) < 4) continue; n++; tree(S, bush, r, x, z, r(0.72, 1)); }
}
// Every base stands in its own patch of long grass, thickest against the walls.
function yards(S, bush, r) {
  for (const b of BASES) for (const [x0, z0, R, out, n] of [[b.x, b.z, b.type === 'main' ? 7.6 : b.type === 'mid' ? 2.2 : 3.9, b.type === 'main' ? 7 : 4.5, b.type === 'main' ? 230 : b.type === 'mid' ? 60 : 130], ...b.towers.map(([, x, z]) => [x, z, 1.5, 2.6, 34])]) for (let i = 0; i < n; i++) {
    const a = r(6.283), d = R + out * r() * r(), x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (onRoad(x, z, 3.6) && r() < 0.8) continue; const t = r(), m = trs(x, 0, z, 0, r(6.28), 0, r(0.75, 1.25));
    S.put(t < 0.5 ? 'tuft' : t < 0.84 ? 'long' : t < 0.94 ? 'flower' : 'fern', m, ['#ffffff', '#fff0b8', '#d3f0da'][(r() * 3) | 0]);
  }
}
function growths(flesh, r) { // clinging to wrecks and ruined walls, never in the middle of a path
  let n = 0; for (const w of WRECKS) if (w.i % 3 === 1) { const a = r(6.28), x = w.x + Math.cos(a) * 1.7, z = w.z + Math.sin(a) * 1.7, k = flesh(x, z); k.at(x, groundY(x, z), z, a); growth(k, r, r(0.8, 1.15), 6); }
  const done = []; for (let i = 0; i < 5000 && n < 20; i++) { const x = r(-112, 112), z = r(-112, 112), w = wallDist(x, z); if (w > 0.3 || w < -1.2 || near(x, z, done, 26) || near(x, z, BASES, 20)) continue; done.push([x, z]); n++; const k = flesh(x, z); k.at(x, groundY(x, z), z, r(6)); growth(k, r, r(1.1, 1.6), 7); }
  for (const [x, z, s] of [[-14, -126, 5], [100, -127, 4], [42, -127, 3.4]]) { const k = flesh(x, z); k.at(x, 0, z); growth(k, r, s, 9, 1.35); }
}
// A moss-covered stone face set into the northern cliff, its mouth glowing.
function maw(scene, S, r) {
  const k = new Kit(), g = new Kit(), X = 5, Z = -126, d = '#69756a', m = '#8b9684', l = '#b9c0a6'; k.at(X, 0, Z); g.at(X, 0, Z);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26); k.rock(r(1.8, 3.2), [d, m, '#5b675f'][i % 3], Math.cos(a) * q * 8.5, 5 + Math.sin(a) * q * 4.6, -2.4 - r(1.6), i); }
  for (const [x, y, s] of [[-4, 7.9, 1], [3.9, 8.4, 0.9]]) { for (let i = 0; i < 4; i++) k.torus((2.6 - i * 0.62) * s, 0.36 * s, i % 2 ? m : d, x, y, 0.35 + i * 0.22, 0.06, 0, i * 0.7, 6.283, 20); g.ball(0.72 * s, '#8effa0', x, y, 1, [1, 1, 0.5]); k.ball(0.26 * s, '#1f4a35', x, y, 1.38, [1, 1, 0.5]); }
  k.ball(1.5, m, 0, 7.6, 0.6, [0.8, 1.1, 0.8]).torus(1.1, 0.3, d, 0, 8.6, 0.9, 1.1); g.ball(3.7, '#b8f23f', 0.2, 3.1, -0.5, [1.25, 0.72, 0.22]);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + i / 8 * 0.8), x = Math.cos(a) * 4.7, y = 3 + Math.sin(a) * 2.7; k.ball(0.62, l, x, y, 0.7, [0.85, 1.05, 0.6], 2); } for (let i = 0; i < 8; i++) { const x = -3.4 + i * 0.97; k.ball(0.55, l, x, 0.95 + Math.abs(x) * 0.09, 1, [0.85, 0.95, 0.6], 2); }
  for (const s of [-1, 1]) k.tube([[s * 5, 2.4, 0.7], [s * 5.6, 3.6, 1.5], [s * 5.1, 5.1, 2.1], [s * 4, 6, 2.2]], 0.62, 0.08, m, '#dfe0c4', 12, 8).tube([[s * 2.4, 5.2, 0.8], [s * 2.6, 4.2, 1.5], [s * 2.2, 3.3, 1.6]], 0.45, 0.06, l, '#eeeed6', 8, 7);
  scene.add(k.mesh(toon({ moss: 0.55 }))); scene.add(g.mesh(toon({ flat: true, glow: '#7fd02a', glowK: 0.55 }), false));
  for (let i = 0; i < 26; i++) { const x = X + r(-10, 10), y = r(8, 11.5); S.put(i % 3 ? 'vine' : 'leaf0', trs(x, i % 3 ? y : r(10, 12), Z + (i % 3 ? r(0.8, 1.8) : -1), 0, r(6), 0, i % 3 ? r(1, 2) : r(1.2, 2.2))); } for (let i = 0; i < 9; i++) S.put('bloom', trs(X + r(-9, 9), r(0.4, 1.4), Z + r(2.5, 4), r(-0.4, 0.4), 0, r(-0.4, 0.4), 2));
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
