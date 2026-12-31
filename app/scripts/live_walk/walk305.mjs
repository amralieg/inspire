// REQ-305 (Amr: "the data filter dialog MUST ONLY list the selected tables from above"): pick one table, open Focus on part of your data > Set filters by hand, search a column: only picked tables are listed. Args: --catalog C --schema S --table T --column COL (a column present in T and in another table of the schema).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-305', title: 'Data filter column search lists only the picked tables', needs: ['catalog', 'schema', 'table', 'column'],
  route: () => '/',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click().catch(() => {});
    await page.locator(`button[title="${a.catalog}"]`).click();
    await page.locator(`button[title="${a.schema}"]`).click();
    await page.locator(`button[title="${a.table}"]`).click();
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.getByRole('searchbox').first().fill(a.column);
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    const body = await page.locator('body').innerText();
    c.ok(body.includes(`${a.catalog}.${a.schema}.${a.table}`), `the picked table ${a.table} is not listed`);
    const others = [...body.matchAll(new RegExp(`${a.catalog}\\.${a.schema}\\.([A-Za-z0-9_]+)`, 'g'))].map((m) => m[1]).filter((t) => t !== a.table);
    c.ok(others.length === 0, `tables that were not picked are listed: ${[...new Set(others)].join(', ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
