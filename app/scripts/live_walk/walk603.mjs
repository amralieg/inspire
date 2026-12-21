// REQ-603: Links runs by itself once Classify finishes: on an open Start New Discovery run at the Links step, a progress bar or a result shows with no click.
// Usage: --session <run id whose wizard has reached Links>. Route is that run's Links step (wizard resume).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-603', title: 'Links runs automatically after Classify', needs: ['session'], route: () => '/#/start',
  async steps(page, a) { await page.locator(`[data-run="${a.session}"]`).first().click({ timeout: 15000 }).catch(() => {}); await page.waitForTimeout(5000); },
  async expect(page, a) {
    const c = checks();
    const links = page.locator('[data-wiz-joins-loading], [role="progressbar"], [data-wiz-links-summary]');
    await c.visible(links.first(), 'REQ-603: Links shows no progress or result without a click', 60000);
    await page.screenshot({ path: `${a.out}/shots/REQ-603_${a.viewport || 'vp'}.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
