// REQ-092 (with REQ-506): a built MVP App opens in Genie mode on first load and the Genie view shows the build progress or how the latest run ended.
// REQ-506 behaviour (decided test genieFirstLoad.test.mjs): Genie sits behind the Screen | Genie switch; a fresh browser session (no inspire-genie-closed in sessionStorage) lands in Genie mode; a switch to Screen holds across a reload.
// Usage: submit with --app <built MVP App URL>. A fresh browser context per viewport is the first load.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-092', title: 'Built MVP App opens in Genie mode on first load and shows build progress',
  needs: [],
  route: () => '/',
  async steps(page) { await page.locator('[data-ready], .fatal').first().waitFor({ state: 'attached', timeout: 60000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-mode-switch]'), 'Screen | Genie switch [data-mode-switch] not shown', 30000))) return c.failures;
    if (!(await c.visible(page.locator('[data-genie-full]'), 'Genie view [data-genie-full] not open on first load', 30000))) return c.failures;
    const status = page.locator('[data-genie-full] .g-h + [data-build-status]');
    if (await c.visible(status, 'build status line [data-build-status] not right under the Genie header', 20000)) {
      const t = await status.first().innerText();
      c.ok(/^Step \d+ of \d+: .+|^Latest run/.test(t), `build status line says neither a build step nor the latest run: "${t.slice(0, 80)}"`);
    }
    await page.locator('[data-mode-switch] [data-mode="screen"]').click();
    await page.locator('[data-genie-full]').waitFor({ state: 'detached', timeout: 10000 }).catch(() => c.ok(false, 'Screen switch did not close the Genie view'));
    await page.reload();
    await page.locator('[data-ready], .fatal').first().waitFor({ state: 'attached', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1500);
    c.ok((await page.locator('[data-genie-full]').count()) === 0, 'Screen choice did not hold after a reload');
    return c.failures;
  },
};
main(spec, import.meta.url);
