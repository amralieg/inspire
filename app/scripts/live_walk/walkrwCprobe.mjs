// rwC probe: lists the App's finished runs (id, status, use case count) so a re-walk can pick a session. Read-only.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'RWC-PROBE', title: 'List runs on the installed App', needs: [],
  route: () => '/#/start',
  async steps(page) {
    await page.waitForTimeout(4000);
    const rows = await page.locator('[data-run]').evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 120)));
    console.log('runs', JSON.stringify(rows));
    for (let i = 0; i < Math.min(rows.length, 6); i += 1) { await page.locator('[data-run]').nth(i).locator('button').first().click(); await page.waitForTimeout(2500); console.log('run', i, page.url()); await page.goBack(); await page.waitForTimeout(2500); }
  },
  async expect() { return checks().failures; },
};
main(spec, import.meta.url);
