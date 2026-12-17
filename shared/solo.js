// A match for one person and nine bots. It starts when you join and pauses while the page is hidden.
import { Room, receive } from './room.js';
export function solo(post) {
  const room = new Room('solo'), c = { ws: { readyState: 1, bufferedAmount: 0, send: post }, name: 'Survivor', hero: null };
  room.stop(); room.clients.add(c); post(JSON.stringify(room.lobby()));
  return (m) => {
    if (m === 'pause') room.stop(); else if (m === 'resume') { if (c.hero) room.start(); } else { receive(room, c, m); if (c.hero) room.start(); }
  };
}
