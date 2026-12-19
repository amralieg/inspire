// Probe: open the Review page, expand the error banner Details and report its text as the row detail (records why Review reads "No review yet").
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-review-details', title: 'Review page Details text', needs: ['session'],
  route: () => '/',
  async expect(page, a) {
    const c = checks();
    await page.goto(page.url().split('#')[0] + `#/review/${a.session}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(8000);
    const d = page.getByText('Details', { exact: true }).first();
    if (await d.count()) { await d.click(); await page.waitForTimeout(1500); }
    const txt = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    c.ok(false, 'REVIEW_TEXT: ' + txt.slice(0, 1800));
    return c.failures;
  },
};
main(spec, import.meta.url);
