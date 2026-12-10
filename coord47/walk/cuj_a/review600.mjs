// g6b_review600: A38 (600 use cases, synthetic, REQ-619) and A34 REQ-165 (quality-bar count wording). Usage: --cuj A38|A34 [--session id]
// A38 answers the real /results, /usecases and /run-figures responses of the session with its use cases cloned to 600 (frontend scale test, not a data test).
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const cuj = a.cuj || 'A38';
const SID = a.session || '1796584222333405664';
const N = 600;
const LABEL = 'synthetic 600 (real response, cloned rows)';
const LT_MAX = 1000; const TTI_MAX = 10000;
const res = results(out, { walk: `review600-${cuj}`, cuj, session: SID });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = {}; const saveMeta = () => { res.meta = meta; res.save(); };
const CELLS = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t]));
const UC = '[data-use-case-row]';
const text = (page) => page.locator('body').innerText();

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx; const m = mark(log);
  const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} con=${r.consoleErrors.length} bad=${r.badResponses.length} ${r.detail || ''}`);
  return r;
}

// ---- synthetic expansion of the real responses ----
const hash = (i) => (i * 2654435761) >>> 0;
const QUAL = ['High', 'Medium', 'Low'];
function vary(uc, i, id) {
  const c = structuredClone(uc);
  const k = hash(i);
  c.No = id; c.id = id;
  const nm = c.Name || c.name || c.use_case_name || 'Use case';
  const word = ['Forecast', 'Optimise', 'Detect', 'Segment', 'Predict', 'Monitor', 'Reduce', 'Automate'][k % 8];
  c.Name = `${word} ${String(nm).replace(/^c47a_/, '')} ${i + 1}`;
  const score = 20 + (k % 79);
  for (const f of ['inspire_score', 'priority_score', 'Inspire Score', 'Priority Score']) if (f in c) c[f] = score;
  if (!('inspire_score' in c)) c.inspire_score = score;
  if (!('priority_score' in c)) c.priority_score = score;
  for (const f of Object.keys(c)) if (typeof c[f] === 'number' && /value|revenue|saving|benefit|impact/i.test(f)) c[f] = Math.round(c[f] * (0.3 + ((k >> 3) % 20) / 8));
  c.quality = QUAL[(k >> 5) % 3]; c.meets_quality_bar = (k >> 7) % 3 !== 0;
  return c;
}
const ids = (i, nDomains) => `AI${(i % nDomains) + 1}-UC${Math.floor(i / nDomains) + 1}`;
function expandResults(r) {
  if (Array.isArray(r?.domains) && r.domains.length) {
    const flat = r.domains.flatMap((d, di) => (d.use_cases || []).map((u) => [di, u]));
    if (!flat.length) return r;
    const doms = r.domains.map((d) => ({ ...d, use_cases: [] }));
    for (let i = 0; i < N; i++) { const [di, u] = flat[i % flat.length]; doms[di].use_cases.push(vary(u, i, ids(i, 30))); }
    return { ...r, domains: doms, _use_case_count: N };
  }
  return r;
}
let realRows = [];
const setup = async (page) => {
  await page.route('**/api/inspire/results?*', async (route) => {
    const r = await route.fetch(); let j; try { j = await r.json(); } catch { return route.fulfill({ response: r }); }
    if (j?.results) { meta.realDomains = (j.results.domains || []).length; meta.realUseCases = (j.results.domains || []).flatMap((d) => d.use_cases || []).length; j.results = expandResults(j.results); }
    return route.fulfill({ response: r, json: j });
  });
  await page.route('**/api/inspire/usecases?*', async (route) => {
    const r = await route.fetch(); let j; try { j = await r.json(); } catch { return route.fulfill({ response: r }); }
    if (Array.isArray(j?.usecases) && j.usecases.length) { meta.realTableRows = j.usecases.length; realRows = j.usecases; j.usecases = Array.from({ length: N }, (_, i) => vary(j.usecases[i % j.usecases.length], i, ids(i, 30))); }
    return route.fulfill({ response: r, json: j });
  });
  await page.route('**/api/inspire/run-figures?*', async (route) => {
    const r = await route.fetch(); let j; try { j = await r.json(); } catch { return route.fulfill({ response: r }); }
    const t = Number(j?.total);
    if (t > 0) { meta.realFigures = { ...j }; const f = N / t; for (const k of Object.keys(j)) if (typeof j[k] === 'number' && /^(total|meets|below|high|found|valued)$/.test(k)) j[k] = Math.round(j[k] * f); j.total = N; }
    return route.fulfill({ response: r, json: j });
  });
};

const initLT = (page) => page.addInitScript(() => { window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) { /* unsupported */ } });
const phase = async (page, name, fn, phases) => {
  const t0 = await page.evaluate(() => performance.now()); const w0 = Date.now();
  let err; try { await fn(); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 200); }
  const t1 = await page.evaluate(() => performance.now());
  const lt = (await page.evaluate(() => window.__lt.slice())).filter(([s, d]) => s + d >= t0 && s <= t1).map(([, d]) => d);
  phases[name] = { ms: Date.now() - w0, longTasks: lt.length, maxLongTaskMs: Math.max(0, ...lt), longTasksMs: lt.slice(0, 20), ...(err ? { error: err } : {}) };
};

async function a38(ctx, first) {
  const { page } = ctx; await initLT(page); await setup(page);
  await row(ctx, 'A38_REQ-619', `Review with 600 use cases: ${LABEL}`, async () => {
    const phases = {}; const t0 = Date.now(); let rowsMs = null; let interactiveMs = null;
    await phase(page, 'load', async () => {
      await page.goto(`${APP}/#/review/${SID}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.locator(UC).first().waitFor({ timeout: 90000 }); rowsMs = Date.now() - t0;
      await page.getByLabel('Search use cases').first().waitFor({ timeout: 90000 }); interactiveMs = Date.now() - t0;
      await page.waitForTimeout(4000); // let the chunked rows finish
    }, phases);
    const body = await text(page);
    const nav = (await page.locator('[data-results-nav-item]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    const navN = Number(/(\d+)/.exec(nav)?.[1] ?? NaN);
    const counts = [...body.matchAll(/(\d[\d,]*)\s+use cases?/gi)].map((m) => m[0]).slice(0, 8);
    const domRows = await page.locator(UC).count();
    await phase(page, 'scroll_to_bottom', async () => {
      for (let k = 0; k < 200; k++) {
        const done = await page.evaluate(() => { const e = document.scrollingElement; const before = e.scrollTop; e.scrollBy(0, innerHeight * 2); return [before, e.scrollTop, e.scrollHeight - innerHeight]; });
        await page.waitForTimeout(60); if (done[1] >= done[2] - 2 && k > 1) break;
      }
    }, phases);
    await page.evaluate(() => scrollTo(0, 0));
    await phase(page, 'search_typing', async () => {
      const q = page.getByLabel('Search use cases').first(); await q.click();
      await q.pressSequentially('forecast', { delay: 120 }); await page.waitForTimeout(800);
      phases._searchRows = await page.locator(UC).count();
      await q.fill(''); await page.waitForTimeout(800);
    }, phases);
    await phase(page, 'tier_chip_toggle', async () => {
      const c = page.locator('[data-tier-filter]').first(); phases._tierChips = await page.locator('[data-tier-filter]').count();
      if (!(await c.count())) return;
      await c.click(); await page.waitForTimeout(800); phases._tierRows = await page.locator(UC).count();
      await c.click(); await page.waitForTimeout(800);
    }, phases);
    await phase(page, 'advanced_toggle', async () => {
      const b = page.getByRole('button', { name: 'Advanced', exact: true }); await b.click(); await page.waitForTimeout(800);
      await b.click(); await page.waitForTimeout(800);
    }, phases);
    const allMax = Math.max(0, ...Object.values(phases).filter((p) => p && typeof p === 'object').map((p) => p.maxLongTaskMs || 0));
    const shows600 = navN === N; const zeroShown = /(^|\D)0 use cases?\b/i.test(body);
    const ok = allMax <= LT_MAX && interactiveMs != null && interactiveMs <= TTI_MAX && shows600 && !zeroShown;
    return {
      label: LABEL, thresholds: `PASS if no long task > ${LT_MAX} ms in any phase, interactive (first rows + search box usable) <= ${TTI_MAX} ms, tab count = ${N}, no "0 use cases" text`,
      measured: { firstRowsVisibleMs: rowsMs, interactiveMs, maxLongTaskMs: allMax, navTab: nav, countsInBody: counts, domRowsAfterLoad: domRows, phases },
      detail: `${LABEL} firstRows=${rowsMs}ms interactive=${interactiveMs}ms maxLongTask=${allMax}ms tab="${nav}" domRows=${domRows} load=${phases.load.longTasks}lt scroll=${phases.scroll_to_bottom.longTasks}lt(max ${phases.scroll_to_bottom.maxLongTaskMs}) search=${phases.search_typing.longTasks}lt(max ${phases.search_typing.maxLongTaskMs}) tier=${phases.tier_chip_toggle.longTasks}lt(max ${phases.tier_chip_toggle.maxLongTaskMs}) adv=${phases.advanced_toggle.longTasks}lt(max ${phases.advanced_toggle.maxLongTaskMs})`,
      rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : `threshold missed: maxLongTask=${allMax}ms interactive=${interactiveMs}ms tab=${navN} zeroShown=${zeroShown}`,
    };
  });
}

async function a34(ctx, first) {
  const { page } = ctx; const SEL = '[data-testid=quality-bar-counts]';
  let reviewText = ''; let useTabCount = -1;
  page.on('response', async (r) => { if (new URL(r.url()).pathname !== '/api/inspire/session' || r.status() !== 200) return; const j = await r.json().catch(() => null); const s = j?.session; const rj = s?.results_json; if (rj) meta.storedResults = { keys: Object.keys(rj).slice(0, 40), quality_bar: rj.quality_bar, run_status: rj.run_status, domains: Array.isArray(rj.domains) ? rj.domains.map((d) => (d.use_cases || []).length) : null, overview: s.usecase_overview }; saveMeta(); });
  page.on('response', async (r) => { const u = new URL(r.url()); if (u.pathname === '/api/inspire/run-figures') { meta.runFigures = { status: r.status(), body: (await r.text().catch(() => '')).slice(0, 300), query: u.search.replace(/warehouse_id=[^&]*/, 'warehouse_id=..').slice(0, 160) }; saveMeta(); } else if (u.pathname === '/api/inspire/session' && r.status() === 200) { const j = await r.json().catch(() => null); meta.sessionCompletedOn = j?.session?.completed_on ?? null; meta.sessionKeys = Object.keys(j?.session || {}).slice(0, 30); saveMeta(); } });
  page.on('request', (q) => { if (q.url().includes('/assets/')) (meta.assets ||= new Set()).add(q.url().split('/assets/')[1]); });
  await row(ctx, 'A34_REQ-165_review', 'Review: quality-bar-counts on Use cases tab and on Overview tab', async () => {
    await page.goto(`${APP}/#/review/${SID}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator(UC).first().waitFor({ timeout: 90000 });
    useTabCount = await page.locator(SEL).count();
    await page.locator('[data-results-nav-item]').nth(1).click(); await page.locator('[data-testid=execution-complete]').first().waitFor({ timeout: 30000 }).catch(() => {});
    const n = await page.locator(SEL).count(); reviewText = n ? (await page.locator(SEL).first().innerText()).replace(/\s+/g, ' ').trim() : '';
    return { detail: `useCasesTab=${useTabCount} overviewTab=${n} text="${reviewText}" executionComplete=${await page.locator('[data-testid=execution-complete]').count()}`, measured: { reviewText }, rag: n ? 'PASS' : 'FAIL', error: n ? undefined : 'quality-bar-counts absent on Overview tab' };
  });
  await row(ctx, 'A34_REQ-165_monitor', 'Monitor of the same finished session: monitor-bar-counts wording equals Review', async () => {
    const figs = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/inspire/run-figures', { timeout: 30000 }).then((r) => r.status(), () => 'not requested within 30 s');
    await page.goto(`${APP}/#/monitor/${SID}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const m = page.locator('[data-testid=monitor-bar-counts]'); await m.first().waitFor({ timeout: 60000 }).catch(() => {});
    meta.monitorRunFigures = await figs; await page.waitForTimeout(2000); // the stored bar shows until the run figures arrive (MonitorPage.jsx:271)
    const n = await m.count(); const mt = n ? (await m.first().innerText()).replace(/\s+/g, ' ').trim() : '';
    const same = n && reviewText && mt === reviewText;
    return { detail: `monitorBarCounts=${n} monitor="${mt}" review="${reviewText}" identical=${!!same}`, measured: { monitorText: mt, reviewText }, rag: same ? 'PASS' : 'FAIL', error: same ? undefined : (n ? 'Monitor and Review wording differ' : 'monitor-bar-counts not shown on Monitor') };
  });
}

for (const [viewport, theme] of CELLS) {
  const first = viewport === 'desktop' && theme === 'light';
  const ctx = await openContext(browser, { viewport, theme });
  try { await (cuj === 'A34' ? a34 : a38)(ctx, first); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
if (meta.assets) meta.assets = [...meta.assets]; saveMeta(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
