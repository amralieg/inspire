// C67-START-SYNC-ROUTES (walkstartsync2): each start answers 202 on the one launch board; the page follows GET /api/run/launch/:id.
// Rows: --row plan|match|runplans|genie|accept|implement. Args: --tables c.s.t1,c.s.t2  --session ID (genie, accept)  --body JSON (implement).
// genie: --from N --count M picks the use cases (default the first 3); use one --viewport per job with its own use case, because a second viewport cannot start a use case whose version is still building.
// --once sends each start one time (a repeat 409 is the designed guard but shows as a console 409, so a clean row walks the first start alone).
// Each start is sent from the signed-in page twice: the first must answer 202; a repeat answering 409 passes only when its body says the run is already running.
import { checks, main } from './rowwalk.mjs';
import { recordSessionStatus } from './assetLedger.mjs';
export const LIMIT_MS = 55000;
// 'queued': the one-build-at-a-time guard answers 409 "spec vN is still queued" while the version this walk just started is not built yet.
const RUNNING = /already|running|in progress|in flight|started|queued/i;
export function judge(sends) {
  const c = checks();
  const first = sends[0];
  c.ok(!!first, 'no start was sent');
  if (!first) return c;
  c.ok(first.status === 202 || first.status === 200, `first start answered ${first.status} ${first.text}, not 202 (or 200 inline inside the limit)`);
  c.ok(first.ms <= LIMIT_MS, `first start took ${first.ms} ms, over the proxy limit`);
  for (const s of sends.slice(1)) c.ok(s.status === 202 || s.status === 409 && RUNNING.test(s.text), `repeat start answered ${s.status} ${s.text}, not 202 or a 409 saying it is running`);
  for (const f of sends.flatMap((s) => s.follow || [])) c.ok(f.status < 400, `following the launch answered ${f.status}`);
  return c;
}
export function bodyFor(row, d, a) {
  const base = { inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId };
  const tables = String(a.tables || '').split(',').filter(Boolean);
  const biz = a.biz || 'Scratch Wholesale';
  const plan = { plan_version: 1, plan_id: 'pending-walk', session_id: 'pending', run_type: 'Discover', domain: biz.replace(/[^A-Za-z0-9]/g, ''), core_tables: tables, planned_at: new Date().toISOString() };
  if (row === 'plan') return ['/api/inspire/plan/start', { ...base, business_name: biz, plan: { runs: [{ run_no: 1, name: 'Run 1', tables }] }, params: { '00_business_name': biz, '01_uc_metadata': tables.join(',') } }];
  if (row === 'match') return ['/api/inspire/match/start', { ...base, business_name: biz, use_cases: [{ name: 'Churn watch', description: 'Spot customers whose orders drop.' }] }];
  if (row === 'runplans') return ['/api/inspire/runplans/launch', { ...base, params: { '00_business_name': biz, '01_uc_metadata': tables.join(',') }, runs: [{ selected: true, plan }] }];
  if (row === 'genie') return ['/api/inspire/generate-genie', { ...base, session_id: a.session, use_case_ids: a.ucIds || [] }];
  if (row === 'accept') return ['/api/inspire/match/accept', { ...base, session_id: a.session }];
  return ['/api/inspire/implement/submit', a.body ? JSON.parse(a.body) : {}];
}
export const spec = {
  id: 'C67-START-SYNC-ROUTES', title: 'Start routes answer 202 on the launch board', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.sends = [];
    const d = await page.evaluate(async () => (await (await fetch('/api/defaults')).json().catch(() => ({}))));
    a.defaults = { skips: d.envSkipsSetupWizard, canManage: d.canManage, version: d.agentVersion };
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()));
    console.log('DEFAULTS', JSON.stringify({ ...a.defaults, assets: a.assets }));
    if (a.row === 'genie') {
      a.ucIds = await page.evaluate(async ({ db, wh, sid, from, count }) => {
        const r = await fetch(`/api/inspire/usecases?${new URLSearchParams({ inspire_database: db, warehouse_id: wh, session_id: String(sid) })}`);
        const j = await r.json().catch(() => ({}));
        return (j.usecases || []).slice(from, from + count).map((u) => String(u.id ?? u.use_case_id ?? u.usecase_id ?? u.No ?? u.no ?? '')).filter(Boolean);
      }, { db: d.inspireDatabase, wh: d.warehouseId, sid: a.session, from: Number(a.from) || 0, count: Number(a.count) || 3 });
      console.log('UCIDS', JSON.stringify(a.ucIds));
    }
    const [path, body] = bodyFor(a.row, d, a);
    for (let i = 0; i < (a.once ? 1 : 2); i++) {
      const t0 = Date.now();
      const out = await page.evaluate(async ({ path, body }) => { const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, text: (await r.text()).slice(0, 400) }; }, { path, body });
      const s = { ...out, ms: Date.now() - t0, follow: [] };
      a.sends.push(s);
      console.log('SEND', a.row, i, out.status, out.text);
      let id = null; try { const j = JSON.parse(out.text); id = j.launch_id || j.id || null; } catch {}
      if (i === 0 && out.status === 202 && id) for (let k = 0; k < 8; k++) {
        const p = await page.evaluate(async (x) => { const r = await fetch(`/api/run/launch/${x}`); return { status: r.status, text: (await r.text()).slice(0, 200) }; }, id);
        s.follow.push({ status: p.status }); console.log('FOLLOW', p.status, p.text);
        if (!/starting|running|pending|queued/i.test(p.text)) break; await page.waitForTimeout(5000);
      }
    }
    if (a.session) await recordSessionStatus(page, { session: a.session }).catch(() => []); // REQ-1534: record what the starts created for teardown
  },
  async expect(page, a) {
    const c = judge(a.sends || []);
    c.ok(a.defaults && a.defaults.skips === true, 'the setup wizard is not skipped');
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
