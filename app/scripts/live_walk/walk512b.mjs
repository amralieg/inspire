// REQ-512b: a Review row has a rename (pencil) button next to the use case name, and the run box at the top shows the total value; value and score boxes are shown on every row.
// Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-512b', title: 'Review: pencil rename on the name, run total value, value and score boxes', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 }); },
  async expect(page) {
    const c = checks();
    const row = page.locator('[data-use-case-row]').first();
    c.ok(await row.getByRole('button', { name: /^Rename / }).count() === 1, 'row has no rename (pencil) button');
    c.ok(await row.locator('[data-value-box]').count() > 0, 'row has no value box');
    c.ok(await row.locator('[data-score-box]').count() > 0, 'row has no score box');
    c.ok(await page.locator('[data-run-box] [data-run-total-value]').count() === 1, 'run box shows no total value');
    await row.getByRole('button', { name: /^Rename / }).click();
    c.ok(await row.locator('input[aria-label^="Use case name for"]').count() === 1, 'rename did not open the name field');
    await page.keyboard.press('Escape');
    return c.failures;
  },
};
main(spec, import.meta.url);
