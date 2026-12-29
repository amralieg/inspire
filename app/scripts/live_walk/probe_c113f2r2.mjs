// c113f2r2 probe: served asset hash, session list and per-session MVP/App facts of the installed App. Read-only.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'probe-c113f2r2' });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
const get = (u) => page.evaluate(async (u) => { const r = await fetch(u); const t = await r.text(); return { s: r.status, b: t.slice(0, 6000) }; }, u);
const d = await page.evaluate(async () => (await (await fetch('/api/defaults')).json().catch(() => ({}))));
const sessions = await get('/api/inspire/sessions?' + new URLSearchParams({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId }));
const apps = await get('/api/app');
console.log('DEFAULTS', JSON.stringify(d).slice(0, 600)); console.log('APPINFO', JSON.stringify(apps).slice(0, 800));
res.meta = { assets, sessions, console: log.consoleErrors, bad: log.badResponses };
res.save(); console.log('ASSETS', assets.join(' ')); console.log('SESSIONS', JSON.stringify(sessions).slice(0, 5900));
await page.screenshot({ path: `${out}/shots/probe_home.png` });
await browser.close();
