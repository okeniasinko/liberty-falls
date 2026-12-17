// Small synthesised sound set, so the game ships without audio files.
let ac, out, noise; let last = {};
import { store } from './store.js';
export let muted = store.get('lf-mute') === '1';
export function setMuted(m) { muted = m; store.set('lf-mute', m ? '1' : '0'); if (out) out.gain.value = m ? 0 : 0.4; }
export function unlock() {
  if (ac) { ac.resume(); return; }
  ac = new AudioContext(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.4; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f0, f1, t, v, type = 'square', at = 0) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); o.connect(g).connect(out); o.start(n); o.stop(n + t); }
function hiss(f, t, v, q = 1, type = 'bandpass', at = 0) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime + at; s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); s.connect(b).connect(g).connect(out); s.start(n, Math.random() * 0.5); s.stop(n + t); }
const arp = (notes, v = 0.16, type = 'triangle', gap = 0.085) => notes.forEach((f, i) => tone(f, f, 0.22, v, type, i * gap));
const S = {
  smg: (v) => { hiss(1900, 0.05, v * 0.5); tone(420, 120, 0.05, v * 0.18); }, nailgun: (v) => { hiss(3200, 0.04, v * 0.5); tone(240, 90, 0.05, v * 0.25); }, syringe: (v) => tone(900, 320, 0.09, v * 0.2, 'sine'), arcwand: (v) => { tone(1200, 190, 0.16, v * 0.16, 'sawtooth'); hiss(4200, 0.1, v * 0.25); },
  hammer: (v) => hiss(500, 0.14, v * 0.6, 0.8), blade: (v) => hiss(2600, 0.11, v * 0.45, 2), rocket: (v) => { hiss(700, 0.3, v * 0.7, 0.6); tone(170, 50, 0.22, v * 0.3); }, laser: (v) => tone(1700, 700, 0.08, v * 0.13, 'sawtooth'), scrapgun: (v) => { hiss(900, 0.2, v * 0.9, 0.5); tone(140, 45, 0.16, v * 0.4); },
  hit: (v) => hiss(1300, 0.04, v * 0.3, 1.5), hurt: () => tone(190, 80, 0.12, 0.22, 'sawtooth'), boom: (v) => { hiss(210, 0.45, v, 0.5, 'lowpass'); tone(95, 30, 0.4, v * 0.6, 'sine'); }, bolt: (v) => { hiss(3600, 0.16, v * 0.5, 0.6); tone(2200, 90, 0.14, v * 0.16, 'sawtooth'); },
  tower: (v) => { tone(260, 90, 0.16, v * 0.3); hiss(800, 0.1, v * 0.4); }, dodge: () => hiss(1100, 0.2, 0.3, 0.7), ult: () => { tone(110, 440, 0.35, 0.22, 'sawtooth'); hiss(500, 0.4, 0.4, 0.6); }, got: () => tone(760, 1140, 0.07, 0.12, 'triangle'), token: () => arp([1180, 1570], 0.12, 'triangle', 0.06), craft: () => { tone(520, 520, 0.05, 0.12); tone(780, 780, 0.08, 0.12, 'square', 0.07); }, deny: () => tone(170, 130, 0.14, 0.13),
  fix: (v) => hiss(2400, 0.05, v * 0.5, 5), lvl: () => arp([523, 659, 784, 1046]), kill: () => arp([392, 523, 784], 0.2, 'sawtooth', 0.07), death: () => arp([330, 262, 196, 131], 0.18, 'sawtooth', 0.13), good: () => arp([523, 784, 1046], 0.15), bad: () => arp([392, 330, 262], 0.16, 'square', 0.12), boss: () => { tone(70, 55, 1.2, 0.4, 'sawtooth'); hiss(180, 1.1, 0.5, 0.5, 'lowpass'); }, heal: (v) => tone(620, 930, 0.12, v * 0.1, 'sine'), win: () => arp([523, 659, 784, 1046, 1318, 1568], 0.2, 'triangle', 0.13), lose: () => arp([392, 349, 311, 262, 196], 0.2, 'triangle', 0.2),
};
export function sfx(name, dist = 0, gap = 0.04) { if (!ac || muted || !S[name]) return; const n = ac.currentTime; if (n - (last[name] || -9) < gap) return; last[name] = n; const v = Math.max(0, 1 - dist / 34) ** 1.5; if (v > 0.03) S[name](v); }
