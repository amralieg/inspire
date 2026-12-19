// REQ-1317 (C86-VALUE-RECORDS0): the Value wizard Data step shows "Records counted: Not set" while the record count is unknown, never 0.
// Usage: --session <run id> --uc <use case title>. The box text is recorded in the row; a bare 0 is FAIL.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-1317', title: 'Value wizard Data step: Records counted never shows 0', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    // The title opens the detail drawer, which covers the row buttons: open the row's own button. A use case the run already valued offers Edit value, whose Recalculate opens the wizard on the Data step.
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await page.locator('[role=dialog]').waitFor({ timeout: 20000 });
    const rc = page.locator('[role=dialog]').getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    if (!(await c.visible(d.locator('[data-formula-box=volume]'), 'Records counted box not shown in the Value dialog'))) return c.failures;
    const box = d.locator('[data-formula-box=volume]').first();
    const label = (await box.locator('span').first().innerText()).trim(); const text = (await box.locator('b').first().innerText()).trim();
    console.log(`REQ-1317 box label="${label}" text="${text}"`);
    c.ok(label === 'Records counted', `label is "${label}", not Records counted`);
    c.ok(text !== '0' && text !== '', `Records counted shows "${text}" (must be Not set or a real count, never 0)`);
    return c.failures;
  },
};
main(spec, import.meta.url);
