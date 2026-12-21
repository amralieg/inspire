// REQ-541: the focus steps draw their visual blocks as data-bound SVG with a motion state, and draw no "No data to draw" placeholder on a step that has rows.
// Usage: --genapp <generated App URL> [--page <hash route, default /#/work>].
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-541', title: 'Visual blocks draw data-bound SVG with motion state', needs: ['genapp'],
  route: () => '/',  // the generated App's own hash route is opened in steps; it is not an Inspire page hash
  async steps(page, a) { await page.goto(a.genapp + (a.page || '/#/work'), { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000); },
  async expect(page, a) {
    const c = checks();
    const one = page.getByRole('button', { name: /^One by one$/ });
    if (await one.count()) await one.first().click().catch(() => {});
    const viz = page.locator('[data-focus] [data-viz]');
    if (!await c.visible(viz.first(), 'REQ-541: no visual block drawn in the wizard', 30000)) return c.failures;
    c.ok(await viz.first().locator('svg').count() > 0, 'REQ-541: the block is not SVG');
    c.ok(['running', 'static'].includes(await viz.first().getAttribute('data-motion-state')), 'REQ-541: the block has no motion state');
    c.ok(await page.locator('[data-focus] .vz-empty').count() === 0, 'REQ-541: a step with rows shows "No data to draw"');
    await page.screenshot({ path: `${a.out}/shots/REQ-541_${a.viewport || 'vp'}.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
