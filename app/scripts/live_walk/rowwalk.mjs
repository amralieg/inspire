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

// Shared by the REQ-189 journey rows: the use case page of a run (--session, optional --uc) and the "Add or change features" dialog.
export const buildRoute = (a) => `/#/build/${a.session}${a.uc ? `/${a.uc}` : ''}`;
export async function openFeatures(page) {
  await page.getByRole('button', { name: /^Add or change features/ }).first().click();
  await page.locator('[data-vibe-features-dialog]').waitFor({ timeout: 20000 });
}

// PASS only when there are no failures and no console errors, page errors or 4xx/5xx.
export const rag = (failures, log) => (!failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL');

// CLI runner: every screen, a screenshot named by the row id, console/page errors and 4xx/5xx from walklib. PASS only when failures and errors are empty.
export async function runSpec(spec, argv = process.argv.slice(2)) {
  const a = (await import('./walklib.mjs')).args(argv);
  if (a['app-url']) process.env.WALK_APP = a['app-url']; // walklib reads WALK_APP when first imported
  if (a.vp) a.viewport = a.vp; // --vp desktop|laptop
  const lib = await import('./walklib.mjs');
  const out = a.out || process.env.WALK_OUT || '.';
  for (const k of spec.needs || []) if (!a[k]) throw new Error(`--${k} required`);
  const res = lib.results(out, { walk: spec.id, title: spec.title });
  const browser = await lib.launch();
  let red = 0;
  for (const viewport of a.viewport ? [a.viewport] : SCREENS) {
    const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
    const id = `${spec.id}_${viewport}`;
    const row = { id, viewport, title: spec.title };
    try {
      await page.goto(lib.APP + spec.route(a), { waitUntil: 'domcontentloaded', timeout: 60000 });
      await lib.settle(page, 3000);
      row.failures = (await checkSpec(page, spec, a)).failures;
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    row.shot = `shots/${spec.id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    Object.assign(row, log);
    row.rag = rag(row.failures, log);
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${id} failures=${row.failures.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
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
