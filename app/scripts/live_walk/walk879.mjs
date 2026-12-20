// REQ-0879: a build whose primary table the person cannot read is refused with "You can't read N source table(s); ask the owner for SELECT" (403), at both screens.
// Usage: --unreadable <catalog.schema.table>: a table that EXISTS and the App's service principal can read, but the walk identity (the person) cannot.
// The reverse (the walk identity reads, the App's service principal cannot) is the App-side denial: a 409 "the build cannot read a source table" by design (REQ-418), and a nonexistent table gets the 409 "missing or not readable" answer; neither is this row.
// The result table is unique per walk and use case: a fixed name collides with a table another use case already holds (403 "already holds the results"), a refusal that comes before the table check.
// --route profile (the walk to submit): POST /api/grouping/profile, the person-identity route that reads with the person's own token; the default route submit is App-identity and cannot refuse on the person's grants.
// Takes the first run with a use case, swaps its primary table for that table and posts /api/inspire/implement/submit from the page;
// a 202 'starting' is followed to its settled answer (GET /api/run/launch/:id); the refusal comes before any job is created. FAIL when the status is not 403 or the text lacks the wording (a 409 "missing" text is reported as it is).
import { checks, main } from './rowwalk.mjs';
import { recordFromStatus } from './assetLedger.mjs';
let seen = {};
const FOLLOW_MS = 3000; // 60 follows: the launch check ends within 50 s (launchDeadline.js)
// A session whose newest spec is still running answers 409 "spec vN is still filling; your edit applies after the current run" before any table is read: it says nothing about the table, so the walk tries the next session.
const GATE = /spec v\d+ is still \w+; your edit applies after the current run/;
export function isRunGate(status, error) { return status === 409 && GATE.test(String(error || '')); }
export function judge(r) {
  const c = checks();
  if (r.none) { c.ok(false, `no run with a use case to refuse (sessions ${r.sessionsStatus}, listed ${r.listed}, skipped by the still-running gate ${r.gated || 0})`); return c.failures; }
  c.ok(r.status === 403, `submit status ${r.status}, expected 403 (text: ${String(r.error).slice(0, 160)})`);
  c.ok(/ask the owner for SELECT/.test(r.error), `wording missing: "${String(r.error).slice(0, 160)}"`);
  return c.failures;
}
export const spec = {
  id: 'REQ-0879', title: 'Unreadable primary table (person cannot read, App can): 403 "ask the owner for SELECT"', needs: ['unreadable'],
  expectedBad: ['403 POST /api/grouping/profile'], // the refusal this row provokes; the 403 assertion in judge() is unchanged, any other 4xx/5xx still fails
  route: () => '/#/start',
  async steps(page, a) {
    await page.locator('[data-run]').first().waitFor({ timeout: 30000 }).catch(() => {});
    seen = await page.evaluate(async ({ unreadable, route, gateSrc, stamp, followMs }) => {
      const gate = (status, error) => status === 409 && new RegExp(gateSrc).test(String(error || ''));
      const get = async (p) => { const r = await fetch(p); let j = null; try { j = await r.json(); } catch { /* not json */ } return { status: r.status, j }; };
      const d = (await get('/api/defaults')).j || {};
      const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
      const s = await get(`/api/inspire/sessions?${q}`);
      const list = Array.isArray(s.j) ? s.j : s.j?.sessions || [];
      let gated = 0;
      for (const ses of list.slice(0, 15)) {
        const id = ses.session_id ?? ses.id;
        const u = await get(`/api/inspire/usecases?${q}&session_id=${id}`);
        const ucs = Array.isArray(u.j) ? u.j : u.j?.use_cases || u.j?.usecases || [];
        const uc = ucs.find((x) => x.primary_table && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(x.primary_table));
        if (!uc) continue;
        // --route profile: the person-identity route. POST /api/grouping/profile reads the table with the signed-in person's own token, so a table the person cannot read is refused 403 "ask the owner for SELECT".
        // The submit route runs as the App's service principal (routePolicy: owners(), identity 'app'; REQ-418), so the person's grants never decide it and it accepts (200) a table only the App reads.
        if (route === 'profile') {
          const pr = await fetch('/api/grouping/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: String(id), use_case_id: uc.id, table: unreadable }) });
          let pj = null; try { pj = await pr.json(); } catch { /* not json */ }
          return { session: id, useCase: uc.id, primary: uc.primary_table, status: pr.status, error: pj?.error || pj?.message || '', unreadable: pj?.unreadable || null, listed: list.length, route };
        }
        const swap = unreadable;
        const body = { inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: String(id), spec: {
          use_case_id: uc.id, use_case_name: uc.use_case || uc.id, config: { warehouse_id: d.warehouseId, result_table: `${d.inspireDatabase}.walk879_${stamp}_${String(uc.id).toLowerCase()}` },
          outputs: { dashboard: true }, data: { tables: { [uc.primary_table]: swap } } } };
        const r = await fetch('/api/inspire/implement/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        let j = null; try { j = await r.json(); } catch { /* not json */ }
        // REQ-C65-RUNLAUNCH: a launch whose check takes over 8 s answers 202 {state:'starting', launch_id}; the answer is what GET /api/run/launch/:id gives once it settles.
        let status = r.status;
        for (let k = 0; status === 202 && j && j.launch_id && k < 60; k++) {
          await new Promise((res) => setTimeout(res, followMs));
          const f = await fetch(`/api/run/launch/${j.launch_id}`); status = f.status; j = null; try { j = await f.json(); } catch { /* not json */ }
        }
        if (gate(status, j?.error || j?.message)) { gated += 1; continue; }
        // REQ-1534: an accepted submit (2xx) creates build assets; return the status answer so the walk records them for teardown.
        let created = null;
        if (status < 300) { const sq = new URLSearchParams({ session_id: String(id), inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, use_case_id: String(uc.id) }); created = await fetch(`/api/inspire/implement/status?${sq}`).then((x) => x.json()).catch(() => null); }
        return { session: id, useCase: uc.id, primary: uc.primary_table, status, error: j?.error || j?.message || '', unreadable: j?.unreadable || null, listed: list.length, created };
      }
      return { none: true, sessionsStatus: s.status, listed: list.length, gated };
    }, { unreadable: a.unreadable, route: a.route || 'submit', gateSrc: GATE.source, stamp: Date.now().toString(36), followMs: FOLLOW_MS });
    if (seen && seen.created) recordFromStatus(seen.created);
    console.log('submit probe', JSON.stringify({ ...seen, created: undefined }).slice(0, 600));
  },
  async expect() { return judge(seen); },
};
main(spec, import.meta.url);
