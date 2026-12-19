// REQ-473: the value dialog opened from the bulk bar ("Calculate value for 1") has no By group, no movement options and no
// "How does your business measure the value of each record?" step; the value is over all records.
// Usage: --session ID [--expect index-HASH.js]. Rows REQ-473 per viewport (desktop, laptop), shot shots/REQ-473_<viewport>.png. Read only: no Next past the first pages that run a model call.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'REQ-473' });
const browser = await launch();
const dlg = (p) => p.locator('[role=dialog]');
const BANNED = [/By group/i, /movement/i, /How does your business measure the value of each record/i];
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  const row = { id: 'REQ-473', viewport, rag: 'FAIL', clicks: [] };
  const m = mark(ctx.log);
  try {
    const html = await (await ctx.context.request.get(APP + '/')).text();
    row.servedAssets = [...new Set(html.match(/assets\/[A-Za-z0-9_.-]+\.js/g) || [])];
    row.hashMatch = !!a.expect && row.servedAssets.some((s) => s.includes(String(a.expect)));
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const boxes = page.getByRole('checkbox', { name: /^Select (?!all$)/ });
    await boxes.first().waitFor({ timeout: 90000 }); await settle(page, 3000);
    await boxes.first().check(); row.clicks.push('tick first use case');
    // (1) the bulk dialog "Calculate value for 1": scope chooser, checked for the banned strings, then Cancel
    const bulk = page.getByRole('button', { name: /^Calculate value for 1$/ }).first();
    if (await bulk.count()) {
      await bulk.click(); row.clicks.push('Calculate value for 1');
      await dlg(page).waitFor({ timeout: 30000 });
      const bt = await dlg(page).innerText(); row.bulkDialog = bt.replace(/\s+/g, ' ').slice(0, 200);
      const bh = BANNED.filter((r) => r.test(bt)).map(String); if (bh.length) row.found = bh;
      await dlg(page).getByRole('button', { name: /^Cancel$/ }).click(); row.clicks.push('Cancel'); await page.waitForTimeout(1000);
    } else row.bulkNote = 'no Calculate value for 1 button (a value run is going)';
    // (2) the wizard: the row's value button, Recalculate when the row already has a value, then every page up to Kinds
    await boxes.first().uncheck().catch(() => {});
    const btn = page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
    await btn.click(); row.clicks.push('row value button'); await dlg(page).waitFor({ timeout: 30000 });
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); row.clicks.push('Recalculate'); await page.waitForTimeout(3000); }
    const seen = [];
    for (let k = 0; k < 8; k++) {
      const t = await dlg(page).innerText().catch(() => '');
      const pg = (await dlg(page).locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null)) || '?';
      seen.push(pg);
      const hit = BANNED.filter((r) => r.test(t)).map(String);
      if (hit.length) { row.found = [...(row.found || []), ...hit]; break; }
      if (pg === 'kinds') break;
      if (pg === 'scope:choice') await dlg(page).locator('[data-scope-choice=all]').first().click().catch(() => {});
      const next = dlg(page).getByRole('button', { name: /^Next/ }).first();
      for (let w = 0; w < 40 && (await next.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await next.count())) break;
      await next.click(); row.clicks.push('Next'); await page.waitForTimeout(2500);
    }
    row.pages = seen; row.title = (await dlg(page).locator('#calculate-value-title').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    await page.screenshot({ path: `${a.out}/shots/REQ-473_${viewport}.png` }).catch(() => {});
    row.rag = !row.found && seen.length && seen.at(-1) === 'kinds' ? 'PASS' : 'FAIL';
  } catch (err) { row.error = String(err.message).split('\n')[0].slice(0, 300); await page.screenshot({ path: `${a.out}/shots/REQ-473_${viewport}.png` }).catch(() => {}); }
  Object.assign(row, since(ctx.log, m));
  if (row.consoleErrors?.length || row.pageErrors?.length || row.badResponses?.length) row.rag = 'FAIL';
  res.rows.push(row); res.save();
  await ctx.context.close();
}
await browser.close();
