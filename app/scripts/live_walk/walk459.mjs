// REQ-459 (REQ-427 amended): the use case reader shows App, Dashboard, Lakebase as Yes/No and no DBU text; the DBU route is gone (404).
// Usage: --session <run id>. Opens Runs, the Review list and the first use case reader. A page with no use case is a FAIL, never a silent PASS.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-459', title: 'No DBU per use case; the DBU route is gone', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    this.seen = { body: '', rows: 0, dbuStatus: 0, requests: [] };
    page.on('request', (r) => this.seen.requests.push(r.url()));
    await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    this.seen.rows = await page.locator('[data-use-case-row]').count();
    await page.locator('[data-use-case-row]').first().click({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2000);
    this.seen.body = await page.locator('body').innerText();
    this.seen.dbuStatus = await page.evaluate(async () => (await fetch('/api/inspire/implement/usecase-dbus')).status);
  },
  async expect() {
    const c = checks(); const s = this.seen;
    c.ok(s.rows > 0, 'no use case row to read');
    c.ok(!/\bDBUs?\b/.test(s.body), 'the reader still shows DBU text');
    c.ok(s.dbuStatus === 404, `usecase-dbus answered ${s.dbuStatus}, not 404`);
    c.ok(!s.requests.some((u) => /usecase-dbus/.test(u)), 'the page asked for usecase-dbus');
    return c.failures;
  },
};
main(spec, import.meta.url);
