// REQ-512c/512d: Review rows show a larger name, the value and score boxes never cover the reviewed text and sit to the right; Review has no Build next, the run box shows the run name and total value.
// Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
const overlap = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
export const spec = {
  id: 'REQ-512c', title: 'Review rows: bigger name, no overlap, boxes at the right, no Build next', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 }); },
  async expect(page) {
    const c = checks();
    const rows = page.locator('[data-use-case-row]');
    const n = Math.min(await rows.count(), 6);
    c.ok(n > 0, 'no use case rows listed');
    const wide = page.viewportSize().width >= 768;
    for (let i = 0; i < n; i++) {
      const row = rows.nth(i);
      const rb = await row.boundingBox(); const name = await row.locator('[data-row-name]').boundingBox();
      const value = await row.locator('[data-value-box]').first().boundingBox(); const score = await row.locator('[data-score-box]').first().boundingBox();
      const font = await row.locator('[data-row-name]').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      c.ok(font >= 18, `row ${i}: name font ${font}px is under 18px`);
      const texts = await row.locator('[data-row-name], [data-row-statement], [data-row-domain]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
      for (const t of texts) { c.ok(!overlap(t, value), `row ${i}: value box covers the reviewed text`); c.ok(!overlap(t, score), `row ${i}: score box covers the reviewed text`); }
      c.ok(!overlap(value, score), `row ${i}: value and score boxes overlap`);
      if (wide) c.ok(value.x > name.x + name.width - 1 && value.x + value.width > rb.x + rb.width * 0.7, `row ${i}: boxes are not to the right of the name`);
    }
    c.ok(await page.locator('[data-build-next]').count() === 0, 'Review shows a Build next section');
    const box = page.locator('[data-run-box]');
    c.ok((await box.locator('h2').innerText().catch(() => '')).trim().length > 0, 'run box has no run name');
    c.ok(await box.locator('[data-run-total-value]').count() === 1, 'run box has no total value');
    return c.failures;
  },
};
main(spec, import.meta.url);
