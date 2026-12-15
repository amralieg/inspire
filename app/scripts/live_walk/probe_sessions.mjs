// Probe: list the sessions of the App (state, phase, ids) and the served asset names.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from './walklib.mjs';
const a = args(); const browser = await launch(); const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
const assets = await ctx.page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
const df = await (await ctx.page.request.get(APP + '/api/defaults')).json();
const q = new URLSearchParams({ inspire_database: df.inspire_database || df.inspireDatabase || '', warehouse_id: df.warehouse_id || df.warehouseId || '', all: '1' });
writeFileSync(`${a.out}/defaults_keys.json`, JSON.stringify(Object.fromEntries(Object.entries(df).filter(([k, v]) => typeof v !== 'object' && !/token|secret/i.test(k)))));
const r = await ctx.page.request.get(APP + '/api/inspire/sessions?' + q); const t = await r.text();
writeFileSync(`${a.out}/sessions.json`, JSON.stringify({ status: r.status(), assets, body: t.slice(0, 60000) }, null, 1));
console.log(r.status(), t.length, assets.join(','));
await browser.close();
