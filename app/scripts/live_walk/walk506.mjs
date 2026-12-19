// REQ-506: Mission Control shell of a generated App. One top bar (use case picker, Screen | Genie switch, value chip, avatar menu), no side rail, no dock.
// Decided behaviour: app_shell/web/test/d506_shell.test.mjs. Usage: submit with --app <built MVP App URL>; a fresh browser context per viewport (1440x900, 1280x800).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-506', title: 'Generated App opens as Mission Control: simple top bar, value chip, no side rail',
  needs: [],
  route: () => '/',
  async steps(page) {
    await page.locator('[data-ready], .fatal').first().waitFor({ state: 'attached', timeout: 60000 }).catch(() => {});
    const welcome = page.locator('[data-welcome-choice="screen"]');
    if (await welcome.count()) await welcome.click().catch(() => {});
  },
  async expect(page) {
    const c = checks();
    const top = page.locator('header.top');
    if (!(await c.visible(top.locator('[data-mode-switch]'), 'top bar has no Screen | Genie switch', 30000))) return c.failures;
    c.ok((await top.locator('[data-switcher]').count()) === 1, 'top bar does not hold exactly one use case picker');
    const modes = await top.locator('[data-mode-switch] [data-mode]').evaluateAll((els) => els.map((e) => e.getAttribute('data-mode')));
    c.ok(modes.join() === 'screen,genie', `mode switch is ${modes.join() || 'empty'}, expected screen,genie`);
    c.ok((await top.locator('[data-top-value]').count()) === 1, 'value chip [data-top-value] missing from the top bar');
    c.ok((await top.locator('[data-avatar-menu]').count()) === 1, 'avatar menu missing from the top bar');
    c.ok((await page.locator('nav.side').count()) === 0, 'a side rail nav.side is still present');
    c.ok((await page.locator('[data-dock], .dock-tabs, [data-dock-tab]').count()) === 0, 'a Genie dock is still present');
    await top.locator('[data-mode-switch] [data-mode="genie"]').click();
    await c.visible(page.locator('[data-genie-full]'), 'Genie switch did not open the full Genie view', 20000);
    return c.failures;
  },
};
main(spec, import.meta.url);
