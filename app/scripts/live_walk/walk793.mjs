// REQ-793: a realistic metastore (thousands of tables) is answered by the launch check inside its bound: every ask of POST /api/run/check returns in
// under 25 s (never a 504), the check settles, and the wizard's Data step shows the catalog. --scope names the catalog (or schemas) to check.
// Usage: --scope <catalog or comma list>  [--tables-expected N, never under 1000]
import { checks, main } from './rowwalk.mjs';
let seen = null;
export const BOUND_MS = 25000;
export const SCALE_FLOOR = 1000;
export function scaleFailures(scale, floor = SCALE_FLOOR) {
  if (!scale || !Number.isFinite(scale.tables)) return ['the scope was not counted, so the walk does not prove a check at scale'];
  const out = [];
  if (scale.tables < floor) out.push(`the scope holds ${scale.tables} tables, under the ${floor} a check at scale needs`);
  if (scale.truncated) out.push('a listing of the scope was cut short, so its table count is not known');
  return out;
}
export const spec = {
  id: 'REQ-793', title: 'Launch check on thousands of tables answers inside its bound and settles', needs: ['scope'],
  route: () => '/',
  async steps(page, a) {
    const scale = await page.evaluate(async ({ scope }) => {
      const get = async (u) => { const r = await fetch(u); return r.ok ? r.json() : { count: NaN }; };
      let tables = 0; let truncated = false;
      for (const part of String(scope || '').split(',').map((x) => x.trim()).filter(Boolean)) {
        const [c, s, t] = part.split('.');
        if (t) { tables += 1; continue; }
        const schemas = s ? [s] : ((await get(`/api/catalogs/${encodeURIComponent(c)}/schemas`)).schemas || []).map((x) => x.name);
        for (const one of schemas) { const d = await get(`/api/tables/${encodeURIComponent(c)}/${encodeURIComponent(one)}`); tables += d.count; truncated = truncated || !!d.truncated; }
      }
      return { tables, truncated };
    }, { scope: a.scope });
    console.log('REQ-793 scope tables', scale.tables, scale.truncated ? 'truncated' : '');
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
    seen.scale = scale;
    seen.floor = Math.max(SCALE_FLOOR, Number(a['tables-expected']) || 0);
    console.log('REQ-793 asks', JSON.stringify(seen.asks.map((x) => [x.status, x.ms, x.pending ? 'pending' : 'settled'])), 'total ms', seen.total);
  },
  async expect() {
    const c = checks();
    const last = seen?.asks?.[seen.asks.length - 1];
    c.ok(!!last, 'no ask made');
    if (!last) return c.failures;
    for (const f of scaleFailures(seen.scale, seen.floor)) c.ok(false, f);
    for (const x of seen.asks) c.ok(x.ms < BOUND_MS && x.status < 500, `an ask took ${x.ms} ms with status ${x.status}: ${x.head}`);
    c.ok(!last.pending, `the check never settled in ${seen.total} ms`);
    c.ok(last.status === 200, `settled with status ${last.status}: ${last.head}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
