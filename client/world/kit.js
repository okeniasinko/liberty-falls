// Shared building blocks for the hand-inked look: one toon material, a geometry kit, instancing by map region.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const shared = { time: { value: 0 } };

const ramp = new THREE.DataTexture(new Uint8Array([105, 105, 168, 168, 236, 255, 255, 255]), 8, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

export const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.55+vn(p*2.1+7.3)*.28+vn(p*4.3+3.1)*.17; }`;

// Toon material with painted blotches. moss grows on upward faces; wind bends by height; rust stains.
const cache = new Map();
export function toon(o = {}) {
  const key = JSON.stringify(o); if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({ color: o.color ?? 0xffffff, vertexColors: o.vc !== false, gradientMap: ramp, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.alpha, opacity: o.alpha || 1 });
  if (o.glow) { m.emissive = new THREE.Color(o.glow); m.emissiveIntensity = o.glowK ?? 0.6; }
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.wind ? `{ vec3 ip=vec3(0.);
          #ifdef USE_INSTANCING
          ip=instanceMatrix[3].xyz;
          #endif
          float hh=max(0.,position.y); float w=sin(uTime*1.7+ip.x*.35+ip.z*.22+position.x*.8)*.6+sin(uTime*3.1+ip.x*.9+position.z)*.25;
          transformed.x+=w*hh*${o.wind.toFixed(3)}; transformed.z+=w*hh*${(o.wind * 0.5).toFixed(3)}; }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.); vec3 n=objectNormal;
          #ifdef USE_INSTANCING
          q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
          #endif
          vWP=(modelMatrix*q).xyz; vWN=normalize(mat3(modelMatrix)*n); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uTime;\n${NOISE}`)
      .replace('#include <normal_fragment_begin>', o.double ? THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0') : '#include <normal_fragment_begin>')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 q=vWP.xz+vWP.y*vec2(.7,-.6);
          ${o.flat ? '' : `float b=fbm(q*.85); diffuseColor.rgb*=mix(.9,1.07,smoothstep(.42,.58,b));
          diffuseColor.rgb*=1.-.1*step(.71,vn(q*2.6+11.));`}
          ${o.leafy ? `float lit=dot(normalize(vWN),vec3(-.42,.80,.40))+(vn(q*2.1+5.)-.5)*.75+(vn(q*5.3)-.5)*.35;
          diffuseColor.rgb*=mix(vec3(.50,.70,.78),vec3(1.),smoothstep(.10,.16,lit)); diffuseColor.rgb*=mix(vec3(1.),vec3(1.62,1.42,.92),smoothstep(.60,.66,lit)); diffuseColor.rgb*=mix(vec3(1.),vec3(1.22,1.16,.9),smoothstep(.95,1.,lit));` : ''}
          ${o.gore ? `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,1.5,1.45),smoothstep(.0,.06,vWN.y-.35+(vn(q*3.1)-.5)*.6)*.7); float vv=abs(vn(q*2.4+31.)-.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.62,.62),(1.-smoothstep(.012,.022,vv))*.4);` : ''}
          ${o.rust ? `float r=fbm(q*${(o.rustScale || 0.6).toFixed(2)}+21.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.33,.17),smoothstep(${(0.66 - o.rust * 0.12).toFixed(3)},${(0.69 - o.rust * 0.12).toFixed(3)},r)*.42);` : ''}
          ${o.moss ? `float g=fbm(vWP.xz*.55+vWP.y*.35)+vWN.y*.62-.62; float gm=smoothstep(${(0.74 - o.moss * 0.4).toFixed(3)},${(0.76 - o.moss * 0.4).toFixed(3)},g);
          vec3 gc=mix(vec3(.30,.42,.12),vec3(.40,.52,.16),step(.5,vn(vWP.xz*1.6+vWP.y))); diffuseColor.rgb=mix(diffuseColor.rgb,gc,gm);` : ''}
        }`);
  };
  if (o.soft) m.depthWrite = false; // small plants leave no depth, so the ink pass draws no outline round every blade
  m.customProgramCacheKey = () => key;
  cache.set(key, m); return m;
}

const C = new THREE.Color();
function paint(g, color, shade = 0.12) { // flat colour, a little darker towards the bottom
  const n = g.attributes.position.count, a = new Float32Array(n * 3); g.computeBoundingBox();
  const { min, max } = g.boundingBox, h = Math.max(0.001, max.y - min.y); C.set(color);
  for (let i = 0; i < n; i++) { const k = 1 - shade + shade * 1.5 * (g.attributes.position.getY(i) - min.y) / h; a[i * 3] = Math.min(1, C.r * k); a[i * 3 + 1] = Math.min(1, C.g * k); a[i * 3 + 2] = Math.min(1, C.b * k); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
export const trs = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));

// Collects coloured primitives and merges them into a single geometry.
export class Kit {
  constructor() { this.parts = []; this.base = new THREE.Matrix4(); }
  at(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { this.base = trs(x, y, z, rx, ry, rz, s); return this; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, shade) {
    g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    if (color !== null) paint(g, color, shade);
    S.set(s[0] ?? s, s[1] ?? s, s[2] ?? s);
    M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), S); g.applyMatrix4(M.premultiply(this.base)); this.parts.push(g); return this;
  }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, c, x, y, z, rx, ry, rz, seg = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z, rx, ry, rz); }
  ball(r, c, x, y, z, s = 1, d = 2) { return this.add(new THREE.IcosahedronGeometry(r, d), c, x, y, z, 0, 0, 0, s); }
  cone(r, h, c, x, y, z, rx, ry, rz, seg = 8) { return this.add(new THREE.ConeGeometry(r, h, seg), c, x, y, z, rx, ry, rz); }
  torus(r, t, c, x, y, z, rx, ry, rz, arc = Math.PI * 2, seg = 18) { return this.add(new THREE.TorusGeometry(r, t, 7, seg, arc), c, x, y, z, rx, ry, rz); }
  bar(a, b, r, c, seg = 6) { // rod between two points
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  rock(r, c, x, y, z, seed = 1, s = 1) {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, k = {};
    for (let i = 0; i < p.count; i++) { const id = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`; const f = k[id] ??= 0.78 + rand(seed + Object.keys(k).length * 7.7) * 0.4; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); }
    g.computeVertexNormals(); return this.add(g, c, x, y, z, 0, seed, 0, s);
  }
  loft(rings, x, y, z, rx, ry, rz, s) { return this.add(loft(rings), null, x, y, z, rx, ry, rz, s); }
  // a stack of round or many-sided drums, each starting exactly where the last one ends: [height, bottom radius, top radius, colour]
  stack(list, y = 0, seg = 16, x = 0, z = 0) { for (const [h, r0, r1, c] of list) { if (h > 0) this.cyl(r1, r0, h, c, x, y + h / 2, z, 0, 0, 0, seg); y += h; } return y; }
  // tapering tube through points, for roots, tusks, tentacles and vines
  tube(pts, r0, r1, c, tip = c, seg = 14, side = 7, lump = 0) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, side), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), A = new THREE.Color(c), B = new THREE.Color(tip), q = new THREE.Color();
    for (let i = 0; i <= seg; i++) { const t = i / seg, P = curve.getPointAt(t), r = (r0 + (r1 - r0) * t) * (1 + lump * Math.sin(i * 2.4)) * (i === seg ? 0.35 : 1); q.copy(A).lerp(B, t); for (let j = 0; j <= side; j++) { const k = i * (side + 1) + j; v.fromBufferAttribute(p, k).sub(P).multiplyScalar(r).add(P); p.setXYZ(k, v.x, v.y, v.z); col.set([q.r, q.g, q.b], k * 3); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return this.add(g, null);
  }
  crystal(r, h, x, y, z, rx = 0, rz = 0, dark = '#2aa7a0', light = '#d6fff4') { // faceted shard, lighter towards the tip
    const g0 = new THREE.CylinderGeometry(r, r * 0.55, h * 0.4, 6, 1).translate(0, h * 0.2, 0).toNonIndexed(), g1 = new THREE.ConeGeometry(r, h * 0.6, 6, 1).translate(0, h * 0.7, 0).toNonIndexed(), A = new THREE.Color(dark), B = new THREE.Color(light), q = new THREE.Color();
    for (const g of [g0, g1]) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { q.copy(A).lerp(B, Math.min(1, Math.max(0, p.getY(i) / h * 0.75 + n.getX(i) * -0.16 + n.getZ(i) * 0.12 + 0.12))); col.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.add(g, null, x, y, z, rx, 0, rz); }
    return this;
  }
  geo() { const g = mergeGeometries(this.parts); this.parts = []; return g; }
  mesh(mat = toon(), shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}

// Skins a stack of rounded-square rings: [y, halfWidth, halfDepth, color, squareness, offsetX, offsetZ]
export function loft(rings, seg = 24) {
  const pos = [], col = [], idx = [], W = seg + 1;
  for (const [y, w, d, c, n = 3.2, ox = 0, oz = 0] of rings) {
    C.set(c); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), p = 2 / n; pos.push(ox + Math.sign(ca) * Math.abs(ca) ** p * w, y, oz + Math.sign(sa) * Math.abs(sa) ** p * d); col.push(C.r, C.g, C.b); }
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * W + i, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; // close the seam
  for (let r = 0; r < rings.length; r++) { const a = r * W, b = a + seg; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}

export const rand = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export function rng(seed) { let s = seed; return (a = 1, b) => { s += 1.618; const r = rand(s); return b === undefined ? r * a : a + r * (b - a); }; }

// Instanced scatter split into map regions, so off-screen regions are skipped.
export class Scatter {
  constructor(scene, cell = 48) { this.scene = scene; this.cell = cell; this.sets = new Map(); }
  put(key, m, color) { const p = m.elements, k = `${key}|${Math.floor(p[12] / this.cell)}|${Math.floor(p[14] / this.cell)}`; (this.sets.get(k) || this.sets.set(k, []).get(k)).push([m, color]); }
  build(defs) {
    const c = new THREE.Color();
    for (const [k, list] of this.sets) {
      const d = defs[k.split('|')[0]], im = new THREE.InstancedMesh(d.geo, d.mat, list.length);
      list.forEach(([m, col], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.set(col ?? 0xffffff)); });
      im.castShadow = d.shadow !== false; im.receiveShadow = true; if (!d.mat.depthWrite) im.renderOrder = 1; im.computeBoundingSphere(); this.scene.add(im);
    }
  }
}

// Painted foliage: a few soft lobes that read as one rounded mass, with a ruffled edge of small leaves.
export function leafMass(lobes = 7, seed = 3, dark = '#2c6b4d', light = '#4f9a4a', flat = 1, leaves = 34, detail = 1) {
  const r = rng(seed), geos = [], A = new THREE.Color(dark), B = new THREE.Color(light), c = new THREE.Color(), up = new THREE.Vector3(0, 0, 1), P = [];
  const colour = (g, f) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i++) { c.copy(A).lerp(B, THREE.MathUtils.clamp(p.getY(i) * 0.6 / flat + 0.4 + f, 0, 1)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); };
  for (let i = 0; i < lobes; i++) { const a = i * 2.39996 + seed, y = i === 0 ? 0.32 : r(-0.25, 0.32), d = i === 0 ? 0 : r(0.42, 0.62); P.push([Math.cos(a) * d, y * flat, Math.sin(a) * d, i === 0 ? 0.68 : r(0.4, 0.56)]); }
  for (const [x, y, z, R] of P) {
    const g = new THREE.IcosahedronGeometry(1, detail + (R > 0.6 ? 1 : 0)); g.deleteAttribute('uv'); const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const w = 1 + Math.sin(v.x * 5 + seed + x * 9) * 0.07 + Math.sin(v.z * 6 + v.y * 4 + z * 7) * 0.07; const q = v.clone(); p.setXYZ(i, x + v.x * R * w, y + v.y * R * w * flat, z + v.z * R * w); q.multiplyScalar(0.6).add(new THREE.Vector3(x, y * 0.6 + 0.12, z).multiplyScalar(0.75)).normalize(); n.setXYZ(i, q.x, q.y, q.z); }
    colour(g, 0); geos.push(g);
  }
  for (let i = 0; i < leaves; i++) { // the ruffled edge
    const [x, y, z, R] = P[i % P.length], a = r(6.283), e = r(-0.15, 0.95), q = Math.sqrt(Math.max(0, 1 - e * e)), dir = new THREE.Vector3(Math.cos(a) * q, e, Math.sin(a) * q), g = new THREE.CircleGeometry(r(0.09, 0.15), 4).toNonIndexed(); g.deleteAttribute('uv'); g.scale(0.62, 1.35, 1); g.rotateZ(r(6.28));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.clone().add(new THREE.Vector3(r(-0.8, 0.8), r(-0.2, 0.8), r(-0.8, 0.8))).normalize())); g.translate(x + dir.x * R * 1.04, y + dir.y * R * 1.04 * flat, z + dir.z * R * 1.04); for (let j = 0; j < g.attributes.normal.count; j++) g.attributes.normal.setXYZ(j, dir.x, dir.y, dir.z); colour(g, r(0, 0.35)); geos.push(g);
  }
  return mergeGeometries(geos);
}
export function bladeTuft(n, h, spread, base, tip, seed = 5, width = 0.09) {
  const r = rng(seed), pos = [], col = [], nor = [], A = new THREE.Color(base), B = new THREE.Color(tip);
  for (let i = 0; i < n; i++) {
    const a = r(Math.PI * 2), d = Math.sqrt(r()) * spread, x = Math.cos(a) * d, z = Math.sin(a) * d, H = h * r(0.65, 1.15), l = r(0.1, 0.35) * H, la = r(Math.PI * 2), w = width * r(0.8, 1.3), fa = r(-0.7, 0.7), wx = Math.cos(fa) * w, wz = Math.sin(fa) * w, mx = x + Math.cos(la) * l * 0.35, mz = z + Math.sin(la) * l * 0.35, tx = x + Math.cos(la) * l, tz = z + Math.sin(la) * l;
    pos.push(x - wx, 0, z - wz, x + wx, 0, z + wz, mx + wx * 0.8, H * 0.55, mz + wz * 0.8, x - wx, 0, z - wz, mx + wx * 0.8, H * 0.55, mz + wz * 0.8, mx - wx * 0.8, H * 0.55, mz - wz * 0.8, mx - wx * 0.8, H * 0.55, mz - wz * 0.8, mx + wx * 0.8, H * 0.55, mz + wz * 0.8, tx, H, tz);
    const m = A.clone().lerp(B, 0.55), k = r(0.9, 1.08);
    for (const c of [A, A, m, A, m, m, m, m, B]) col.push(c.r * k, c.g * k, c.b * k);
    for (let j = 0; j < 9; j++) nor.push(0, 0.85, 0.5);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
