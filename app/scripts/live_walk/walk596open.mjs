// REQ-596: opening Start and the wizard's first step makes no capability probe (preflight ... capabilities=1) and raises no Permission Required dialog; the check runs only after the asset choice.
import { checks, main } from './rowwalk.mjs';
const seen = [];
export const spec = {
  id: 'REQ-596_open', title: 'Wizard step 1: no capability probe and no Permission Required dialog', needs: [],
  route: () => '/#/start',
  async steps(page) {
    page.on('request', (r) => { if (/preflight|capabilit/i.test(r.url())) seen.push(r.url().replace(/\?.*/, '')); });
    await page.getByRole('button', { name: /^\s*start new discovery\s*$/i }).first().click({ timeout: 10000 });
    await page.waitForTimeout(4000);
  },
  async expect(page) {
    const c = checks();
    c.ok(await page.locator('[data-wiz-step]').count() > 0, 'wizard did not open');
    c.ok(await page.locator('[data-permission-dialog]').count() === 0, 'a Permission Required dialog opened on step 1');
    c.ok(seen.length === 0, `capability probe on step 1: ${seen.join(',')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
