// Particles, shockwaves, beams and area effects.
import * as THREE from 'three';
import { toon } from './kit.js';
import { groundY } from './ground.js';

const MAX = 900, D = new THREE.Object3D(), C = new THREE.Color(), rnd = (a, b) => a + Math.random() * (b - a);

class Pool {
  constructor(scene, geo, mat) { this.m = new THREE.InstancedMesh(geo, mat, MAX); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.p = []; scene.add(this.m); for (let i = 0; i < MAX; i++) this.m.setColorAt(i, C.set('#fff')); this.m.count = 0; }
  add(o) { if (this.p.length >= MAX) this.p.shift(); this.p.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 2, age: 0, grow: 0, ...o }); }
  update(dt) {
    let n = 0; const keep = [];
    for (const p of this.p) {
      p.age += dt; if (p.age >= p.life) continue; keep.push(p);
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor && p.y < 0.1) { p.y = 0.1; p.vy *= -0.4; }
      const t = p.age / p.life, s = p.size * (p.grow ? Math.min(1, t * 5) * (1 - Math.max(0, t - 0.5) * 2 * 0.98) * (1 + t * p.grow) : 1 - t);
      D.position.set(p.x, p.y, p.z); D.scale.setScalar(Math.max(0.001, s)); if (p.stretch) { D.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); D.scale.z = Math.max(0.001, s * p.stretch); } else D.rotation.set(p.x, p.age * 2, p.z);
      D.updateMatrix(); this.m.setMatrixAt(n, D.matrix); this.m.setColorAt(n, C.set(p.c)); n++;
    }
    this.p = keep; this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}

export class Fx {
  constructor(scene) {
    this.scene = scene; this.puffs = new Pool(scene, new THREE.IcosahedronGeometry(1, 1), toon({ vc: false, flat: true, puff: 1 })); this.sparks = new Pool(scene, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()); this.temp = []; this.zones = new Map(); this.shake = 0;
  }
  puff(x, z, n, c, size = 0.6, sp = 3, y = 0.4, life = 0.7) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; this.puffs.add({ x: x + Math.cos(a) * 0.3, y: y + rnd(0, 0.4), z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0.4, 1.6), size: size * rnd(0.6, 1.1), life: life * rnd(0.7, 1.3), c: Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c, grow: 0.7 }); } }
  spark(x, y, z, n, c, sp = 8, size = 0.11, life = 0.35) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; this.sparks.add({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0.1, 0.9) * sp * 0.7, g: 14, size: size * rnd(0.6, 1.3), life: life * rnd(0.6, 1.4), c: Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c, stretch: 4, floor: 1 }); } }
  hold(mesh, life, fn) { this.scene.add(mesh); this.temp.push({ mesh, life, age: 0, fn }); }
  ring(x, z, r, c, life = 0.45, w = 0.16) { const m = new THREE.Mesh(new THREE.RingGeometry(1 - w, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, groundY(x, z) + 0.12, z); this.hold(m, life, (t) => { const k = 1 - (1 - t) ** 3; m.scale.setScalar(Math.max(0.01, r * k)); m.material.opacity = 1 - t; }); }
  disc(x, z, r, c, life = 0.2) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.position.set(x, 0.7, z); this.hold(m, life, (t) => { m.scale.setScalar(r * (0.5 + t * 0.5)); m.material.opacity = 0.75 * (1 - t); }); }
  slash(x, z, a, r, arc, c = '#fff6df') { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.55, r, 20, 1, -arc / 2, arc).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.set(x, 1.1, z); m.rotation.y = -a; this.hold(m, 0.18, (t) => { m.material.opacity = 0.85 * (1 - t); m.scale.setScalar(0.85 + t * 0.2); }); }
  beam(a, b, c, w = 0.12, life = 0.14) { const d = b.clone().sub(a), L = d.length(), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.position.copy(a).addScaledVector(d, 0.5); m.lookAt(b); this.hold(m, life, (t) => { m.scale.set(w * (1 - t), w * (1 - t), L); m.material.opacity = 1 - t * 0.5; }); }
  bolt(x, z, c = '#c9fbff') { let p = new THREE.Vector3(x + rnd(-2, 2), 17, z + rnd(-2, 2)); for (let i = 0; i < 6; i++) { const t = (i + 1) / 6, q = new THREE.Vector3(p.x + (x - p.x) * t + (i < 5 ? rnd(-1, 1) : 0), 17 * (1 - t) + 0.2, p.z + (z - p.z) * t + (i < 5 ? rnd(-1, 1) : 0)); this.beam(p, q, c, 0.3, 0.2); p = q; } this.ring(x, z, 2.2, c, 0.3); this.spark(x, 0.4, z, 8, [c, '#fff'], 9); }
  boom(x, z, r, look) {
    const pal = look === 'arcwand' ? ['#8ff0ff', '#d8fbff', '#5ac8e8'] : look === 'mage' ? ['#b6f25a', '#e4ffb0', '#7fb23c'] : look === 'dragon' ? ['#b98cff', '#e3d0ff', '#7c5fd0'] : ['#ffb347', '#ffe08a', '#e8584a'];
    this.disc(x, z, r * 0.8, pal[1], 0.16); this.ring(x, z, r * 1.15, pal[0]); this.puff(x, z, Math.round(5 + r * 2), [...pal, '#8a7f78'], r * 0.28, r * 2.2, 0.6); this.spark(x, 0.8, z, 10, pal, 6 + r * 2); if (r > 3) this.shake = Math.max(this.shake, 0.25);
  }
  collapse(x, z, r) { this.puff(x, z, 34, ['#cdbfa6', '#a89c88', '#e0d4bd', '#8f8474'], r * 0.3, r * 1.9, 1, 1.6); this.spark(x, 2, z, 30, ['#ffb347', '#8f8474', '#6d5442'], 13, 0.22, 0.8); this.ring(x, z, r * 2.2, '#fff1d0', 0.7); this.shake = Math.max(this.shake, 0.6); }

  // Persistent areas, keyed by server id
  setZones(list) {
    const live = new Set();
    for (const [id, type, x, z, r, team, left] of list) {
      live.add(id); let q = this.zones.get(id);
      if (!q) {
        const c = { fire: '#ff8a2b', heal: '#7be38a', storm: '#7fdcff', smoke: '#e2e2df' }[type], g = new THREE.Group(); g.position.set(x, groundY(x, z) + 0.08, z);
        const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.2, r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false })), fill = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: type === 'smoke' ? 0.25 : 0.2, depthWrite: false })); g.add(ring, fill); this.scene.add(g); q = { g, type, x, z, r, next: 0, ring }; this.zones.set(id, q);
      } q.left = left;
    }
    for (const [id, q] of this.zones) if (!live.has(id)) { this.scene.remove(q.g); this.zones.delete(id); }
  }
  update(dt, t) {
    this.shake = Math.max(0, this.shake - dt * 1.6);
    for (const q of this.zones.values()) if (t > q.next) {
      const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * q.r * 0.95, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d;
      if (q.type === 'fire') { q.next = t + 0.02; this.puffs.add({ x, y: 0.2, z, vy: rnd(2, 4), size: rnd(0.25, 0.6), life: rnd(0.35, 0.7), c: ['#ffd23f', '#ff8a2b', '#e8482a', '#6b5a55'][(Math.random() * 4) | 0], drag: 1, grow: 0.3 }); }
      else if (q.type === 'smoke') { q.next = t + 0.035; this.puffs.add({ x, y: rnd(0.3, 1.8), z, vx: rnd(-0.4, 0.4), vz: rnd(-0.4, 0.4), vy: 0.25, size: rnd(0.9, 1.7), life: rnd(1.1, 1.8), c: ['#d9d8d2', '#c5c4c0', '#eceae4'][(Math.random() * 3) | 0], drag: 0.6, grow: 0.5 }); }
      else if (q.type === 'heal') { q.next = t + 0.05; this.sparks.add({ x, y: 0.1, z, vy: rnd(1.5, 3), size: rnd(0.1, 0.2), life: rnd(0.6, 1), c: ['#7be38a', '#d6ffd9'][(Math.random() * 2) | 0], drag: 0.3 }); }
      else q.next = t + 1;
    }
    for (const q of this.temp) { q.age += dt; if (q.age < q.life) q.fn(q.age / q.life); else { this.scene.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.dispose(); q.done = true; } }
    this.temp = this.temp.filter((q) => !q.done); this.puffs.update(dt); this.sparks.update(dt);
  }
}
