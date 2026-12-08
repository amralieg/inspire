// Real user journey on the App as the walk SP. Phases: --phase start | review --session <id> | mvp --session <id>; --matrix revisits read-only screens in 5 more viewport x theme cells.
// Each row: one screenshot shots/<ROWID>_<viewport>_<theme>.png, the row's own console/page errors and 4xx/5xx (mark/since), one RAG. Nothing is filtered out.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const phase = a.phase || 'start';
const session = a.session || '';
const res = results(out, { walk: `cujc_setup-${phase}${a.matrix ? '-matrix' : ''}`, phase, session });
const browser = await launch();
const TABLES = ['sales_transactions', 'sales_franchises', 'sales_customers'].map((t) => `inspire_kinds_rc7.c47_walk.${t}`);
const CELLS = a.matrix ? Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])).filter(([v, t]) => !(v === 'desktop' && t === 'light')) : [['desktop', 'light']];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = { session: session || null };
const saveMeta = () => { res.meta = meta; res.session = meta.session; res.save(); };

// One row: run fn, settle, screenshot, own log slice, RAG. fn may return { rag, detail } to override (e.g. AMBER / expected 4xx).
async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log);
  const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

async function home(ctx) {
  await row(ctx, 'S01_home', 'Home page', async () => {
    await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
    await visible(ctx.page.getByRole('button', { name: 'Get Started' }));
  });
  await row(ctx, 'S02_getstarted', 'Get Started opens the Start page', async () => {
    await ctx.page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(ctx.page, 3000);
    await visible(ctx.page.getByRole('button', { name: 'Start New Discovery' }));
  });
}

// Wizard: Start, Path, Data, Classify, Links, Filters, Domains, Review & start. launch=true presses Start at the end, else Cancel.
async function wizard(ctx, launchRun) {
  const { page } = ctx;
  const next = async () => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000); // domains grouping can take minutes
    await b.click(); await settle(page, 2500);
  };
  await row(ctx, 'W01_start', 'Start New Discovery wizard: Start step', async () => {
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('c47c_run1');
    await visible(page.locator('[data-wiz-step=start]'));
  });
  await row(ctx, 'W02_path', 'Wizard: Path step (Discover use cases from data)', async () => {
    await next(); await page.locator('[data-wiz-path=discover]').click(); await visible(page.locator('[data-wiz-step=path]'));
  });
  await row(ctx, 'W03_data', 'Wizard: Data step, Let me choose, pick the 3 scratch tables', async () => {
    await next(); await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: /Expand .*c47_walk$/ }).click(); await settle(page, 3000);
    for (const t of TABLES) await page.getByRole('checkbox', { name: t, exact: true }).check();
    await settle(page, 3000);
    if (!(await text(page)).includes('3')) throw new Error('selection bar missing');
  });
  await row(ctx, 'W04_classify', 'Wizard: Classify step', async () => { await next(); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000); });
  await row(ctx, 'W05_links', 'Wizard: Links step', async () => { await next(); await visible(page.locator('[data-wiz-step=links]')); });
  await row(ctx, 'W06_filters', 'Wizard: Filters step', async () => { await next(); await visible(page.locator('[data-wiz-step=filters]')); });
  await row(ctx, 'W07_domains', 'Wizard: Domains step (waits for grouping)', async () => {
    await next(); await visible(page.locator('[data-wiz-step=domains]'));
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000);
    if (await b.isDisabled()) throw new Error('domains grouping never finished (10 min)');
  }, { settle: 3000 });
  await row(ctx, 'W08_review', 'Wizard: Review and start (merge to one run)', async () => {
    await next(); await visible(page.locator('[data-wiz-step=review]'));
    await page.waitForTimeout(5000);
    // the plan proposes one run per domain: --plan merge merges them into one; default keeps the first run ticked and defers the others
    if (a.plan === 'merge') for (let k = 0; k < 5; k++) { const m = page.getByRole('button', { name: /^Merge into / }); if (!(await m.count())) break; await m.first().click(); await page.waitForTimeout(1500); }
    else { await page.getByRole('button', { name: 'Deselect all', exact: true }).click(); await page.getByRole('checkbox', { name: /^Run / }).first().check(); }
    const n = await page.getByRole('checkbox', { name: /^Run / }).evaluateAll((l) => l.filter((x) => x.checked).length);
    return { runsInPlan: n, rag: n === 1 ? 'PASS' : 'AMBER' };
  }, { settle: 2000 });
  if (!launchRun) { await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); return; }
  await row(ctx, 'W09_launch', 'Wizard: Start launches the Discover run', async () => {
    await page.locator('[data-wiz-start]').click(); // label: Run all N selected
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
    if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')} :: ${(await text(page)).slice(0, 200)}`);
    meta.session = m[1]; meta.run = m[2] || null; meta.launched = new Date().toISOString();
    note(`LAUNCHED session=${meta.session} run=${meta.run}`);
  }, { settle: 5000 });
}

const cellLoop = async (fn) => {
  for (const [viewport, theme] of CELLS) {
    const ctx = await openContext(browser, { viewport, theme });
    ctx.bodies = []; // response bodies of every 4xx/5xx of the App, kept as evidence (never filtered)
    ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
    try { await fn(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
    await ctx.context.close();
  }
};

if (phase === 'start') {
  await cellLoop(async (ctx) => {
    await home(ctx);
    await wizard(ctx, !a.matrix);
    if (!a.matrix && meta.session) {
      // watch the Monitor a few minutes: dump what it shows so the wait loop of the review phase is grounded
      const { page } = ctx;
      await row(ctx, 'M01_monitor', 'Monitor of the launched run', async () => {
        await page.waitForTimeout(20000);
        writeFileSync(`${out}/monitor_text.txt`, await text(page));
        writeFileSync(`${out}/monitor_controls.txt`, (await page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80)}`))).join('\n'));
      });
    }
  });
}
saveMeta();
console.log(`JOURNEY_SESSION=${meta.session}`);
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
