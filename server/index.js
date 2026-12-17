// Serves the game and runs the matches. Every rule is decided here; browsers only send inputs.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Room, receive } from '../shared/room.js';

const ROOT = normalize(join(fileURLToPath(import.meta.url), '..', '..')), PORT = +process.env.PORT || 4173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml' };
const PUBLIC = ['client', 'shared', join('node_modules', 'three', 'build'), join('node_modules', 'three', 'examples', 'jsm'), join('node_modules', '@fontsource')].map((p) => join(ROOT, p) + sep);

const server = http.createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') path = '/client/index.html';
    const file = normalize(join(ROOT, path));
    if (!PUBLIC.some((p) => file.startsWith(p))) { res.writeHead(404).end(); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
});

const rooms = new Map();
const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', (ws, req) => {
  const code = (new URLSearchParams(req.url.split('?')[1]).get('room') || 'public').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20) || 'public';
  let room = rooms.get(code);
  if (!room) { if (rooms.size >= 40) { ws.close(1013, 'Server full'); return; } rooms.set(code, room = new Room(code, () => rooms.delete(code))); }
  const c = { ws, name: 'Survivor', hero: null }; room.clients.add(c);
  ws.send(JSON.stringify(room.lobby()));
  ws.on('message', (raw) => receive(room, c, raw));
  ws.on('close', () => room.drop(c)); ws.on('error', () => {});
});

server.listen(PORT, () => {
  console.log(`Liberty Falls is running.\n  This computer:  http://localhost:${PORT}`);
  for (const list of Object.values(networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`  Same network:   http://${a.address}:${PORT}`);
  console.log('  Private match:  add ?room=any-name to the address');
});
