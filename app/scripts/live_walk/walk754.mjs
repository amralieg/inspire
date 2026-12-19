// REQ-754-c27: the Review side reader of a discovered use case shows the deep value (formula, each input with its source, ramp, cost, low/expected/high) without pressing Calculate.
// Usage: --session <finished Discover run id made by the build under test>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-754-c27', title: 'Side reader shows the deep value without Calculate', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 90000 });
    await page.locator('[data-row-name]').first().click();
    await page.locator('[data-review-reader]').first().waitFor({ state: 'visible', timeout: 30000 });
    await page.locator('[data-review-reader] [data-deep-value]').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  },
  async expect(page) {
    const c = checks();
    const panel = page.locator('[data-review-reader] [data-deep-value]').first();
    if (!c.ok(await panel.isVisible().catch(() => false), 'no [data-deep-value] in the side reader')) return c.failures;
    const text = await panel.innerText();
    console.log('deep value text', text.replace(/\s+/g, ' ').slice(0, 400));
    c.ok(/:\s*[\d$]/.test(text) && /(from the data|assumption)/i.test(text), 'inputs with a source are missing');
    c.ok(/Ramp:\s*\d+%/.test(text), 'ramp is missing');
    c.ok(/Cost per year/i.test(text), 'cost is missing');
    c.ok(/Low\s.+expected\s.+high\s/i.test(text), 'low/expected/high range is missing');
    c.ok((await page.locator('[data-review-reader] [data-value-calculate]').count()) === 0, 'the reader still shows a Calculate button for a use case with a deep value');
    return c.failures;
  },
};
main(spec, import.meta.url);
