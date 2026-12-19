// REQ-657 live walk: Overview order is executive summary, then stats, then the value map; no use-case table, no "Suggested build order", no Download Excel on Overview; Download Excel lives on the Use cases tab.
// Usage: --session <run id> (optional; else the first finished run on the Runs page). Screenshots shots/REQ-657_<viewport>.png, one row per viewport in results.json.
import fs from 'node:fs';
import * as lib from './walklib.mjs';

const fail = (f, cond, why) => { if (!cond) f.push(why); return !!cond; };
const nav = (page, re) => page.getByRole('navigation', { name: 'Results sections' }).getByRole('tab', { name: re });
// The page header also holds a stat box (Avg score); the Overview stats are the tiles from the 'Use cases' tile on.
const topStat = (page) => page.locator('[data-stat]').filter({ hasText: /use cases/i }).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY).catch(() => null);
const top = (page, sel) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY).catch(() => null);

async function open(page, a) {
  if (a.session) { await page.goto(`${lib.APP}/#/review/${encodeURIComponent(a.session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); }
  else {
    await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 3000);
    const rows = page.locator('[data-run-row]');
    await rows.first().waitFor({ timeout: 45000 });
    const n = await rows.count();
    for (let i = 0; i < n; i++) {
      if (/running|queued|planned|deferred|failed/.test((await rows.nth(i).innerText()).toLowerCase())) continue;
      await rows.nth(i).click();
      await page.getByRole('button', { name: 'Open', exact: true }).last().click();
      if (await page.locator('[data-use-case-row]').first().waitFor({ timeout: 25000 }).then(() => true, () => false)) break;
      await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
    }
  }
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
  await lib.settle(page, 2000);
}

async function row657(page, outDir, viewport) {
  const f = [];
  await nav(page, /^Overview\b/).click();
  await page.locator('[data-executive-summary]').waitFor({ timeout: 20000 }).catch(() => f.push('Overview did not open'));
  await page.waitForTimeout(2000);
  const ys = { summary: await top(page, '[data-executive-summary]'), stat: await topStat(page), map: await top(page, '[data-value-map]') };
  f.ys = JSON.stringify(ys);
  fail(f, ys.summary != null && ys.stat != null && ys.summary < ys.stat, `executive summary (${ys.summary}) is not above the stats (${ys.stat})`);
  fail(f, ys.stat != null && ys.map != null && ys.stat < ys.map, `stats (${ys.stat}) are not above the value map (${ys.map})`);
  fail(f, (await page.locator('[data-use-case-row]:visible').count()) === 0, 'a use case table/list still shows on Overview');
  const body = await page.locator('body').innerText();
  fail(f, !/build order/i.test(body), 'Overview text still has "Suggested build order"');
  fail(f, (await page.getByRole('button', { name: /Download Excel/ }).count()) === 0, 'Download Excel is still on Overview');
  await page.screenshot({ path: `${outDir}/shots/REQ-657_${viewport}.png`, fullPage: true }).catch(() => {});
  await nav(page, /^Use cases\b/).click();
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
  let dl = page.getByRole('button', { name: /Download Excel/ });
  if (!(await dl.count()) || !(await dl.first().isVisible())) { const adv = page.getByRole('button', { name: /^(Advanced|More filters)/ }); if (await adv.count()) await adv.first().click(); }
  dl = page.getByRole('button', { name: /Download Excel/ }).first();
  if (!fail(f, await dl.isVisible().catch(() => false), 'no visible Download Excel on the Use cases tab')) return f;
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), dl.click()]);
  const p = `${outDir}/dl_${viewport}.xlsx`; await d.saveAs(p);
  const b = fs.readFileSync(p);
  fail(f, b.length > 2000 && b.subarray(0, 2).toString() === 'PK', `downloaded file is not an xlsx (size ${b.length}, magic ${b.subarray(0, 2).toString()})`);
  f.dl = `${d.suggestedFilename()} ${b.length} bytes`;
  return f;
}

const a = lib.args();
const out = a.out || '.';
fs.mkdirSync(`${out}/shots`, { recursive: true });
const res = lib.results(out, { walk: 'REQ-657', title: 'Overview order and Excel download' });
const browser = await lib.launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const row = { id: `REQ-657_${viewport}`, viewport, title: 'REQ-657' };
  const m = lib.mark(log);
  try { await open(page, a); const f = await row657(page, out, viewport); row.failures = [...f]; if (f.ys) row.ys = f.ys; if (f.dl) row.download = f.dl; }
  catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
  row.shot = `shots/REQ-657_${viewport}.png`;
  Object.assign(row, lib.since(log, m));
  row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${row.id} failures=${row.failures.join(' | ')} console=${row.consoleErrors.length} page=${row.pageErrors.length} bad=${row.badResponses.join(',')} ${row.ys || ''} ${row.download || ''}`);
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
