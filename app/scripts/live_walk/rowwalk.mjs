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

// CLI runner: every screen, a screenshot named by the row id, console/page errors and 4xx/5xx from walklib. PASS only when failures and errors are empty.
export async function runSpec(spec, argv = process.argv.slice(2)) {
  const lib = await import('./walklib.mjs');
  const a = lib.args(argv);
  const out = a.out;
  for (const k of spec.needs || []) if (!a[k]) throw new Error(`--${k} required`);
  const res = lib.results(out, { walk: spec.id, title: spec.title });
  const browser = await lib.launch();
  let red = 0;
  // REQ-1534: every build this walk submits is uninstalled through the product's uninstall route when the walk ends, fails or is killed.
  const { currentToken } = await import('./walkToken.mjs');
  const { createGuard, guarded, appUninstaller, SUBMIT_RE } = await import('./submitGuard.mjs');
  const api = async (method, path, body) => { const r = await fetch(lib.APP + path, { method, headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { ok: r.ok, status: r.status, text: (await r.text()).slice(0, 300) }; };
  const guard = createGuard({ uninstall: appUninstaller(api) }).install();
  await guarded(guard, async () => {
  for (const viewport of a.viewport ? [a.viewport] : SCREENS) {
    const { context, page, log: rawLog } = await lib.openContext(browser, { viewport, theme: 'light' });
    page.on('request', (r) => { if (r.method() === 'POST' && SUBMIT_RE.test(r.url())) guard.noteRequest(r.url(), r.postData() || ''); });
    let log = rawLog;
    const id = `${spec.id}_${viewport}`;
    const row = { id, viewport, title: spec.title };
    try {
      await page.goto(lib.APP + spec.route(a), { waitUntil: 'domcontentloaded', timeout: 60000 });
      await lib.settle(page, 3000);
      row.failures = (await checkSpec(page, spec, a)).failures;
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    if (row.failures.length) { row.pageUrl = page.url(); row.pageText = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 1500); row.stepsSeen = await page.locator('[data-scope-step],[data-step-go]').evaluateAll((l) => l.map((e) => e.getAttribute('data-scope-step') || `go:${e.getAttribute('data-step-go')}`)).catch(() => []); }
    row.served = await servedAssets(page).catch(() => []);
    row.shot = `shots/${spec.id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    const seen = applyExpected(log, spec.expectedBad);
    Object.assign(row, seen);
    row.rag = !row.failures.length && !seen.consoleErrors.length && !seen.pageErrors.length && !seen.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${id} failures=${row.failures.join(' | ')} console=${seen.consoleErrors.length} page=${seen.pageErrors.length} bad=${seen.badResponses.join(',')}`);
    res.rows.push(row);
    await context.close();
  }
  });
  await browser.close();
  res.save();
  process.exit(red ? 1 : 0);
}

// A spec file calls this at its bottom: runs only when it is the node entry point (a test importing the spec does not launch a browser).
export function main(spec, metaUrl) {
  if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(metaUrl)) return runSpec(spec);
}
