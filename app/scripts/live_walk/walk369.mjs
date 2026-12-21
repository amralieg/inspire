// REQ-369 installed build check: unticking Read on a column in the Filters step column search leaves it out of what Inspire reads,
// the "Columns left out" list names it, and a reload keeps it left out. Behaviour: the DOM is read before and after the untick and after a reload.
// Usage: --catalog C --schema S --tables C.S.t1,C.S.t2 --column amount (the wizard is walked to the Filters step; it is cancelled at the end, nothing is launched).
import { checks, main } from './rowwalk.mjs';
import { expandSchemaName, tickTables, waitNextEnabled } from './walkpick.mjs';
const hit = (page, col) => page.locator(`[data-column-hit="${col}"]`).first();
const readBox = (page, col) => hit(page, col).getByRole('checkbox', { name: new RegExp(`^Read ${col} in `) }).first();
const got = {};
async function openSearch(page, col) {
  for (const n of [/^Focus on part of your data/]) { const b = page.getByRole('button', { name: n }).first(); if ((await b.count()) && await b.getAttribute('aria-expanded') === 'false') await b.click(); }
  const hand = page.getByRole('radio', { name: /^Set filters by hand/ }); if (await hand.count()) await hand.click();
  await page.getByLabel('Search column names', { exact: true }).fill(col);
  await readBox(page, col).waitFor({ state: 'visible', timeout: 60000 });
}
export const spec = {
  id: 'REQ-369', title: 'Unticking Read on a column leaves it out of the run scope, lists it under Columns left out, survives a reload', needs: ['catalog', 'schema', 'tables', 'column'],
  route: () => '/#/home',
  async steps(page, a) {
    const next = async (label) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, label); await b.click(); await page.waitForTimeout(2500); };
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('REQ-369 walk');
    await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click(); await page.waitForTimeout(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: expandSchemaName(a.schema) }).click(); await page.waitForTimeout(3000);
    await tickTables(page, String(a.tables).split(',').filter(Boolean), '');
    await next('data'); await next('classify'); await next('links');
    await page.locator('[data-wiz-step=filters]').waitFor({ timeout: 60000 });
    await openSearch(page, a.column);
    const box = readBox(page, a.column);
    got.tickedBefore = await box.isChecked(); got.leftOutBefore = await page.locator('[data-left-out-column]').count();
    await box.uncheck(); await page.waitForTimeout(6000);
    got.leftOutAfter = await page.locator('[data-left-out-column]').allInnerTexts();
    got.tickedAfter = await readBox(page, a.column).isChecked();
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6000);
    // The reload drops the open wizard; reopening it brings the draft back at Classify (REQ-369: with the scopes in it).
    if (!(await page.locator('[data-wiz-step]').count())) {
      const gs = page.getByRole('button', { name: 'Get Started' }); if (await gs.count()) { await gs.first().click(); await page.waitForTimeout(3000); }
      await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(5000);
    }
    got.wizardAfterReload = await page.locator('[data-wiz-step]').count();
    got.stepAfterReload = await page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => '');
    for (let i = 0; i < 4 && got.stepAfterReload !== 'filters'; i++) { await next('resume'); got.stepAfterReload = await page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => ''); }
    await openSearch(page, a.column);
    got.tickedAfterReload = await readBox(page, a.column).isChecked();
    got.leftOutReload = await page.locator('[data-left-out-column]').allInnerTexts();
    console.log('REQ-369 probe', JSON.stringify(got));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(got.tickedBefore === true, `Read was not ticked by default (${got.tickedBefore})`);
    c.ok(got.tickedAfter === false, 'Read stayed ticked after unticking');
    c.ok((got.leftOutAfter || []).some((t) => t.includes(`.${a.column}`)), `Columns left out does not name ${a.column}: ${JSON.stringify(got.leftOutAfter)}`);
    c.ok(got.wizardAfterReload > 0, `a reload left the wizard (step ${got.stepAfterReload})`);
    c.ok(got.tickedAfterReload === false, 'after a reload the Read box is ticked again');
    c.ok((got.leftOutReload || []).some((t) => t.includes(`.${a.column}`)), `after a reload ${a.column} is no longer left out: ${JSON.stringify(got.leftOutReload)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
