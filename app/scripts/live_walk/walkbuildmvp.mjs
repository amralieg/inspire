// REQ-189-BUILD-MVP (REQ-1085): Review offers Build MVP on a use case; the build page then shows the six asset tiles and the progress panel, no error alert.
// Usage: --app-url URL --session <run id> --vp desktop|laptop. Opens the page only: it never starts a build (the coordinator dispatches live builds).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-189-BUILD-MVP', title: 'Build MVP offered in Review; build page shows tiles and progress', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    a.offered = await page.getByRole('button', { name: /Build MVP/ }).count();
    await page.goto(new URL(page.url()).origin + `/#/build/${a.session}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-asset-tiles]').waitFor({ timeout: 30000 }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.offered > 0, 'Review offers no Build MVP button');
    if (await c.visible(page.locator('[data-asset-tiles]'), 'asset tiles missing on the build page')) c.ok(await page.locator('[data-asset-tile]').count() === 6, 'build page does not show six asset tiles');
    await c.visible(page.locator('[data-mvp-progress]'), 'MVP progress panel missing');
    c.ok(await page.locator('[role=alert]').count() === 0, 'build page shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
