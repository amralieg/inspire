// REQ-440: Build MVP Measure shows the use case value. Needs: --session with an MVP use case (--uc). Written from the row's acceptance; syntax-checked only, never run against an installed App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-440', title: 'Build MVP Measure shows the use case value', needs: ['session'],
  route: (a) => `/?session=${a.session}&page=implement`,
  async steps(page, a) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    await c.visible(page.locator('[data-mvp-value]'), 'no value panel in the MVP view'); c.ok(await page.locator('[data-value-none]').count() === 0 || /calculate/i.test(await page.locator('body').innerText()), 'a use case with no value does not ask to calculate it');
    return c.failures;
  },
};
main(spec, import.meta.url);
