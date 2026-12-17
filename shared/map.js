// The battlefield, traced from the pencil sketch. Only faction 1's half is written out;
// faction 2 is the same half turned 180 degrees, so neither side has a terrain advantage.
// +x is right and +z is down, exactly as on the paper.

export const HALF = 120;
export const BOUND = 115;
const rot = ([x, z]) => [-x, -z];

// Walls are thick lines: [radius, [x,z], [x,z], ...]
const WALLS_HALF = [
  // twin walls holding the river brush
  [1.9, [-43, -60], [-34, -50], [-25, -41], [-15, -32]],
  [1.9, [-60, -43], [-50, -34], [-41, -25], [-32, -15]],
  // crescent below the energy base
  [2.6, [-31, -72], [-21, -67], [-15, -57], [-4, -53], [8, -57], [13, -67]],
  // wedge below the weapons base
  [2.6, [27, -75], [37, -62], [51, -73]],
  // hook beside the mid lane
  [2.6, [58, -31], [69, -24], [76, -39], [81, -55]],
  // long ridge above the river
  [2.6, [44, -7], [57, 1], [71, 7], [80, -1]],
  [2.2, [57, 1], [53, 14]],
  // arc sheltering the oil base
  [2.4, [84, 21], [76, 31], [73, 45]],
];
export const WALLS = [...WALLS_HALF, ...WALLS_HALF.map(([r, ...p]) => [r, ...p.map(rot)])]
  .map(([r, ...pts]) => ({ r, pts }));

// Wrecks in the open ground. They block movement, so they double as cover. [type, x, z, angle]
const WRECKS_HALF = [
  ['bus', 13, -83, 0.5], ['car', -54, -85, 0.9], ['van', 65, -85, 2.2], ['car', 83, -74, 0.4], ['container', 87, -38, 0.15], ['van', 30, -47, 1.9],
  ['car', 12, -42, 2.6], ['car', 31, 5, 0.7], ['car', 85, -3, 2.9], ['tank', 63, 26, 0.3], ['container', 111, 14, 0.05], ['van', 110, -42, 0.1],
  ['car', 21, -105, 1.4], ['van', 69, -107, 1.7], ['car', -59, -107, 1.3], ['tank', 56, -14, 5.9], ['shop', 79, -88, 0], ['car', 60, 56, 0.6],
];
export const WRECKS = [...WRECKS_HALF, ...WRECKS_HALF.map(([t, x, z, a]) => [t, -x, -z, t === 'shop' ? a : a + Math.PI])].map(([type, x, z, a], i) => ({ type, x, z, a, i }));
const SPINE = { bus: [2.4, 1.9], car: [1.1, 1.15], van: [1.2, 1.25], container: [1.9, 1.5], tank: [0, 1.9], shop: [0, 2.9] }; // [offset along its length, radius]

// Immovable circles: Liberty's head, her torch hand, and every wreck.
export const SOLIDS = [{ x: -102, z: -102, r: 12 }, { x: 102, z: 102, r: 12 }, ...WRECKS.flatMap((w) => {
  const [o, r] = SPINE[w.type], sx = Math.sin(w.a) * o, sz = Math.cos(w.a) * o;
  return o ? [{ x: w.x + sx, z: w.z + sz, r }, { x: w.x, z: w.z, r }, { x: w.x - sx, z: w.z - sz, r }] : [{ x: w.x, z: w.z, r }];
})];

// Cross-hatched areas on the sketch: you vanish from enemy view and minimap inside. [x, z, rx, rz, angle]
const BRUSH_HALF = [
  [-37, -37, 8.5, 5.5, Math.PI / 4],
  [-48, -69, 7, 4, 0.75],
  [-69, -50, 5, 5, 0],
  [-76, -111, 10, 4.5, 0],
  [6, -111, 9, 4.5, 0],
  [111, -62, 4.5, 9, 0],
  [111, 78, 4.5, 10, 0],
  [2, -85, 6.5, 4, -0.3],
  [82, 10, 4.5, 4.5, 0],
];
export const BRUSH = [...BRUSH_HALF, ...BRUSH_HALF.map(([x, z, a, b, t]) => [-x, -z, a, b, t])]
  .map(([x, z, rx, rz, a], id) => ({ id, x, z, rx, rz, a, c: Math.cos(a), s: Math.sin(a) }));

const ring = (cx, cz, r, n, off) => Array.from({ length: n }, (_, i) =>
  [cx + Math.cos(off + i * 2 * Math.PI / n) * r, cz + Math.sin(off + i * 2 * Math.PI / n) * r]);

const BASES_HALF = [
  { type: 'main', x: 98, z: -98, towers: [] },
  { type: 'weapons', x: 43, z: -97, towers: ring(43, -97, 10, 4, Math.PI / 4).map((p) => ['small', ...p]) },
  { type: 'power', x: -33, z: -97, towers: [['volt', -43, -92]] },
  { type: 'farm', x: 98, z: -20, towers: [['mage', 93, -9]] },
  { type: 'oil', x: 98, z: 48, towers: ring(98, 48, 10, 5, Math.PI / 2).map((p) => ['mini', ...p]) },
  { type: 'mid', x: 69, z: -64, towers: [] },
  { type: 'mid', x: 29, z: -28, towers: [] },
];
export const BASES = [0, 1].flatMap((team) => BASES_HALF.map((b) => team === 0
  ? { ...b, team }
  : { ...b, team, x: -b.x, z: -b.z, towers: b.towers.map(([t, x, z]) => [t, -x, -z]) }));

export const SPAWN = [{ x: 107, z: -107 }, { x: -107, z: 107 }];

const CAMPS_HALF = [
  ['crab', -5, -65], ['hound', 39, -75], ['golem', 68, -38], ['wisp', 64, -8],
];
export const CAMPS = [...CAMPS_HALF, ...CAMPS_HALF.map(([t, x, z]) => [t, -x, -z])];
export const DRAGON = { x: -78, z: -78 };
export const TITAN = { x: 78, z: 78 };
export const SWARM = { x: 0, z: 0, r: 11 };

const DEPOTS_HALF = [[-66, -94], [47, -23]];
export const DEPOTS = [...DEPOTS_HALF, ...DEPOTS_HALF.map(rot)];
const WSPOTS_HALF = [[-20, -22], [20, -48], [88, -48], [65, 38], [-60, -64]];
export const WEAPON_SPOTS = [...WSPOTS_HALF, ...WSPOTS_HALF.map(rot)];

// ---------- geometry ----------
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Meandering river, running corner to corner. Returns signed distance to the bank (negative = in water).
export function riverDist(x, z) {
  const along = (x + z) * Math.SQRT1_2, across = (x - z) * Math.SQRT1_2;
  const bend = Math.sin(along * 0.052) * 3.2;
  const half = 9.5 + 3 * Math.cos(along * 0.037) + Math.max(0, Math.abs(along) - 78) * 0.14;
  return Math.abs(across - bend) - half;
}

export function brushAt(x, z) {
  for (const b of BRUSH) {
    const dx = x - b.x, dz = z - b.z;
    const u = (dx * b.c + dz * b.s) / b.rx, v = (-dx * b.s + dz * b.c) / b.rz;
    if (u * u + v * v <= 1) return b.id;
  }
  return -1;
}

function segPoint(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return [a[0] + dx * t, a[1] + dz * t];
}
export function wallDist(x, z) {
  let d = 1e9;
  for (const s of SOLIDS) d = Math.min(d, Math.hypot(x - s.x, z - s.z) - s.r);
  for (const w of WALLS) for (let i = 0; i < w.pts.length - 1; i++) {
    const p = segPoint(x, z, w.pts[i], w.pts[i + 1]);
    d = Math.min(d, Math.hypot(x - p[0], z - p[1]) - w.r);
  }
  return d;
}

// Pushes a circle out of walls, buildings and the map edge. Shared by server and client prediction.
export function resolve(o, r, blocks) {
  for (let pass = 0; pass < 2; pass++) {
    for (const w of WALLS) for (let i = 0; i < w.pts.length - 1; i++) {
      const p = segPoint(o.x, o.z, w.pts[i], w.pts[i + 1]);
      push(o, p[0], p[1], w.r + r);
    }
    for (const b of SOLIDS) push(o, b.x, b.z, b.r + r);
    for (const b of blocks) push(o, b.x, b.z, b.r + r);
    o.x = Math.max(-BOUND, Math.min(BOUND, o.x));
    o.z = Math.max(-BOUND, Math.min(BOUND, o.z));
  }
  return o;
}
function push(o, x, z, min) {
  const dx = o.x - x, dz = o.z - z, d2 = dx * dx + dz * dz;
  if (d2 >= min * min) return;
  const d = Math.sqrt(d2) || 0.001;
  o.x = x + dx / d * min; o.z = z + dz / d * min;
}

// ---------- pathfinding ----------
const CELL = 2, N = 120;
const idx = (cx, cz) => cz * N + cx;
const toCell = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / CELL)));
const toWorld = (c) => c * CELL - HALF + CELL / 2;
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

export class Nav {
  constructor() {
    this.walls = new Uint8Array(N * N);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const wx = toWorld(x), wz = toWorld(z);
      if (wallDist(wx, wz) < 1.3 || Math.abs(wx) > BOUND || Math.abs(wz) > BOUND) this.walls[idx(x, z)] = 1;
    }
    this.grid = this.walls.slice();
    this.g = new Float32Array(N * N); this.from = new Int32Array(N * N); this.seen = new Uint32Array(N * N); this.stamp = 0;
  }
  setBlocks(blocks) {
    this.grid.set(this.walls);
    for (const b of blocks) {
      const R = b.r + 1.2;
      for (let z = toCell(b.z - R); z <= toCell(b.z + R); z++) for (let x = toCell(b.x - R); x <= toCell(b.x + R); x++)
        if (Math.hypot(toWorld(x) - b.x, toWorld(z) - b.z) < R) this.grid[idx(x, z)] = 1;
    }
  }
  free(x, z) { return !this.grid[idx(toCell(x), toCell(z))]; }
  nearest(cx, cz) {
    if (!this.grid[idx(cx, cz)]) return [cx, cz];
    for (let r = 1; r < 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = cx + dx, z = cz + dz;
      if (x >= 0 && z >= 0 && x < N && z < N && !this.grid[idx(x, z)]) return [x, z];
    }
    return [cx, cz];
  }
  line(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1);
    for (let i = 0; i <= n; i++) if (!this.free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
    return true;
  }
  path(ax, az, bx, bz) {
    if (this.line(ax, az, bx, bz)) return [{ x: bx, z: bz }];
    const [sx, sz] = this.nearest(toCell(ax), toCell(az)), [ex, ez] = this.nearest(toCell(bx), toCell(bz));
    const start = idx(sx, sz), end = idx(ex, ez), stamp = ++this.stamp;
    const heap = [[0, start]]; this.g[start] = 0; this.from[start] = -1; this.seen[start] = stamp;
    let found = false;
    while (heap.length) {
      const [f, cur] = pop(heap);
      if (cur === end) { found = true; break; }
      const cx = cur % N, cz = (cur / N) | 0;
      if (f > this.g[cur] + h(cx, cz, ex, ez) + 0.01) continue;
      for (const [dx, dz, c] of DIRS) {
        const x = cx + dx, z = cz + dz;
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const n = idx(x, z);
        if (this.grid[n] || (dx && dz && (this.grid[idx(cx + dx, cz)] || this.grid[idx(cx, cz + dz)]))) continue;
        const g = this.g[cur] + c;
        if (this.seen[n] === stamp && g >= this.g[n]) continue;
        this.seen[n] = stamp; this.g[n] = g; this.from[n] = cur;
        add(heap, [g + h(x, z, ex, ez), n]);
      }
    }
    if (!found) return [{ x: bx, z: bz }];
    const raw = [];
    for (let c = end; c !== -1; c = this.from[c]) raw.push({ x: toWorld(c % N), z: toWorld((c / N) | 0) });
    raw.reverse();
    const out = []; let i = 0; // string-pull so units walk in natural straight lines
    while (i < raw.length - 1) {
      let j = Math.min(raw.length - 1, i + 24);
      while (j > i + 1 && !this.line(raw[i].x, raw[i].z, raw[j].x, raw[j].z)) j--;
      out.push(raw[j]); i = j;
    }
    return out.length ? out : [{ x: bx, z: bz }];
  }
}
const h = (x, z, ex, ez) => { const a = Math.abs(x - ex), b = Math.abs(z - ez); return Math.max(a, b) + 0.414 * Math.min(a, b); };
function add(a, v) { let i = a.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= v[0]) break; a[i] = a[p]; i = p; } a[i] = v; }
function pop(a) {
  const top = a[0], v = a.pop(); if (!a.length) return top;
  let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= v[0]) break; a[i] = a[c]; i = c; }
  a[i] = v; return top;
}
