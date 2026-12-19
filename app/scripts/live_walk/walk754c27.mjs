// REQ-754-c27 live walk: a shortlisted use case's side panel shows the deep value (formula, inputs with source or assumption, ramp, cost, low/expected/high) with no Calculate click.
// Usage: --session <discovery session id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-754-c27', title: 'use case side panel shows the deep value without Calculate', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    const box = page.getByRole('checkbox', { name: UC_SELECT }).first();
    // discovery may still be running when the walk starts: reload the review page until a use case is listed (up to 20 min)
    for (let k = 0; k < 40 && !(await box.isVisible().catch(() => false)); k++) { await box.waitFor({ timeout: 30000 }).catch(() => {}); if (!(await box.isVisible().catch(() => false))) await page.reload({ waitUntil: 'domcontentloaded' }); }
    await box.waitFor({ timeout: 30000 });
    const label = (await box.getAttribute('aria-label')) || '';
    const title = label.replace(/^Select /, '');
    await page.getByText(title, { exact: true }).first().click(); // opens the use case side panel
    await page.locator('[data-deep-value]').first().waitFor({ timeout: 30000 }).catch(() => {});
  },
  async expect(page) {
    const c = checks(); const deep = page.locator('[data-deep-value]');
    if (!(await c.visible(deep, 'no [data-deep-value] in the use case side panel'))) return c.failures;
    const t = await deep.first().innerText();
    c.ok(t.trim().split('\n')[0].length > 5, 'formula line empty');
    c.ok(/(from the data|assumption)/.test(t), 'no input with source or assumption');
    c.ok(/Ramp:\s*\d+%/.test(t), 'no ramp');
    c.ok(/Cost per year:/.test(t), 'no cost');
    c.ok(/Low\s.*expected\s.*high\s/.test(t), 'no low/expected/high range');
    const scope = deep.first().locator('xpath=ancestor::*[@role="dialog" or self::aside][1]');
    const calc = (await scope.count()) ? scope.locator('[data-value-calculate]') : page.locator('[data-value-calculate]');
    c.ok((await calc.count()) === 0, 'a Calculate button is shown next to the deep value');
    return c.failures;
  },
};
main(spec, import.meta.url);
