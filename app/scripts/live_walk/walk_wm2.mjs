import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const sessions = String(a.sessions).split(',');
const res = results(out, { walk: 'walk_wm_r01_overview' });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  const { page, log } = ctx; const totals = [];
  page.on('response', (r) => { if (r.url().includes('/api/inspire/value/totals')) totals.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  for (const s of sessions) {
    const m = mark(log); totals.length = 0;
    await page.goto(`${APP}/#/review/${s}`, { waitUntil: 'domcontentloaded' }); await settle(page, 10000);
    const ov = page.getByRole('tab', { name: /overview/i }); if (await ov.count()) { await ov.first().click().catch(() => {}); await settle(page, 4000); }
    await page.screenshot({ path: `${out}/shots/R01_${vp}_overview_${s}.png` });
    res.rows.push({ id: 'R01', page: 'overview', vp, session: s, hasOverviewTab: await ov.count(), totals: [...totals], body: (await page.locator('body').innerText()).slice(0, 400), ...since(log, m) }); res.save();
  }
  await ctx.context.close();
}
await browser.close();
