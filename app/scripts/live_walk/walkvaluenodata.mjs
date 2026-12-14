// C72-VALUE-NODATA: the Value dialog on a use case whose tables hold no rows shows the clear fallback notice (estimates you can change), keeps going, and does not crash.
// Usage: --session <run id> --uc <use case title whose tables are empty>.
import { checks, main } from './rowwalk.mjs';
export const FALLBACK = /could not read the data for this; the numbers are estimates you can change/;
// The list-row button reads "+ Calculate value at stake" (a "+" prefix span), or "Calculate again" when a plan is saved: match by role and a name that allows the prefix.
export const VALUE_BUTTON = /^\s*\+?\s*(Calculate value|Edit value|Calculate again)/;
// Innermost list row holding the use case title and a value button; the click goes to that row's button, never another row's or the open panel's.
export function rowValueButton(page, uc) {
  const button = page.getByRole('button', { name: VALUE_BUTTON });
  return page.locator('div,li,tr,article').filter({ has: page.getByText(uc, { exact: true }) }).filter({ has: button }).last().getByRole('button', { name: VALUE_BUTTON }).first();
}
export const spec = {
  id: 'C72-VALUE-NODATA', title: 'Value dialog on empty tables: no-data fallback, no crash', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    await rowValueButton(page, a.uc).click();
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
