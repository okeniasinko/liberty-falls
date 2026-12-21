# Liberty Falls

A 5v5 territory MOBA in a ruined, overgrown city. It runs in the browser. Bots fill every empty seat.

## Play

**Online:** https://liberty-falls.okeniasinko.workers.dev. Choose "Play with friends", then "Copy invite" and send the link. Anyone with the address can play.

**Offline, you and nine bots:** run `npm install` and `npm run pack` once, then double-click `play/index.html`. Nothing to start after that. The match pauses when you switch tabs.

**With friends on your network:** run `npm install` once, then `npm start`, and open http://localhost:4173. Friends use the second address it prints (Windows may ask to allow Node through the firewall). For a private match, everyone adds `?room=any-name` to the address.

| Input | Action |
|---|---|
| WASD | Move |
| Mouse, hold left | Aim and attack |
| X | Reload (also automatic when the magazine is empty) |
| Space | Dodge |
| R or right button | Ultimate |
| E (hold) | Deliver, repair, rebuild or upgrade |
| 1 to 6 | Tap to assemble a gadget, hold to aim, release to throw |
| Q / V | Swap weapon / repair weapon |
| B / C / Tab / H | Recall / workbench / scoreboard / help |
| Click the minimap | Look anywhere on the map. Move to come back |

Phones get a joystick and buttons. Add `?touch` to see them on a computer.

## Change things

Working with other people? Start with [CONTRIBUTING.md](CONTRIBUTING.md).

- `shared/config.js` holds every balance number: weapons and magazines, gadgets, workbench items, home healing.
- `shared/map.js` is the map from the pencil sketch. One half is written down and the other is the same half turned 180 degrees.
- `shared/sim.js` holds the rules, `shared/bots.js` the bots.
- `server/` runs matches, and `client/` draws them. `client/icons.js` has the colour icons, `client/world/sprites.js` the painted smoke, fire and explosion frames.
- `server/worker.js` and `wrangler.jsonc` run the public website on Cloudflare. Idle players are released after 3 minutes to save the daily allowance.
- `docs/GAME_DESIGN.md` explains the design and the choices still open.

```powershell
npm run deploy         # rebuild and update the public website (ends matches in progress)
npm run pack           # rebuild play/ and site/ without publishing
npm test               # rules and server checks
npm run simulate -- 10 # play 10 bot matches at full speed and print balance numbers
npm run statue         # rebuild the statue model
```

Use `npm run dev` while editing: it restarts the server when `shared/` or `server/` change. `npm run deploy` only works for the owner of the Cloudflare account.
