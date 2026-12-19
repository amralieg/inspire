// REQ-199 (copy of walkreq_vibe.mjs): vibe 'Use Global grouping: fit one model for all groups'; check the generated grouping control keeps it. Original header: REQ-214: vibe "Add a bar chart of total sales by franchise for the last 30 days, and a filter on franchise" on a built MVP; the scoreboard must match what the published App serves.
// Usage: walkreq_vibe.mjs <name> -- --session <id> --uc-id AI010UC001 --vp desktop|laptop --phase start|check
// start: Add or change features, type the vibe, Add vibe, Rebuild (REQ-1088: never waits on the build). check (after the build job ends): read the scoreboard, open the App, compare.
import { vibeScoreboardVerdict } from './mvpChecks.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const VIBE = 'Use Global grouping: fit one model for all groups';
const a = args();
const res = results(a.out, { walk: 'req199-vibe', session: a.session, phase: a.phase });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dlg = page.locator('[role=dialog]');
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.pageText = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 600); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save();
}
const openBuild = async () => {
  await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
  await settle(page, 4000);
  await page.getByRole('button', { name: new RegExp(a['uc-title'] || 'Detect Unusual Payment Amounts') }).first().click();
  await settle(page, 3000);
};
if ((a.phase || 'start') === 'start') {
  await row('REQ-199-start', 'A vibe with a chart and a filter is added and the rebuild starts', async () => {
    await openBuild();
    await page.getByRole('button', { name: /Add or change features/ }).first().click();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    await dlg.locator('textarea').first().fill(VIBE);
    await dlg.getByRole('button', { name: /Add vibe/ }).click();
    await settle(page, 1500);
    const waiting = (await dlg.locator('[data-waiting=ask]').allInnerTexts()).join(' | ');
    if (!/global grouping/i.test(waiting)) return { rag: 'FAIL', cause: `vibe not listed under Changes waiting: ${waiting.slice(0, 200)}` };
    await dlg.locator('[data-rebuild]').click(); await page.waitForTimeout(6000);
    res.meta = { ...(res.meta || {}), afterStart: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 300) };
  });
} else {
  let href = null;
  await row('REQ-199-check', 'Scoreboard lists the chart and the filter and matches what the published App serves', async () => {
    await openBuild();
    const checks = await page.locator('[data-check]').evaluateAll((els) => els.map((e) => ({ ask: e.querySelector('p')?.textContent || '', done: e.getAttribute('data-check') === 'done' })));
    const buildText = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 900);
    href = await page.locator('a:has-text("Open App")').first().getAttribute('href').catch(() => null);
    if (!href) return { rag: 'FAIL', cause: 'no Open App link', checks, buildText };
    await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 8000);
    const scr = page.getByRole('button', { name: /^Screen$/ }).first();
    if (await scr.count()) { await scr.click().catch(() => {}); await settle(page, 6000); }
    const served = await page.evaluate(() => {
      const els = [...document.querySelectorAll('select, [role=combobox], [role=radio], [role=tab], button[aria-pressed], label')];
      const g = els.filter((e) => /group/i.test((e.getAttribute('aria-label') || '') + ' ' + e.textContent));
      return { controls: g.map((e) => ({ tag: e.tagName, text: e.textContent.trim().slice(0, 80), value: e.value || e.getAttribute('aria-checked') || e.getAttribute('aria-pressed') || '' })).slice(0, 12), body: document.body.innerText.slice(0, 1500) };
    });
    const txt = JSON.stringify(served.controls);
    const global = /global/i.test(txt) && !/paymentMethod/i.test(txt.replace(/option/gi, '')) ;
    return { rag: global ? 'PASS' : 'FAIL', cause: global ? undefined : 'grouping control does not show Global', checks, served, buildText };
  });
}
res.save(); await browser.close();
