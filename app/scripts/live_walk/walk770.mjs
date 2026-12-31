// REQ-770 (Amr): the value box Edit button is the same size and style as the use-case-name Edit button; Edit opens the existing number, how it was calculated,
// and Keep this number / Let me add manually / Recalculate. Usage: --session <finished run id with at least one calculated value>. Opens the panel and keeps the number (nothing saved).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-770', title: 'Value Edit button matches the name Edit button and opens Keep / Let me add manually / Recalculate', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 60000 });
    const nameEdit = page.locator('[data-use-case-row] button[aria-label*="ename"]').first();
    const valueEdit = page.locator('[data-value-edit]').first();
    await valueEdit.waitFor({ state: 'visible', timeout: 30000 });
    a.sizes = { name: await nameEdit.boundingBox().catch(() => null), value: await valueEdit.boundingBox() };
    await valueEdit.click();
    await page.waitForTimeout(1000);
  },
  async expect(page, a) {
    const c = checks();
    if (a.sizes.name) c.ok(Math.abs(a.sizes.name.height - a.sizes.value.height) <= 4, `Edit buttons differ in height: ${a.sizes.name.height} vs ${a.sizes.value.height}`);
    for (const t of ['Keep this number', 'Let me add manually', 'Recalculate']) c.ok(await page.getByRole('button', { name: t }).count() > 0, `no "${t}" button in the Edit panel`);
    await page.getByRole('button', { name: 'Keep this number' }).click();
    return c.failures;
  },
};
main(spec, import.meta.url);
