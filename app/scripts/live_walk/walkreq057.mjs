// REQ-057 (rowwalk spec): in Everything a closed record shows Reopen and no edit or other row action.
// Usage: --page <the generated App's first page id>. Reads only.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-057', title: 'Work page Everything: a closed row offers only Reopen', needs: ['page'],
  route: () => '/',
  async steps(page, a) { await page.evaluate((h) => { location.hash = h; }, `#/${a.page}/work?tab=all`); await page.locator('[data-tab="all"]').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}); await page.locator('[data-tab="all"]').first().click().catch(() => {}); },
  async expect(page) {
    const c = checks();
    const reopen = page.getByRole('button', { name: /^Reopen / });
    await page.waitForTimeout(1500);
    if (!await reopen.count()) { c.ok(false, 'no closed row with a Reopen button in Everything (no closed record, or the row has no Reopen)'); return c.failures; }
    const row = page.locator('tr', { has: reopen.first() }).first();
    c.ok(await row.getByRole('button', { name: /^Reopen / }).count() === 1, 'the closed row has not exactly one Reopen');
    c.ok(await row.getByRole('button', { name: /^(Edit|Reject|Assign|Wake|Undo) /i }).count() === 0, 'the closed row offers an action besides Reopen');
    return c.failures;
  },
};
main(spec, import.meta.url);
