// REQ-1542 (option A, REQ-1559 icons): the value wizard shows its side steps and a live value box; the value page shows a big number.
// Usage: --session <run id with a calculated use case>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1542', title: 'Value wizard: side steps and a live value box', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: 'Select all', exact: true }).first().check();
    await page.getByRole('button', { name: /^Calculate value for \d+/ }).click();
    await page.locator('[role=dialog]').waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForTimeout(1500);
  },
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[role=dialog]');
    const text = await dlg.innerText();
    for (const w of ['Your data', 'What it is worth', 'Market factors', 'Outside data', 'Your own items', 'Timing and costs', 'Check and save']) c.ok(text.includes(w), `step "${w}" not listed`);
    c.ok(await dlg.locator('svg').count() > 0, 'no icons in the wizard');
    return c.failures;
  },
};
main(spec, import.meta.url);
