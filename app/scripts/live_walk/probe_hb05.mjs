// hb05 probe: served asset hash, and the sessions the App holds (id, state, use-case titles that say forecast).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'probe-hb05' });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
const row = { id: 'PROBE', scripts: await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'))) };
row.sessions = await page.evaluate(async () => { const r = await fetch('/api/inspire/sessions'); const t = await r.text(); return { status: r.status, body: t.slice(0, 6000) }; });
Object.assign(row, log); res.rows.push(row); res.save(); await browser.close();
