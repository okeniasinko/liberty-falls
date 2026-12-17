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
          ${o.rust ? `float r=fbm(q*${(o.rustScale || 0.6).toFixed(2)}+21.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.33,.17),smoothstep(${(0.66 - o.rust * 0.12).toFixed(3)},${(0.69 - o.rust * 0.12).toFixed(3)},r)*.42);` : ''}
          ${o.moss ? `float g=fbm(vWP.xz*.55+vWP.y*.35)+vWN.y*.62-.62; float gm=smoothstep(${(0.74 - o.moss * 0.4).toFixed(3)},${(0.76 - o.moss * 0.4).toFixed(3)},g);
          vec3 gc=mix(vec3(.30,.42,.12),vec3(.40,.52,.16),step(.5,vn(vWP.xz*1.6+vWP.y))); diffuseColor.rgb=mix(diffuseColor.rgb,gc,gm);` : ''}
        }`);
  };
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
      im.castShadow = d.shadow !== false; im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im);
    }
  }
}

// Leafy clump: rounded leaves laid over a ball, shaded as one soft volume.
export function leafClump(n = 64, size = 0.34, seed = 3, dark = '#55802a', mid = '#8fb33c', light = '#cfdf62') {
  const r = rng(seed), geos = [], A = new THREE.Color(dark), B = new THREE.Color(mid), D = new THREE.Color(light), up = new THREE.Vector3(0, 0, 1), c = new THREE.Color();
  const core = new THREE.IcosahedronGeometry(0.8, 1).toNonIndexed(); core.deleteAttribute('uv'); paint(core, dark, 0.2); geos.push(core);
  for (let i = 0; i < n; i++) {
    const y = 1 - 1.75 * (i + 0.5) / n, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), dir = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q).normalize();
    const g = new THREE.CircleGeometry(size * r(0.75, 1.25), 5).toNonIndexed(); g.deleteAttribute('uv'); g.scale(1, 1.15, 1);
    const tilt = dir.clone().add(new THREE.Vector3(r(-0.5, 0.5), r(0, 0.6), r(-0.5, 0.5))).normalize();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, tilt)); const R = r(0.8, 1.02); g.translate(dir.x * R, dir.y * R, dir.z * R);
    const t = THREE.MathUtils.clamp(y * 0.55 + 0.45 + r(-0.18, 0.18), 0, 1); c.copy(A).lerp(B, Math.min(1, t * 2)).lerp(D, Math.max(0, t * 2 - 1));
    const cnt = g.attributes.position.count, col = new Float32Array(cnt * 3); for (let j = 0; j < cnt; j++) { g.attributes.normal.setXYZ(j, dir.x, dir.y, dir.z); col.set([c.r, c.g, c.b], j * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g);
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
