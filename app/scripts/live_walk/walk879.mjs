// REQ-0879: a build whose primary table the person cannot read is refused with "You can't read N source table(s); ask the owner for SELECT" (403), at both screens.
// Usage: --unreadable <catalog.schema.table>: a table that EXISTS and the walk identity can read, but the App's service principal cannot (a nonexistent table gets the separate 409 "missing or not readable" answer).
// Takes the first run with a use case, swaps its primary table for that table and posts /api/inspire/implement/submit from the page;
// the refusal comes before any job is created. FAIL when the status is not 403 or the text lacks the wording (a 409 "missing" text is reported as it is).
import { checks, main } from './rowwalk.mjs';
let seen = {};
export function judge(r) {
  const c = checks();
  if (r.none) { c.ok(false, `no run with a use case to refuse (sessions ${r.sessionsStatus}, listed ${r.listed})`); return c.failures; }
  c.ok(r.status === 403, `submit status ${r.status}, expected 403 (text: ${String(r.error).slice(0, 160)})`);
  c.ok(/ask the owner for SELECT/.test(r.error), `wording missing: "${String(r.error).slice(0, 160)}"`);
  return c.failures;
}
export const spec = {
  id: 'REQ-0879', title: 'Unreadable primary table: 403 "ask the owner for SELECT"', needs: ['unreadable'],
  route: () => '/#/choose',
  async steps(page, a) {
    await page.locator('[data-run]').first().waitFor({ timeout: 30000 }).catch(() => {});
    seen = await page.evaluate(async (unreadable) => {
      const get = async (p) => { const r = await fetch(p); let j = null; try { j = await r.json(); } catch { /* not json */ } return { status: r.status, j }; };
      const d = (await get('/api/defaults')).j || {};
      const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
      const s = await get(`/api/inspire/sessions?${q}`);
      const list = Array.isArray(s.j) ? s.j : s.j?.sessions || [];
      for (const ses of list.slice(0, 15)) {
        const id = ses.session_id ?? ses.id;
        const u = await get(`/api/inspire/usecases?${q}&session_id=${id}`);
        const ucs = Array.isArray(u.j) ? u.j : u.j?.use_cases || u.j?.usecases || [];
        const uc = ucs.find((x) => x.primary_table && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(x.primary_table));
        if (!uc) continue;
        const swap = unreadable;
        const body = { inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: String(id), spec: {
          use_case_id: uc.id, use_case_name: uc.use_case || uc.id, config: { warehouse_id: d.warehouseId, result_table: `${d.inspireDatabase}.walk879_out` },
          outputs: { dashboard: true }, data: { tables: { [uc.primary_table]: swap } } } };
        const r = await fetch('/api/inspire/implement/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        let j = null; try { j = await r.json(); } catch { /* not json */ }
        return { session: id, useCase: uc.id, primary: uc.primary_table, status: r.status, error: j?.error || j?.message || '', unreadable: j?.unreadable || null, listed: list.length };
      }
      return { none: true, sessionsStatus: s.status, listed: list.length };
    }, a.unreadable);
    console.log('submit probe', JSON.stringify(seen).slice(0, 600));
  },
  async expect() { return judge(seen); },
};
main(spec, import.meta.url);
