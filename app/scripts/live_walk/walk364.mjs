// REQ-364 (Amr, feature): Start run on a new form opens a dialog offering to save the settings as a business profile; either answer starts the run.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-364', title: 'Start run asks whether to save the settings as a business profile', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByPlaceholder(/business/i).first().fill(a.business || 'Walk Example Co');
    await page.getByRole('button', { name: 'Start run' }).click({ timeout: 20000 });
    await page.waitForTimeout(1500);
  },
  async expect(page) {
    const c = checks();
    c.ok(await page.getByRole('button', { name: 'Run without saving' }).count() > 0, 'the save-profile dialog did not open with a Run without saving answer');
    return c.failures;
  },
};
main(spec, import.meta.url);
