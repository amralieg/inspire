// REQ-189-GEN-APP (REQ-1085): the generated App of a built use case shows its tile with a state and an open link, and no error alert.
// Usage: --app-url URL --session <run id> [--uc <use case id>] --vp desktop|laptop
import { checks, main, buildRoute } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-189-GEN-APP', title: 'Generated App: tile with a state and a link', needs: ['session'],
  route: buildRoute,
  async steps(page) { await page.locator('[data-asset-tile="app"]').first().waitFor({ timeout: 30000 }); },
  async expect(page) {
    const c = checks(); const t = page.locator('[data-asset-tile="app"]');
    if (!(await c.visible(t, 'App tile missing'))) return c.failures;
    c.ok((await t.first().innerText()).trim().length > 3, 'App tile is empty');
    c.ok(await t.first().locator('a[href]').count() > 0, 'App tile has no link to open the App');
    c.ok(await page.locator('[role=alert]').count() === 0, 'build page shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
