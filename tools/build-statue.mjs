// Sculpts the fallen Liberty head and torch hand as distance fields and saves them as meshes.
// Output: client/assets/statue.bin (read by client/world/landmarks.js).  npm run statue
import { mkdirSync, writeFileSync } from 'node:fs';
import { edgeTable, triTable } from '../node_modules/three/examples/jsm/objects/MarchingCubes.js';

const len = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = len(a, b, c), g = len(a / rx, b / ry, c / rz) || 1e-6; return k * (k - 1) / g; };
const cap = (x, y, z, a, b, r1, r2 = r1) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return len(px - bx * t, py - by * t, pz - bz * t) - mix(r1, r2, t);
};
const add = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const cut = (a, b, k) => -add(-a, b, k);

// ---------- head: y up, z is where she looks ----------
function head(X, y, z) {
  const x = Math.abs(X); // symmetric
  // skull and face planes
  let d = ell(x, y, z, 0, 0.22, -0.08, 0.7, 0.8, 0.8);
  d = add(d, ell(x, y, z, 0, -0.2, 0.14, 0.56, 0.84, 0.6), 0.12);
  d = add(d, ell(x, y, z, 0, -0.86, 0.5, 0.2, 0.16, 0.17), 0.16); // chin
  d = add(d, ell(x, y, z, 0.34, -0.22, 0.46, 0.17, 0.2, 0.17), 0.18); // cheekbone
  d = add(d, cap(x, y, z, [0.16, -0.86, 0.4], [0.5, -0.45, 0.02], 0.13), 0.14); // jaw line
  // eye sockets, then eyes and heavy lids
  d = cut(d, ell(x, y, z, 0.27, 0.06, 0.79, 0.22, 0.12, 0.17), 0.07);
  d = add(d, ell(x, y, z, 0.27, 0.04, 0.56, 0.165, 0.115, 0.13), 0.015);
  d = add(d, Math.min(cap(x, y, z, [0.12, 0.07, 0.68], [0.27, 0.16, 0.71], 0.036), cap(x, y, z, [0.27, 0.16, 0.71], [0.47, 0.06, 0.58], 0.036)), 0.015);
  d = add(d, Math.min(cap(x, y, z, [0.13, 0.03, 0.68], [0.28, -0.045, 0.69], 0.02), cap(x, y, z, [0.28, -0.045, 0.69], [0.44, 0.03, 0.58], 0.02)), 0.025);
  // brow and long straight nose
  d = add(d, cap(x, y, z, [0.07, 0.25, 0.74], [0.3, 0.3, 0.7], 0.05), 0.06);
  d = add(d, cap(x, y, z, [0.3, 0.3, 0.7], [0.52, 0.18, 0.48], 0.05, 0.03), 0.06);
  d = add(d, cap(x, y, z, [0, 0.3, 0.69], [0, -0.25, 0.9], 0.085, 0.095), 0.13);
  d = add(d, ell(x, y, z, 0.085, -0.27, 0.82, 0.06, 0.055, 0.09), 0.07);
  d = cut(d, ell(x, y, z, 0.05, -0.35, 0.86, 0.028, 0.04, 0.045), 0.015); // nostrils
  // mouth, slightly downturned
  d = cut(d, cap(x, y, z, [0, -0.4, 0.83], [0, -0.48, 0.8], 0.02), 0.04);
  d = add(d, cap(x, y, z, [0.03, -0.525, 0.755], [0.2, -0.57, 0.65], 0.045, 0.016), 0.03);
  d = add(d, cap(x, y, z, [0, -0.625, 0.74], [0.14, -0.615, 0.67], 0.052, 0.022), 0.035);
  d = cut(d, cap(x, y, z, [0, -0.567, 0.82], [0.23, -0.595, 0.66], 0.016), 0.02);
  d = cut(d, cap(x, y, z, [0, -0.71, 0.76], [0.1, -0.705, 0.71], 0.02), 0.06);
  // neck
  d = add(d, cap(x, y, z, [0, -0.55, -0.12], [0, -2.1, -0.3], 0.4, 0.46), 0.1);
  // ear
  let ear = ell(x, y, z, 0.64, -0.02, 0.02, 0.07, 0.2, 0.13); ear = cut(ear, ell(x, y, z, 0.71, 0.0, 0.05, 0.05, 0.12, 0.07), 0.03); d = add(d, ear, 0.03);
  // wavy hair, parted in the middle and swept back over the ears
  const strand = (u, f, a) => Math.abs(Math.sin(u * f)) * a;
  const roll = [[0.02, 0.66, 0.63], [0.3, 0.58, 0.6], [0.54, 0.38, 0.4], [0.68, 0.2, 0.12], [0.6, 0.02, -0.3]];
  let hair = 9, along = 0;
  for (let i = 0; i < 4; i++) { const h = cap(x, y, z, roll[i], roll[i + 1], 0.15 + i * 0.012, 0.162 + i * 0.012); if (h < hair) { hair = h; along = i; } }
  hair -= 0.03 - strand(Math.atan2(y - 0.1, x + 0.2) * 1.2 + z * 1.6 + along * 0.01, 9, 0.045);
  let cover = ell(x, y, z, 0, 0.3, -0.2, 0.78, 0.8, 0.78); cover = Math.max(cover, z * 0.8 - y * 0.55 - 0.12) - 0.01 + strand(Math.atan2(x, 0.4 - z) * 2 + y * 0.6, 7, 0.035);
  hair = add(hair, cover, 0.05);
  // loose locks falling behind the neck
  for (const [a, b, r] of [[[0.45, -0.1, -0.45], [0.62, -0.9, -0.5], 0.17], [[0.2, -0.1, -0.7], [0.36, -1.1, -0.75], 0.2], [[0.5, -0.8, -0.5], [0.4, -1.5, -0.55], 0.14]])
    hair = add(hair, cap(x, y, z, a, b, r, r * 0.7) + strand(x * 1.3 + z + y * 0.25 + Math.sin(y * 5) * 0.06, 13, 0.035), 0.05);
  d = Math.min(d, hair);
  // shoulders under a draped robe
  let robe = ell(X, y, z, 0, -2.45, -0.3, 1.75, 0.95, 0.95);
  const fold = X * 2.2 + Math.sin(y * 1.8 + X) * 0.35 + z * 0.7;
  robe += Math.abs(Math.sin(fold * 3.1)) * 0.085 + Math.abs(Math.sin(fold * 7.3 + 1)) * 0.025 - 0.05;
  const collar = Math.abs(len(x / 0.72, (z + 0.2) / 0.62) - 1) * 0.5 + Math.abs(y + 1.66 - z * 0.2) * 0.7 - 0.12 + strand(Math.atan2(x, z + 0.2), 9, 0.03);
  return Math.min(d, add(robe, collar, 0.08));
}

// ---------- hand gripping the torch: handle runs along y ----------
function hand(x, y, z) {
  let d = cap(x, y, z, [-0.1, -2.6, -0.35], [-0.12, -0.5, -0.28], 0.46, 0.27);
  d = add(d, ell(x, y, z, -0.12, 0.0, -0.3, 0.34, 0.5, 0.22), 0.16);
  for (let i = 0; i < 4; i++) {
    const fy = 0.36 - i * 0.23, r = [0.105, 0.115, 0.11, 0.095][i];
    const a = [-0.4, fy + 0.02, -0.2], b = [-0.42, fy, 0.12], c = [-0.14, fy - 0.03, 0.36], e = [0.16, fy - 0.05, 0.26];
    d = add(d, Math.min(cap(x, y, z, a, b, r * 1.05), cap(x, y, z, b, c, r), cap(x, y, z, c, e, r, r * 0.85)), 0.035);
  }
  d = add(d, Math.min(cap(x, y, z, [0.18, -0.2, -0.26], [0.38, 0.16, 0.0], 0.14, 0.12), cap(x, y, z, [0.38, 0.16, 0.0], [0.2, 0.4, 0.28], 0.12, 0.1)), 0.04);
  const fold = Math.atan2(x + 0.1, z + 0.3); // sleeve sliding down the forearm
  let sleeve = cap(x, y, z, [-0.1, -2.8, -0.35], [-0.12, -1.5, -0.32], 0.8, 0.52) + Math.abs(Math.sin(fold * 5 + y * 1.5)) * 0.09;
  return add(d, sleeve, 0.06);
}

function mesh(f, lo, hi, step) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / step) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const pos = [], idx = [], memo = new Map();
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  // same corner and edge order as three's polygonize()
  const E = [[0, 1], [1, 3], [2, 3], [0, 2], [4, 5], [5, 7], [6, 7], [4, 6], [0, 4], [1, 5], [3, 7], [2, 6]];
  const bit = [1, 2, 8, 4, 16, 32, 128, 64];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0; const q = C.map(([a, b, e]) => at(i + a, j + b, k + e));
    for (let m = 0; m < 8; m++) if (V[q[m]] < 0) c |= bit[m];
    const bits = edgeTable[c]; if (!bits) continue;
    const ev = E.map(([a, b], m) => {
      if (!(bits & (1 << m))) return 0;
      const A = q[a], B = q[b], key = A < B ? A * 4294967 + B : B * 4294967 + A; let id = memo.get(key);
      if (id === undefined) {
        const t = V[A] / (V[A] - V[B]); id = pos.length / 3; memo.set(key, id);
        for (let s = 0; s < 3; s++) pos.push(lo[s] + ([i, j, k][s] + C[a][s] + (C[b][s] - C[a][s]) * t) * step);
      }
      return id;
    });
    for (let t = c * 16; triTable[t] !== -1; t += 3) idx.push(ev[triTable[t]], ev[triTable[t + 1]], ev[triTable[t + 2]]);
  }
  const e = 0.006, nor = new Float32Array(pos.length);
  for (let v = 0; v < pos.length; v += 3) {
    const [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]];
    const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = len(...g) || 1;
    nor[v] = g[0] / l; nor[v + 1] = g[1] / l; nor[v + 2] = g[2] / l;
  }
  // make sure triangles face outwards
  let flip = 0; for (let t = 0; t < Math.min(idx.length, 3000); t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], u = [0, 1, 2].map((s) => pos[b + s] - pos[a + s]), w = [0, 1, 2].map((s) => pos[c + s] - pos[a + s]); flip += (u[1] * w[2] - u[2] * w[1]) * nor[a] + (u[2] * w[0] - u[0] * w[2]) * nor[a + 1] + (u[0] * w[1] - u[1] * w[0]) * nor[a + 2] > 0 ? 1 : -1; }
  if (flip < 0) for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
  return { pos: new Float32Array(pos), nor, idx: new Uint32Array(idx) };
}

const parts = [mesh(head, [-1.95, -2.5, -1.35], [1.95, 1.3, 1.2], 0.034), mesh(hand, [-1, -2.6, -1.3], [0.8, 0.8, 0.7], 0.034)];
const header = new Uint32Array(parts.flatMap((p) => [p.pos.length, p.idx.length]));
mkdirSync('client/assets', { recursive: true });
writeFileSync('client/assets/statue.bin', Buffer.concat([header, ...parts.flatMap((p) => [p.pos, p.nor, p.idx])].map((a) => Buffer.from(a.buffer))));
console.log('triangles', parts.map((p) => p.idx.length / 3));
