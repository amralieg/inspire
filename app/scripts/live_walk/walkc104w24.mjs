// c104w24: live checks on an installed build for REQ-1285 and REQ-1299 (run check refusal names grants as `permissions`, so Permission Required opens)
// and REQ-1293 (run-figures and value/answers return no 500 before the session table exists). Args: --unreadable cat.schema.table [--warehouse ID] [--nodb cat.schema].
import { checks, main } from './rowwalk.mjs';
const seen = {};
export const spec = {
  id: 'C104W24', title: 'Run check 403 names permissions; run-figures and value/answers give no 500 before the session table exists', expectedBad: ['403 POST /api/run/check', '403 GET /api/inspire/run-figures', '403 GET /api/inspire/value/answers'], needs: ['unreadable', 'warehouse', 'nodb'],
  route: () => '/#/home',
  async steps(page, a) {
    seen.out = await page.evaluate(async ({ unreadable, warehouse, nodb }) => {
      const j = async (r) => { const t = await r.text(); let b = null; try { b = JSON.parse(t); } catch { /* text */ } return { status: r.status, body: b, text: t.slice(0, 200) }; };
      const q = `inspire_database=${encodeURIComponent(nodb)}&warehouse_id=${encodeURIComponent(warehouse)}&session_id=987654321`;
      return {
        check: await (async () => { let r; for (let i = 0; i < 40; i++) { r = await j(await fetch('/api/run/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ params: { '01_uc_metadata': unreadable } }) })); if (!(r.body && r.body.check_pending)) break; await new Promise((x) => setTimeout(x, 3000)); } return r; })(),
        figures: await j(await fetch(`/api/inspire/run-figures?${q}`)),
        answers: await j(await fetch(`/api/inspire/value/answers?${q}`)),
      };
    }, { unreadable: a.unreadable, warehouse: a.warehouse, nodb: a.nodb });
    console.log('c104w24 probe', JSON.stringify(seen.out));
  },
  async expect() {
    const c = checks(); const o = seen.out;
    c.ok(o.figures.status < 500, `run-figures status ${o.figures.status}: ${o.figures.text}`);
    c.ok(o.answers.status < 500, `value/answers status ${o.answers.status}: ${o.answers.text}`);
    c.ok(o.check.status === 403, `run/check status ${o.check.status} (want 403 for an unreadable table): ${o.check.text}`);
    const perms = o.check.body && (o.check.body.permissions || (o.check.body.details && o.check.body.details.permissions));
    c.ok(Array.isArray(perms) && perms.length > 0, `run/check 403 carries no permissions list: ${o.check.text}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
