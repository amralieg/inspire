// REQ-505: every run on the Runs page shows its business value in a red box (value-red classes, readable text); a run with no value shows the not-calculated badge instead.
// Usage: no args. Fails when the page lists no run at all (nothing to show a box on).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-505', title: 'Runs page: each run shows its value in a red box', needs: [],
  route: () => '/',
  async steps(page) {
    const start = page.getByRole('button', { name: 'Get Started', exact: true }).first();
    if (await start.isVisible({ timeout: 15000 }).catch(() => false)) await start.click();
    await page.locator('[data-run]:not([data-run="demo"])').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(4000);
  },
  async expect(page) {
    const c = checks();
    const runs = page.locator('[data-run]:not([data-run="demo"])');
    const n = await runs.count();
    if (!c.ok(n > 0, 'no run listed on the Runs page')) return c.failures;
    let boxes = 0;
    for (let i = 0; i < n; i++) {
      const run = runs.nth(i);
      const id = await run.getAttribute('data-run');
      const box = run.locator('[data-run-value-box]').first();
      if (await box.count()) {
        boxes++;
        const cls = (await box.getAttribute('class')) || '';
        const bg = await box.evaluate((el) => getComputedStyle(el).backgroundColor);
        c.ok(/bg-db-red/.test(cls) && /border-db-red/.test(cls), `run ${id}: box lacks value-red classes: ${cls.slice(0, 120)}`);
        c.ok(/\d/.test(await box.innerText()), `run ${id}: red box shows no value`);
        console.log(`run ${id}: red box bg=${bg}`);
      } else {
        c.ok(await run.locator('[data-run-value-state="not-calculated"]').count() > 0, `run ${id}: neither a red value box nor the not-calculated badge`);
      }
    }
    console.log(`runs=${n} red boxes=${boxes}`);
    c.ok(boxes > 0, `no run shows a red value box (${n} runs, all not calculated)`);
    return c.failures;
  },
};
main(spec, import.meta.url);
