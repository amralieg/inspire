// REQ-214: vibe "Add a bar chart of total sales by franchise for the last 30 days, and a filter on franchise" on a built MVP; the scoreboard must match what the published App serves.
// Usage: walkreq_vibe.mjs <name> -- --session <id> --uc-id AI010UC001 --vp desktop|laptop --phase start|check
// start: Add or change features, type the vibe, Rebuild (REQ-1088: never waits on the build). check (after the build job ends): read the scoreboard, open the App, compare.
import { vibeScoreboardVerdict, checksFromRequirements } from './mvpChecks.mjs';
import { findUseCase } from './walk432.mjs';
import { args, launch, openContext, settle, results, mark, since, vibeDialog, ackMvpNotice, APP } from './walklib.mjs';

const VIBE = 'Add a bar chart of total sales by franchise for the last 30 days, and a filter on franchise';
const a = args();
const found = await findUseCase(a);
Object.assign(a, { session: found.session || a.session, 'uc-id': found.id, 'uc-title': found.title });
const res = results(a.out, { walk: 'req-vibe', session: a.session, phase: a.phase });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dlg = vibeDialog(page);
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
  await row('REQ-214-start', 'A vibe with a chart and a filter is added and the rebuild starts', async () => {
    await openBuild();
    await page.getByRole('button', { name: /Add or change features/ }).first().click();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    await dlg.locator('textarea').first().fill(VIBE);
    await dlg.locator('[data-rebuild]').click(); await page.waitForTimeout(6000);
    res.meta = { ...(res.meta || {}), afterStart: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 300) };
  });
} else {
  let href = null;
  await row('REQ-214-check', 'Scoreboard lists the chart and the filter and matches what the published App serves', async () => {
    await openBuild();
    const card = page.locator('[data-progress-card]').first();
    if ((await card.getAttribute('data-progress-open')) !== 'true') await card.locator('[data-progress-show]').click();
    await page.locator('[data-progress-panel] [data-vibe-checklist]').first().waitFor({ state: 'visible', timeout: 30000 });
    const checks = checksFromRequirements(await page.locator('[data-progress-panel] [data-vibe-checklist]').first().locator('[data-requirement]').evaluateAll((els) => els.map((e) => ({ ask: e.querySelector('p')?.textContent || '', state: e.getAttribute('data-requirement') }))));
    await page.keyboard.press('Escape'); await settle(page, 1500);
    const fullText = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ');
    const buildText = fullText.slice(0, 900);
    const failure = (fullText.match(/(?:failed|not built)[^/]*(?: \/ [^/]*){0,4}/gi) || []).join(' || ').slice(0, 3000);
    href = await page.locator('a:has-text("Open App")').first().getAttribute('href').catch(() => null);
    if (!href) return { rag: 'FAIL', cause: 'no Open App link', checks, buildText, failure };
    await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 8000);
    await ackMvpNotice(page).catch(() => {});
    const scr = page.getByRole('button', { name: /^Screen$/ }).first();
    if (await scr.count()) { await scr.click().catch(() => {}); await settle(page, 6000); }
    const served = await page.evaluate(() => ({
      chart: !!document.querySelector('canvas, svg.recharts-surface, .recharts-wrapper, [class*=chart i] svg, [data-chart]'),
      filter: !!document.querySelector('select, [role=combobox], input[placeholder*=ilter i], [aria-label*=ilter i]'),
    }));
    return { ...vibeScoreboardVerdict({ checks, served }), checks, served, buildText, failure };
  });
}
res.save(); await browser.close();
