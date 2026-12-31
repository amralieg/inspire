// REQ-389 wizard walk: a Discover run with a row filter -> Review -> Build MVP wizard. On the Data step the carried filter chips are visible and removable,
// and Whole data can be chosen. Records the filter state before and after the removal click. Never presses the final build button.
// Usage: --session <id of a finished Discover session whose Table Scope has a row filter> [--uc <title>] --out <dir>
// Runs both viewports (desktop 1440x900, laptop 1280x800). Shots: shots/REQ-389-<viewport>.png (after removal) and REQ-389-<viewport>-before.png.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out, session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walk389', session });
const browser = await launch();
const FINAL = /All Good, Build it Now/;
for (const viewport of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log);
  const r = { id: `REQ-389-${viewport}`, viewport };
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    const btn = a.uc
      ? page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) }).last().getByRole('button', { name: /^(Re)?build MVP/i }).first()
      : page.getByRole('button', { name: /^(Re)?build MVP/i }).first();
    await btn.click({ timeout: 30000 });
    const dlg = page.locator('[role=dialog]:visible').last();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const filters = page.locator('[data-discover-filters]');
    // The dialog first reads "Loading the steps..." / "Loading the use case..."; step only once it is gone (first run died here, shot REQ-389-desktop-error).
    await page.waitForFunction(() => !/Loading the steps|Loading the use case/.test(document.querySelector('[role=dialog]')?.innerText || ''), null, { timeout: 90000 });
    await settle(page, 1500);
    r.steps = [];
    const snap = async (k) => {
      r.steps.push({ k, pills: await page.locator('ol[aria-label=Steps] li').allInnerTexts().catch(() => []), tableScopeNotes: await page.locator('[data-table-scope-notes]').count(), filterBlocks: await page.locator('[data-discover-filters]').count(), text: (await dlg.innerText().catch(() => '')).slice(0, 700) });
      await page.screenshot({ path: `${out}/shots/REQ-389-${viewport}-step${k}.png` }).catch(() => {});
    };
    await snap(0);
    // The data step (where the carried filter shows) exists only in the Advanced build path.
    await dlg.getByText(/Advanced MVP build settings/).first().click({ timeout: 10000 }).catch(() => {});
    await settle(page, 600);
    for (let k = 0; k < 14 && !(await filters.count()) && !(await dlg.getByRole('button', { name: FINAL }).count()); k++) {
      const next = dlg.getByRole('button', { name: /^(Next|Continue)/ }).first();
      await next.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
      if (!(await next.count()) || !(await next.isEnabled().catch(() => false))) break;
      await next.click(); await settle(page, 1200); await snap(k + 1);
    }
    r.reachedFiltersBlock = (await filters.count()) > 0;
    const state = () => page.evaluate(() => ({
      chips: [...document.querySelectorAll('[data-scope-chip]')].map((e) => e.innerText.trim()),
      wholePressed: document.querySelector('[data-whole-data]')?.getAttribute('aria-pressed') || null,
      wholeNote: document.querySelector('[data-whole-data-note]')?.innerText || null,
      scopeList: [...document.querySelectorAll('[data-scope-table]')].map((e) => e.innerText.trim()),
    }));
    if (!r.reachedFiltersBlock) throw new Error('no [data-discover-filters] block on any wizard step: the carried filter is not visible');
    await filters.scrollIntoViewIfNeeded().catch(() => {});
    r.before = await state();
    await page.screenshot({ path: `${out}/shots/REQ-389-${viewport}-before.png` });
    const remove = page.locator('[data-scope-chip-remove]');
    r.removable = (await remove.count()) > 0;
    while (await remove.count()) { await remove.first().click(); await settle(page, 600); }
    await page.locator('[data-whole-data]').click().catch(() => {});
    await settle(page, 800);
    r.after = await state();
    await page.screenshot({ path: `${out}/shots/REQ-389-${viewport}.png` });
    r.rag = r.before.chips.length > 0 && r.removable && r.after.chips.length === 0 && r.after.wholePressed === 'true' && /Whole data/.test(r.after.wholeNote || '') ? 'PASS' : 'FAIL';
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.rag = 'FAIL'; await page.screenshot({ path: `${out}/shots/REQ-389-${viewport}-error.png` }).catch(() => {}); }
  Object.assign(r, since(log, m));
  if (r.consoleErrors?.length || r.pageErrors?.length || r.badResponses?.length) r.rag = 'FAIL';
  res.rows.push(r); res.save();
  console.log(r.id, r.rag, r.error || '');
  await context.close();
}
await browser.close();
