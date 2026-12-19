// REQ-579: Match is a run kind. Its Monitor shows the input use cases in boxes from the start, each with a matched / partly matched / not matched / matching / waiting status.
// Usage: (no args) starts one Match run through POST /api/inspire/match/start with three input use cases (once, reused by both screens), opens #/monitor/<session>/<run>.
// Or --session <id> [--run <id>] to look at a Match run that already exists. The run id and session id are printed (MATCH_RUN / MATCH_SESSION) so the owner can cancel the run (D-33).
import { checks, main } from './rowwalk.mjs';
export const STATUS = ['matched', 'partly matched', 'not matched', 'matching', 'waiting'];
export const CASES = [
  { name: 'Reduce stock-outs', description: 'Predict which products will run out in the next two weeks.' },
  { name: 'Forecast weekly demand', description: 'Forecast units sold per product and week.' },
  { name: 'Spot unusual returns', description: 'Flag returns that look unusual compared with similar orders.' },
];
let started = null;
// match/start answers 202 {launch_id} while the run starts (C67); the session and run come from GET /api/run/launch/<id> (200 when done).
// REQ-579: a Match run reads tables like the wizard (params 01_uc_metadata); without them the run fails validation (UC Metadata is required).
export async function settleStart(call, cases, defaults, tries = 120, waitMs = 2000, tables = '') {
  const d = await defaults();
  let r = await call('/api/inspire/match/start', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, business_name: 'Walk Retail', use_cases: cases, params: tables ? { '01_uc_metadata': tables } : {} }) });
  const id = r.json.launch_id;
  for (let i = 0; r.status === 202 && id && i < tries; i += 1) {
    await new Promise((res) => setTimeout(res, waitMs));
    r = await call(`/api/run/launch/${id}`, { method: 'GET' });
  }
  return { status: r.status, ...r.json };
}
export const spec = {
  id: 'REQ-579', title: 'Match run Monitor: one box per input use case with a match status', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    if (!started) {
      started = a.session ? { session_id: a.session, run_id: a.run || '' } : await settleStart(async (url, init) => page.evaluate(async ({ url, init }) => {
        const r = await fetch(url, init);
        return { status: r.status, json: await r.json().catch(() => ({})) };
      }, { url, init }), CASES, () => page.evaluate(async () => (await (await fetch('/api/defaults')).json())), 120, 2000, String(a.tables || ''));
      console.log(`MATCH_SESSION ${started.session_id} MATCH_RUN ${started.run_id} start_status ${started.status || 'given'} ${started.error || ''}`);
    }
    if (!started.session_id) throw new Error(`match/start gave no session: ${started.status} ${started.error || ''}`);
    await page.goto(`${new URL(page.url()).origin}/#/monitor/${started.session_id}${started.run_id ? `/${started.run_id}` : ''}`, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
  },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-match-boxes]'), 'Monitor shows no [data-match-boxes] for the Match run', 60000))) return c.failures;
    const boxes = await page.locator('[data-match-box]').count();
    c.ok(boxes === CASES.length || boxes > 0, 'no use case box');
    c.ok(boxes === CASES.length, `expected ${CASES.length} boxes, found ${boxes}`);
    const st = await page.locator('[data-match-box] [data-match-status]').evaluateAll((l) => l.map((e) => e.getAttribute('data-match-status')));
    c.ok(st.length === boxes && st.every((s) => STATUS.includes(s)), `a box lacks a known status: ${JSON.stringify(st)}`);
    const names = await page.locator('[data-match-box]').allInnerTexts();
    for (const u of CASES) c.ok(names.some((t) => t.includes(u.name)), `use case "${u.name}" not in a box`);
    console.log(`BOX_STATUSES ${JSON.stringify(st)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
