// REQ-372: the Filters step has a list view with search over the columns of all tables picked in the UC step; each matching column shows Row filter and Load groups.
// Usage: [--tables cat.sch.t1,cat.sch.t2] [--col customer_id] (a column name present in both tables, so two rows match).
import { checks, main } from './rowwalk.mjs';
import { driveToFilters, openByHand, tablesOf } from './walk121lib.mjs';
export const spec = {
  id: 'REQ-372', title: 'Filters step: column search lists every matching column with Row filter and Load groups', needs: [],
  route: () => '/#/home',
  async steps(page, a) { await driveToFilters(page, a); await openByHand(page); await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 30000 }); },
  async expect(page, a) {
    const c = checks(); const col = a.col || 'customer_id'; const tables = tablesOf(a).map((t) => t.split('.').pop());
    await page.getByRole('searchbox', { name: 'Search column names' }).fill(col.slice(0, -2)); // a fragment: finds every column with it in the name
    if (!(await c.visible(page.locator(`[data-column-hit="${col}"]`), `no column hit for "${col.slice(0, -2)}"`, 30000))) return c.failures;
    const rows = page.locator(`[data-column-hit="${col}"][data-scope-row]`); const n = await rows.count();
    c.ok(n >= 2, `expected the column in ${tables.length} tables, found ${n} rows`);
    for (const t of tables) {
      c.ok((await page.getByRole('button', { name: `Row filter on ${col} in ${t}` }).count()) === 1, `Row filter missing for ${col} in ${t}`);
    }
    // Load groups is offered for a text column only: search one (default city in customers).
    const tcol = a.textcol || 'city'; const ttab = a.texttable || tables[0];
    await page.getByRole('searchbox', { name: 'Search column names' }).fill(tcol); await page.locator(`[data-column-hit="${tcol}"]`).first().waitFor({ timeout: 30000 }).catch(() => {});
    c.ok((await page.getByRole('button', { name: `Row filter on ${tcol} in ${ttab}` }).count()) === 1, `Row filter missing for ${tcol} in ${ttab}`);
    c.ok((await page.getByRole('button', { name: `Load groups on ${tcol} in ${ttab}` }).count()) === 1, `Load groups missing for ${tcol} in ${ttab}`);
    await page.getByRole('searchbox', { name: 'Search column names' }).fill(col.slice(0, -2)); await page.locator(`[data-column-hit="${col}"]`).first().waitFor({ timeout: 30000 }).catch(() => {});
    await page.getByRole('button', { name: `Row filter on ${col} in ${tables[0]}` }).click();
    c.ok((await page.getByRole('group', { name: `New row filter on ${col} in ${tables[0]}` }).count()) === 1, 'Row filter did not open the filter on that table');
    return c.failures;
  },
};
main(spec, import.meta.url);
