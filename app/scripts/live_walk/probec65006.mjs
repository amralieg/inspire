// Read-only probe for walkc65006: served asset names, defaults, every run card on /#/start (id, chips, metric boxes). Args: --out dir
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, APP, launch, openContext, settle } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const H = { Authorization: `Bearer ${process.env.WALK_TOKEN}` };
const get = async (p) => { const r = await fetch(APP + p, { headers: H }); return { status: r.status, text: await r.text() }; };
const idx = await get('/');
const assets = [...idx.text.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]);
const d = await get('/api/defaults'); let defaults = {}; try { defaults = JSON.parse(d.text); } catch { /* not json */ }
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
const runs = await page.evaluate(() => [...document.querySelectorAll('[data-run]')].map((r) => ({ id: r.getAttribute('data-run'), text: r.innerText.replace(/\s+/g, ' ').slice(0, 300), chips: [...r.querySelectorAll('[data-run-chip]')].map((c) => `${c.getAttribute('data-run-chip')}=${c.innerText.replace(/\s+/g, ' ')}`) })));
writeFileSync(`${a.out}/probe.json`, JSON.stringify({ app: APP, idxStatus: idx.status, assets, defaultsStatus: d.status, defaults: { ...defaults }, runs }, null, 1));
console.log('probe', idx.status, d.status, assets.join(','), 'runs', runs.length, JSON.stringify(runs.map((r) => [r.id, r.chips])).slice(0, 3000));
await browser.close();
