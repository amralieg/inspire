// hz13: record the served asset hash of the App and one screenshot per viewport for a row (REQ-1388, REQ-1406 walks).
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop'; const route = a.route || '#/home';
const res = results(out, { walk: 'hz13_hash', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const m = mark(log);
await page.goto(`${process.env.WALK_APP.replace(/\/$/, '')}/${route}`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /\/assets\/index-/.test(u)).map((u) => u.split('/').pop()));
await page.screenshot({ path: `${out}/shots/hash_${VP}.png` });
res.rows.push({ id: `HASH_${VP}`, assets, ...since(log, m) }); res.save(); console.log('ASSETS', JSON.stringify(assets)); await browser.close();
