// REQ-657: Overview shows the executive summary, then the figure tiles, then the value map (no use-case table, no build order); Download Excel is on the Use cases tab and downloads a file.
// Usage: no args; opens the shipped demo from the home page (read-only), so no run id is needed.
import { checks, main } from './rowwalk.mjs';
const nav = (page, name) => page.locator('[data-results-nav-item]').filter({ hasText: new RegExp(`^\\s*${name}`) }).first();
export const spec = {
  id: 'REQ-657', title: 'Overview order: summary, figures, value map; Download Excel on Use cases', needs: [],
  route: () => '/#/',
  async steps(page, a) {
    await page.getByRole('button', { name: /Get Started/ }).first().click({ timeout: 30000 });
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 60000 });
    await nav(page, 'Overview').waitFor({ timeout: 60000 });
    await nav(page, 'Overview').click();
    await page.locator('[data-value-map]').first().waitFor({ timeout: 60000 });
    // The summary block renders only when the run has summary text: try each shipped demo until one has it.
    const sel = page.locator('select').filter({ has: page.locator('option') }).first();
    const opts = await page.locator('header ~ * select, [data-showcase-bar] select, select').first().locator('option').allInnerTexts().catch(() => []);
    a.demos = opts.length;
    for (let i = 0; i < opts.length && !(await page.locator('[data-executive-summary]').count()); i++) {
      await page.locator('select').first().selectOption({ index: i }).catch(() => {});
      await nav(page, 'Overview').click({ timeout: 30000 }).catch(() => {});
      await page.locator('[data-value-map]').first().waitFor({ timeout: 30000 }).catch(() => {});
      a.demo = opts[i];
    }
    a.order = await page.evaluate(() => ['[data-executive-summary]', 'section[aria-label="Figures of this run"]', '[data-value-map]']
      .map((sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : null; }));
    a.overview = {
      table: await page.locator('[data-overview-table], [data-value-run-panel] table, [data-value-row]').count(),
      build: await page.getByText('Suggested build order').count(),
      excel: await page.getByRole('button', { name: /Download Excel/ }).count(),
    };
    await page.screenshot({ path: `${a.out}/shots/REQ-657_overview_${page.viewportSize().width}.png`, fullPage: true }).catch(() => {});
    await nav(page, 'Use cases').click();
    const more = page.getByRole('button', { name: /^(More filters|Advanced)/ }).first();
    if (await more.count()) await more.click().catch(() => {});
    const dl = page.getByRole('button', { name: /Download Excel/ }).first();
    await dl.waitFor({ timeout: 30000 });
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), dl.click()]);
    a.file = d.suggestedFilename();
  },
  async expect(page, a) {
    const c = checks();
    const o = a.order || [];
    c.ok(o.length === 3 && o.every((y) => y != null), `summary, figures and value map not all shown: ${o}`);
    c.ok(o[0] < o[1] && o[1] < o[2], `order not summary<figures<value map: ${o}`);
    c.ok(a.overview?.table === 0, 'a use-case table shows on Overview');
    c.ok(a.overview?.build === 0, 'Suggested build order shows on Overview');
    c.ok(a.overview?.excel === 0, 'Download Excel shows on Overview');
    c.ok(/\.xlsx$/.test(a.file || ''), `Download Excel on Use cases gave no .xlsx file: ${a.file}`);
    console.log('WALK657', JSON.stringify({ demo: a.demo, demos: a.demos, order: o, overview: a.overview, file: a.file }));
    return c.failures;
  },
};
main(spec, import.meta.url);
