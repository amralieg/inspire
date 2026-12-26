// REQ-189-REBUILD (REQ-1085): the Rebuild control of a built use case. "Add or change features" opens one MVP box and a Rebuild button that is enabled when nothing is running, or says why it waits; no error alert.
// Usage: --app-url URL --session <run id> [--uc <use case id>] --vp desktop|laptop
import { checks, main, buildRoute, openFeatures } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-189-REBUILD', title: 'Rebuild: features dialog offers Rebuild or says why it waits', needs: ['session'],
  route: buildRoute,
  async steps(page) { await openFeatures(page); },
  async expect(page) {
    const c = checks(); const d = page.locator('[data-vibe-features-dialog]');
    if (!(await c.visible(d, 'features dialog not open'))) return c.failures;
    c.ok(await d.locator('[data-vibe-box="mvp"]').count() === 1, 'the one MVP vibe box is missing');
    if (await c.visible(d.locator('[data-rebuild]'), 'Rebuild button missing')) {
      const stopped = await d.locator('[data-rebuild]').first().isDisabled();
      c.ok(!stopped || await d.locator('[data-rebuild-waits], [data-rebuild-blocked]').count() > 0, 'Rebuild is disabled and no line says why');
    }
    c.ok(await d.locator('[role=alert]').count() === 0, 'features dialog shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
