// REQ-1536: the theme toggle flips the html dark class and the page background between light and dark, and the choice survives a reload.
import { checks, main } from './rowwalk.mjs';
const state = (page) => page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), bg: getComputedStyle(document.body).backgroundColor }));
export const spec = {
  id: 'REQ-1536', title: 'Theme toggle flips light and dark and survives a reload', needs: [],
  route: () => '/#/home',
  async steps() {},
  async expect(page) {
    const c = checks();
    const toggle = page.locator('button[title^="Switch to"]').first();
    if (!(await c.visible(toggle, 'theme toggle not shown', 30000))) return c.failures;
    const before = await state(page);
    await toggle.click();
    await page.waitForTimeout(500);
    const after = await state(page);
    c.ok(before.dark !== after.dark, `html dark class did not flip (${before.dark} -> ${after.dark})`);
    c.ok(before.bg !== after.bg, `page background did not change (${before.bg})`);
    await page.reload();
    await page.waitForTimeout(1500);
    const reloaded = await state(page);
    c.ok(reloaded.dark === after.dark, `choice lost after reload (${after.dark} -> ${reloaded.dark})`);
    await page.locator('button[title^="Switch to"]').first().click().catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
