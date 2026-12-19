// REQ-067: value charts and KPIs on /#/start and /#/review keep currencies apart. Dumps page text and value API bodies per viewport; verdicts are read from them.
// Usage: --session <run id>
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'walk067' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  for (const [id, route] of [['START', '/#/start'], ['REVIEW', `/#/review/${session}`]]) {
    const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
    const row = { id: `R067_${id}`, viewport, route, api: [] };
    const m = mark(log);
    page.on('response', async (r) => {
      try {
        const u = new URL(r.url());
        if (u.host === new URL(APP).host && /value|total|currenc|kpi|chart|summary/i.test(u.pathname) && (r.headers()['content-type'] || '').includes('json')) row.api.push({ path: u.pathname + u.search, status: r.status(), body: (await r.text()).slice(0, 60000) });
      } catch (e) { /* ignore */ }
    });
    try {
      await page.goto(APP + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await settle(page, 6000);
      row.text = (await page.locator('body').innerText()).slice(0, 6000);
      row.shot = `shots/R067_${id}_${viewport}.png`;
      await page.screenshot({ path: `${out}/${row.shot}`, fullPage: true });
      row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.src.split('/').pop()));
    } catch (e) { row.error = String(e.message).slice(0, 400); }
    Object.assign(row, since(log, m));
    row.clean = !row.error && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length;
    res.rows.push(row);
    console.log(`${id} ${viewport} clean=${row.clean} api=${row.api.length}`);
    await context.close();
  }
}
res.save(); await browser.close();
