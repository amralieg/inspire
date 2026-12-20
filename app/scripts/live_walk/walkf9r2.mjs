// REQ-122 + REQ-131 walk (c113f9r2), built from walk125 (q125r1): Data scope in the Start wizard, no Open to List Tables, Row filters + Row Groups with Load groups. Built from journey.mjs steps W01-W05. Args: --phase start --no-launch --tables c.s.t1,c.s.t2
// Real user journey on the App as the walk SP. Phases: --phase start (home..launch) | review --session <id> [--wait] (Review list, detail, Calculate value). Docs, Build MVP and the 6-cell matrix live in other files.
// Each row: one screenshot shots/<ROWID>_<viewport>_<theme>.png, the row's own console/page errors and 4xx/5xx (mark/since), one RAG. Nothing is filtered out.
import * as fs from 'node:fs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tablesProblem, appCannotReadProblem, scopedGridText, gridRows } from './tablesGuard.mjs';
import { includeExcluded } from './nextGate.mjs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';
import { UC_SELECT, tickTables, failDump, waitNextEnabled } from './walkpick.mjs';

const a = args();
const out = a.out;
const phase = a.phase || 'start';
const session = a.session || '';
const res = results(out, { walk: `journey-${phase}${a.matrix ? '-matrix' : ''}`, phase, session });
const browser = await launch();
// --tables catalog.schema.t1,catalog.schema.t2,...  (required for the start phase; the tables the wizard ticks)
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const CELLS = [['desktop','light'],['laptop','light']]; const _unused = a.matrix ? Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])).filter(([v, t]) => !(v === 'desktop' && t === 'light')) : [[a.vp || 'desktop', 'light']];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = { session: session || null };
const saveMeta = () => { res.meta = meta; res.session = meta.session; res.save(); };

// One row: run fn, settle, screenshot, own log slice, RAG. fn may return { rag, detail } to override (e.g. AMBER / expected 4xx).
async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  // fail fast: in the start phase a row after a failed wizard step cannot pass; record it BLOCKED instead of waiting minutes per step (walk800b hung 40 min after W03)
  if (ctx.stop) { const r = { id, title, viewport, theme, rag: 'BLOCKED', cause: `earlier row ${ctx.stop} failed`, consoleErrors: [], pageErrors: [], badResponses: [] }; res.rows.push(r); saveMeta(); note(`BLOCKED ${id} after ${ctx.stop}`); return r; }
  const m = mark(log);
  const v0 = (ctx.valueCalls || []).length;
  const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  if (r.error) await failDump(page, `${out}/fail_${id}_${viewport}_${theme}`, r.error, fs);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  if (r.error && phase === 'start') ctx.stop = id;
  if (ctx.valueCalls && ctx.valueCalls.length > v0) r.valueCalls = ctx.valueCalls.slice(v0);
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

async function home(ctx) {
  await row(ctx, 'J01_home', 'Home page', async () => {
    await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
    await visible(ctx.page.getByRole('button', { name: 'Get Started' }));
    const assets = await ctx.page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    meta.assets = assets; writeFileSync(`${out}/served_assets.txt`, assets.join('\n'));
    return { assets };
  });
  await row(ctx, 'J02_getstarted', 'Get Started opens the Start page', async () => {
    await ctx.page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(ctx.page, 3000);
    await visible(ctx.page.getByRole('button', { name: 'Start New Discovery' }));
  });
}

// Wizard: Start, Path, Data, Classify, Links, Filters, Domains, Review & start. launch=true presses Start at the end, else Cancel.
async function wizard(ctx, launchRun) {
  const { page } = ctx;
  const next = async (stepName) => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    await waitNextEnabled(page, b, stepName || await page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => 'wizard')); // domains grouping can take minutes; bounded, names the step
    await b.click(); await settle(page, 2500);
  };
  await row(ctx, 'W01_start', 'Start New Discovery wizard: Start step', async () => {
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    await visible(page.locator('[data-wiz-step=start]'));
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click(); // older build: path buttons live on the Start step
  });
  await row(ctx, 'W02_path', 'Wizard: Path step (Discover use cases from data)', async () => {
    await next('W01_start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('W02_path'); } // newer build: Path is its own step
    await visible(page.locator('[data-wiz-step=data]'));
  });
  await row(ctx, 'W03_data', 'Wizard: Data step, Let me choose, pick 4 tables', async () => {
    if (phase === 'start' && tablesProblem(TABLES)) throw new Error(tablesProblem(TABLES));
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {}); // walkT2: catalog tree loads slowly on a slow workspace (24 s+ and still loading at the 20 s click timeout)
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
    // walk800b/opus800: the sticky selection banner can cover a row, so Playwright's check() times out on actionability; fall back to a DOM click and verify the tick
    { const text = async (pg) => scopedGridText(await gridRows(pg), CAT, SCH, TABLES); const unreadable = appCannotReadProblem(CAT, SCH, await text(page)); if (unreadable) throw new Error(unreadable); } // C93-INSTALL-NOREADGRANT: text here is only the walk's own CAT.SCH and TABLES rows, so another amber catalog cannot fail W03
    await tickTables(page, TABLES, a.unreadable); // --unreadable names tables the identity cannot read: listed, never ticked (C87-W03-PICK)
    await settle(page, 3000);
    if (!(await text(page)).includes('3')) throw new Error('selection bar missing');
  });
  await row(ctx, 'W04_classify', 'Wizard: Classify step', async () => { await next('W03_data'); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000);
    const moved = await includeExcluded(page, TABLES); // the classifier may call a walk table technical: include it as a user would
    if (moved.length) { note(`W04_classify: included ${moved.length} excluded ${moved.length === 1 ? 'table' : 'tables'}: ${moved.join(', ')}`); await settle(page, 1500); }
  });
  await row(ctx, 'W05_links', 'Wizard: Links step', async () => { await next('W04_classify'); await visible(page.locator('[data-wiz-step=links]')); });
  await row(ctx, 'REQ-122', 'Filters step: part 1 all tables selected, part 2 click a table to see a grid of all its columns with tick boxes', async () => {
    await next('W05_links'); await visible(page.locator('[data-wiz-step=filters]'));
    for (const n of [/^Focus on part of your data/, /^Name the use cases for/]) { const b = page.getByRole('button', { name: n }).first(); if (await b.count() && await b.getAttribute('aria-expanded') === 'false') await b.click(); await page.waitForTimeout(800); }
    await page.getByRole('radio', { name: /^Set filters by hand/ }).click(); await settle(page, 2500);
    const clicks = ['Set filters by hand'];
    const scope = page.locator('[data-wiz-step=filters]');
    const body1 = await scope.innerText();
    writeFileSync(`${out}/filters_text_${ctx.viewport}.txt`, body1);
    const tableNames = TABLES.map((t) => t.split('.').pop());
    // part 1: every selected table is listed on the filters step
    const listed = tableNames.filter((t) => new RegExp(`\\b${t}\\b`).test(body1));
    // part 2: clicking a table name opens a grid of all its columns, each with a tick box
    const cand = scope.locator(`button:has-text("${tableNames[0]}"), [role=button]:has-text("${tableNames[0]}"), a:has-text("${tableNames[0]}"), [data-table-row]:has-text("${tableNames[0]}")`).first();
    const hasClickable = await cand.count();
    let boxesBefore = await scope.locator('input[type=checkbox]').count(); let boxesAfter = boxesBefore; let grid = 0;
    if (hasClickable) { await cand.click().catch(() => {}); clicks.push(`click table ${tableNames[0]}`); await settle(page, 4000); boxesAfter = await scope.locator('input[type=checkbox]').count(); grid = await scope.locator('[role=grid], table, [data-table-columns], [aria-label*="olumns of"]').count(); writeFileSync(`${out}/filters_after_click_${ctx.viewport}.txt`, await scope.innerText()); }
    const ok = listed.length === tableNames.length && hasClickable > 0 && boxesAfter > boxesBefore && grid > 0;
    return { tablesListed: listed, tablesExpected: tableNames, clickableTable: hasClickable, checkboxesBefore: boxesBefore, checkboxesAfter: boxesAfter, columnGridElements: grid, clicks, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'product: the Filters step shows no table list + click-a-table column grid with tick boxes (see filters_text and shot)' };
  });
  await row(ctx, 'REQ-131', 'Load groups uses the App service principal (no per-user read calls) and any grant need shows in a dialog', async () => {
    const calls = []; const onReq = (r) => { const u = new URL(r.url()); if (new URL(APP).host === u.host && /\/api\//.test(u.pathname)) calls.push(`${r.method()} ${u.pathname}`); };
    page.on('request', onReq);
    await page.getByLabel('Search column names', { exact: true }).fill('region'); await settle(page, 4000);
    const loadBtn = page.getByRole('button', { name: /^Load groups on region/ }).first();
    if (!(await loadBtn.count())) throw new Error('no Load groups button on the region column');
    const from = calls.length; await loadBtn.click(); await settle(page, 8000);
    page.off('request', onReq);
    const loadCalls = calls.slice(from);
    const groups = await page.getByRole('list', { name: 'Groups of region' }).locator('input[type=checkbox]').count();
    const perUser = loadCalls.filter((c) => /user|principal|identity|obo/i.test(c));
    const dialogs = await page.locator('[role=dialog]').allInnerTexts();
    const refusal = /permission|grant|cannot read|not allowed/i.test(await page.locator('[data-wiz-step=filters]').innerText());
    writeFileSync(`${out}/load_groups_calls_${ctx.viewport}.txt`, loadCalls.join('\n') + '\nDIALOGS ' + JSON.stringify(dialogs));
    const ok = groups > 0 && perUser.length === 0 && (!refusal || dialogs.length > 0);
    return { loadCalls, groupBoxes: groups, perUserCalls: perUser, dialogs: dialogs.map((d) => d.slice(0, 200)), inlineGrantTextWithoutDialog: refusal && !dialogs.length, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'product: see groupBoxes, perUserCalls, dialogs' };
  });
}

const watchValue = () => {};
const cellLoop = async (fn) => {
  for (const [viewport, theme] of CELLS) {
    const ctx = await openContext(browser, { viewport, theme });
    ctx.bodies = [];
    ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    try { await fn(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
    await ctx.context.close();
  }
};
await cellLoop(async (ctx) => { await home(ctx); await wizard(ctx, false); });
saveMeta();
await browser.close();
