// tools/pack.mjs sets __SOLO__ for the packed page and __SITE__ for the public website.
// There, a match against bots runs inside the page, so nothing has to be started first.
import { solo } from '../shared/solo.js';
export const SITE = typeof __SITE__ !== 'undefined', PACKED = SITE || typeof __SOLO__ !== 'undefined';

// Looks like a WebSocket to main.js, but the other end is a worker in the same page.
export class SoloSocket {
  constructor() {
    this.readyState = 1; const got = (data) => this.onmessage?.({ data });
    const here = () => { const run = solo((m) => setTimeout(got, 0, m)); this.post = run; };
    try {
      const url = URL.createObjectURL(new Blob([globalThis.__WORKER__], { type: 'text/javascript' })), w = this.worker = new Worker(url), early = []; let up = false;
      w.onmessage = (e) => { up = true; early.length = 0; got(e.data); };
      w.onerror = () => { if (up) return; here(); for (const m of early) this.post(m); }; // workers blocked: run in the page itself
      this.post = (m) => { if (!up) early.push(m); w.postMessage(m); };
    } catch { here(); }
    this.hide = () => this.post(document.hidden ? 'pause' : 'resume'); document.addEventListener('visibilitychange', this.hide);
  }
  send(m) { this.post(m); }
  close() { this.readyState = 3; this.post('pause'); this.worker?.terminate(); document.removeEventListener('visibilitychange', this.hide); }
  addEventListener() {}
}
