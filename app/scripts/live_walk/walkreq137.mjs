// REQ-137 (rowwalk spec, not submitted): a permission refusal on Data Filters "Load groups" opens the Permission Required dialog with the exact GRANT statements, Copy and Try again (no inline-only note).
// Usage: --tables <catalog.schema.table that the walk person cannot read> --column <text column>. Walks Start: pick the table, Advanced Settings, Focus on part of your data, Set filters by hand, search the column, Load groups.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-137', title: 'Data Filters Load groups refusal opens Permission Required with the GRANT', needs: ['tables', 'column'],
  route: () => '/#/home',
  async steps(page, a) {
    const [cat, sch, tbl] = String(a.tables).split('.');
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.locator(`button[title="${cat}"]`).click(); await page.locator(`button[title="${sch}"]`).click(); await page.locator(`button[title="${tbl}"]`).click();
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.getByRole('searchbox', { name: 'Search column names' }).fill(a.column);
    await page.getByRole('button', { name: `Load groups on ${a.column} in ${tbl}` }).click({ timeout: 20000 });
  },
  async expect(page) {
    const c = checks();
    const dialog = page.locator('[data-permission-dialog=""]');
    if (await c.visible(dialog, 'no Permission Required dialog opened after the refused Load groups')) {
      c.ok(/GRANT /.test((await dialog.locator('[data-permission-statements=""]').textContent()) || ''), 'the dialog shows no GRANT statement');
      c.ok(await dialog.getByRole('button', { name: 'Copy' }).count() === 1, 'Copy is not offered');
      c.ok(await dialog.getByRole('button', { name: 'Try again' }).count() === 1, 'Try again is not offered');
    }
    return c.failures;
  },
  expectedBad: [],
};
main(spec, import.meta.url);
