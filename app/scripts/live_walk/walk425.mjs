// REQ-425: an installed build answers through the Unity Gateway routes. The App's own model check (/api/defaults modelAccess) must be
// checked, not blocked, and name at least one callable model; the home page loads at both screens with no console errors or 4xx/5xx.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-425', title: 'Unity Gateway routes answer: the App model check is checked, not blocked, with a callable model', needs: [],
  route: () => '/',
  async steps(page) { await page.waitForLoadState('domcontentloaded'); await page.waitForTimeout(4000); },
  async expect(page) {
    const c = checks();
    const got = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, body: await r.json().catch(() => null) }; });
    c.ok(got.status === 200, `/api/defaults answered ${got.status}`);
    const m = got.body && got.body.modelAccess;
    c.ok(m && m.state === 'checked', `modelAccess state is ${m && m.state} (${(m && m.reason) || ''})`);
    c.ok(m && m.blocked === false, `modelAccess blocked is ${m && m.blocked}; setup ${m && m.setup}`);
    const n = Array.isArray(m && m.callable) ? m.callable.length : (m && m.callable ? 1 : 0);
    c.ok(n > 0, 'no callable model listed');
    console.log('ROW425 modelAccess', JSON.stringify({ state: m && m.state, blocked: m && m.blocked, setup: m && m.setup, callable: m && m.callable, limited: m && m.limited }).slice(0, 600));
    return c.failures;
  },
};
main(spec, import.meta.url);
