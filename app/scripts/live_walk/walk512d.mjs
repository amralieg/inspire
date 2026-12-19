// REQ-512d: Review has no Build next; the run name and its total value sit in the run box. Opens the read-only demo run (no discovery run needed), or --session <run id> for a real run.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-512d', title: 'Review: no Build next, run name and value in the run box', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/'),
  async steps(page, a) {
    if (!a.session) {
      const start = page.getByRole('button', { name: 'Get Started', exact: true }).first();
      if (await start.isVisible({ timeout: 15000 }).catch(() => false)) await start.click();
      await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 60000 });
      const onReview = await page.locator('[data-run-box]').first().waitFor({ timeout: 20000 }).then(() => true, () => false);
      if (!onReview) {
        await page.getByRole('tab', { name: /^Review/ }).or(page.getByRole('button', { name: /^Review/ })).or(page.getByRole('link', { name: /^Review/ })).first().click({ timeout: 30000 });
      }
    }
    await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
  },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-run-box]'), 'run box not shown on Review'))) return c.failures;
    const box = page.locator('[data-run-box]').first();
    c.ok((await box.locator('h2').first().innerText()).trim().length > 0, 'run box shows no run name');
    c.ok(await box.locator('[data-run-total-value]').count() === 1, 'run box shows no total value');
    c.ok(await page.locator('[data-build-next]').count() === 0, 'a Build next section is on Review');
    c.ok(await page.getByText('Build next', { exact: true }).count() === 0, 'a "Build next" heading is on Review');
    return c.failures;
  },
};
main(spec, import.meta.url);
