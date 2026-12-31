// REQ-301: the App owner (the signed-in identity, who owns the data) never sees a missing-grant dialog for their own App.
// Opens the home page and the start wizard, waits for the permission check to settle, and fails if the Permission Required dialog appears.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-301', title: 'Owner sees no missing-grant dialog', needs: [],
  route: () => '/',
  async steps(page) {
    await page.waitForTimeout(6000);
  },
  async expect(page) {
    const c = checks();
    const dlg = () => page.locator('[data-permission-dialog]').count();
    c.ok(await dlg() === 0, 'Permission Required dialog open on the home page');
    await page.goto(page.url().replace(/#.*$/, '') + '#/start', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(8000);
    c.ok(await dlg() === 0, 'Permission Required dialog open on the start wizard');
    const body = await page.locator('body').innerText();
    c.ok(!/Permission Required/i.test(body), 'text "Permission Required" on the page');
    c.ok(body.trim().length > 50, 'page is empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
