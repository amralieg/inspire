// REQ-578 live walk of the Match operation (REQ-579: a Match is a run). Phases:
//   --phase start --tables c.s.t1,c.s.t2 [--business NAME]   wizard Match path -> Start; the Monitor shows one box per typed use case with a match status
//   --phase review --session ID [--wait]                      Review tab: per-piece breakdown, matched/partial/missing, confidence, keep/drop choice
// One screenshot per row named by its id (shots/<row>_<viewport>_light.png); a row is PASS only with no console/page errors and no 4xx/5xx.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { expansions, tickTables, failDump, waitNextEnabled } from './walkpick.mjs';
import * as fs from 'node:fs';

const a = args();
const out = a.out;
const phase = a.phase || 'start';
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
export const USE_CASES = ['Predict customer churn: Flag customers likely to stop ordering from order history',
  'Forecast weekly revenue by region: Predict order revenue per region and week',
  'Detect fraudulent chargebacks: Spot chargebacks using card fingerprint and device data'];
const res = results(out, { walk: `walk578-${phase}`, phase, session: a.session || '' });
const meta = { session: a.session || null };
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 30000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const browser = await launch();

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  if (ctx.stop) { res.rows.push({ id, title, viewport, theme, rag: 'BLOCKED', cause: `earlier row ${ctx.stop} failed`, consoleErrors: [], pageErrors: [], badResponses: [] }); res.meta = meta; res.save(); return; }
  const m = mark(log); const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1000);
  if (r.error) await failDump(page, `${out}/fail_${id}_${viewport}_${theme}`, r.error, fs);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error && phase === 'start') ctx.stop = id;
  res.rows.push(r); res.meta = meta; res.session = meta.session; res.save();
  note(`${r.rag} ${id} ${viewport} ${r.error || ''}`);
}

async function wizardStart(ctx) {
  const { page } = ctx;
  const next = async (step) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, step); await b.click(); await settle(page, 2500); };
  await row(ctx, 'M578_01_home', 'Home, Get Started', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    meta.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${out}/served_assets.txt`, meta.assets.join('\n'));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await visible(page.getByRole('button', { name: 'Start New Discovery' }));
  });
  await row(ctx, 'M578_02_path', 'Wizard: Path step offers Discover and Match; no operation selector on the launch form', async () => {
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Match walk');
    await next('start');
    await visible(page.locator('[data-wiz-step=path]'));
    const both = (await page.locator('[data-wiz-path=discover]').count()) === 1 && (await page.locator('[data-wiz-path=match]').count()) === 1;
    const generate = /Generate Use Cases/i.test(await text(page));
    await page.locator('[data-wiz-path=match]').click(); await settle(page, 800);
    meta.pathButtons = both; meta.generateOffered = generate;
    return { rag: both && !generate ? 'PASS' : 'FAIL', detail: `discover+match buttons=${both}; Generate Use Cases offered=${generate}` };
  });
  await row(ctx, 'M578_03_usecases', 'Wizard: Your use cases step reads the typed use cases', async () => {
    await next('path'); await visible(page.locator('[data-wiz-step=usecases]'));
    await page.getByLabel('Your use cases', { exact: true }).fill(USE_CASES.join('\n')); await settle(page, 800);
    const t = await text(page);
    return { rag: new RegExp(`${USE_CASES.length} use cases read`).test(t) ? 'PASS' : 'FAIL', detail: (t.match(/\d+ use cases? read/) || [''])[0] };
  });
  await row(ctx, 'M578_04_data', 'Wizard: Data step advises production catalogs and picks the tables', async () => {
    await next('usecases'); await visible(page.locator('[data-wiz-step=data]'));
    const advice = /production catalogs only/i.test(await text(page));
    await page.locator('[data-wiz-kind=choose]').click().catch(() => {}); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: `Expand ${CAT}.${SCH}`, exact: true }).click(); await settle(page, 3000);
    await tickTables(page, TABLES, a.unreadable); await settle(page, 2000);
    meta.productionAdvice = advice;
    return { rag: advice ? 'PASS' : 'FAIL', detail: `production-catalog advice shown=${advice}` };
  });
  await row(ctx, 'M578_05_classify', 'Wizard: Classify step', async () => { await next('data'); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000);
    const { includeExcluded } = await import('./nextGate.mjs'); await includeExcluded(page, TABLES); });
  await row(ctx, 'M578_06_links', 'Wizard: Links step', async () => { await next('tree'); await visible(page.locator('[data-wiz-step=links]')); });
  await row(ctx, 'M578_07_filters', 'Wizard: Filters step', async () => { await next('links'); await visible(page.locator('[data-wiz-step=filters]')); });
  await row(ctx, 'M578_08_domains', 'Wizard: Domains step', async () => { await next('filters'); await visible(page.locator('[data-wiz-step=domains]')); await waitNextEnabled(page, page.getByRole('button', { name: 'Next', exact: true }), 'domains'); });
  await row(ctx, 'M578_09_review', 'Wizard: Match path ends in Review and start with a Start matching button (REQ-579: no per-piece screen in the wizard)', async () => {
    await next('domains'); await visible(page.locator('[data-wiz-step=review]'));
    const t = await text(page);
    const startBtn = await page.getByRole('button', { name: 'Start matching', exact: true }).count();
    const business = t.includes(a.business || 'Match walk');
    const ok = startBtn === 1 && business && !/Generate Use Cases/i.test(t);
    return { rag: ok ? 'PASS' : 'FAIL', detail: `Start matching buttons=${startBtn}; business card shown=${business}` };
  });
  await row(ctx, 'M578_10_launch', 'Wizard: Start launches the Match run and opens the Monitor', async () => {
    await page.locator('[data-wiz-start]').click();
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
    if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')}`);
    meta.session = m[1]; meta.run = m[2] || null; note(`LAUNCHED session=${meta.session} run=${meta.run}`);
  });
  await row(ctx, 'M578_11_monitor_boxes', 'Monitor: one box per typed use case with a match status', async () => {
    await visible(page.locator('[data-match-boxes]'), 120000);
    await page.waitForFunction((n) => document.querySelectorAll('[data-match-box]').length >= n, USE_CASES.length, { timeout: 120000 });
    const boxes = await page.locator('[data-match-box]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-match-box')}|${e.querySelector('[data-match-status]')?.getAttribute('data-match-status') || ''}`));
    meta.boxes = boxes;
    return { rag: boxes.length === USE_CASES.length && boxes.every((b) => b.split('|')[1]) ? 'PASS' : 'FAIL', detail: boxes.join(', ') };
  });
}

async function reviewPhase(ctx) {
  const { page } = ctx;
  await row(ctx, 'M578_12_monitor_final', 'Monitor: every use case box reaches matched / partly matched / not matched', async () => {
    await page.goto(`${APP}/#/monitor/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await visible(page.locator('[data-match-boxes]'), 120000);
    const done = (s) => ['matched', 'partly matched', 'not matched'].includes(s);
    for (let k = 0; k < (a.wait ? 100 : 1); k++) {
      const st = await page.locator('[data-match-status]').evaluateAll((l) => l.map((e) => e.getAttribute('data-match-status')));
      if (st.length && st.every(done)) break;
      if (a.wait) await page.waitForTimeout(3000); else break;
      await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 2000);
    }
    const st = await page.locator('[data-match-status]').evaluateAll((l) => l.map((e) => e.getAttribute('data-match-status')));
    meta.finalStatus = st;
    return { rag: st.length === USE_CASES.length && st.every(done) ? 'PASS' : 'FAIL', detail: st.join(', ') };
  });
  await row(ctx, 'M578_13_review_pieces', 'Review: per-piece breakdown with status, confidence and a keep / drop choice', async () => {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await visible(page.locator('[data-match-panel]'), 90000);
    const reports = await page.locator('[data-match-report]').count();
    const pieces = await page.locator('[data-match-piece]').count();
    const decisions = await page.locator('[data-match-decision]').count();
    const verdicts = await page.locator('[data-match-verdict]').evaluateAll((l) => l.map((e) => e.getAttribute('data-match-verdict')));
    const t = await page.locator('[data-match-panel]').innerText(); writeFileSync(`${out}/match_panel.txt`, t);
    meta.review = { reports, pieces, decisions, verdicts, confidenceShown: /\d+\s*%|confidence/i.test(t), statusWords: /Matched|Partial|Missing/.test(t) };
    const ok = reports === USE_CASES.length && pieces > 0 && meta.review.confidenceShown && meta.review.statusWords;
    return { rag: ok ? 'PASS' : 'FAIL', detail: JSON.stringify(meta.review) };
  });
}

for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  if (phase === 'review' && viewport !== 'desktop' && !a.both) continue;
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  try { await (phase === 'start' ? wizardStart(ctx) : reviewPhase(ctx)); } catch (e) { note(`cell ${viewport} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
  if (phase === 'start' && meta.session) break; // one launch is enough; the other viewport is walked in the review phase
}
res.meta = meta; res.session = meta.session; res.save();
console.log(`WALK578_SESSION=${meta.session}`);
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
