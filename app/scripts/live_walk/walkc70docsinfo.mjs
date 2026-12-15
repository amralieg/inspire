// C70-DOCSINFO-REQ806: in the demo Review (168 use cases) a row past the 20th opens its reader on click, and Enter on the focused row opens it too.
// Also records /api/defaults (envSkipsSetupWizard) and the served bundle name. Usage: no args.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'C70-DOCSINFO-REQ806', title: 'A use case row past the first 20 opens its reader (demo Review)', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.defaults = await page.evaluate(() => fetch('/api/defaults').then((r) => r.json()).catch((e) => ({ error: String(e) })));
    a.bundle = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter((s) => /index-/.test(s)).join(','));
    a.showcase = await page.evaluate(() => fetch('/api/showcase').then(async (r) => `${r.status} ${(await r.text()).slice(0, 150)}`).catch((e) => String(e)));
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }).catch(() => {});
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 30000 });
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    const sel = page.locator('select').filter({ has: page.locator('option', { hasText: /./ }) }).first();
    const opts = await sel.locator('option').allTextContents().catch(() => []);
    a.demos = [];
    for (const o of opts) {
      if ((await page.locator('[data-use-case-row]').count()) > 30) break;
      await sel.selectOption({ label: o }).catch(() => {}); await page.waitForTimeout(6000);
      a.demos.push(`${o}:${await page.locator('[data-use-case-row]').count()}`);
    }
    a.rows = await page.locator('[data-use-case-row]').count();
    const row = page.locator('[data-use-case-row]').nth(24);
    await row.scrollIntoViewIfNeeded();
    a.lightBefore = await row.evaluate((el) => el.hasAttribute('data-row-light'));
    await row.click({ timeout: 10000 });
    await page.locator('[data-review-reader]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    a.opened = await page.locator('[data-review-reader]').count();
    a.readerText = a.opened ? ((await page.locator('[data-review-reader]').first().innerText()) || '').slice(0, 120) : '';
    await page.getByRole('button', { name: 'Close the reader' }).first().click({ timeout: 5000 }).catch(() => {});
    const row2 = page.locator('[data-use-case-row]').nth(30);
    await row2.scrollIntoViewIfNeeded();
    await row2.focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-review-reader]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    a.openedEnter = await page.locator('[data-review-reader]').count();
    console.log('C70 detail', JSON.stringify({ defaults: a.defaults, showcase: a.showcase, demos: a.demos, bundle: a.bundle, rows: a.rows, lightBefore: a.lightBefore, opened: a.opened, openedEnter: a.openedEnter, readerText: a.readerText }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.defaults && a.defaults.envSkipsSetupWizard === true, `/api/defaults envSkipsSetupWizard is ${a.defaults && a.defaults.envSkipsSetupWizard}`);
    c.ok((a.rows || 0) > 24, `demo Review lists only ${a.rows} rows`);
    c.ok(a.opened > 0, 'clicking row 25 opened no reader');
    c.ok(a.openedEnter > 0, 'Enter on row 31 opened no reader');
    return c.failures;
  },
};
main(spec, import.meta.url);
