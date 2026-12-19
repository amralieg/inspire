// REQ-AUD-03 (Start side): on the Data step the unreadable table is a grid row that names the table, has no checkbox, and shows Request Access or a named reason, never a silent empty.
// The earlier Monitor-page walk (walkaud03.mjs) cannot see this: a run never holds a table that was refused at discovery.
// Usage: --catalog <c> --schema <s> --unreadable <catalog.schema.table> [--business <name>]
import { checks, main } from './rowwalk.mjs';
import { expandIfCollapsed } from './tablesGuard.mjs';
const REASON = /No access|cannot read|could not read|not readable/i;
export const spec = {
  id: 'REQ-AUD-03', title: 'Data step: unreadable table is named with Request Access or a reason, never silent empty', needs: ['catalog', 'schema', 'unreadable'],
  route: () => '/#/home',
  async steps(page, a) {
    const vis = (l, ms = 60000) => l.first().waitFor({ state: 'visible', timeout: ms });
    await vis(page.getByRole('button', { name: 'Get Started' })); await page.getByRole('button', { name: 'Get Started' }).first().click();
    await vis(page.getByRole('button', { name: 'Start New Discovery' })); await page.getByRole('button', { name: 'Start New Discovery' }).first().click();
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ state: 'visible', timeout: 60000 }); await page.waitForFunction((el) => !el.disabled, await b.elementHandle(), { timeout: 60000 }); await b.click(); await page.waitForTimeout(2000); };
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await vis(page.locator('[data-wiz-step=data]'));
    await page.locator('[data-wiz-kind=choose]').click();
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await expandIfCollapsed(page, a.catalog); await page.waitForTimeout(2000);
    await expandIfCollapsed(page, new RegExp(`(?:.*\\.)?${a.schema}$`)); await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks();
    const row = page.locator(`tr[data-grid-row="${a.unreadable}"]`);
    const found = await c.visible(row, `the unreadable table ${a.unreadable} is not a row of the Data step grid (silent empty)`);
    if (found) {
      c.ok((await row.first().locator('input[type=checkbox]').count()) === 0, `the unreadable table ${a.unreadable} has a checkbox`);
      const text = await row.first().innerText();
      const ask = (await row.first().getByRole('button', { name: /^(Request Access|Let go\/inspire read)$/ }).count()) > 0;
      c.ok(ask || REASON.test(text), `row ${a.unreadable} shows neither Request Access nor a named reason: ${text.replace(/\s+/g, ' ').slice(0, 120)}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
