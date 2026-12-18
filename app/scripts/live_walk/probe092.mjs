// REQ-092 probe: records what the freshness call returns on a built MVP App's first load (walk script, not a decided test).
import { main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-092', title: 'freshness response on first load', needs: [],
  route: () => '/',
  async steps(page) {
    this.seen = [];
    page.on('response', async (r) => { if (/freshness/.test(r.url())) this.seen.push(`${r.status()} ${r.url().split('/').slice(-1)[0].slice(0, 80)} ${(await r.text().catch(() => '')).slice(0, 700)}`); });
    await page.reload(); // the listener is attached after the first load: reload so the freshness call is seen
    await page.locator('[data-ready], .fatal').first().waitFor({ state: 'attached', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(6000);
  },
  async expect() { return this.seen.length ? this.seen.map((s) => `INFO ${s}`) : ['INFO no freshness call seen']; },
};
main(spec, import.meta.url);
