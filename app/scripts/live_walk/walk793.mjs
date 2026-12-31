// REQ-793: a realistic metastore (thousands of tables) is answered by the launch check inside its bound: every ask of POST /api/run/check returns in
// under 25 s (never a 504), the check settles, and the wizard's Data step shows the catalog. --scope names the catalog (or schemas) to check.
// Usage: --scope <catalog or comma list>  [--tables-expected N]
import { checks, main } from './rowwalk.mjs';
let seen = null;
export const BOUND_MS = 25000;
export const spec = {
  id: 'REQ-793', title: 'Launch check on thousands of tables answers inside its bound and settles', needs: ['scope'],
  route: () => '/',
  async steps(page, a) {
    seen = await page.evaluate(async ({ scope }) => {
      const asks = [];
      const t0 = Date.now();
      for (let i = 0; i < 40; i += 1) {
        const t = Date.now();
        const r = await fetch('/api/run/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ params: { '00_business_name': 'Walk', '01_uc_metadata': scope } }) });
        const text = await r.text();
        let d = {}; try { d = JSON.parse(text); } catch { /* not json */ }
        asks.push({ ms: Date.now() - t, status: r.status, pending: !!d.check_pending, permissions: (d.permissions || []).length, warnings: (d.warnings || []).length, head: text.slice(0, 160) });
        if (!d.check_pending) break;
        await new Promise((ok) => setTimeout(ok, Math.min(d.retry_after_ms || 3000, 3000)));
        if (Date.now() - t0 > 240000) break;
      }
      return { asks, total: Date.now() - t0 };
    }, { scope: a.scope });
    console.log('REQ-793 asks', JSON.stringify(seen.asks.map((x) => [x.status, x.ms, x.pending ? 'pending' : 'settled'])), 'total ms', seen.total);
  },
  async expect() {
    const c = checks();
    const last = seen?.asks?.[seen.asks.length - 1];
    c.ok(!!last, 'no ask made');
    if (!last) return c.failures;
    for (const x of seen.asks) c.ok(x.ms < BOUND_MS && x.status < 500, `an ask took ${x.ms} ms with status ${x.status}: ${x.head}`);
    c.ok(!last.pending, `the check never settled in ${seen.total} ms`);
    c.ok(last.status === 200, `settled with status ${last.status}: ${last.head}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
