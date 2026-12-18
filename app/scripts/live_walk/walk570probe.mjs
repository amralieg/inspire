// REQ-570 probe: list the review sessions the App already holds (#/runs), to choose a session for the Documents walk.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-570-probe', title: 'List sessions of the installed App', needs: [],
  route: () => '/#/runs',
  async steps(page, a) {
    await page.waitForTimeout(8000);
    a.links = await page.evaluate(() => [...document.querySelectorAll('a[href*="review"],[data-session-id],[data-run-id]')].map((x) => x.getAttribute('href') || x.dataset.sessionId || x.dataset.runId).slice(0, 20));
    a.text = (await page.locator('body').innerText()).slice(0, 600).replace(/\s+/g, ' ');
    console.log('PROBE links=' + JSON.stringify(a.links) + ' text=' + a.text);
  },
  async expect() { return checks().failures; },
};
main(spec, import.meta.url);
