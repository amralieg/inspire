// REQ-069 (rowwalk spec): the Work page has its status tabs and the hub offers Fix this on its To fix tile.
// Usage: --page <the generated App's first page id>. Reads only.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-069', title: 'Work tabs and Fix this links', needs: ['page'],
  route: () => '/',
  async steps(page, a) { await page.evaluate((h) => { location.hash = h; }, `#/${a.page}/work`); await page.locator('[data-tab]').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    const tabs = await page.locator('[role=tablist][aria-label="Records by status"] [data-tab]').evaluateAll((es) => es.map((e) => e.dataset.tab));
    c.ok(['open', 'mine', 'all'].every((t) => tabs.includes(t)), `Work tabs missing Open, Mine or All: ${tabs.join(',')}`);
    await page.evaluate((h) => { location.hash = h; }, `#/${a.page}`);
    await page.locator('[data-fix="fix"]').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
    const fix = page.locator('[data-fix="fix"]');
    if (c.ok(await fix.count() > 0, 'the To fix tile offers no Fix this link')) {
      c.ok((await fix.first().innerText()).trim() === 'Fix this', 'the To fix link does not read Fix this');
      await fix.first().click();
      await page.waitForTimeout(1000);
      c.ok(/\/work/.test(page.url()), `Fix this did not open the Work list: ${page.url().split('#')[1]}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
