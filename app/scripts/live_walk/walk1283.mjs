// REQ-1283 installed build check: the Lakebase read answers; a missing OAuth scope is never shown as Permission Required (ISS-C85-01).
import { checks, main } from './rowwalk.mjs';
let got = {};
export const spec = {
  id: 'REQ-1283', title: 'Lakebase read does not turn a scope refusal into Permission Required', needs: [],
  route: () => '/',
  async steps(page) {
    got = await page.evaluate(async () => {
      const r = await fetch('/api/inspire/implement/lakebase?tables=' + encodeURIComponent('system.information_schema.tables'));
      const b = await r.json().catch(() => ({}));
      return { status: r.status, keys: Object.keys(b), permissions: Array.isArray(b.permissions) ? b.permissions.length : null, text: JSON.stringify(b).slice(0, 300) };
    });
    console.log('lakebase probe', JSON.stringify(got));
  },
  async expect() { const c = checks(); c.ok(got.status === 200 || (got.status === 403 && got.permissions > 0 && !/scope/i.test(got.text)), `status=${got.status} ${got.text}`); c.ok(!/scope/i.test(got.text) || got.status === 200, 'scope refusal surfaced'); return c.failures; },
};
main(spec, import.meta.url);
