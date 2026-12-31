// w449r1 exploration: home state (setup wizard skipped?) and the list of discovery runs with use cases.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'explore449' });
const browser = await launch();
const { page, context, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const html = await (await context.request.get(APP + '/')).text();
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
const row = { id: 'explore', assets: [...new Set(html.match(/assets\/index-[A-Za-z0-9_.-]+\.js/g) || [])], url: page.url(), text: (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 800) };
row.runs = await page.evaluate(async () => { const r = await fetch('/api/inspire/implement/runs'); return { s: r.status, b: (await r.text()).slice(0, 1500) }; });
await page.screenshot({ path: `${a.out}/shots/explore_home.png` });
res.rows.push(row); res.save(); await browser.close();
