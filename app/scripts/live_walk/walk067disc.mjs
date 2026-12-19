// REQ-067 discovery + value walk: per viewport, open /#/start and the Review list (or one session), record served asset hashes, console/page errors, 4xx/5xx and the value/currency API bodies.
// Usage: [--session <run id>]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out; const session = a.session || '';
const res = results(out, { walk: 'walk067disc' });
const browser = await launch();
const routes = [['START', '/#/start'], ['REVIEWLIST', '/#/review']].concat(session ? [['REVIEW', `/#/review/${session}`]] : []);
for (const viewport of ['desktop', 'laptop']) {
  for (const [id, route] of routes) {
    const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
    const row = { id: `R067_${id}`, viewport, route, api: [] };
    const m = mark(log);
    page.on('response', async (r) => {
      try {
        const u = new URL(r.url());
        if (u.host === new URL(APP).host && u.pathname.startsWith('/api') && (r.headers()['content-type'] || '').includes('json')) {
          const body = await r.text().catch(() => '');
          row.api.push({ path: u.pathname + u.search, status: r.status(), body: body.slice(0, 1500) });
        }
      } catch (e) { /* ignore */ }
    });
    try {
      await page.goto(APP + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await settle(page, 7000);
      row.text = (await page.locator('body').innerText()).slice(0, 5000);
      row.links = await page.evaluate(() => [...document.querySelectorAll('a[href*="#/"]')].map((x) => x.getAttribute('href')).slice(0, 40));
      row.shot = `shots/R067_${id}_${viewport}.png`;
      await page.screenshot({ path: `${out}/${row.shot}`, fullPage: false });
      row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.src.split('/').pop()));
    } catch (e) { row.error = String(e.message).slice(0, 400); }
    Object.assign(row, since(log, m));
    row.clean = !row.error && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length;
    res.rows.push(row);
    console.log(`${id} ${viewport} clean=${row.clean} api=${row.api.length} assets=${(row.assets || []).join(',')}`);
    await context.close();
  }
}
res.save(); await browser.close();
