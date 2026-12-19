// c104w55: REQ-630 (Runs page: overall band, three aligned boxes per run, Recent/Value sort), REQ-626 (icons on wizard, choices, domains) on an installed App.
// Usage: --row 630|626
import { checks, main } from './rowwalk.mjs';
const rows = {
  630: {
    id: 'REQ-630', title: 'Runs page: overall band, three aligned iconed boxes per run, Recent/Value sort',
    route: () => '/#/start',
    async steps(page) { await page.waitForTimeout(6000); },
    async expect(page) {
      const c = checks();
      const band = page.locator('[data-overall]');
      await c.visible(band, 'no overall band ([data-overall]) on the Runs page');
      for (const m of ['score', 'value', 'saved']) {
        const box = band.locator(`[data-metric="${m}"]`);
        c.ok(await box.count() > 0, `overall band has no ${m} box`);
        if (await box.count()) c.ok(await box.first().locator('svg').count() > 0, `overall ${m} box has no icon`);
      }
      const tops = await band.locator('[data-metric]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      c.ok(tops.length >= 2 && tops.every((t) => t === tops[0]), `overall boxes are not aligned on one row: tops ${tops}`);
      const sort = page.locator('[data-run-sort] button');
      c.ok(await sort.count() === 2, 'sort control does not offer Recent and Value');
      const rowsN = await page.locator('[data-run-boxes]').count();
      if (rowsN) {
        const t = await page.locator('[data-run-boxes]').first().locator('[data-metric]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
        c.ok(t.length === 3 && t.every((x) => x === t[0]), `a run row does not show three aligned boxes: tops ${t}`);
        await page.locator('[data-run-sort] button', { hasText: 'Value' }).click();
        await page.waitForTimeout(800);
        c.ok(await page.locator('[data-run-sort] button[aria-pressed="true"]', { hasText: 'Value' }).count() === 1, 'Value sort did not engage');
      } else c.ok(false, 'no run row with [data-run-boxes] on the App (needs a finished run)');
      return c.failures;
    },
  },
  626: {
    id: 'REQ-626', title: 'Icons on wizard title, pills and choices',
    route: () => '/#/start',
    async steps(page) {
      await page.waitForTimeout(3000);
      await page.getByRole('button', { name: /Start New Discovery/i }).first().click();
      await page.waitForSelector('[data-wiz-heading]', { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1000);
    },
    async expect(page) {
      const c = checks();
      const body = page.locator('body');
      c.ok(await body.locator('[data-wiz-heading] svg').count() >= 1, 'wizard title has no icon');
      const pills = page.locator('ol[aria-label="Steps"] li');
      c.ok(await pills.count() > 0 && await pills.locator('svg').count() >= await pills.count(), 'a wizard step pill has no icon');
      const paths = page.locator('[data-wiz-path]');
      if (await paths.count()) c.ok(await paths.locator('svg').count() >= await paths.count(), 'a path choice has no icon');
      return c.failures;
    },
  },
};
const spec = rows[process.argv[process.argv.indexOf('--row') + 1]];
main(spec, import.meta.url);
