// One-row walks (C76 walkscripts, REQ-1085). A walk script exports a spec { id, title, needs, route(a), steps(page, a), expect(page, a) } and calls runSpec(spec).
// expect() returns the list of failures: a missing expected element is a failure, so the row is FAIL (never a silent PASS). Pure of walklib so a node test can drive it on a fixture page.
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const SCREENS = ['desktop', 'laptop']; // 1440x900 and 1280x800

// Collects failures with one line each; ok() is the only way a check passes.
export function checks() {
  const failures = [];
  return {
    failures,
    ok: (cond, why) => { if (!cond) failures.push(why); return !!cond; },
    async visible(loc, why, ms = 15000) { try { await loc.first().waitFor({ state: 'visible', timeout: Number(process.env.WALK_VISIBLE_MS) || ms }); return true; } catch { failures.push(why); return false; } },
  };
}

// Open a spec's route. A spec's optional prepare(page, a) runs first (route fixtures that must exist before the page loads).
export async function visit(page, spec, a, app) {
  await spec.prepare?.(page, a);
  await page.goto(app + spec.route(a), { waitUntil: 'domcontentloaded', timeout: 60000 });
}

// Run steps then expectations of one spec on one page. Returns { failures }.
export async function checkSpec(page, spec, a = {}) {
  const failures = [];
  try { await spec.steps?.(page, a); } catch (e) { failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 200)}`); }
  try { failures.push(...(await spec.expect(page, a))); } catch (e) { failures.push(`expect threw: ${String(e.message).split('\n')[0].slice(0, 200)}`); }
  return { failures };
}

// A row may declare the refusals it provokes on purpose (spec.expectedBad: ['403 POST /api/x']). Each declared response is removed once from badResponses, with the one browser console line it causes ("... status of 403"); every other 4xx/5xx and console error still fails the row.
export function applyExpected(log, expected = []) {
  const bad = [...log.badResponses]; const con = [...log.consoleErrors];
  for (const e of expected) {
    const i = bad.indexOf(e); if (i < 0) continue;
    bad.splice(i, 1);
    const j = con.findIndex((c) => c.includes(`status of ${e.split(' ')[0]}`)); if (j >= 0) con.splice(j, 1);
  }
  return { ...log, badResponses: bad, consoleErrors: con };
}

// A spec that deliberately probes a refused endpoint lists it in spec.expectedBad (e.g. '403 POST /api/run/check'): each entry leaves badResponses once, with one matching 'Failed to load resource' console line. Anything else still fails the row.
export function applyExpectedBad(log, expected) {
  if (!expected || !expected.length) return log;
  const bad = [...log.badResponses]; const cons = [...log.consoleErrors];
  for (const e of expected) {
    const i = bad.indexOf(e); if (i < 0) continue;
    bad.splice(i, 1);
    const status = e.split(' ')[0];
    const j = cons.findIndex((c) => c.startsWith('Failed to load resource') && c.includes(`status of ${status}`)); if (j >= 0) cons.splice(j, 1);
  }
  return { ...log, badResponses: bad, consoleErrors: cons };
}

// The asset file names the page was served with (script and stylesheet tags), so a row can be compared with the built hash (REQ-593b, REQ-593d, REQ-594i, REQ-AUD-01, REQ-AUD-03).
export async function servedAssets(page) {
  return page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
}

export const buildRoute = (a) => `/#/build/${a.session}${a.uc ? `/${a.uc}` : ''}`;
export async function openFeatures(page) {
  await page.getByRole('button', { name: /^Add or change features/ }).first().click();
  await page.locator('[data-vibe-features-dialog]').waitFor({ timeout: 20000 });
}

export const rag = (failures, log) => (!failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL');

export const discoverEnded = (state) => ['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED'].includes(String((state || {}).life_cycle_state || ''));
export async function waitDiscoverEnd({ runId, getState, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), pollMs = 15000, timeoutMs = 3600000, extendMs = timeoutMs, log = console.log }) {
  let decided = false;
  for (let waited = 0; waited <= timeoutMs + (decided ? extendMs : 0); waited += pollMs) {
    const st = await getState(runId);
    if (discoverEnded(st)) return st;
    if (!decided && waited + pollMs > timeoutMs && ['PENDING', 'RUNNING', 'QUEUED'].includes(String((st || {}).life_cycle_state || ''))) {
      decided = true;
      log(`WAIT decided: continue (default, no coordinator needed); Discover run ${runId} still ${st.life_cycle_state} at ${Math.round(timeoutMs / 60000)} minutes, waiting ${Math.round(extendMs / 60000)} more`);
    }
    await sleep(pollMs);
  }
  throw new Error(`Discover run ${runId} did not end within ${Math.round((timeoutMs + (decided ? extendMs : 0)) / 60000)} minutes; the wizard rows were not walked`);
}

const appGet = async (path) => {
  const { currentToken } = await import('./walkToken.mjs');
  const r = await fetch(`${String(process.env.WALK_APP || '').replace(/\/$/, '')}${path}`, { headers: { Authorization: `Bearer ${currentToken()}` } }).catch(() => null);
  return r && r.ok ? r.json().catch(() => ({})) : {};
};
export const pdfPathIn = (listing) => { const pdfs = (listing?.files || []).filter((f) => !f.is_directory && /\.pdf$/i.test(f.name || f.path || '')); return (pdfs.find((f) => /_strategy\.pdf$/i.test(f.name || f.path || '')) || pdfs[0] || {}).path || ''; };
export async function findPdf(dir, list = (p) => appGet(`/api/workspace/list?path=${encodeURIComponent(p)}`), depth = 3) {
  const listing = await list(dir);
  const hit = pdfPathIn(listing);
  if (hit || depth <= 0) return hit;
  const dirs = (listing?.files || []).filter((f) => f.is_directory && f.path).sort((x, y) => (/\/docs$/.test(y.path) ? 1 : 0) - (/\/docs$/.test(x.path) ? 1 : 0));
  for (const d of dirs) { const p = await findPdf(d.path, list, depth - 1); if (p) return p; }
  return '';
}
export const liveAppUrlIn = (body, ucId = '') => {
  const rows = (Array.isArray(body) ? body : body?.history || body?.usecases || []).filter((x) => x && x.live_app_url);
  const own = ucId ? rows.filter((x) => String(x.use_case_id) === String(ucId)) : rows;
  return own.reduce((best, x) => (!best || Number(x.spec_version) > Number(best.spec_version) ? x : best), null)?.live_app_url || '';
};
export async function resolveFromApp(a, needs) {
  if (needs.some((k) => ['session', 'uc', 'uc-id'].includes(k) && !a[k])) {
    const f = await (await import('./walk432.mjs')).findUseCase(a);
    a.session ||= f.session; a.uc ||= f.title; a['uc-id'] ||= f.id;
  }
  if (needs.some((k) => ['pdf', 'mvp-url', 'grant-folder'].includes(k) && !a[k])) {
    const d = await appGet('/api/defaults');
    const sid = a.session || await (await import('./walk432.mjs')).findSession(a);
    const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&session_id=${encodeURIComponent(sid)}`;
    if (needs.includes('grant-folder') && !a['grant-folder'] && a['app-sp']) a['grant-folder'] = (await appGet(`/api/inspire/results?${q}`)).generation_path || '';
    if (needs.includes('pdf') && !a.pdf) { const dir = (await appGet(`/api/inspire/results?${q}`)).generation_path; const p = dir ? await findPdf(dir) : ''; a.pdf = p && `/api/workspace/export?path=${encodeURIComponent(p)}`; }
    if (needs.includes('mvp-url') && !a['mvp-url']) a['mvp-url'] = liveAppUrlIn(await appGet(`/api/inspire/implement/history?${q}`), a['uc-id']);
  }
  return a;
}

// CLI runner: every screen, a screenshot named by the row id, console/page errors and 4xx/5xx from walklib. PASS only when failures and errors are empty.
export async function runSpec(spec, argv = process.argv.slice(2)) {
  const a = (await import('./walklib.mjs')).args(argv);
  if (a['app-url']) process.env.WALK_APP = a['app-url'];
  if (a.vp) a.viewport = a.vp;
  const lib = await import('./walklib.mjs');
  const out = a.out || process.env.WALK_OUT || '.';
  await resolveFromApp(a, spec.needs || []);
  for (const k of spec.needs || []) if (!a[k]) throw new Error(`--${k} required`);
  if (a['wait-discover']) await waitDiscoverEnd({ runId: a['wait-discover'], getState: async (id) => { const r = await fetch(`${lib.APP}/api/run/${id}`, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } }); return r.ok ? r.json() : {}; } });
  const res = lib.results(out, { walk: spec.id, title: spec.title });
  const browser = await lib.launch();
  let red = 0;
  for (const viewport of a.viewport ? [a.viewport] : SCREENS) {
    const { context, page, log: rawLog } = await lib.openContext(browser, { viewport, theme: 'light' });
    let log = rawLog;
    const id = `${spec.id}_${viewport}`;
    const row = { id, viewport, title: spec.title };
    try {
      await visit(page, spec, a, lib.APP);
      await lib.settle(page, 3000);
      row.failures = (await checkSpec(page, spec, a)).failures;
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    if (row.failures.length) { row.pageUrl = page.url(); row.pageText = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 1500); row.stepsSeen = await page.locator('[data-scope-step],[data-step-go]').evaluateAll((l) => l.map((e) => e.getAttribute('data-scope-step') || `go:${e.getAttribute('data-step-go')}`)).catch(() => []); }
    row.served = await servedAssets(page).catch(() => []);
    row.shot = `shots/${spec.id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    const seen = applyExpected(log, spec.expectedBad);
    Object.assign(row, seen);
    row.rag = rag(row.failures, seen);
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${id} failures=${row.failures.join(' | ')} console=${seen.consoleErrors.length} page=${seen.pageErrors.length} bad=${seen.badResponses.join(',')}`);
    console.log(`${spec.id} ${row.rag} ${viewport}: ${row.failures.join(' | ') || spec.title}`);
    res.rows.push(row);
    await context.close();
  }
  await browser.close();
  res.save();
  process.exit(red ? 1 : 0);
}

// A spec file calls this at its bottom: runs only when it is the node entry point (a test importing the spec does not launch a browser).
export function main(spec, metaUrl) {
  if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(metaUrl)) return runSpec(spec);
}

// The session may still be discovering: reload the Review page until its first use case row shows (up to 25 min).
export async function untilFinished(page, session, ms = 1500000) {
  const end = Date.now() + ms;
  for (;;) {
    await page.goto(page.url().split('#')[0] + `#/review/${session}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
    if (await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 }).then(() => true, () => false)) return true;
    if (Date.now() > end) return false;
    await page.waitForTimeout(30000);
  }
}
