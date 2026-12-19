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
    const bulk = page.getByRole('button', { name: /^Calculate value for 1$/ }).first();
    await bulk.waitFor({ timeout: 30000 }); await bulk.click(); row.clicks.push('Calculate value for 1');
    await dlg(page).waitFor({ timeout: 30000 }); await page.waitForTimeout(3000);
    const seen = [];
    for (let k = 0; k < 4; k++) {
      const t = await dlg(page).innerText().catch(() => '');
      seen.push((await dlg(page).locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null)) || '?');
      const hit = BANNED.filter((r) => r.test(t)).map(String);
      if (hit.length) { row.found = hit; break; }
      const next = dlg(page).getByRole('button', { name: /^Next/ }).first();
      if (!(await next.count()) || (await next.isDisabled().catch(() => true))) break;
      if (seen.at(-1) === 'scope:choice') await dlg(page).locator('[data-scope-choice=all]').first().click().catch(() => {});
      await next.click(); row.clicks.push('Next'); await page.waitForTimeout(2500);
    }
    row.pages = seen; row.title = (await dlg(page).locator('#calculate-value-title').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    await page.screenshot({ path: `${a.out}/shots/REQ-473_${viewport}.png` }).catch(() => {});
    row.rag = !row.found && row.title ? 'PASS' : 'FAIL';
  } catch (err) { row.error = String(err.message).split('\n')[0].slice(0, 300); await page.screenshot({ path: `${a.out}/shots/REQ-473_${viewport}.png` }).catch(() => {}); }
  Object.assign(row, since(ctx.log, m));
  if (row.consoleErrors?.length || row.pageErrors?.length || row.badResponses?.length) row.rag = 'FAIL';
  res.rows.push(row); res.save();
  await ctx.context.close();
}
await browser.close();
