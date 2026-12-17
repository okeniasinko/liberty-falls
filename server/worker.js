// Online matches on Cloudflare. Each room code gets one object that runs the same match code as everything else.
import { DurableObject } from 'cloudflare:workers';
import { Room, receive } from '../shared/room.js';

const MAX_PEOPLE = 16, IDLE = 180e3, MENU_IDLE = 600e3, MAX_MSG = 2000, MAX_RATE = 450; // messages per 10 seconds

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('origin'), m = /^\/api\/play\/([A-Z]{5})$/.exec(url.pathname);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!m) return new Response('Not found', { status: 404 });
    if (from !== url.origin) return new Response('Wrong site', { status: 403 });
    if (req.headers.get('upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 });
    return env.ROOMS.getByName(m[1]).fetch(req);
  },
};

export class MatchRoom extends DurableObject {
  async fetch(req) {
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    if (!this.room) { const r = this.room = new Room(new URL(req.url).pathname.slice(-5), () => { if (this.room === r) this.room = null; clearInterval(this.watch); this.watch = 0; }); r.stop(); }
    const room = this.room;
    if (room.clients.size >= MAX_PEOPLE) { ws.close(4009, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    const c = { ws: { bufferedAmount: 0, get readyState() { return ws.readyState; }, send(s) { try { ws.send(s); } catch { /* closing */ } } }, raw: ws, name: 'Survivor', hero: null, seen: Date.now(), n: 0, since: Date.now() };
    const gone = () => { if (!room.clients.has(c)) return; room.drop(c); this.pace(room); };
    room.clients.add(c); this.watch ||= setInterval(() => this.sweep(), 10e3);
    ws.addEventListener('message', ({ data }) => {
      if (typeof data !== 'string' || data.length > MAX_MSG || !room.clients.has(c)) return;
      const now = Date.now(); if (now - c.since > 10e3) { c.since = now; c.n = 0; } if (++c.n > MAX_RATE) { ws.close(4010, 'too fast'); gone(); return; }
      if (receive(room, c, data)) c.seen = now;
      this.pace(room);
    });
    ws.addEventListener('close', () => { try { ws.close(); } catch { /* already closed */ } gone(); }); ws.addEventListener('error', gone);
    c.ws.send(JSON.stringify(room.lobby()));
    return new Response(null, { status: 101, webSocket: client });
  }
  pace(room) { if ([...room.clients].some((c) => c.hero)) room.start(); else room.stop(); } // no match runs while everyone is still choosing
  sweep() { // people who walked away would keep the match, and its daily allowance, running
    const room = this.room; if (!room) return;
    for (const c of [...room.clients]) if (Date.now() - c.seen > (c.hero ? IDLE : MENU_IDLE)) { c.raw.close(4008, 'idle'); room.drop(c); this.pace(room); }
  }
}
