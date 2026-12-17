// npm run pack  ->  play/ opens by double-click (you and bots, no server).  site/ is the public website, which adds matches with friends.
import { build } from 'esbuild';
import fs from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), at = (p) => resolve(root, p.replace(/^\//, ''));
const common = { bundle: true, minify: true, format: 'iife', target: 'es2022', legalComments: 'none', write: false };
const worker = (await build({ ...common, entryPoints: [at('shared/solo-worker.js')] })).outputFiles[0].text;
const statue = fs.readFileSync(at('client/assets/statue.bin')).toString('base64');
const bundle = async (flag) => (await build({ ...common, entryPoints: [at('client/main.js')], define: { [flag]: 'true' }, banner: { js: `globalThis.__WORKER__=${JSON.stringify(worker)};` },
  plugins: [{ name: 'paths', setup(b) {
    b.onResolve({ filter: /^\/(shared|client)\// }, (a) => ({ path: at(a.path) }));
    b.onLoad({ filter: /client[\\/]assets\.js$/ }, () => ({ contents: `export const statueData=async()=>Uint8Array.from(atob(${JSON.stringify(statue)}),c=>c.charCodeAt(0)).buffer;` }));
  } }] })).outputFiles[0].text;

const css = fs.readFileSync(at('client/style.css'), 'utf8').replace(/url\((\/node_modules[^)]+)\)/g, (_, p) => `url(data:font/woff2;base64,${fs.readFileSync(at(p)).toString('base64')})`);
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('index.html changed: ' + a); return s.replace(a, () => b); };
let html = fs.readFileSync(at('client/index.html'), 'utf8').replace(/<script type="importmap">.*?<\/script>\s*/s, '');
html = swap(html, '<link rel="stylesheet" href="/client/style.css">', `<style>\n${css}</style>`);
html = swap(html, '<script type="module" src="/client/main.js"></script>', '<script src="game.js"></script>');
html = swap(html, '<title>Liberty Falls</title>', '<title>Liberty Falls</title>\n<meta name="claude:search" content="A playable 5v5 territory MOBA set in a ruined, overgrown city with a giant fallen Statue of Liberty. One person picks a tank, attacker, power, medic or support hero and plays a full match with nine bots: fight a goblin swarm, slay a dragon, gather supplies, upgrade bases and destroy the enemy Main Base. Cartoon 3D with ink outlines, keyboard and mouse or touch.">');
const SITE = 'https://liberty-falls.okeniasinko.workers.dev/', TEXT = 'Pick a survivor and fight a 5v5 battle for a drowned city. Play with bots, or send friends a link.';
const card = `<meta name="description" content="${TEXT}">\n<meta property="og:title" content="Liberty Falls">\n<meta property="og:description" content="${TEXT}">\n<meta property="og:type" content="website">\n<meta property="og:url" content="${SITE}">\n<meta name="theme-color" content="#2a2230">`;
for (const [dir, flag, page] of [['play', '__SOLO__', html], ['site', '__SITE__', html.replace(/<meta name="claude:search"[^>]*>/, () => card)]]) {
  fs.mkdirSync(at(dir), { recursive: true }); fs.writeFileSync(at(`${dir}/index.html`), page); fs.writeFileSync(at(`${dir}/game.js`), await bundle(flag));
  for (const f of ['index.html', 'game.js']) console.log(`${dir}/${f}`, (fs.statSync(at(`${dir}/${f}`)).size / 1e6).toFixed(2), 'MB');
}
fs.writeFileSync(at('site/_headers'), "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n");
