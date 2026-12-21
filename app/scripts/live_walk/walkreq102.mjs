// REQ-102 (rowwalk spec, not submitted): the Measure step of Calculating Value at Stake offers how the business measures value (fixed amount, equation over columns, a data column, or a vibe sentence), not the old options.
// Usage: --session <session id with a scored use case>. Opens the Review page, the value box edit, Recalculate, then reads the dialog.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-102', title: 'Measure step: the business says how it measures value', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.locator('[data-value-edit], [data-value-calculate]').first().click({ timeout: 30000 });
    const recalc = page.getByRole('button', { name: 'Recalculate' }); if (await recalc.count()) await recalc.click();
    await page.getByRole('dialog', { name: /^Calculating Value at Stake for / }).waitFor({ timeout: 20000 });
  },
  async expect(page) {
    const c = checks();
    const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
    const text = (await dialog.innerText()).toLowerCase();
    c.ok(/fixed|equation|column|describe|sentence/.test(text), 'the dialog names none of fixed amount, equation, column or a described measure');
    c.ok(!/\[object object\]|undefined|nan\b/.test(text), 'the dialog shows undefined, NaN or [object Object]');
    return c.failures;
  },
};
main(spec, import.meta.url);
