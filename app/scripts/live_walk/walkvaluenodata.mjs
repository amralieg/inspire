// C72-VALUE-NODATA: the Value dialog on a use case whose tables hold no rows shows the clear fallback notice (estimates you can change), keeps going, and does not crash.
// Usage: --session <run id> --uc <use case title whose tables are empty>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const FALLBACK = /could not read the data for this; the numbers are estimates you can change/;
export const spec = {
  id: 'C72-VALUE-NODATA', title: 'Value dialog on empty tables: no-data fallback, no crash', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await page.locator('[role=dialog]').waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: /^Next/ }).first().click().catch(() => {});
    await page.waitForTimeout(8000);
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    if (!(await c.visible(d, 'Value dialog not open'))) return c.failures;
    c.ok(await d.locator('[data-fallback-notice]').count() > 0 && FALLBACK.test(await d.locator('[data-fallback-notice]').first().innerText()), 'no "no data" fallback notice in the dialog');
    c.ok(await d.locator('[role=alert]').count() === 0, 'dialog shows an error alert instead of the fallback');
    c.ok((await d.innerText()).trim().length > 40, 'dialog is empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
