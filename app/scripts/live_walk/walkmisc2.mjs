// walkmisc2 (REQ-C65-006, C70-DOCS-WSLIST-404): the served bundle of the installed App, three seeded runs answered in the browser
// (page.route on /api/inspire/sessions, /portfolio, /value/totals, /api/workspace/list; fixtures_misc.json), at 1440x900 and 1280x800.
// R01: run 91 (both builds failed) says "0 MVPs built" never "2 MVPs", header mark is the go/inspire icon, score/value/saved boxes align in columns.
// R02: the run folder lists no docs_<id> folder; Overview opens and no /api/workspace/list request names docs_<id>, none answers 404.
import fx, { REVIEW_RESULTS } from './fixturesMisc.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'walkmisc2' });
const browser = await launch();
const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function seed(ctx, listed) {
  const { page } = ctx;
  await page.route('**/api/inspire/sessions*', (r) => json(r, fx.sessions));
  await page.route('**/api/inspire/portfolio*', (r) => json(r, fx.portfolio));
  await page.route('**/api/inspire/value/totals*', (r) => json(r, fx.totals));
  await page.route('**/api/inspire/results*', (r) => json(r, { results: REVIEW_RESULTS, generation_path: '/Workspace/walk/Plain_Foods', pending_artifacts: [] }));
  await page.route('**/api/inspire/usecases*', (r) => json(r, { usecases: [] }));
  await page.route('**/api/inspire/run-figures*', (r) => json(r, {}));
  await page.route('**/api/inspire/value/answers*', (r) => json(r, { answers: {}, history: [] }));
  await page.route('**/api/inspire/value/estimates*', (r) => json(r, { estimates: [] }));
  await page.route('**/api/inspire/value/yearly*', (r) => json(r, { rows: [] }));
  await page.route('**/api/inspire/value?*', (r) => json(r, { totals: [] }));
  await page.route('**/api/inspire/implement/usecase-assets*', (r) => json(r, { assets: [] }));
  await page.route('**/api/inspire/implement/history*', (r) => json(r, { history: [] }));
  await page.route('**/api/inspire/docs/save*', (r) => json(r, { saved: [] }));
  await page.route('**/api/workspace/list*', (r) => {
    const p = new URL(r.request().url()).searchParams.get('path') || '';
    listed.push(p);
    if (/\/docs_\d+\/?$/.test(p)) return json(r, { error: 'RESOURCE_DOES_NOT_EXIST' }, 404);
    return json(r, { files: [{ path: `${p}/results.xlsx`, name: 'results.xlsx', is_directory: false }] });
  });
}

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx; const listed = [];
  await seed(ctx, listed);
  // ---- R01
  const m1 = mark(log); const r1 = { id: `R01_${viewport}`, viewport, title: 'REQ-C65-006 Runs list' };
  try {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    await page.locator('[data-run="93"] [data-metric="saved"]').waitFor({ timeout: 20000 });
    r1.stats91 = (await page.locator('[data-run="91"] [data-run-stats]').innerText()).replace(/\s+/g, ' ');
    r1.mvpsBuilt91 = (await page.locator('[data-run="91"] [data-run-chip="mvps_built"]').innerText()).replace(/\s+/g, ' ');
    r1.mvpsFailed91 = (await page.locator('[data-run="91"] [data-run-chip="mvps_failed"]').innerText()).replace(/\s+/g, ' ');
    const logo = await page.locator('img[alt="go/inspire"]').first().evaluate((el) => { const b = el.getBoundingClientRect(); return { src: el.getAttribute('src'), w: b.width, h: b.height, ok: el.complete && el.naturalWidth > 0 }; });
    const grid = await page.evaluate(() => ['91', '92', '93'].map((sid) => ['score', 'value', 'saved'].map((k) => { const b = document.querySelector(`[data-run="${sid}"] [data-metric="${k}"]`).getBoundingClientRect(); return { k, left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; })));
    const aligned = [0, 1, 2].every((c) => grid.every((r) => Math.abs(r[c].left - grid[0][c].left) <= 1 && Math.abs(r[c].w - grid[0][c].w) <= 1) && grid[0][c].w >= 60 && grid[0][c].h >= 30);
    const noOverlap = grid.every((r) => r[0].right <= r[1].left + 1 && r[1].right <= r[2].left + 1);
    const noSideways = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    Object.assign(r1, { logo, grid: grid[0], aligned, noOverlap, noSideways });
    r1.checks = { zeroMvps: /0 MVPs built/.test(r1.stats91) && !/\b2 MVPs?\b/.test(r1.stats91) && /^2 failed/.test(r1.mvpsFailed91) && /^0 MVPs built/.test(r1.mvpsBuilt91),
      icon: logo.ok && /^\/favicon\.svg#bare/.test(logo.src || '') && logo.w >= 20 && Math.abs(logo.w - logo.h) < 1, aligned, noOverlap, noSideways };
  } catch (e) { r1.error = String(e.message).split('\n')[0].slice(0, 300); }
  r1.shot = `shots/R01_${viewport}.png`; await page.screenshot({ path: `${out}/${r1.shot}` }).catch(() => {});
  Object.assign(r1, since(log, m1));
  r1.rag = !r1.error && r1.checks && Object.values(r1.checks).every(Boolean) && !r1.consoleErrors.length && !r1.pageErrors.length && !r1.badResponses.length ? 'PASS' : 'FAIL';
  res.rows.push(r1); console.log(JSON.stringify(r1)); res.save();
  // ---- R02
  const m2 = mark(log); const r2 = { id: `R02_${viewport}`, viewport, title: 'C70-DOCS-WSLIST-404 Overview docs list' };
  const before = listed.length; const bad = [];
  page.on('response', (r) => { if (r.url().includes('/api/workspace/list') && r.status() >= 400) bad.push(`${r.status()} ${decodeURIComponent(new URL(r.url()).searchParams.get('path') || '')}`); });
  try {
    await page.goto(`${APP}/#/review/92`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    const tab = page.getByText('Overview', { exact: true }).first();
    if (await tab.count()) { await tab.click(); await settle(page, 3000); }
    const docs = page.locator('[data-overview-panel="documents"]');
    if (await docs.count()) { await docs.click(); await settle(page, 3000); }
    r2.listed = listed.slice(before); r2.url = page.url().replace(APP, '');
    r2.overviewShown = (await page.locator('[data-overview-panel]').count()) > 0;
    r2.docsRequests = r2.listed.filter((p) => /\/docs_\d+\/?$/.test(p));
    r2.workspaceListErrors = bad;
  } catch (e) { r2.error = String(e.message).split('\n')[0].slice(0, 300); }
  r2.shot = `shots/R02_${viewport}.png`; await page.screenshot({ path: `${out}/${r2.shot}` }).catch(() => {});
  Object.assign(r2, since(log, m2));
  r2.rag = !r2.error && r2.listed?.length > 0 && r2.overviewShown && !r2.docsRequests.length && !bad.length && !r2.pageErrors.length ? 'PASS' : 'FAIL';
  res.rows.push(r2); console.log(JSON.stringify(r2)); res.save();
  await ctx.context.close();
}
res.save(); await browser.close();
