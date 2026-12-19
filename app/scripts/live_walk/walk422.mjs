// REQ-422: explicit catalog access goes through; the finished Discover run's Monitor shows no PERMISSION_DENIED / model refusal / Unity Gateway error.
// Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-422', title: 'Discover Monitor shows no model refusal or PERMISSION_DENIED', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    const body = await page.locator('body').innerText();
    for (const bad of [/PERMISSION_DENIED/i, /pay-per-token/i, /Unity Gateway/i, /models? refused/i, /refused/i, /endpoint .* disabled/i]) c.ok(!bad.test(body), `Monitor shows ${bad}`);
    c.ok(/use case|Use case/.test(body), 'Monitor shows no use cases text');
    return c.failures;
  },
};
main(spec, import.meta.url);
