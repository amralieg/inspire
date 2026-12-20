// REQ-1229: a built MVP App answers /api/app 200 for its own signed-in viewer (never 403 "This App does not list the tables it reads") and its page opens.
// Usage: --mvp-route <hash route of the App's use case page, default /#/ai178uc001/genie>. WALK_APP is the MVP App URL.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1229', title: 'MVP App /api/app is not 403 and the page opens', needs: [],
  route: (a) => a['mvp-route'] || '/#/ai178uc001/genie',
  async steps(page) { await page.waitForTimeout(5000); },
  async expect(page) {
    const c = checks();
    const r = await page.evaluate(async () => { const x = await fetch('/api/app', { credentials: 'include' }); return { status: x.status, text: (await x.text()).slice(0, 300) }; });
    c.ok(r.status === 200, `/api/app answered ${r.status}: ${r.text}`);
    c.ok(!/does not list the tables/i.test(r.text), 'the 403 "does not list the tables it reads" text is served');
    const body = await page.locator('body').innerText();
    c.ok(!/does not list the tables/i.test(body) && body.trim().length > 50, 'the App page shows the refusal or is empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
