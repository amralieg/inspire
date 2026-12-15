// walkdevH2 probe: print the Monitor text of a Discover session (read-only).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'DEVH2-PROBE', title: 'Monitor state of a Discover session', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    const t = await page.locator('body').innerText();
    console.log('BODY', JSON.stringify(t.slice(0, 1500)));
    c.ok(/Databricks job/i.test(t), 'no job line on the Monitor');
    return c.failures;
  },
};
main(spec, import.meta.url);
