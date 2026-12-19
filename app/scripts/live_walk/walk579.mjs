// REQ-579: Match is a run kind. Its Monitor shows the input use cases in boxes from the start, each with a matched / partly matched / not matched / matching / waiting status.
// Usage: (no args) starts one Match run through POST /api/inspire/match/start with three input use cases (once, reused by both screens), opens #/monitor/<session>/<run>.
// --scope <catalog.schema[,..]> is the data the Match run reads (a Match run fails validation without one).
// Or --session <id> [--run <id>] to look at a Match run that already exists. The run id and session id are printed (MATCH_RUN / MATCH_SESSION) so the owner can cancel the run (D-33).
import { checks, main } from './rowwalk.mjs';
export const STATUS = ['matched', 'partly matched', 'not matched', 'matching', 'waiting'];
export const CASES = [
  { name: 'Reduce stock-outs', description: 'Predict which products will run out in the next two weeks.' },
  { name: 'Forecast weekly demand', description: 'Forecast units sold per product and week.' },
  { name: 'Spot unusual returns', description: 'Flag returns that look unusual compared with similar orders.' },
];
let started = null;
// The permission dialog half of the row: the grants a refused request carries (generic names), enough statements that the statement box must scroll.
export const GRANTS = ['GRANT USE CATALOG ON CATALOG `walk_cat` TO `walk_principal`', 'GRANT USE SCHEMA, SELECT ON SCHEMA `walk_cat`.`walk_schema` TO `walk_principal`',
  ...Array.from({ length: 12 }, (_, i) => `GRANT SELECT ON TABLE \`walk_cat\`.\`walk_schema\`.\`table_${String(i + 1).padStart(2, '0')}\` TO \`walk_principal\``)];
// What Copy must put on the clipboard: the GRANT statements only, one per line, each ending with a semicolon.
export const copyExpected = (statements) => statements.map((x) => (x.endsWith(';') ? x : `${x};`)).join('\n');
// Only a read made through the App's apiFetch raises the dialog (App.jsx reads /api/showcase with a bare fetch, which raises none): the Monitor's own run reads.
export const refusable = (method, path) => method === 'GET' && /^\/api\/run\/(?!launch\/)[^/]+$/.test(path);
// Refuse the App reads with 403 + grants, so the real Permission Required dialog opens on the installed build; then read the statement box and press Copy.
export async function permissionDialog(page, c) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => {});
  let refused = '';
  await page.route('**/api/**', async (route) => {
    const req = route.request(); const path = new URL(req.url()).pathname;
    if (!refusable(req.method(), path)) return route.continue();
    refused = path; spec.expectedBad = [...new Set([...spec.expectedBad, `403 GET ${path}`])];
    return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'Permission required', permissions: [{ principal: 'walk_principal', statements: GRANTS, why: 'walk' }] }) });
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const dlg = page.locator('[data-permission-dialog]');
  if (!(await c.visible(dlg, 'no Permission Required dialog after the Monitor run reads were refused with 403 + grants', 60000))) return;
  const adv = dlg.locator('[data-permission-advanced]');
  if (!(await adv.evaluate((e) => e.open))) await adv.locator('summary').first().click();
  const box = await dlg.locator('[data-permission-box]').first().evaluate((e) => { const s = getComputedStyle(e); return { overflowY: s.overflowY, scrollH: e.scrollHeight, clientH: e.clientHeight }; }).catch(() => null);
  c.ok(!!box && /auto|scroll/.test(box.overflowY) && box.scrollH > box.clientH, `statement box does not scroll: ${JSON.stringify(box)}`);
  await dlg.getByRole('button', { name: 'Copy', exact: true }).click();
  await page.waitForTimeout(800);
  c.ok((await dlg.getByRole('button', { name: 'Copied' }).count()) === 1, 'Copy did not turn to Copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText().catch((e) => `ERR ${e.message}`));
  c.ok(copied === copyExpected(GRANTS), `clipboard text differs from the GRANT statements: ${JSON.stringify(copied).slice(0, 300)}`);
  console.log(`PERMISSION_DIALOG refused=${refused} box=${JSON.stringify(box)} copiedLines=${copied.split('\n').length}`);
}
// match/start answers 202 {launch_id} while the run starts (C67); the session and run come from GET /api/run/launch/<id> (200 when done).
export async function settleStart(call, cases, defaults, tries = 120, waitMs = 2000, scope = '') {
  const d = await defaults();
  let r = await call('/api/inspire/match/start', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, business_name: 'Walk Retail', use_cases: cases, params: { '00_business_name': 'Walk Retail', '01_uc_metadata': scope } }) });
  const id = r.json.launch_id;
  for (let i = 0; r.status === 202 && id && i < tries; i += 1) {
    await new Promise((res) => setTimeout(res, waitMs));
    r = await call(`/api/run/launch/${id}`, { method: 'GET' });
  }
  return { status: r.status, ...r.json };
}
export const spec = {
  expectedBad: [],
  id: 'REQ-579', title: 'Match run Monitor: one box per input use case with a match status', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    if (!started) {
      started = a.session ? { session_id: a.session, run_id: a.run || '' } : await settleStart(async (url, init) => page.evaluate(async ({ url, init }) => {
        const r = await fetch(url, init);
        return { status: r.status, json: await r.json().catch(() => ({})) };
      }, { url, init }), CASES, () => page.evaluate(async () => (await (await fetch('/api/defaults')).json())), 120, 2000, String(a.scope || ''));
      console.log(`MATCH_SESSION ${started.session_id} MATCH_RUN ${started.run_id} start_status ${started.status || 'given'} ${started.error || ''}`);
    }
    if (!started.session_id) throw new Error(`match/start gave no session: ${started.status} ${started.error || ''}`);
    await page.goto(`${new URL(page.url()).origin}/#/monitor/${started.session_id}${started.run_id ? `/${started.run_id}` : ''}`, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
  },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-match-boxes]'), 'Monitor shows no [data-match-boxes] for the Match run', 240000))) return c.failures;
    const boxes = await page.locator('[data-match-box]').count();
    c.ok(boxes === CASES.length || boxes > 0, 'no use case box');
    c.ok(boxes === CASES.length, `expected ${CASES.length} boxes, found ${boxes}`);
    const st = await page.locator('[data-match-box] [data-match-status]').evaluateAll((l) => l.map((e) => e.getAttribute('data-match-status')));
    c.ok(st.length === boxes && st.every((s) => STATUS.includes(s)), `a box lacks a known status: ${JSON.stringify(st)}`);
    const names = await page.locator('[data-match-box]').allInnerTexts();
    for (const u of CASES) c.ok(names.some((t) => t.includes(u.name)), `use case "${u.name}" not in a box`);
    console.log(`BOX_STATUSES ${JSON.stringify(st)}`);
    await permissionDialog(page, c);
    return c.failures;
  },
};
main(spec, import.meta.url);
