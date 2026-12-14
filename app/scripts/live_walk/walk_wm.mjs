// C76 walkmerged R01: value/totals answers 200 (no 403) on Runs and on the Overview of a completed run, per viewport.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'walk_wm_r01' });
const browser = await launch();
const html = await (await (await browser.newContext({ extraHTTPHeaders: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } })).request.get(`${APP}/`)).text();
res.assets = [...new Set([...html.matchAll(/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g)].map((m) => m[0]))].sort(); res.save();
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  const { page, log } = ctx; const totals = [];
  page.on('response', (r) => { if (r.url().includes('/api/inspire/value/totals')) totals.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  // Runs page
  let m = mark(log); totals.length = 0;
  await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 9000);
  await page.screenshot({ path: `${out}/shots/R01_${vp}_runs.png` });
  res.rows.push({ id: 'R01', page: 'runs', vp, totals: [...totals], ...since(log, m) }); res.save();
  // Overview of the first 2 finished runs: click Open on the Runs page
  for (let k = 0; k < 2; k++) {
    m = mark(log); totals.length = 0;
    await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 7000);
    const idx = await page.evaluate((k) => { const h = [...document.querySelectorAll('*')].find((e) => /^Finished \(\d+\)$/.test((e.textContent || '').trim()) && !e.children.length); const bs = [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Open' && h && (h.compareDocumentPosition(b) & 4)); const t = bs[k]; if (!t) return -1; t.setAttribute('data-wmopen', '1'); return 1; }, k);
    const open = page.locator('[data-wmopen="1"]');
    if (idx < 0) { res.rows.push({ id: 'R01', page: 'overview', vp, error: 'no finished run ' + k }); continue; }
    await open.click(); await settle(page, 9000);
    const ov = page.getByRole('tab', { name: /overview/i }); if (await ov.count()) { await ov.first().click().catch(() => {}); await settle(page, 4000); }
    await page.screenshot({ path: `${out}/shots/R01_${vp}_overview_${k}.png` });
    res.rows.push({ id: 'R01', page: 'overview', vp, k, url: page.url().replace(APP, ''), body: (await page.locator('body').innerText()).slice(0, 300), totals: [...totals], ...since(log, m) }); res.save();
  }
  await ctx.context.close();
}
await browser.close();
