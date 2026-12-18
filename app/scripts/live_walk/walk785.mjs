// REQ-785: Classify step shows "Sorting N items left" with a pace, "Stop and let me choose" settles the rest and Next unlocks. Never launches Discovery.
// Usage: walk785.mjs --out DIR   (Let Inspire find the data: the whole scope is classified, so follow-up calls run)
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'walk785' });
const browser = await launch(); let red = 0;
for (const VP of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
  // Diagnostics: every classify response (partial flag, pending count, ms since start) and a DOM observer that flags a flash of the resting line.
  const t0 = Date.now(); const calls = [];
  page.on('response', async (r) => { if (!r.url().includes('/api/inspire/scope/classify')) return;
    try { const j = await r.json(); const pend = JSON.stringify(j).split('"pending":true').length - 1; calls.push(`+${Math.round((Date.now() - t0) / 1000)}s partial=${j.partial} pending=${pend}`); } catch { calls.push(`+${Math.round((Date.now() - t0) / 1000)}s status=${r.status()}`); } });
  await page.addInitScript(() => { window.__resting = 0; new MutationObserver(() => { if (document.querySelector('[data-tree-resting]')) window.__resting++; }).observe(document, { childList: true, subtree: true }); });
  const row = async (id, desc, fn) => {
    const m = mark(log); let ev = ''; let ok = true;
    try { ev = (await fn()) || ''; } catch (e) { ok = false; ev = `error: ${String(e.message).split('\n')[0].slice(0, 300)}`; }
    const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
    await page.screenshot({ path: `${out}/shots/${id}_${VP}.png` }).catch(() => {});
    const v = ok && !bad ? 'PASS' : 'FAIL'; if (v === 'FAIL') red++;
    res.rows.push({ id: `${id}_${VP}`, verdict: v, desc, evidence: ev, ...d }); res.save(); console.log(id, VP, v, ev, JSON.stringify(d).slice(0, 300));
    return ok;
  };
  const next = page.getByRole('button', { name: 'Next', exact: true });
  const step = async () => { await next.waitFor({ state: 'visible' }); for (let k = 0; k < 90 && !(await next.isEnabled()); k++) await page.waitForTimeout(2000); await next.click(); await settle(page, 2500); };
  let go = await row('REQ-785_01_home', 'open home, record served assets', async () => {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${out}/served_assets_${VP}.txt`, assets.join('\n'));
    await page.getByRole('button', { name: 'Get Started' }).first().waitFor({ state: 'visible', timeout: 20000 });
    return `Get Started visible; assets ${assets.join(',')}`;
  });
  if (go) go = await row('REQ-785_02_classify', 'Get Started, Start New Discovery, Let Inspire find, reach Classify', async () => {
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Walk 785');
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await step(); if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await step(); }
    await page.locator('[data-wiz-kind=find]').click(); await settle(page, 2000);
    for (let k = 0; k < 4 && !(await page.locator('[data-wiz-step=tree]').count()); k++) await step();
    await page.locator('[data-wiz-step=tree]').waitFor({ state: 'visible', timeout: 30000 });
    return 'Classify step open';
  });
  let sawResting = false;
  if (go) go = await row('REQ-785_03_sorting', 'while classifying, "Sorting N items left" with a pace and Stop button show; Next locked', async () => {
    const line = page.locator('[data-tree-resting]');
    try { await line.waitFor({ state: 'visible', timeout: 240000 }); } catch {
      const t = await page.locator('[data-wiz-step=tree]').innerText(); writeFileSync(`${out}/classify_text_${VP}.txt`, t);
      writeFileSync(`${out}/classify_calls_${VP}.txt`, `flash=${await page.evaluate(() => window.__resting)}\n${calls.join('\n')}`);
      throw new Error(`no "Sorting N items left" line within 240 s (calls: ${calls.join(' | ')}); Classify text saved (finished=${await page.locator('[data-tree-totals]').count() > 0})`);
    }
    sawResting = true;
    const txt = (await line.innerText()).replace(/\s+/g, ' ');
    if (!/Sorting \d+ items? left/.test(txt)) throw new Error(`line text: ${txt}`);
    const locked = await next.isDisabled();
    if (!locked) throw new Error(`Next enabled while sorting: ${txt}`);
    await page.screenshot({ path: `${out}/shots/REQ-785_${VP}.png` });
    return `${txt}; Next disabled; Stop button ${await page.getByRole('button', { name: 'Stop and let me choose' }).count()}`;
  });
  if (go) go = await row('REQ-785_04_stop', 'click Stop and let me choose: line goes, totals show, Next unlocks, pending tables left out', async () => {
    await page.getByRole('button', { name: 'Stop and let me choose' }).click(); await settle(page, 1500);
    if (await page.locator('[data-tree-resting]').count()) throw new Error('Sorting line still shown after Stop');
    await page.locator('[data-tree-totals]').waitFor({ state: 'visible', timeout: 15000 });
    const totals = (await page.locator('[data-tree-totals]').innerText()).trim();
    const unlocked = await next.isEnabled().catch(() => false);
    const left = await page.getByText(/not sorted, (left out|kept)/).count();
    writeFileSync(`${out}/classify_after_stop_${VP}.txt`, await page.locator('[data-wiz-step=tree]').innerText());
    if (!unlocked) throw new Error(`Next stays disabled after Stop; totals: ${totals}; reasons: ${await page.locator('[data-tree-min]').allInnerTexts()}`);
    return `totals "${totals}"; Next enabled; "not sorted" reasons visible: ${left}`;
  });
  if (go) await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  await context.close();
}
res.save(); await browser.close(); process.exit(red ? 1 : 0);
