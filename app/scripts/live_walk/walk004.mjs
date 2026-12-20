// REQ-004: define how the money at stake is calculated in the wizard's Measure editor, save, and see it applied on the value box.
// Usage: --session <run id> [--uc <use case title>]. Reuses walk141's way to the "How the MVP measures it" editor.
import { checks, main } from './rowwalk.mjs';
import { spec as s141 } from './walk141.mjs';
const STAKE = '[role=dialog]:has([data-money-part])';
const RULE = { window: '12', statuses: 'closed won' };
export const spec = {
  id: 'REQ-004', title: 'Wizard Measure page: define a custom money rule, calculate it, see it applied on the value', needs: ['session'],
  route: s141.route,
  steps: s141.steps,
  async expect(page) {
    const c = checks(); const dlg = page.locator(STAKE).last();
    if (!(await c.visible(dlg.locator('[data-money-part]'), 'Measure editor not reached'))) return c.failures;
    const filled = [];
    for (let k = 0; k < 8; k++) {
      for (const [sel, val] of [['[data-money-window]', RULE.window], ['[data-money-statuses]', RULE.statuses]]) {
        const box = dlg.locator(`[data-money-current] ${sel}`).first();
        if (await box.count()) { await box.fill(val); await box.blur(); filled.push(sel); }
      }
      const nx = dlg.locator('[data-money-next]'); if (!(await nx.count())) break;
      await nx.first().click(); await page.waitForTimeout(1500);
    }
    c.ok(filled.includes('[data-money-window]') || filled.includes('[data-money-statuses]'), 'no rule field (window or statuses) could be edited');
    const summary = (await dlg.locator('[data-measure-editor], ol[aria-label="Money decisions"]').first().innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 800);
    console.log('REQ004 filled', JSON.stringify(filled), 'summary', summary);
    c.ok(/12/.test(summary) && /closed won/i.test(summary), `the rule typed (12, closed won) is not shown back: ${summary}`);
    const top = page.locator('[role=dialog]').last();
    const calc = top.getByRole('button', { name: /Calculate now/ }).first();
    if (await calc.count() && !(await calc.isDisabled())) { await calc.click(); await page.waitForTimeout(15000); }
    const after = (await top.innerText().catch(() => '')).replace(/\n+/g, ' / ');
    console.log('REQ004 after calc', after.slice(0, 1200));
    c.ok(!/error|something went wrong/i.test(after), 'calculate shows an error');
    c.ok(/closed won/i.test(after) && /12/.test(after), 'the new rule is not applied on the value page after Calculate');
    return c.failures;
  },
};
main(spec, import.meta.url);
