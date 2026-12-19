// REQ-641 / T-641: Next stays disabled from the first paint of Classify, Links and Domains until the step is done.
// Usage: --tables catalog.schema.t1,catalog.schema.t2 [--business NAME]. Walks the Start wizard to the Domains step and cancels; it never starts a run.
// An in-page MutationObserver reads Next the moment each step shows (before the step's own code reports); the walk then waits for Next and records when it came on.
import { writeFileSync } from 'node:fs';
import { tablesProblem, appCannotReadProblem, scopedGridText, gridRows } from './tablesGuard.mjs';
import { includeExcluded } from './nextGate.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { expandSchemaName, expansions, tickTables, waitNextEnabled } from './walkpick.mjs';

export const WATCHED = ['tree', 'links', 'domains'];
// Pure verdict: every watched step must have been seen with Next disabled at its first paint.
export function firstPaintFailures(first) {
  return WATCHED.filter((s) => first?.[s] !== true).map((s) => `T-641: Next was ${first?.[s] === false ? 'enabled' : 'never seen'} at the first paint of ${s}`);
}
export const watchNext = () => {
  window.__firstNext = {};
  const read = () => {
    const step = document.querySelector('[data-wiz-step]')?.getAttribute('data-wiz-step');
    const next = [...document.querySelectorAll('button')].find((b) => /^Next$/.test(b.textContent.trim()));
    if (step && next && !(step in window.__firstNext)) window.__firstNext[step] = next.disabled;
  };
  new MutationObserver(read).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
};

async function walkOne(browser, a, viewport, res, out) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  const TABLES = String(a.tables || '').split(',').filter(Boolean);
  const [CAT, SCH] = (TABLES[0] || '..').split('.');
  const m = mark(log); const r = { id: `T-641_${viewport}`, title: 'Next disabled while Classify, Links and Domains run', viewport, clicks: [] };
  const click = async (what, loc) => { await loc.click(); r.clicks.push(what); };
  const next = async (step) => { const b = page.getByRole('button', { name: 'Next', exact: true }); const t0 = Date.now(); await waitNextEnabled(page, b, step); r.clicks.push(`Next (on after ${Math.round((Date.now() - t0) / 1000)}s on ${step})`); await b.click(); await settle(page, 2500); };
  try {
    if (tablesProblem(TABLES)) throw new Error(tablesProblem(TABLES));
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.evaluate(watchNext);
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    await click('Get Started', page.getByRole('button', { name: 'Get Started' }).first()); await settle(page, 3000);
    await click('Start New Discovery', page.getByRole('button', { name: 'Start New Discovery' }).first()); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await click('Discover use cases from data', page.locator('[data-wiz-path=discover]')); await next('path'); }
    await click('Let me choose', page.locator('[data-wiz-kind=choose]')); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await click(`Expand ${CAT}`, page.getByRole('button', { name: `Expand ${CAT}`, exact: true })); await settle(page, 3000);
    await click(`Expand ${SCH}`, page.getByRole('button', { name: expandSchemaName(SCH) })); await settle(page, 3000);
    const unreadable = appCannotReadProblem(CAT, SCH, scopedGridText(await gridRows(page), CAT, SCH, TABLES)); if (unreadable) throw new Error(unreadable);
    await tickTables(page, TABLES, a.unreadable); r.clicks.push(`ticked ${TABLES.length} tables`); await settle(page, 3000);
    await next('data'); await page.locator('[data-wiz-step=tree]').first().waitFor({ state: 'visible', timeout: 20000 }); await page.waitForTimeout(4000);
    const moved = await includeExcluded(page, TABLES); if (moved.length) r.clicks.push(`Include selected ${moved.join(',')}`);
    await next('tree'); await page.locator('[data-wiz-step=links]').first().waitFor({ state: 'visible', timeout: 20000 });
    await next('links'); await page.locator('[data-wiz-step=filters]').first().waitFor({ state: 'visible', timeout: 20000 });
    await next('filters'); await page.locator('[data-wiz-step=domains]').first().waitFor({ state: 'visible', timeout: 20000 });
    const nextBtn = page.getByRole('button', { name: 'Next', exact: true });
    r.nextDisabledOnDomainsEntry = await nextBtn.isDisabled();
    await waitNextEnabled(page, nextBtn, 'domains grouping'); r.clicks.push('Next enabled when domains done');
    r.firstNext = await page.evaluate(() => window.__firstNext);
    r.failures = firstPaintFailures(r.firstNext);
    r.shot = `shots/T-641_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` });
    await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  } catch (e) {
    r.error = String(e.message).split('\n')[0].slice(0, 300);
    r.shot = `shots/T-641_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    writeFileSync(`${out}/fail_T-641_${viewport}.txt`, `${r.error}\n${(await page.locator('body').innerText().catch(() => '')).slice(0, 3000)}`);
  }
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = !r.error && !(r.failures || []).length && !dirty ? 'PASS' : 'FAIL';
  res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} first=${JSON.stringify(r.firstNext)} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  await ctx.context.close();
}

if (process.argv[1] && process.argv[1].endsWith('walk641.mjs')) {
  const a = args(); const out = a.out;
  const res = results(out, { walk: 'walk641', title: 'REQ-641' });
  const browser = await launch();
  for (const vp of ['desktop', 'laptop']) await walkOne(browser, a, vp, res, out);
  await browser.close(); res.save();
  process.exit(res.rows.every((r) => r.rag === 'PASS') ? 0 : 1);
}
