// Read-only probe: home page 1440x900 and 1280x800, asset hash, /api/runs list (no writes, no session opened).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probeK' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: `HOME_${viewport}`, viewport };
  const r = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  row.status = r?.status(); await settle(page, 4000);
  row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()));
  row.shot = `shots/HOME_${viewport}.png`; await page.screenshot({ path: `${a.out}/${row.shot}` });
  row.runs = await page.evaluate(async () => { const x = await fetch('/api/runs'); const t = await x.text(); return { status: x.status, body: t.slice(0, 1500) }; });
  Object.assign(row, log); res.rows.push(row); await context.close();
}
await browser.close(); res.save();
