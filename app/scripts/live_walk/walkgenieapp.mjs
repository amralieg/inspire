// REQ-189-GENIE-APP (REQ-1085): Genie of a built use case: its tile links to the Genie Agent, and the build messages section shows Genie's feed; no error alert.
// Usage: --app-url URL --session <run id> [--uc <use case id>] --vp desktop|laptop
import { checks, main, buildRoute } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-189-GENIE-APP', title: 'Genie: tile with a link and the build feed', needs: ['session'],
  route: buildRoute,
  async steps(page) { await page.locator('[data-asset-tile="genie_space"]').first().waitFor({ timeout: 30000 }); },
  async expect(page) {
    const c = checks(); const t = page.locator('[data-asset-tile="genie_space"]');
    if (await c.visible(t, 'Genie tile missing')) c.ok(await t.first().locator('a[href]').count() > 0, 'Genie tile has no link to the Genie Agent');
    c.ok(await page.locator('[data-genie-feed]').count() > 0, "Genie's build messages feed missing");
    c.ok(await page.locator('[role=alert]').count() === 0, 'build page shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
