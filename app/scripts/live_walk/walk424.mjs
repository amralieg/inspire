// REQ-424: the installed App records its own live chat-model call (D-UGW-4A) and the Start page loads clean.
// Row: Start page opens, GET /api/defaults carries modelAccess with a decided state (checked+callable, or a blocked record naming the admin step).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-424', title: 'Start page loads; App self-check record present on /api/defaults', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2000);
    a.defaults = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, body: await r.json().catch(() => null) }; });
  },
  async expect(page, a) {
    const c = checks();
    const d = a.defaults || {};
    c.ok(d.status === 200, `/api/defaults status ${d.status}`);
    const m = d.body && d.body.modelAccess;
    c.ok(!!m, 'modelAccess missing from /api/defaults');
    c.ok(!!m && !['pending', 'unchecked', 'error'].includes(m.state), `modelAccess not decided: ${JSON.stringify(m).slice(0, 300)}`);
    console.log('modelAccess', JSON.stringify(m || null).slice(0, 600));
    c.ok(await page.locator('body').innerText().then((t) => t.length > 50), 'Start page is empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
