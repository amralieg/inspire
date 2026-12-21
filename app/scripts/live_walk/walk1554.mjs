// REQ-1554: the External factors (Outside data) step: at most 3 choices, one plain question per option with a "What this does" line, and a Skip.
// Usage: --session <run id>. Walks the wizard to the Outside data step.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1554', title: 'Outside data step: plain questions, what this does, Skip', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: 'Select all', exact: true }).first().check();
    await page.getByRole('button', { name: /^Calculate value for \d+/ }).click();
    const dlg = page.locator('[role=dialog]');
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    for (let i = 0; i < 9 && !(await dlg.locator('[data-wizard-page="macro:offer"]').count()); i += 1) {
      await dlg.getByRole('button', { name: /^(Next|Continue)$/ }).first().click(); await page.waitForTimeout(600);
    }
  },
  async expect(page) {
    const c = checks();
    const offer = page.locator('[data-wizard-page="macro:offer"]');
    c.ok(await offer.count() === 1, 'Outside data offer page not reached');
    c.ok(await offer.locator('[data-macro-choice]').count() <= 3, 'more than 3 choices');
    c.ok(await offer.locator('[data-what-this-does]').count() === 2, 'not one what-this-does line per option');
    c.ok(await page.getByRole('button', { name: 'Skip', exact: true }).count() > 0, 'no Skip button');
    return c.failures;
  },
};
main(spec, import.meta.url);
