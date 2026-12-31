// REQ-380: Load groups on a column never shows a bare 0; with no groups it says why in one plain line.
// Usage: --column <column name to search in the Launch scope> (the Launch step with the column search open).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-380', title: 'Load groups lists groups with counts or says why there are none', needs: ['column'],
  route: () => '/',
  async steps(page, a) {
    await page.getByRole('searchbox', { name: 'Search column names' }).fill(String(a.column));
    await page.locator(`[data-column-hit="${a.column}"]`).first().getByRole('button', { name: /^Load groups on / }).click({ timeout: 30000 });
    await page.waitForTimeout(8000);
  },
  async expect(page, a) {
    const c = checks();
    const reason = page.locator(`[data-groups-reason="${a.column}"]`);
    const hasReason = (await reason.count()) > 0;
    const groups = await page.locator(`[data-column-hit="${a.column}"] [data-group-option], [data-column-hit="${a.column}"] [role=option]`).count();
    c.ok(hasReason || groups > 0, 'Load groups shows neither groups nor a reason');
    if (hasReason) c.ok(!/^\s*0\s*$/.test(await reason.first().innerText()) && (await reason.first().innerText()).trim().length > 5, 'the reason is a bare 0 or empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
