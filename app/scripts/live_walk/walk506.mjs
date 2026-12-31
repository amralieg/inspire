// REQ-506: the generated App is Mission Control: no side rail, a value chip next to the avatar, a Screen | Genie switch, an avatar menu, Work as home.
// Usage: --genapp <generated App URL> (the walk token must be allowed on it). Missing chip or switch is a FAIL.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-506_D-29', title: 'Generated App shell: top bar with value chip, Screen | Genie, avatar menu, no side rail', needs: ['genapp'],
  route: () => '/#/home',
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page) {
    const c = checks();
    await c.visible(page.locator('[data-avatar-menu]'), 'no avatar menu in the top bar');
    c.ok((await page.locator('nav[aria-label*="ide" i], [data-side-rail], aside nav').count()) === 0, 'a side rail is still shown');
    const body = await page.locator('body').innerText();
    c.ok(/Value not set|\+\$|so far/.test(body), 'no value chip text (Value not set or a +amount)');
    c.ok(/Genie/.test(body), 'no Genie switch');
    c.ok(!/Traceback|Something went wrong|\[object Object\]|NaN/.test(body), 'a visible defect string');
    return c.failures;
  },
};
main(spec, import.meta.url);
