// REQ-365 (Amr, feature): a profile list sits next to the business name; picking a profile restores every saved setting, and Start run then needs no other change (no save question).
// Usage: --profile "<saved profile name>" (an existing profile on the App).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-365', title: 'Picking a saved profile restores its settings', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    const pick = page.locator('select[data-launch-profile]');
    await pick.waitFor({ timeout: 20000 });
    a.optionCount = await pick.locator('option').count();
    if (a.profile) await pick.selectOption({ label: a.profile });
    await page.waitForTimeout(1500);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.optionCount > 1, 'the profile list holds no saved profile');
    c.ok(await page.getByText(/You changed the profile/).count() === 0, 'a freshly picked profile already reads as changed');
    return c.failures;
  },
};
main(spec, import.meta.url);
