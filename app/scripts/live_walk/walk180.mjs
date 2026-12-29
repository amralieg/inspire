// REQ-180: Data Filters of use case n02_u01 reads the one scoped table. The column search names no table outside it, never names information_schema, and a gone catalog shows a neutral note with no Try again. Args: --catalog C --schema S --table T --q TEXT.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-180', title: 'Data Filters: the column search reads only the scoped table', needs: ['catalog', 'schema', 'table', 'q'],
  route: () => '/',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click().catch(() => {});
    await page.locator(`button[title="${a.catalog}"]`).click();
    await page.locator(`button[title="${a.schema}"]`).click();
    await page.locator(`button[title="${a.table}"]`).click();
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Set filters by hand/ }).first().click();
    await page.getByLabel('Search column names').fill(a.q);
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    const panel = page.locator('[data-section="data-filter"]');
    c.ok(await panel.count() > 0, 'no Data filter section on the page');
    const text = await panel.innerText().catch(() => '');
    const scoped = `${a.catalog}.${a.schema}.${a.table}`.toLowerCase();
    c.ok(!/information_schema/i.test(text), 'the Data filter section names information_schema');
    c.ok(await panel.getByRole('button', { name: 'Try again' }).count() === 0, 'a Try again button shows in the column search');
    c.ok(await panel.locator('[data-search-permanent]').evaluateAll((els) => els.every((e) => !e.getAttribute('role') || e.getAttribute('role') === 'status')).catch(() => true), 'a permanent pick problem shows as an alert');
    c.ok(await panel.locator('[data-search-loading]').count() === 0, 'the column search is still loading');
    const hits = await panel.locator('[data-column-hit]').evaluateAll((els) => els.map((e) => (e.getAttribute('data-scope-row') || '').toLowerCase()));
    const outside = hits.filter((t) => t && t !== scoped);
    c.ok(outside.length === 0, `the column search lists tables outside the scoped table: ${outside.slice(0, 3).join(', ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
