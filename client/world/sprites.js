// Hand-painted, frame-by-frame effects: smoke that billows and breaks apart, licking flames, explosions, dust and sparks.
// The frames are painted once into one texture when the game starts, in the style of 2D game effect sheets,
// then drawn as camera-facing cards so they read like a cartoon rather than floating boxes.
import * as THREE from 'three';

const CELL = 128, GRID = 8;
export const SHEETS = { // first cell and number of frames
  smoke: [0, 16], fire: [16, 8], boom: [24, 8], dust: [32, 8], star: [40, 4], zap: [44, 4], glow: [48, 1], ring: [49, 1], ember: [50, 1],
};
const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

function circleSet(g, list, grow = 0, color) { g.fillStyle = color; g.beginPath(); for (const [x, y, r] of list) { g.moveTo(x + r + grow, y); g.arc(x, y, Math.max(0.5, r + grow), 0, 7); } g.fill(); }

// Smoke after the cel-shaded puff sheet: grows, glows white at the start, then tears into wisps and fades.
function paintPuff(g, p, seed, pal) {
  const r = rng(seed), n = 9, blobs = [];
  for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * 26; blobs.push([Math.cos(a) * d, Math.sin(a) * d * 0.8 - 4, 14 + r() * 16, a]); }
  const grow = Math.min(1, p / 0.3), split = Math.max(0, (p - 0.45) / 0.55), s = (0.35 + grow * 0.65) * (1 - split * 0.35);
  const list = blobs.map(([x, y, rr, a]) => [64 + (x + Math.cos(a) * split * 24) * s, 66 + (y + Math.sin(a) * split * 18 - split * 10) * s, rr * s * (1 - split * 0.55)]);
  circleSet(g, list, 3, pal[0]); circleSet(g, list, 0, pal[1]);
  circleSet(g, list.map(([x, y, rr]) => [x - rr * 0.22, y - rr * 0.26, rr * 0.7]), 0, pal[2]);
  if (p < 0.5) { g.globalAlpha = 1 - p * 2; circleSet(g, list.slice(0, 4).map(([x, y, rr]) => [x - rr * 0.1, y - rr * 0.15, rr * 0.55]), 0, pal[3]); g.globalAlpha = 1; }
  if (split > 0) { // holes eat the cloud away
    g.globalCompositeOperation = 'destination-out'; const h = rng(seed + 7);
    for (let i = 0; i < 4 + split * 14; i++) { g.beginPath(); g.arc(64 + (h() - 0.5) * 100 * s, 66 + (h() - 0.5) * 80 * s, (6 + h() * 14) * split * 1.4, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
}

// A flame tongue after the cartoon fire sheet: dark red rim, orange body, yellow heart, a few loose licks above.
function paintFlame(g, i) {
  const w = Math.sin(i / 8 * 6.283), w2 = Math.cos(i / 8 * 6.283 * 2);
  const tongue = (sx, k, col, blur) => {
    g.save(); g.translate(64, 118); g.scale(sx, sx); g.shadowColor = blur ? '#ff5a1a' : 'transparent'; g.shadowBlur = blur || 0;
    g.fillStyle = col; g.beginPath(); g.moveTo(-34 * k, 0);
    g.bezierCurveTo(-46 * k, -38, -18 + w * 10, -56, -6 + w * 18, -96 * k - w2 * 6);
    g.bezierCurveTo(4 + w * 10, -70, 30 * k, -58 + w2 * 6, 36 * k, -26);
    g.bezierCurveTo(40 * k, -8, 22 * k, 2, 0, 2); g.closePath(); g.fill(); g.restore();
  };
  tongue(1, 1, '#c23a1c', 14); tongue(0.94, 0.96, '#ff8a22', 0); tongue(0.72, 0.9, '#ffc23a', 0); tongue(0.44, 0.85, '#fff1a8', 0);
  g.fillStyle = '#ffb02a'; for (let k = 0; k < 3; k++) { const y = 30 - ((i * 9 + k * 25) % 30), x = 64 + Math.sin(i + k * 2) * 18; g.beginPath(); g.ellipse(x, y + 6, 5 - k, 8 - k * 2, w * 0.4, 0, 7); g.fill(); }
}

function paintBoom(g, i) {
  const p = i / 7, R = 18 + p * 42;
  if (p < 0.45) { // flash star
    g.fillStyle = '#fff6c8'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, rr = k % 2 ? R * 0.55 : R * (1.25 - p); g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.fill();
  }
  const fire = [[0, 0, R], [R * 0.45, -R * 0.2, R * 0.6], [-R * 0.5, -R * 0.1, R * 0.55], [0, -R * 0.45, R * 0.6], [R * 0.2, R * 0.35, R * 0.5]].map(([x, y, r]) => [64 + x, 64 + y, r]);
  const smoke = p > 0.35, k = smoke ? (p - 0.35) / 0.65 : 0;
  circleSet(g, fire, 3, smoke ? '#3e3433' : '#c23a1c');
  circleSet(g, fire, 0, smoke ? `rgb(${110 - k * 30},${96 - k * 26},${90 - k * 24})` : '#ff8a22');
  if (!smoke || k < 0.5) { g.globalAlpha = 1 - k * 2; circleSet(g, fire.map(([x, y, r]) => [x - r * 0.15, y - r * 0.2, r * 0.65]), 0, '#ffc23a'); circleSet(g, fire.slice(0, 2).map(([x, y, r]) => [x - r * 0.2, y - r * 0.3, r * 0.35]), 0, '#fff6c8'); g.globalAlpha = 1; }
  if (smoke) { g.globalCompositeOperation = 'destination-out'; const h = rng(77 + i); for (let j = 0; j < k * 16; j++) { g.beginPath(); g.arc(64 + (h() - 0.5) * R * 2, 64 + (h() - 0.5) * R * 2, 4 + h() * 12 * k, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; }
}

function paintStar(g, i) {
  const c = ['#fff8d8', '#ffe08a', '#fff', '#ffd35a'][i]; g.shadowColor = '#ffcf4d'; g.shadowBlur = 18; g.fillStyle = c; g.beginPath();
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + i * 0.3, rr = k % 2 ? 10 : 52 - i * 6; g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.fill(); g.shadowBlur = 0;
}
function paintZap(g, i) {
  const r = rng(31 + i * 13); g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [[9, '#2b8fd6'], [4, '#9ff4ff'], [1.5, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; const q = rng(31 + i * 13); for (let b = 0; b < 3; b++) { g.beginPath(); let x = 64, y = 64; g.moveTo(x, y); const a = q() * 6.28; for (let s = 0; s < 5; s++) { x += Math.cos(a) * 11 + (q() - 0.5) * 20; y += Math.sin(a) * 11 + (q() - 0.5) * 20; g.lineTo(x, y); } g.stroke(); } }
  void r;
}
function paintGlow(g) { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
function paintRing(g) { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.stroke(); g.globalAlpha = 1; }
function paintEmber(g) { g.shadowColor = '#ff8a22'; g.shadowBlur = 16; g.fillStyle = '#ffd35a'; g.beginPath(); g.ellipse(64, 64, 14, 22, 0.3, 0, 7); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(62, 60, 6, 10, 0.3, 0, 7); g.fill(); }

let atlas = null;
export function spriteAtlas() {
  if (atlas) return atlas;
  const c = document.createElement('canvas'); c.width = c.height = CELL * GRID; const g = c.getContext('2d');
  const cell = (n, f) => { g.save(); g.translate((n % GRID) * CELL, Math.floor(n / GRID) * CELL); g.beginPath(); g.rect(0, 0, CELL, CELL); g.clip(); f(g); g.restore(); };
  const SMOKE = ['#6d7176', '#b7bbbd', '#dde0df', '#ffffff'], DUST = ['#7d6247', '#c4a57c', '#e3cca6', '#fff3dc'];
  for (let i = 0; i < 16; i++) cell(SHEETS.smoke[0] + i, (q) => paintPuff(q, i / 15, 11, SMOKE));
  for (let i = 0; i < 8; i++) cell(SHEETS.fire[0] + i, (q) => paintFlame(q, i));
  for (let i = 0; i < 8; i++) cell(SHEETS.boom[0] + i, (q) => paintBoom(q, i));
  for (let i = 0; i < 8; i++) cell(SHEETS.dust[0] + i, (q) => paintPuff(q, i / 7, 5, DUST));
  for (let i = 0; i < 4; i++) cell(SHEETS.star[0] + i, (q) => paintStar(q, i));
  for (let i = 0; i < 4; i++) cell(SHEETS.zap[0] + i, (q) => paintZap(q, i));
  cell(SHEETS.glow[0], paintGlow); cell(SHEETS.ring[0], paintRing); cell(SHEETS.ember[0], paintEmber);
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; return atlas;
}

const VERT = /* glsl */`
attribute vec3 iPos; attribute vec4 iData; attribute vec4 iColor; varying vec2 vUv; varying vec4 vColor;
void main(){
  float size=iData.x, frame=iData.y, rot=iData.z; vec4 mv=modelViewMatrix*vec4(iPos,1.);
  float c=cos(rot), s=sin(rot); vec2 p=vec2(position.x*c-position.y*s, position.x*s+position.y*c); mv.xy+=p*size;
  gl_Position=projectionMatrix*mv;
  vec2 cell=vec2(mod(frame,${GRID}.), floor(frame/${GRID}.)); vUv=vec2((cell.x+uv.x)/${GRID}., 1.-(cell.y+1.-uv.y)/${GRID}.); vColor=iColor;
}`;
const FRAG = /* glsl */`
uniform sampler2D uMap; varying vec2 vUv; varying vec4 vColor;
void main(){ vec4 t=texture2D(uMap,vUv); t.rgb*=vColor.rgb; t.a*=vColor.a; if(t.a<0.02) discard; gl_FragColor=t;
  #include <colorspace_fragment>
}`;

// One batch of camera-facing cards. Sorted back to front so overlapping smoke layers properly.
export class SpritePool {
  constructor(scene, max = 1400, additive = false) {
    this.max = max; this.p = []; const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.data = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    for (const a of [this.pos, this.data, this.col]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.pos); g.setAttribute('iData', this.data); g.setAttribute('iColor', this.col); g.instanceCount = 0; this.g = g;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uMap: { value: spriteAtlas() } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 6 : 5; scene.add(this.mesh); this.c = new THREE.Color();
  }
  // o: x y z, size, life, sheet, and optionally vx vy vz, grow, drag, g (gravity), fps (looping sheets), rot, vr, color, alpha, fadeIn
  add(o) {
    if (this.p.length >= this.max) this.p.shift();
    this.p.push({ vx: 0, vy: 0, vz: 0, grow: 0, drag: 1, g: 0, rot: Math.random() * 6.28, vr: 0, alpha: 1, color: '#ffffff', fadeIn: 0.08, age: 0, ...o });
  }
  update(dt, camera) {
    const keep = [], v = new THREE.Vector3(), M = camera.matrixWorldInverse;
    for (const p of this.p) {
      p.age += dt; if (p.age >= p.life) continue; keep.push(p);
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
      p.d = v.set(p.x, p.y, p.z).applyMatrix4(M).z;
    }
    keep.sort((a, b) => a.d - b.d); this.p = keep;
    const P = this.pos.array, D = this.data.array, C = this.col.array;
    keep.forEach((p, i) => {
      const t = p.age / p.life, [start, n] = SHEETS[p.sheet], f = p.fps ? start + (Math.floor(p.age * p.fps + (p.phase || 0)) % n) : start + Math.min(n - 1, Math.floor(t * n));
      const a = p.alpha * Math.min(1, p.age / Math.max(0.001, p.fadeIn)) * (p.fps || p.fade ? Math.min(1, (1 - t) * 3) : 1);
      P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; D[i * 4] = p.size * (1 + p.grow * t); D[i * 4 + 1] = f; D[i * 4 + 2] = p.rot;
      this.c.set(p.color); C[i * 4] = this.c.r; C[i * 4 + 1] = this.c.g; C[i * 4 + 2] = this.c.b; C[i * 4 + 3] = a;
    });
    this.g.instanceCount = keep.length; this.pos.needsUpdate = this.data.needsUpdate = this.col.needsUpdate = true;
  }
}
