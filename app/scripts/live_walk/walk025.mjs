// REQ-025: the run header shows the run's business value at stake (per year) with its calculated/estimated counts, and Why? opens the by-kind table.
// Usage: --session <run id>. Prints the box text and the served script hashes.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-025', title: 'Run header shows the run total at stake', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const box = page.locator('[data-run-value-box]').first();
    await box.waitFor({ timeout: 90000 });
    await page.waitForFunction(() => /\$\s?[\d.,]+[KMB]?/.test(document.querySelector('[data-run-value-box]')?.innerText || ''), null, { timeout: 60000 }).catch(() => {});
    a.text = (await box.innerText()).replace(/\s+/g, ' ');
    await box.getByRole('button', { name: /^Why\?/ }).click();
    await page.locator('[data-value-by-kind]').first().waitFor({ timeout: 10000 });
    a.kinds = (await page.locator('[data-value-by-kind]').first().innerText()).replace(/\s+/g, ' ');
  },
  async expect(page, a) {
    const c = checks();
    console.log(`scripts=${await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean).join(',')).catch(() => '')}`);
    console.log(`box=${a.text}`); console.log(`kinds=${a.kinds}`);
    c.ok(/at stake/i.test(a.text || ''), 'box has no "at stake" label');
    c.ok(/\d/.test(a.text || ''), 'box shows no figure');
    c.ok(/(calculat|estimate)/i.test(a.text || ''), 'box shows no calculated/estimated counts');
    c.ok(/Total/.test(a.kinds || ''), 'Why? table has no Total row');
    return c.failures;
  },
};
main(spec, import.meta.url);
