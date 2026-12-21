// REQ-416: App renders with a style chosen per kind. Needs: --session with a built App URL (--genapp). Written from the row's acceptance; syntax-checked only, never run against an installed App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-416', title: 'App renders with a style chosen per kind', needs: ['genapp'],
  route: (a) => a.genapp,
  async steps(page, a) {  },
  async expect(page, a) {
    const c = checks();
    const n = await page.locator('[data-app-style]').count(); c.ok(n > 0, 'no data-app-style on the built App'); const s = await page.locator('.app[data-app-style]').first().getAttribute('data-app-style').catch(() => null); c.ok(!!s, 'the App root names no style');
    return c.failures;
  },
};
main(spec, import.meta.url);
