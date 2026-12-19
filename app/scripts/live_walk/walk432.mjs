// REQ-432: a use case card shows its value below the score as VERB / amount / Per year, from the value calculation; a card with no value shows a Calculate button that opens the Value at stake questions. Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-432', title: 'Use case card shows the value (verb, amount, Per year) or a Calculate button', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 }); await page.waitForTimeout(4000); },
  async expect(page) {
    const c = checks();
    const boxes = page.locator('[data-value-box]');
    if (!(await c.visible(boxes, 'no use case card shows a value box or a Calculate button', 30000))) return c.failures;
    const filled = page.locator('[data-value-box][data-value-yearly]');
    const nFilled = await filled.count();
    for (let i = 0; i < nFilled; i++) {
      const b = filled.nth(i);
      const verb = (await b.locator('[data-value-verb]').first().innerText().catch(() => '')).trim();
      const amount = (await b.locator('[data-value-amount]').first().innerText().catch(() => '')).trim();
      const period = (await b.locator('[data-value-period]').first().innerText().catch(() => '')).trim();
      c.ok(verb.length > 0, `card ${i}: no verb`);
      c.ok(/\d/.test(amount), `card ${i}: amount "${amount}" has no number`);
      c.ok(/^per year$/i.test(period), `card ${i}: period reads "${period}", expected Per year`);
    }
    const calc = page.locator('[data-value-box] [data-value-calculate], button[data-value-calculate]');
    const nCalc = await calc.count();
    c.ok(nFilled + nCalc > 0, 'no card shows a value or a Calculate button');
    if (nCalc) {
      await calc.first().click({ timeout: 20000 }).catch((e) => c.ok(false, `Calculate click failed: ${String(e.message).split('\n')[0]}`));
      const dlg = page.locator('[role=dialog]').last();
      if (await c.visible(dlg, 'Calculate opened no dialog', 30000)) {
        c.ok(((await dlg.innerText().catch(() => '')).trim().length) > 20, 'Calculate dialog is empty');
      }
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
