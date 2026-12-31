// REQ-1237 installed build check: POST /api/run/check answers (200, permissions array) well inside the App proxy's limit; a pending answer settles by retry.
import { checks, main } from './rowwalk.mjs';
let got = {};
export const spec = {
  id: 'REQ-1237', title: 'Launch check answers inside the proxy limit on the installed build', needs: [],
  route: () => '/',
  async steps(page) {
    got = await page.evaluate(async () => {
      const t0 = Date.now(); let last = {}; let tries = 0;
      while (Date.now() - t0 < 50000) {
        tries++;
        const r = await fetch('/api/run/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ params: { '00_business_name': 'Walk', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'system.information_schema' } }) });
        const b = await r.json().catch(() => ({}));
        last = { status: r.status, perms: Array.isArray(b.permissions) ? b.permissions.length : null, pending: !!b.check_pending, text: JSON.stringify(b).slice(0, 200) };
        if (!b.check_pending) break;
        await new Promise((x) => setTimeout(x, b.retry_after_ms || 3000));
      }
      return { ...last, tries, ms: Date.now() - t0 };
    });
    console.log('run check probe', JSON.stringify(got));
  },
  async expect() { const c = checks(); c.ok(got.status === 200 && got.perms !== null && !got.pending, `status=${got.status} pending=${got.pending} ${got.text}`); c.ok(got.ms < 50000, `took ${got.ms} ms`); return c.failures; },
};
main(spec, import.meta.url);
