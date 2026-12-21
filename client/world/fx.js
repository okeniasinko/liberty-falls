// Effects: painted smoke, flames and explosions (sprites.js), streaking debris sparks, rings, beams and area effects.
import * as THREE from 'three';
import { groundY } from './ground.js';
import { SpritePool } from './sprites.js';

const MAX = 900, D = new THREE.Object3D(), C = new THREE.Color(), rnd = (a, b) => a + Math.random() * (b - a), any = (c) => (Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c);

class Pool { // stretched boxes for flying debris and sparks
  constructor(scene, geo, mat) { this.m = new THREE.InstancedMesh(geo, mat, MAX); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.p = []; scene.add(this.m); for (let i = 0; i < MAX; i++) this.m.setColorAt(i, C.set('#fff')); this.m.count = 0; }
  add(o) { if (this.p.length >= MAX) this.p.shift(); this.p.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 2, age: 0, ...o }); }
  update(dt) {
    let n = 0; const keep = [];
    for (const p of this.p) {
      p.age += dt; if (p.age >= p.life) continue; keep.push(p);
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor && p.y < 0.1) { p.y = 0.1; p.vy *= -0.4; }
      const s = p.size * (1 - p.age / p.life);
      D.position.set(p.x, p.y, p.z); D.scale.setScalar(Math.max(0.001, s)); if (p.stretch) { D.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); D.scale.z = Math.max(0.001, s * p.stretch); } else D.rotation.set(p.x, p.age * 2, p.z);
      D.updateMatrix(); this.m.setMatrixAt(n, D.matrix); this.m.setColorAt(n, C.set(p.c)); n++;
    }
    this.p = keep; this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}

export class Fx {
  constructor(scene) {
    this.scene = scene; this.cards = new SpritePool(scene, 1600); this.glow = new SpritePool(scene, 500, true);
    this.sparks = new Pool(scene, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()); this.temp = []; this.zones = new Map(); this.shake = 0;
  }
  // Soft painted puffs (dust, dodge, deaths, collapse). c tints the grey smoke frames.
  puff(x, z, n, c, size = 0.6, sp = 3, y = 0.4, life = 0.7) {
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; this.cards.add({ sheet: 'smoke', x: x + Math.cos(a) * 0.3, y: y + rnd(0, 0.4), z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0.3, 1.2), size: size * rnd(2.2, 3.2), grow: 0.6, life: life * rnd(1, 1.6), color: any(c), drag: 2.2 }); }
  }
  dust(x, z, n, size = 1.2, sp = 3) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.4, 1) * sp; this.cards.add({ sheet: 'dust', x: x + Math.cos(a) * 0.4, y: 0.4, z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0.2, 0.8), size: size * rnd(0.8, 1.3), grow: 0.5, life: rnd(0.6, 0.9), drag: 2.5 }); } }
  spark(x, y, z, n, c, sp = 8, size = 0.11, life = 0.35) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; this.sparks.add({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0.1, 0.9) * sp * 0.7, g: 14, size: size * rnd(0.6, 1.3), life: life * rnd(0.6, 1.4), c: any(c), stretch: 4, floor: 1 }); } }
  star(x, y, z, size, c = '#fff6c8', life = 0.22) { this.glow.add({ sheet: 'star', x, y, z, size, life, color: c, fadeIn: 0.01, fade: 1, rot: rnd(0, 1) }); }
  flare(x, y, z, size, c, life = 0.3) { this.glow.add({ sheet: 'glow', x, y, z, size, life, color: c, fadeIn: 0.01, fade: 1 }); }
  hold(mesh, life, fn) { this.scene.add(mesh); this.temp.push({ mesh, life, age: 0, fn }); }
  ring(x, z, r, c, life = 0.45, w = 0.16) { const m = new THREE.Mesh(new THREE.RingGeometry(1 - w, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, groundY(x, z) + 0.12, z); this.hold(m, life, (t) => { const k = 1 - (1 - t) ** 3; m.scale.setScalar(Math.max(0.01, r * k)); m.material.opacity = 1 - t; }); }
  disc(x, z, r, c, life = 0.2) { this.flare(x, 1, z, r * 2.4, c, life); }
  slash(x, z, a, r, arc, c = '#fff6df') { // a crescent swipe that sweeps through, like the sword-trail references
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.5, r, 28, 1, -arc / 2, arc).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(x, 1.1, z); m.rotation.y = -a; this.hold(m, 0.2, (t) => { m.material.opacity = 0.9 * (1 - t); m.scale.setScalar(0.8 + t * 0.3); m.rotation.y = -a + (t - 0.5) * 0.8; });
  }
  beam(a, b, c, w = 0.12, life = 0.14) { const d = b.clone().sub(a), L = d.length(), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.position.copy(a).addScaledVector(d, 0.5); m.lookAt(b); this.hold(m, life, (t) => { m.scale.set(w * (1 - t), w * (1 - t), L); m.material.opacity = 1 - t * 0.5; }); }
  bolt(x, z, c = '#c9fbff') { let p = new THREE.Vector3(x + rnd(-2, 2), 17, z + rnd(-2, 2)); for (let i = 0; i < 6; i++) { const t = (i + 1) / 6, q = new THREE.Vector3(p.x + (x - p.x) * t + (i < 5 ? rnd(-1, 1) : 0), 17 * (1 - t) + 0.2, p.z + (z - p.z) * t + (i < 5 ? rnd(-1, 1) : 0)); this.beam(p, q, c, 0.3, 0.2); p = q; } this.ring(x, z, 2.2, c, 0.3); this.zap(x, 0.6, z, 2.4); this.spark(x, 0.4, z, 8, [c, '#fff'], 9); }
  zap(x, y, z, size, n = 3) { for (let i = 0; i < n; i++) this.glow.add({ sheet: 'zap', x: x + rnd(-0.6, 0.6), y: y + rnd(0, 0.8), z: z + rnd(-0.6, 0.6), size: size * rnd(0.7, 1.2), life: 0.18, fps: 24, phase: i, fadeIn: 0.01, color: '#ffffff' }); }
  // Painted explosion: flash star, fireball that turns to smoke, debris, and a shock ring.
  boom(x, z, r, look) {
    const tint = look === 'arcwand' || look === 'power' ? '#9ff4ff' : look === 'farm' ? '#c8f58a' : look === 'dragon' ? '#d3b8ff' : null;
    if (tint) { this.flare(x, 1, z, r * 2.6, tint, 0.25); this.ring(x, z, r * 1.1, tint); this.zap(x, 0.8, z, r * 0.9, 2); this.spark(x, 0.8, z, 8, [tint, '#fff'], 5 + r * 2); return; }
    const y = groundY(x, z) + 0.2 + r * 0.45;
    this.cards.add({ sheet: 'boom', x, y, z, size: r * 2.6, life: 0.55, rot: rnd(-0.3, 0.3), fadeIn: 0.01 });
    for (let i = 0; i < 2 + r; i++) { const a = rnd(0, 6.28), d = rnd(0.3, 0.8) * r; this.cards.add({ sheet: 'boom', x: x + Math.cos(a) * d, y: y * 0.8, z: z + Math.sin(a) * d, size: r * rnd(1.2, 1.8), life: rnd(0.45, 0.65), fadeIn: 0.05, vy: 1 }); }
    this.flare(x, 1, z, r * 3.4, '#ffcf70', 0.18); this.star(x, y, z, r * 2, '#fff6c8', 0.12);
    this.puff(x, z, Math.round(3 + r), ['#b8aea4', '#cfc6bc', '#a39a92'], r * 0.3, r * 1.4, 0.8 + r * 0.3, 1.1); this.dust(x, z, 4, r * 0.9, r * 2);
    this.ring(x, z, r * 1.15, '#ffd9a0'); this.spark(x, 0.8, z, 10, ['#ffb347', '#ffe08a', '#6d5442'], 6 + r * 2); if (r > 3) this.shake = Math.max(this.shake, 0.25);
  }
  shock(x, z, r) { // shock grenade: an electric dome that throws people outwards
    this.flare(x, 1, z, r * 2.8, '#7fe3ff', 0.3); this.ring(x, z, r, '#c9fbff', 0.5, 0.25); this.ring(x, z, r * 0.6, '#7fe3ff', 0.35, 0.3); this.zap(x, 0.6, z, r * 0.8, 6);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; this.glow.add({ sheet: 'zap', x: x + Math.cos(a) * r * 0.7, y: 0.7, z: z + Math.sin(a) * r * 0.7, size: 2.2, life: 0.25, fps: 20, phase: i, fadeIn: 0.01 }); }
    this.dust(x, z, 10, 1.6, r * 1.6); this.shake = Math.max(this.shake, 0.3);
  }
  snap(x, z) { this.spark(x, 0.5, z, 12, ['#e6edf0', '#ffe08a'], 6); this.star(x, 0.6, z, 1.6, '#ffffff', 0.12); this.dust(x, z, 4, 0.8, 2); }
  collapse(x, z, r) { this.puff(x, z, 22, ['#cdbfa6', '#a89c88', '#e0d4bd', '#8f8474'], r * 0.35, r * 1.6, 1, 1.8); this.dust(x, z, 12, r * 0.8, r * 2); this.spark(x, 2, z, 30, ['#ffb347', '#8f8474', '#6d5442'], 13, 0.22, 0.8); this.ring(x, z, r * 2.2, '#fff1d0', 0.7); this.shake = Math.max(this.shake, 0.6); }

  // Persistent areas, keyed by server id
  setZones(list) {
    const live = new Set();
    for (const [id, type, x, z, r, , left] of list) {
      live.add(id); let q = this.zones.get(id);
      if (!q) {
        const c = { fire: '#ff7a1c', heal: '#7be38a', storm: '#7fdcff', smoke: '#e2e2df' }[type], g = new THREE.Group(); g.position.set(x, groundY(x, z) + 0.08, z);
        const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.15, r, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: type === 'smoke' ? 0.35 : 0.8, depthWrite: false })), fill = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: type === 'fire' ? '#3a1d10' : c, transparent: true, opacity: type === 'fire' ? 0.45 : type === 'smoke' ? 0.15 : 0.18, depthWrite: false }));
        g.add(ring, fill); this.scene.add(g); q = { g, type, x, z, r, next: 0, ring, born: performance.now() / 1000 }; this.zones.set(id, q);
        if (type === 'smoke') for (let i = 0; i < 26; i++) this.smokeCard(q, 0.4 + Math.random() * 0.6, true); // burst out at once
        if (type === 'fire') { this.boom(x, z, 2.2); for (let i = 0; i < 18; i++) this.flameCard(q); }
      } q.left = left;
    }
    for (const [id, q] of this.zones) if (!live.has(id)) { this.scene.remove(q.g); this.zones.delete(id); }
  }
  smokeCard(q, k = 1, burst = false) {
    const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * q.r * (burst ? 0.5 : 0.85);
    this.cards.add({ sheet: 'smoke', x: q.x + Math.cos(a) * d, y: rnd(0.8, 2.6), z: q.z + Math.sin(a) * d, vx: Math.cos(a) * (burst ? rnd(2, 5) : 0.3), vz: Math.sin(a) * (burst ? rnd(2, 5) : 0.3), vy: rnd(0.1, 0.4), size: rnd(3.6, 5.2) * k + 1, grow: 0.25, life: rnd(2.4, 3.4), drag: 1.4, fadeIn: 0.25, color: ['#ffffff', '#eef0f0', '#dadcdc'][(Math.random() * 3) | 0] });
  }
  flameCard(q) {
    const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * q.r * 0.9, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, s = rnd(1.4, 2.6) * (1 - d / q.r * 0.4);
    this.cards.add({ sheet: 'fire', x, y: s * 0.42, z, size: s, life: rnd(0.7, 1.2), fps: rnd(10, 15), phase: rnd(0, 8), rot: rnd(-0.15, 0.15), fadeIn: 0.12, vy: 0.3 });
  }
  update(dt, t, camera) {
    this.shake = Math.max(0, this.shake - dt * 1.6);
    for (const q of this.zones.values()) if (t > q.next) {
      const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * q.r * 0.95, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d;
      if (q.type === 'fire') {
        q.next = t + 0.05; this.flameCard(q);
        if (Math.random() < 0.5) this.glow.add({ sheet: 'ember', x, y: 0.5, z, vy: rnd(2, 4), vx: rnd(-0.5, 0.5), vz: rnd(-0.5, 0.5), size: rnd(0.2, 0.35), life: rnd(0.6, 1.1), fade: 1, color: '#ffffff' });
        if (Math.random() < 0.25) this.cards.add({ sheet: 'smoke', x, y: 2.5, z, vy: rnd(1, 2), size: rnd(1.6, 2.6), grow: 0.8, life: rnd(1, 1.5), color: '#6b605a', alpha: 0.75, fadeIn: 0.2 });
      } else if (q.type === 'smoke') { q.next = t + 0.09; this.smokeCard(q, Math.min(1, (q.left || 9) / 3)); }
      else if (q.type === 'heal') { q.next = t + 0.05; this.sparks.add({ x, y: 0.1, z, vy: rnd(1.5, 3), size: rnd(0.1, 0.2), life: rnd(0.6, 1), c: ['#7be38a', '#d6ffd9'][(Math.random() * 2) | 0], drag: 0.3 }); }
      else if (q.type === 'storm') { q.next = t + 0.15; this.zap(x, 0.5, z, 1.4, 1); }
      else q.next = t + 1;
      if (q.type === 'fire') q.ring.material.opacity = 0.5 + Math.sin(t * 9) * 0.2;
    }
    for (const q of this.temp) { q.age += dt; if (q.age < q.life) q.fn(q.age / q.life); else { this.scene.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.dispose(); q.done = true; } }
    this.temp = this.temp.filter((q) => !q.done); this.sparks.update(dt); this.cards.update(dt, camera); this.glow.update(dt, camera);
  }
}
