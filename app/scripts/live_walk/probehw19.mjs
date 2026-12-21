// hw19r1 probe: served asset names, /api/defaults (scalars) and the App's sessions, so the row walks know which session to open.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from './walklib.mjs';
const a = args(); const browser = await launch(); const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const out = {};
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
out.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
const d = await (await page.request.get(APP + '/api/defaults')).json().catch(() => ({}));
out.defaults = Object.fromEntries(Object.entries(d).filter(([k, v]) => typeof v !== 'object' && !/token|secret/i.test(k)));
out.modelAccess = d.modelAccess || null;
const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&all=1`;
const s = await page.request.get(APP + '/api/inspire/sessions?' + q); out.sessionsStatus = s.status();
const t = await s.text(); out.sessionsHead = t.slice(0, 3000);
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
await browser.close();
