// DOM-reading helpers of runs_walk.mjs, kept free of top-level side effects so runs_helpers_test.mjs can run them offline (b255, RUN-2/3/4 harness fixes).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const LOADING = /Reading its assets/i;

// RUN-2: the delete dialog shows "Reading its assets..." while the assets call is in flight; read its text only after that note is gone.
export async function readDeleteDialog(dlg, { timeout = 15000, step = 200 } = {}) {
  const end = Date.now() + timeout;
  let txt = await dlg.innerText();
  while (LOADING.test(txt) && Date.now() < end) { await sleep(step); txt = await dlg.innerText(); }
  return txt;
}

// RUN-3 cascade: whatever state RUN-2 left, no delete dialog may stay open. Returns true when one had to be closed.
export async function closeDeleteDialog(page) {
  const dlg = page.locator('[data-run-delete], [role=dialog]').filter({ hasText: /not removed/i }).first();
  if (!(await dlg.isVisible().catch(() => false))) return false;
  const keep = dlg.getByRole('button', { name: /^(Cancel|Keep it)$/ });
  if (await keep.count().catch(() => 0)) await keep.first().click().catch(() => {}); else await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  if (await dlg.isVisible().catch(() => false)) await page.keyboard.press('Escape');
  return true;
}

// RUN-4: split the Running rows into this walk's own fixtures and everyone else's. ownIds = plan ids this walk created or was given.
export function splitRunning(rowIds, ownIds = []) {
  const own = new Set(ownIds.filter(Boolean));
  const mine = rowIds.filter((i) => own.has(i));
  return { total: rowIds.length, own: mine.length, other: rowIds.length - mine.length, ownKnown: own.size > 0 };
}

// b265: RUN-2 archives the --run fixture; a throw before its Restore click left it archived, and every later walk then lost the row.
// Restore through the product's own endpoint (owner-checked, so only our own fixture); never throws.
export async function restoreRun(request, app, q, planId) {
  try {
    const r = await request.post(`${app}/api/inspire/runplans/restore`, { data: { inspire_database: q.inspire_database, warehouse_id: q.warehouse_id, planId } });
    return r.status();
  } catch (e) { return `error ${String(e).slice(0, 80)}`; }
}

// b271: one poll for every "wait until the list changes" look (RUN-1 uncheck, RUN-2 archive/restore, RUN-4 requests): true once cond() holds, false after the timeout.
export async function pollUntil(cond, { timeout = 8000, step = 500 } = {}) {
  const end = Date.now() + timeout;
  for (;;) { if (await cond()) return true; if (Date.now() >= end) return false; await sleep(step); }
}
// b271: RUN-1 archives its own fixture so it never depends on what RUN-2 left; same endpoint and error handling as restoreRun.
export async function archiveRun(request, app, q, planId) {
  try {
    const r = await request.post(`${app}/api/inspire/runplans/archive`, { data: { inspire_database: q.inspire_database, warehouse_id: q.warehouse_id, planId } });
    return r.status();
  } catch (e) { return `error ${String(e).slice(0, 80)}`; }
}
// b271 RUN-3: the saved cost exists only on a Completed run. No saved cost on the fixture = FIXTURE-ERROR naming what is needed (never a product FAIL, never faked).
export function savedCostVerdict(savedCostParts, runId) {
  return savedCostParts ? null : { rag: 'FIXTURE-ERROR', note: `FIXTURE-ERROR: --run ${runId} has no saved cost ([data-run-saved-cost] absent). RUN-3 needs a Completed run that saved a discovery cost; none of the b255 plans (failed/cancelled) has one.` };
}
// gateopus (REQ-668): RUN-2 archives the --delete-run throwaway through the endpoint first. 200, or 409 (already archived), lets the walk look for it in the Archived section; any other answer (404: deleted by an earlier attempt, or not the walk's run) is a consumed fixture, reported as FIXTURE-ERROR (still red) instead of a product "not in the Archived section" FAIL.
export function throwawayVerdict(status, id) {
  return status === 200 || status === 409 ? null : { rag: 'FIXTURE-ERROR', note: `FIXTURE-ERROR: --delete-run ${id} archive answered ${status} (deleted earlier or not the walk's run): seed a fresh throwaway` };
}
// b316: the --run fixture is restored at walk level whatever throws (a cell abort, a crash between rows); the per-row finally blocks stay for early restore. Never throws from the restore itself.
export async function withRestore(fn, request, app, getQ, planId) {
  try { return await fn(); } finally { if (planId) await restoreRun(typeof request === 'function' ? await request() : request, app, getQ() || {}, planId); }
}

// k2 RUN-4: poll cadence. gaps = seconds between consecutive runplans GETs (the first gap, load to first poll, is not judged).
// A tick skipped while a request was in flight shows as a 10 s gap; accept it when some gap proves the 5 s cadence.
export function pollGapsOk(gaps) {
  const near = (g, k) => g >= 5 * k - 1.5 && g <= 5 * k + 2.5;
  return gaps.length >= 2 && gaps.some((g) => near(g, 1)) && gaps.slice(1).every((g) => near(g, 1) || near(g, 2));
}

// k3 (RUN-2): delete-confirm needs a run the walk made itself. The fixture JSON ({biz, rows:[{plan,status}]}, printed by the fixture job) lists only runs it created; take one that is finished and is not the --run fixture. An explicit --delete-run wins. Never a Running/Enqueued run.
// REQ-668 gateopus: the walk seeds its own throwaway (a deferred plan, then cancelled, so it is finished); the launch makes the plan id unique to a new session, and only that recorded id is ever deleted.
// gaterc (REQ-668): one Discover param set for the seed (upg_seed.mjs) and every plan the harness launches.
export const SAMPLE_TABLES = ['samples.bakehouse.sales_transactions', 'samples.bakehouse.sales_franchises', 'samples.bakehouse.sales_customers'];
export const discoverParams = (db, tables, name, session = '') => ({ '15_operation': 'Discover Use Cases', '00_business_name': name, '01_uc_metadata': tables.join(','),
  '02_inspire_database': db, '03_discovery_type': 'AI Enhanced Discovery', '04_table_election': 'All Tables', '05_use_cases_quality': 'Good',
  '06_business_domains': '', '07_business_priorities': 'Increase Revenue', '08_generation_instructions': '', '09_generation_options': 'PDF Catalog,Excel',
  '10_strategic_context': '', '11_generation_path': '', '12_documents_languages': 'English', '13_generate_genie_code_for': '0', '14_session_id': session, '16_best_of_best_count': '' });
// A really launched plan in a fresh session: the id counts only when the launch answer is running with a job_run_id (the job was submitted, so recordLaunch ran).
export async function launchPlan(request, app, q, { name, notebook, tables = SAMPLE_TABLES, now = new Date() }) {
  const plan = { plan_version: 1, plan_id: `pending-${name}`, session_id: 'pending', run_type: 'Discover', order: 1, domain: name, core_tables: tables, planned_at: now.toISOString() };
  const r = await request.post(`${app}/api/inspire/runplans/launch`, { data: { inspire_database: q.inspire_database, warehouse_id: q.warehouse_id, notebook_path: notebook, params: discoverParams(q.inspire_database, tables, `Gate ${name}`), runs: [{ selected: true, plan }] } });
  const b = await r.json().catch(() => ({})); const run = b?.runs?.[0] || {};
  if (r.status() === 200 && String(run.plan_id || '').startsWith(`${b.session_id}-`) && run.status === 'running' && run.job_run_id) return { id: run.plan_id, session: b.session_id, job: String(run.job_run_id) };
  return { id: null, note: `launch ${r.status()} plan ${run.plan_id || '-'} ${run.status || '-'} job ${run.job_run_id || '-'} ${String(run.reason || b.error || '').slice(0, 80)}` };
}
export async function createThrowaway(request, app, q, now = new Date()) {
  try {
    const d = await (await request.get(`${app}/api/defaults`)).json().catch(() => ({}));
    const t = await launchPlan(request, app, q, { name: 'throwaway', notebook: d?.notebookPath, now });
    if (!t.id) return { id: null, note: `throwaway not launched: ${t.note}` };
    const c = await request.post(`${app}/api/inspire/runplans/cancel`, { data: { inspire_database: q.inspire_database, warehouse_id: q.warehouse_id, planId: t.id } });
    return { id: t.id, session: t.session, note: `throwaway ${t.id} launched (session ${t.session}, job ${t.job}), cancel ${c.status()}` };
  } catch (e) { return { id: null, note: `throwaway error ${String(e).slice(0, 80)}` }; }
}
export function pickThrowaway(fixture, { run = null, explicit = null } = {}) {
  if (explicit) return explicit;
  const done = /^(Failed|Cancelled|Canceled|Completed|Done)$/i;
  return (fixture?.rows || []).find((r) => r.plan && r.plan !== run && done.test(r.status || ''))?.plan || null;
}

// gate47j walkfix: RUN-2 archives/restores/deletes once (first cell). A later cell reports PASS only when that was proved (a --delete-run/--fixture throwaway, a dry run, or the first cell passed its own throwaway delete); otherwise AMBER.
export const laterCellRag = ({ deleteRun, dry, proved }) => (deleteRun || dry || proved ? 'PASS' : 'AMBER');
