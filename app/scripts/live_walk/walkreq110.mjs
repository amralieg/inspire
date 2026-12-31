// REQ-110 (rowwalk spec, not submitted): the generated App's left nav has no Feedback or Reported issues; Settings holds Feedback, Report an issue and Reported issues.
// Usage: --page <the generated App's first page id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-110', title: 'Feedback and Reported issues live in Settings, not the nav', needs: ['page'],
  route: () => '/',  // the generated App's own hash route is set in steps; it is not an Inspire page hash
  async steps(page, a) { await page.evaluate((h) => { location.hash = h; }, `#/${a.page}/settings`); },
  async expect(page) {
    const c = checks();
    await c.visible(page.locator('[data-group="feedback"]').getByRole('button', { name: 'Report an issue', exact: true }), 'Settings has no Report an issue button under Feedback');
    c.ok(await page.locator('[data-group="reports"]').count() > 0, 'Settings has no Reported issues group');
    const nav = (await page.locator('nav, [role=navigation]').allInnerTexts()).join(' ').toLowerCase();
    c.ok(!/\bfeedback\b/.test(nav) && !/reported issues/.test(nav), `the nav still lists Feedback or Reported issues: ${nav.replace(/\s+/g, ' ').slice(0, 160)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
