// REQ-E2E-01 pre-check: served asset hash, /api/defaults (wizard skipped), recent Discover sessions and their tables. Read-only.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args();
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
const get = (p) => page.evaluate(async (u) => { const r = await fetch(u); return { status: r.status, body: (await r.text()).slice(0, 60000) }; }, p);
const defaults = await get('/api/defaults');
const sessions = await get('/api/inspire/sessions');
writeFileSync(`${a.out}/precheck.json`, JSON.stringify({ assets, defaults, sessions }, null, 1));
console.log('ASSETS', assets.join(' '));
console.log('DEFAULTS', defaults.status, defaults.body.slice(0, 600));
console.log('SESSIONS', sessions.status, sessions.body.slice(0, 3000));
await browser.close();
