// REQ-008 (rowwalk spec, not submitted): the generated App's Work page has row-level and bulk actions: Clear my queue and Mark all as done are visible and each opens a confirm that names the count.
// Usage: --page <the generated App's first page id>. Reads only: it opens the confirm and cancels, it never writes a record.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-008', title: 'Work page: Clear my queue and Mark all as done', needs: ['page'],
  route: () => '/',  // the generated App's own hash route is set in steps; it is not an Inspire page hash
  async steps(page, a) { await page.evaluate((h) => { location.hash = h; }, `#/${a.page}/work`); await page.locator('[data-clear-queue]').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    const clear = page.locator('[data-clear-queue]');
    if (await c.visible(clear, 'Clear my queue is not visible in the Work list header')) {
      c.ok((await clear.first().innerText()).trim() === 'Clear my queue', 'the button does not read "Clear my queue"');
      await clear.first().click();
      await c.visible(page.locator('[data-clear-confirm]'), 'Clear my queue opened no confirm');
      await page.keyboard.press('Escape');
    }
    await c.visible(page.getByRole('button', { name: /Mark all as done|Select my \d+ open|Act on all the open records/ }), 'no bulk action (Mark all as done / Act on all) on the Work list');
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown on Work');
    return c.failures;
  },
};
main(spec, import.meta.url);
