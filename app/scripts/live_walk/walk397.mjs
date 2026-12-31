// REQ-397: an open record panel shows one primary action, a short secondary row, and one note box.
// Usage: --genapp <built App URL> (a build whose Work page lists records). Rows are opened by their label button.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-397', title: 'Record panel: one primary action, short secondary row, one note box', needs: ['genapp'],
  route: () => '/',
  async steps(page, a) {
    await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('.card--table tbody .cell-t').first().click({ timeout: 45000 });
    await page.locator('dialog.drawer[open] .dr-act').first().waitFor({ timeout: 30000 });
  },
  async expect(page) {
    const c = checks(); const drawer = page.locator('dialog.drawer[open]');
    c.ok((await drawer.locator('.dr-act .btn--pri').count()) === 1, 'the panel does not show exactly one primary action');
    c.ok((await drawer.locator('.dr-act button:visible').count()) <= 6, 'the secondary row is longer than six buttons');
    c.ok((await drawer.locator('textarea:visible').count()) === 1, 'the panel does not show exactly one note box');
    return c.failures;
  },
};
main(spec, import.meta.url);
