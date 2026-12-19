// REQ-777: on a use case's value box, Edit opens the panel with the current number, "How did I calculate it" (existing formula) and the three choices
// Keep this number / Let me add manually / Recalculate. Read-only: nothing is saved. Usage: --session <run id>. One screenshot per viewport: shots/REQ-777_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const P = '[data-value-edit-panel]';
export const spec = {
  id: 'REQ-777', title: 'Value box Edit: current number, how it was calculated, keep / add manually / recalculate', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    const boxes = page.getByRole('checkbox', { name: UC_SELECT });
    await boxes.first().waitFor({ timeout: 90000 });
    const n = Math.min(await boxes.count(), 12);
    for (let i = 0; i < n && !(await page.locator('[data-value-edit]').count()); i++) {
      const t = ((await boxes.nth(i).getAttribute('aria-label')) || '').replace(/^Select /, '');
      await page.getByText(t, { exact: true }).first().click().catch(() => {});
      await page.waitForTimeout(1500);
    }
    await page.locator('[data-value-edit]').first().click({ timeout: 15000 });
    await page.locator(P).first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(4000);
  },
  async expect(page) {
    const c = checks(); const p = page.locator(P).first(); const txt = (await p.innerText().catch(() => '')).replace(/\r/g, '');
    c.ok(/\d/.test((await page.locator('[data-panel-amount]').first().innerText().catch(() => '')) || ''), 'no current number in the panel');
    c.ok(/How did I calculate it/i.test(txt), 'no "How did I calculate it" in the panel');
    for (const b of [/^Keep this number/, /^Let me add manually/, /^Recalculate/]) c.ok(await p.getByRole('button', { name: b }).count() > 0, `missing button ${b}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
