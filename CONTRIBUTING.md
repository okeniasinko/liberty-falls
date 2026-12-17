# Working on Liberty Falls together

Everyone edits their own copy, and GitHub combines the changes.

## Set up once

1. Install [Node.js](https://nodejs.org) 22 or newer and [Git](https://git-scm.com).
2. Copy the project and start it:

```powershell
git clone https://github.com/okeniasinko/liberty-falls.git
cd liberty-falls
npm install
npm run dev
```

Open http://localhost:4173. The match restarts by itself when you change `shared/` or `server/`. Refresh the page after changing `client/` or `shared/`.

## Each change

```powershell
git switch main
git pull
git switch -c my-change
# edit, play, then:
npm test
git add -A
git commit -m "Say what changed"
git push -u origin my-change
```

Then open a pull request on GitHub. The tests run by themselves. When they pass and someone has looked at it, merge it into `main`.

## Avoid clashes

- Make small changes and merge them often.
- Tell each other which area you are on. These can be edited at the same time without getting in each other's way:

| Area | Files |
|---|---|
| Balance numbers | `shared/config.js` |
| Map layout | `shared/map.js` |
| Rules and fights | `shared/sim.js` |
| Bots | `shared/bots.js` |
| Characters, buildings, scenery, effects | `client/world/` |
| Screens and buttons | `client/hud.js`, `client/index.html`, `client/style.css` |
| Sound | `client/audio.js` |

- Don't commit `play/` or `site/`. They are built from the rest.

## Going live

Merging does not change the public website. The owner of the Cloudflare account updates it from `main` with `npm run deploy`.
