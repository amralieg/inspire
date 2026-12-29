// c121a3 REQ-405: a person who is not the installer (the walk principal) signs in to the installed App: the App's own model check
// (served on /api/defaults modelAccess) is not blocked, and the launch check (POST /api/run/check) has no model Permission Required entry.
import { checks, main } from './rowwalk.mjs';
let got = {};
export const spec = {
  id: 'REQ-405', title: 'Non-installer: no model-access error on the launch check', needs: [],
  route: () => '/',
  async steps(page) {
    got = await page.evaluate(async () => {
      const me = await fetch('/api/me').then((r) => r.json()).catch(() => ({}));
      const d = await fetch('/api/defaults').then((r) => r.json()).catch(() => ({}));
      const t0 = Date.now(); let chk = {}; let tries = 0;
      while (Date.now() - t0 < 50000) {
        tries++;
        const r = await fetch('/api/run/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ params: { '00_business_name': 'Walk', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'system.information_schema' } }) });
        const b = await r.json().catch(() => ({}));
        chk = { status: r.status, body: b };
        if (!b.check_pending) break;
        await new Promise((x) => setTimeout(x, b.retry_after_ms || 3000));
      }
      return { me: JSON.stringify(me).slice(0, 200), access: d.modelAccess || null, chk, tries };
    });
    console.log('c121a3m', JSON.stringify(got).slice(0, 3000));
  },
  async expect(page) {
    const c = checks(); const b = got.chk?.body || {}; const s = JSON.stringify(b);
    c.ok([200, 403].includes(got.chk?.status) && !b.check_pending, `run check status=${got.chk?.status} pending=${b.check_pending}`); // 403 here lists tables the probe scope cannot read, not a model refusal
    c.ok(!/model|chat|serving|EXECUTE|AI (is )?not available/i.test(JSON.stringify(b.permissions || [])), `model entry in permissions: ${JSON.stringify(b.permissions).slice(0, 300)}`);
    c.ok(!/AI (is )?not available|cannot call any chat model/i.test(s), `AI not available text in run check: ${s.slice(0, 300)}`);
    c.ok(got.access && got.access.blocked !== true, `App model check blocked or missing: ${JSON.stringify(got.access).slice(0, 300)}`);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    c.ok(!/AI (is )?not available|AI features are not available/i.test(body), 'home page says AI not available');
    return c.failures;
  },
};
spec.expectedBad = ['403 POST /api/run/check'];
main(spec, import.meta.url);
