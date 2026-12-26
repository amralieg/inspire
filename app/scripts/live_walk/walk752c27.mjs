// REQ-752-c27: the built use case header shows the Inspire score in a score box and no value box; Vibe and Uninstall sit under the name.
// Usage: --session <run id> --uc <built use case id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-752-c27', title: 'Built use case header: score box, no value box', needs: ['session', 'uc'],
  route: (a) => `/#/implement/${a.session}/${a.uc}`,
  async steps(page) { await page.locator('header[data-pinned-name]').waitFor({ state: 'visible', timeout: 30000 }); },
  async expect(page) {
    const c = checks();
    const h = page.locator('header[data-pinned-name]');
    c.ok(await h.locator('[data-score-box]').count() === 1, 'not exactly one score box in the header');
    c.ok(await h.locator('[data-value-box], [data-value-yearly]').count() === 0, 'a value box is in the header');
    c.ok(await h.locator('[data-vibe-features]').count() > 0, 'no Vibe action in the header');
    return c.failures;
  },
};
main(spec, import.meta.url);
