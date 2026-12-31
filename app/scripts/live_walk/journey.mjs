// Real user journey on the App as the walk SP. Phases: --phase start (home..launch) | review --session <id> [--wait] (Review list, detail, Calculate value). Docs, Build MVP and the 6-cell matrix live in other files.
// Each row: one screenshot shots/<ROWID>_<viewport>_<theme>.png, the row's own console/page errors and 4xx/5xx (mark/since), one RAG. Nothing is filtered out.
import * as fs from 'node:fs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { discoverEndedWell, signedOut, startBlockedReason } from './mvpChecks.mjs';
import { tablesProblem, appCannotReadProblem, scopedGridText, gridRows, pickTablesTitle } from './tablesGuard.mjs';
import { includeExcluded } from './nextGate.mjs';
import { dataFiltersProblem } from './dataFiltersCheck.mjs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';
import { expandSchema } from './expandSchema.mjs';
import { appInfoVerdict, appUrlFromBuild, barVerdict, buildAppUrlOf, startedRunsOf, toRow, VALUE_READY_SEL, VALUE_LOADING_SEL } from './wcovVerdicts.mjs';
import { UC_SELECT, pickReviewRow, expandSchemaName, expansions, tickTables, failDump, waitNextEnabled, discoverEnd, secondsToFirstCard } from './walkpick.mjs';

const a = args();
const out = a.out;
const phase = a.phase || 'start';
const session = a.session || '';
const res = results(out, { walk: `journey-${phase}${a.matrix ? '-matrix' : ''}`, phase, session });
const browser = await launch();
// --tables catalog.schema.t1,catalog.schema.t2,...  (required for the start phase; the tables the wizard ticks)
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const PATH = a.path === 'match' ? 'match' : 'discover';
const MATCH_USE_CASES = String(a.usecases || 'Order revenue by customer: total order value per customer over time\nOrder item mix: which products appear together in orders').replace(/\\n/g, '\n');
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const CELLS = a.matrix ? Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])).filter(([v, t]) => !(v === 'desktop' && t === 'light')) : [[a.vp || 'desktop', 'light']];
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
    if (await page.locator(`[data-wiz-path=${PATH}]`).count()) await page.locator(`[data-wiz-path=${PATH}]`).click(); // older build: path buttons live on the Start step
  });
  await row(ctx, 'W02_path', `Wizard: Path step (${PATH === 'match' ? 'Match use cases to existing data' : 'Discover use cases from data'})`, async () => {
    await next('W01_start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator(`[data-wiz-path=${PATH}]`).click(); await next('W02_path'); } // newer build: Path is its own step
    if (PATH === 'match') { await visible(page.locator('[data-wiz-step=usecases]')); await page.getByLabel('Your use cases', { exact: true }).fill(MATCH_USE_CASES); await settle(page, 1000); await next('W02_path'); }
    await visible(page.locator('[data-wiz-step=data]'));
  });
  await row(ctx, 'W03_data', pickTablesTitle(TABLES), async () => {
    if (phase === 'start' && tablesProblem(TABLES)) throw new Error(tablesProblem(TABLES));
    if (PATH !== 'match') { await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000); } // Match has only the pick grid
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {}); // walkT2: catalog tree loads slowly on a slow workspace (24 s+ and still loading at the 20 s click timeout)
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await expandSchema(page, CAT, SCH); await settle(page, 3000);
    for (const sc of expansions(TABLES).schemas.filter((x) => x !== `${CAT}.${SCH}`)) { // REQ-669: every other schema among --tables is collapsed too
      const [c2, s2] = sc.split('.');
      if (c2 !== CAT) { await page.getByRole('button', { name: `Expand ${c2}`, exact: true }).click(); await settle(page, 3000); }
      await page.getByRole('button', { name: expandSchemaName(s2) }).first().click(); await settle(page, 3000);
    }
    // walk800b/opus800: the sticky selection banner can cover a row, so Playwright's check() times out on actionability; fall back to a DOM click and verify the tick
    { const text = async (pg) => scopedGridText(await gridRows(pg), CAT, SCH, TABLES); const unreadable = appCannotReadProblem(CAT, SCH, await text(page)); if (unreadable) throw new Error(unreadable); } // C93-INSTALL-NOREADGRANT: text here is only the walk's own CAT.SCH and TABLES rows, so another amber catalog cannot fail W03
    await tickTables(page, TABLES, a.unreadable); // --unreadable names tables the identity cannot read: listed, never ticked (C87-W03-PICK)
    meta.aud04DataNote = await page.locator('[data-data-access-note]').count(); // REQ-AUD-04: the load-time access note on the Data step (0 when every ticked table is readable)
    await settle(page, 3000);
    if (!(await text(page)).includes('3')) throw new Error('selection bar missing');
  });
  await row(ctx, 'W04_classify', 'Wizard: Classify step', async () => {
    // REQ-603 (--check603): /api/relationships must fire on its own once Classify finishes, with no click on Next.
    const rel = []; if (a.check603) page.on('request', (r) => { if (new URL(r.url()).pathname === '/api/relationships') rel.push(Date.now()); });
    await next('W03_data'); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000);
    if (a.check603) {
      const t0 = Date.now(); while (!rel.length && Date.now() - t0 < 180000) await page.waitForTimeout(1000);
      meta.req603 = { relationshipsCalls: rel.length, onClassifyStep: await page.locator('[data-wiz-step=tree]').count() > 0, waitedMs: Date.now() - t0 };
      note(`REQ-603: ${JSON.stringify(meta.req603)}`);
      if (!rel.length || !meta.req603.onClassifyStep) throw new Error(`REQ-603: /api/relationships not requested while on Classify (${JSON.stringify(meta.req603)})`);
    }
    const moved = await includeExcluded(page, TABLES); // the classifier may call a walk table technical: include it as a user would
    if (moved.length) { note(`W04_classify: included ${moved.length} excluded ${moved.length === 1 ? 'table' : 'tables'}: ${moved.join(', ')}`); await settle(page, 1500); }
  });
  await row(ctx, 'REQ-603_classify_links', 'REQ-603: Classify has Select all / Deselect all and the Links read started by itself (no click) before Next', async () => {
    await visible(page.locator('[data-wiz-step=tree]'));
    await page.getByRole('button', { name: 'Select all', exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('button', { name: 'Deselect all', exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
    const t0 = Date.now(); while (!ctx.relAsked && Date.now() - t0 < 90000) await page.waitForTimeout(1000);
    if (!ctx.relAsked) throw new Error('REQ-603: /api/relationships was not asked after Classify finished, before Next');
    return { detail: `relationships asked ${ctx.relAsked}x before Next` };
  });
  await row(ctx, 'W05_links', 'Wizard: Links step', async () => { await next('W04_classify'); await visible(page.locator('[data-wiz-step=links]'));
    if (!a['stop-after']) return;
    // REQ-639: the Links step is never blank: it shows a summary line, "Found N links in M tables" or "No links found in M tables"
    const sum = page.locator('[data-wiz-links-summary]'); await sum.waitFor({ state: 'visible', timeout: 180000 });
    const t = (await sum.innerText()).trim(); meta.linksSummary = t;
    return { linksSummary: t, rag: /^(Found \d+ links? in \d+ tables|No links found in \d+ tables)/.test(t) ? 'PASS' : 'FAIL' };
  });
  if (a['stop-after'] === 'links') { await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); return; }
  await row(ctx, 'W06_filters', 'Wizard: Filters step', async () => {
    await next('W05_links'); await visible(page.locator('[data-wiz-step=filters]'));
    if (a.groups) return await rowGroupsCheck(page, String(a.groups)); // --groups COLUMN: REQ-125 Row Groups (Load groups, tick boxes, chip) on a categorical column
    if (!a.filters) return; // --filters COLUMN=VALUE [--label TEXT]: REQ-130 adds a row filter ("is not") and a use-case label
    const [col, val] = String(a.filters).split('=');
    for (const n of [/^Focus on part of your data/, /^Name the use cases for/]) { const b = page.getByRole('button', { name: n }).first(); if (await b.getAttribute('aria-expanded') === 'false') await b.click(); await page.waitForTimeout(800); }
    await page.getByRole('radio', { name: /^Set filters by hand/ }).click(); await page.waitForTimeout(800);
    await page.getByLabel('Search column names', { exact: true }).fill(col); await settle(page, 4000);
    await page.getByRole('button', { name: new RegExp(`^Row filter on ${col}`) }).first().click();
    await page.getByLabel(new RegExp(`^Operator for `)).first().selectOption({ label: 'is not' });
    await page.getByLabel(new RegExp(`^Value for `)).first().fill(val);
    await page.getByRole('button', { name: 'Add value', exact: true }).click();
    await page.getByRole('button', { name: 'Add filter', exact: true }).click(); await settle(page, 1500);
    await page.waitForFunction(() => /Your filters \(\d+\)/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {}); // b263: the list renders after the row count, not at once
    const chips = Number(((await text(page)).match(/Your filters \((\d+)\)/) || [])[1] || 0); // b263: read the dialog text; the chip attribute is not on the installed build
    if (a.label) await page.locator('[data-use-case-label-text]').fill(String(a.label));
    const lab = a.label ? await page.locator('[data-use-case-label-text]').inputValue() : '';
    writeFileSync(`${out}/filters_step_text.txt`, await text(page)); // b246: evidence of what the Filters step shows after Add filter
    meta.filterChips = chips; meta.label = lab;
    return { filterChips: chips, label: lab, rag: chips >= 1 && (!a.label || lab === String(a.label)) ? 'PASS' : 'FAIL' };
  });
  await row(ctx, 'W07_domains', 'Wizard: Domains step (waits for grouping)', async () => {
    // REQ-640: watch the real grouping: tiles before the last chunk, the bar moving n of N, the 'X found, merged to Y' line, ready only at the end
    await page.evaluate(() => {
      window.__r640 = { bar: [], max: 0, tilesAtBar: [], dedupe: '', readyEarly: false };
      new MutationObserver(() => {
        const w = window.__r640, bar = document.querySelector('[data-wiz-step=domains] [role="progressbar"]');
        if (bar) { const n = Number(bar.getAttribute('aria-valuenow')); w.max = Number(bar.getAttribute('aria-valuemax')) || w.max; if (n !== w.bar[w.bar.length - 1]) { w.bar.push(n); w.tilesAtBar.push(document.querySelectorAll('[data-wiz-step=domains] [data-domain]').length); } }
        const line = document.querySelector('[data-domains-dedupe]'); if (line && !w.dedupe) w.dedupe = line.textContent.trim();
        if (bar && document.querySelector('output[aria-label="Step ready"]')?.textContent === 'yes') w.readyEarly = true;
      }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    });
    await next('W06_filters'); await visible(page.locator('[data-wiz-step=domains]'));
    const b = page.getByRole('button', { name: 'Next', exact: true });
    await waitNextEnabled(page, b, 'domains grouping');
    const w640 = await page.evaluate(() => window.__r640); const steps640 = w640.bar.filter((n) => n > 0);
    meta.req640 = { ...w640, progressShown: w640.max > 1 && steps640.length > 0, tilesBeforeEnd: w640.tilesAtBar.some((t, i) => t > 0 && w640.bar[i] < w640.max) };
    if (a['stop-after'] !== 'domains') return { req640: meta.req640 };
    // REQ-647: tiles 5 per row, Remove/Merge/Split icon buttons per tile, a + Add domain tile, Remove all, no "Domain actions" button
    const g = await page.evaluate(() => {
      const t = [...document.querySelectorAll('[data-wiz-step=domains] [data-domain]')];
      const tops = t.map((e) => Math.round(e.getBoundingClientRect().top));
      const perRow = tops.filter((x) => x === tops[0]).length;
      const names = (e) => [...e.querySelectorAll('button')].map((x) => x.getAttribute('aria-label') || x.innerText.trim());
      return { tiles: t.length, perRow, tileButtons: t.map((e) => names(e).filter((n) => /^(Remove|Merge|Split) /.test(n)).map((n) => n.split(' ')[0]).sort().join('+')), add: document.querySelectorAll('[data-wiz-step=domains] [data-domain-add] button[aria-label="Add domain"]').length, domainActions: [...document.querySelectorAll('button')].filter((x) => /Domain actions/.test(x.getAttribute('aria-label') || x.innerText)).length };
    });
    const removeAll = await page.getByRole('button', { name: 'Remove all', exact: true }).count();
    meta.domainsStep = { ...g, removeAll };
    const ok = g.tiles >= 1 && g.perRow <= 5 && (g.tiles < 5 || g.perRow === 5) && g.tileButtons.every((x) => x === 'Merge+Remove+Split') && g.add === 1 && removeAll === 1 && g.domainActions === 0;
    return { domainsStep: meta.domainsStep, req640: meta.req640, rag: ok ? 'PASS' : 'FAIL' };
  }, { settle: 3000 });
  if (a['stop-after'] === 'domains') { await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); return; }
  await row(ctx, 'W08_review', 'Wizard: Review and start (merge to one run)', async () => {
    await next('W07_domains'); await visible(page.locator('[data-wiz-step=review]'));
    await page.waitForTimeout(5000);
    if (a.req648) { // REQ-648: all runs ticked by default, Deselect all blocks start, Select all restores, unticked runs say "Waits"
      const boxes = page.getByRole('checkbox', { name: /^Run / }); const ticked = () => boxes.evaluateAll((l) => l.filter((x) => x.checked).length);
      const total = await boxes.count(); const c648 = { total, defaultTicked: await ticked() };
      await page.getByRole('button', { name: 'Deselect all', exact: true }).click(); await page.waitForTimeout(800);
      c648.noneTicked = await ticked(); c648.startDisabled = await page.locator('[data-wiz-start]').isDisabled(); c648.blockedText = (await text(page)).includes('Select at least one run to start.');
      await page.getByRole('button', { name: 'Select all', exact: true }).click(); await page.waitForTimeout(800); c648.afterSelectAll = await ticked();
      await page.getByRole('button', { name: 'Deselect all', exact: true }).click(); await boxes.first().check(); await page.waitForTimeout(800);
      c648.waits = await page.locator('[data-run-mode=deferred]').count(); c648.runsNow = await page.locator('[data-run-mode=now]').count();
      meta.req648 = c648; note(`REQ-648 review ${JSON.stringify(c648)}`);
      const good = total >= 1 && c648.defaultTicked === total && c648.noneTicked === 0 && c648.startDisabled && c648.blockedText && c648.afterSelectAll === total && c648.runsNow === 1 && c648.waits === total - 1;
      return { req648: c648, rag: good ? 'PASS' : 'FAIL', error: good ? undefined : `REQ-648 review checks failed: ${JSON.stringify(c648)}` };
    }
    // the plan proposes one run per domain: --plan merge merges them into one; default keeps the first run ticked and defers the others
    if (a.plan === 'merge') for (let k = 0; k < 5; k++) { const m = page.getByRole('button', { name: /^Merge into / }); if (!(await m.count())) break; await m.first().click(); await page.waitForTimeout(1500); }
    else { await page.getByRole('button', { name: 'Deselect all', exact: true }).click(); await page.getByRole('checkbox', { name: /^Run / }).first().check(); }
    meta.aud02 = { runRows: await page.locator('[data-run-row]').count(), startHere: await page.locator('[data-run-row] [data-run-recommended]').count(), estimates: /\b(min|sec|h)\b/i.test(await page.locator('[data-wiz-step=runsPlan]').innerText().catch(() => '')) }; // REQ-AUD-02: top-domain runs marked, time estimate shown
    writeFileSync(`${out}/runsplan_text.txt`, await page.locator('[data-wiz-step=runsPlan]').innerText().catch(() => ''));
    const n = await page.getByRole('checkbox', { name: /^Run / }).evaluateAll((l) => l.filter((x) => x.checked).length);
    if (a.filters) { const t = await text(page); const ok = /Row filters/.test(t) && /Use-case label/.test(t) && (!a.label || t.includes(String(a.label))) && /is not/.test(t); meta.reviewShowsFilters = ok; if (!ok) return { runsInPlan: n, rag: 'FAIL', error: 'Review does not show the row filter and use-case label' }; }
    return { runsInPlan: n, rag: n === 1 ? 'PASS' : 'AMBER' };
  }, { settle: 2000 });
  if (a.strategy) await row(ctx, 'W08b_strategy', 'Wizard: Review, More settings, Goals, Strategy (optional) built by hand (REQ-470)', async () => {
    // REQ-470: the Strategy section walked as a business user does: open, one pillar > one goal with a KPI, a key result and a sponsor; the header says Set; a Clear strategy empties it again.
    const more = page.locator('[data-wiz-advanced] summary'); if (await page.locator('[data-wiz-advanced]').getAttribute('open') === null) await more.click();
    await page.getByRole('button', { name: /^Goals/, exact: false }).first().click().catch(() => {});
    const section = page.getByTestId('launch-strategy'); await section.waitFor({ timeout: 20000 });
    const toggle = section.getByRole('button', { name: /Strategy \(optional\)/ });
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    const NAME = 'Name, in your own words'; const long = 'Customer loyalty and retention across every region and every channel we serve';
    await section.getByRole('button', { name: /Pillar/ }).first().click(); await section.getByPlaceholder(NAME).first().fill(long);
    await section.getByTitle(/Add a goal under this pillar/).click(); await section.getByPlaceholder(NAME).nth(1).fill('Win loyalty');
    await section.getByRole('button', { name: 'KPI', exact: true }).click(); await section.getByPlaceholder('KPI name, e.g. Repeat purchase rate').fill('Repeat purchase rate');
    await section.getByPlaceholder('Unit, e.g. %').fill('%'); await section.locator('select').filter({ hasText: 'Direction' }).selectOption('increase');
    await section.getByRole('button', { name: 'Key result', exact: true }).click(); await section.getByPlaceholder('e.g. Raise repeat purchase rate from 18% to 24%').fill('Raise repeat purchase rate from 18% to 24%');
    await section.getByRole('button', { name: 'Sponsor', exact: true }).click(); await section.getByPlaceholder('Role, e.g. Chief Customer Officer').fill('Chief Customer Officer');
    await settle(page, 1000);
    const head = await toggle.innerText(); const setNow = /Set/.test(head);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.getByRole('button', { name: /Clear strategy/ }).first().click().catch(() => {}); await settle(page, 800);
    const cleared = !/Set/.test(await toggle.innerText());
    return { header: head.replace(/\s+/g, ' ').slice(0, 80), setNow, cleared, sideways, rag: setNow && cleared && sideways <= 0 ? 'PASS' : 'FAIL' };
  });
  if (!launchRun) { await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); return; }
  await row(ctx, 'W09_launch', 'Wizard: Start launches the Discover run', async () => {
    await page.locator('[data-wiz-start]').click(); // label: Run all N selected
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
    if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')} :: ${(await text(page)).slice(0, 200)}`);
    meta.session = m[1]; meta.run = m[2] || null; meta.launched = new Date().toISOString();
    note(`LAUNCHED session=${meta.session} run=${meta.run}`);
    if (a.ttfuc) { // REQ-590: seconds from pressing Start until the first use case card shows on the Monitoring board (data-live-use-case, the ArrivingNow cards)
      const { first, snaps } = await secondsToFirstCard(page, text, '[data-live-use-case]');
      writeFileSync(`${out}/ttfuc_snaps.txt`, snaps.join('\n')); writeFileSync(`${out}/ttfuc_board.txt`, await text(page));
      meta.ttfucSeconds = first;
      return { ttfucSeconds: first, rag: first === null ? 'FAIL' : 'PASS' };
    }
  }, { settle: 5000 });
}

// every call to /api/inspire/value/* with method and status: W09 (GET value/answers 200 for the launcher) and REQ-608 R03 (PUT 200 on an own session) read these
const watchValue = (ctx) => { ctx.valueCalls = []; ctx.page.on('response', (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && /\/api\/inspire\/value\//.test(u.pathname)) { ctx.valueCalls.push(`${r.request().method()} ${u.pathname} ${r.status()}`); (meta.valueCalls ||= []).push(`${r.request().method()} ${u.pathname} ${r.status()}`); } } catch (e) { /* ignore */ } }); };
const cellLoop = async (fn) => {
  for (const [viewport, theme] of CELLS) {
    const ctx = await openContext(browser, { viewport, theme });
    watchValue(ctx);
    ctx.relAsked = 0; ctx.page.on('request', (r) => { if (/\/api\/relationships/.test(r.url())) ctx.relAsked += 1; }); // REQ-603: the Links read is asked on its own
    ctx.bodies = []; // response bodies of every 4xx/5xx of the App, kept as evidence (never filtered)
    ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
    try { await fn(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
    await ctx.context.close();
  }
};

// REQ-125: the Filters step has no "Open to list tables" text, a Row Groups part, and "Load groups" on a categorical column lists its values as tick boxes; ticking one adds a group chip.
async function rowGroupsCheck(page, col) {
  for (const n of [/^Focus on part of your data/, /^Name the use cases for/]) { const b = page.getByRole('button', { name: n }).first(); if (await b.count() && await b.getAttribute('aria-expanded') === 'false') await b.click(); await page.waitForTimeout(800); }
  await page.getByRole('radio', { name: /^Set filters by hand/ }).click(); await page.waitForTimeout(800);
  await page.getByLabel('Search column names', { exact: true }).fill(col); await settle(page, 4000);
  const body = async () => page.locator('body').innerText();
  const openToList = /open to list tables/i.test(await body());
  const load = page.getByRole('button', { name: new RegExp(`^Load groups on ${col}`) }).first();
  await load.waitFor({ state: 'visible', timeout: 30000 });
  await load.click();
  const boxes = page.locator(`[data-row-groups="${col}"] input[type=checkbox][data-group-value]`);
  await boxes.first().waitFor({ state: 'visible', timeout: 60000 });
  const n = await boxes.count();
  await boxes.first().check(); await page.waitForTimeout(800);
  const chips = await page.locator(`[data-scope-group="${col}"]`).count();
  writeFileSync(`${out}/row_groups_text.txt`, await body());
  meta.rowGroups = { column: col, openToList, tickBoxes: n, chips };
  return { openToList, tickBoxes: n, chips, rag: !openToList && n >= 1 && chips >= 1 ? 'PASS' : 'FAIL' };
}

// the run is finished when the Monitor job line leaves Running/Queued/Pending (same end check for Discover and Match)
async function waitFinished(ctx0) {
  // wait for the Discover run: poll the Monitor until the job line leaves Running/Queued/Pending
  const { page } = ctx0;
  await page.goto(`${APP}/#/monitor/${session}${a.run ? '/' + a.run : ''}`, { waitUntil: 'domcontentloaded' });
  const t0 = Date.now(); let last = '';
  while (Date.now() - t0 < 95 * 60000) {
    await page.waitForTimeout(60000);
    if (signedOut(page.url())) { meta.discoverEnd = 'signed out (token expired)'; break; }
    const t = await text(page);
    const jl = (/Databricks job: ([^\n]+)/.exec(t) || [])[1] || '?';
    if (jl !== last || (Date.now() - t0) % 600000 < 60000) note(`monitor ${Math.round((Date.now() - t0) / 60000)} min: job=${jl}`);
    last = jl;
    const end = discoverEnd(jl, meta.lastSession); // REQ-357: no run id in the URL means no job line, so a finished session ends the wait
    if (end) { meta.discoverEnd = end; break; }
  }
  await row(ctx0, 'M02_monitor_done', `Monitor after the Discover run (job: ${meta.discoverEnd || 'still running'})`, async () => ({ rag: discoverEndedWell(meta.discoverEnd) ? 'PASS' : 'FAIL', discoverEnd: meta.discoverEnd }));
}

// ---------- review phase ----------
const dlg = (page) => page.locator('[role=dialog]');
const ucTitles = async (page) => (await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, ''))));
// the use case for value: the first row that still offers Calculate value (the run values some rows itself), else the first row
async function openReview(ctx) {
  await ctx.page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
  await visible(ctx.page.getByRole('checkbox', { name: UC_SELECT }), 60000);
}
async function pickUc(ctx) {
  const t = (await ucTitles(ctx.page)).filter((x) => x !== 'all');
  meta.ucTitles = t;
  const { uc, offersCalculate } = await pickReviewRow(ctx.page, t);
  meta.rowsOfferingCalculate = offersCalculate ? 1 : 0;
  return uc;
}
// the smallest element holding both this row's checkbox and its buttons
const rowOf = (page, title) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${title}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
async function stepThrough(page, finalName, { tick = false } = {}) {
  for (let k = 0; k < 14; k++) {
    const fin = dlg(page).getByRole('button', { name: finalName });
    if (await fin.count()) {
      if (tick) for (const c of await dlg(page).getByRole('checkbox').all()) if (!(await c.isChecked().catch(() => true))) await c.check().catch(() => {});
      await page.waitForTimeout(1500);
      return fin.first();
    }
    const n = dlg(page).getByRole('button', { name: /^(Next|Calculate now)$/ }).filter({ hasText: /^Next/ });
    // a step renders late (readiness and preflight calls): wait for the final button or a Next button, never click a Next that is not there yet
    for (let w = 0; w < 40 && !(await fin.count()) && !(await n.count()); w++) await page.waitForTimeout(3000);
    if (await fin.count()) continue;
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    await n.first().click(); await page.waitForTimeout(2500);
  }
  throw new Error(`never reached ${finalName}`);
}
async function reviewScreens(ctx, uc, writes = true) {
  const { page } = ctx;
  await row(ctx, 'R01_list', 'Review: use case list opens', async () => { await openReview(ctx); return { count: (await ucTitles(page)).length }; });
  await row(ctx, 'R02_detail', `Review: use case detail (${uc})`, async () => {
    await page.getByText(uc, { exact: true }).first().click(); await settle(page, 3000);
    if (!a['expect-filter']) return;
    // REQ-171: read the use case page's Data Filters text (drawer line or detail section), scroll it into view so the row's screenshot shows it
    const sel = page.locator('[data-data-filters], [data-use-case-data-filters]');
    const texts = await sel.allInnerTexts(); meta.dataFilters = texts;
    const problem = dataFiltersProblem(texts, a['expect-filter']); if (problem) throw new Error(problem);
    await sel.first().scrollIntoViewIfNeeded().catch(() => {}); await settle(page, 500);
  });
  await page.keyboard.press('Escape').catch(() => {});
  await row(ctx, 'R03_value', writes ? 'Value: Calculate value on the use case, accept and save' : 'Value: dialog first page (read only)', async () => {
    await openReview(ctx);
    const r = rowOf(page, uc);
    const calc = r.getByRole('button', { name: meta.rowsOfferingCalculate ? /^\+?\s*Calculate value/ : /Edit value/ }).first();
    await calc.click(); await visible(dlg(page));
    if (!writes) return;
    // the Discover run already values every row, so the row offers Edit value; Recalculate there opens the Calculate value wizard
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { meta.valueBefore = (await dlg(page).innerText()).replace(/\n+/g, ' / ').slice(0, 300); await rc.click(); await page.waitForTimeout(3000); }
    const acc = await stepThrough(page, /^Accept and save$/, { tick: true });
    await acc.click();
    await dlg(page).getByRole('button', { name: /^Close$/ }).waitFor({ timeout: 120000 }); meta.valueSaved = true;
    await page.waitForTimeout(1500);
    await dlg(page).getByRole('button', { name: /^Close$/ }).click();
  }, { settle: 2000 });
  if (!writes) await page.keyboard.press('Escape').catch(() => {});
  await row(ctx, 'R04_preflight', 'REQ-1260: the Review preflight finishes in 3000 ms (wizard opened, nothing submitted)', async () => {
    await openReview(ctx);
    let t0 = 0, ms = NaN; const onReq = (r) => { if (/implement\/preflight/.test(r.url()) && !t0) t0 = Date.now(); }; const onRes = (r) => { if (/implement\/preflight/.test(r.url()) && t0 && Number.isNaN(ms)) ms = Date.now() - t0; };
    page.on('request', onReq); page.on('response', onRes);
    await rowOf(page, uc).getByRole('button', { name: /Build MVP/ }).first().click(); await visible(dlg(page), 30000);
    for (let w = 0; w < 60 && Number.isNaN(ms); w++) await page.waitForTimeout(500);
    page.off('request', onReq); page.off('response', onRes); await page.keyboard.press('Escape').catch(() => {});
    return toRow(barVerdict('preflight', ms));
  });
  await row(ctx, 'R05_bars', 'REQ-1389: the use case list and the value dialog render in 3000 ms', async () => {
    await page.goto('about:blank'); const t0 = Date.now();
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 }); const list = Date.now() - t0;
    const btn = page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first(); await btn.waitFor({ timeout: 30000 });
    const t1 = Date.now(); await btn.click();
    await page.waitForFunction(([ready, loading]) => !!document.querySelector(ready) && !document.querySelector(loading), [VALUE_READY_SEL, VALUE_LOADING_SEL], { timeout: 30000 }); const value = Date.now() - t1;
    await page.keyboard.press('Escape').catch(() => {});
    const l = barVerdict('list bar', list), v = barVerdict('value bar', value);
    return toRow(l.verdict === 'PASS' ? v : l);
  });
}

// --phase build --session <id> [--uc "title"]: Build MVP of one use case through the wizard defaults, then read the generated App's URL from the build result.
if (phase === 'build') {
  if (!session) throw new Error('--session required');
  const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
  let buildAppUrl = ''; const started = [];
  ctx.bodies = []; ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  ctx.page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && /implement/i.test(u.pathname) && (r.headers()['content-type'] || '').includes('json')) { const b = await r.text(); started.push(...startedRunsOf(b)); buildAppUrl ||= buildAppUrlOf(b, started); writeFileSync(`${out}/api_${u.pathname.replace(/\W+/g, '_').slice(0, 60)}_${Date.now()}.json`, b.slice(0, 200000)); } } catch (e) { /* body gone */ } });
  await row(ctx, 'B01_build_mvp', 'Build MVP: wizard defaults to the build start', async () => {
    await openReview(ctx);
    const uc = a.uc || (await ucTitles(ctx.page))[0];
    meta.uc = uc;
    await rowOf(ctx.page, uc).getByRole('button', { name: /Build MVP/ }).first().click(); await visible(dlg(ctx.page), 30000);
    const fin = await stepThrough(ctx.page, /All Good, Build it Now/, { tick: false });
    await fin.waitFor({ state: 'visible', timeout: 120000 }); for (let w = 0; w < 40 && (await fin.isDisabled().catch(() => false)); w++) await ctx.page.waitForTimeout(3000);
    { const why = startBlockedReason({ disabled: await fin.isDisabled().catch(() => false), alerts: await ctx.page.locator('[role=dialog]:visible [role=alert]').allInnerTexts().catch(() => []) }); if (why) throw new Error(`the App refused to start the build: ${why}`); }
    await fin.click({ timeout: 120000 }); await ctx.page.waitForTimeout(8000);
    meta.afterBuild = (await text(ctx.page)).replace(/\n+/g, ' / ').slice(0, 600);
  }, { settle: 3000 });
  await row(ctx, 'B02_app_info', 'REQ-1228: the generated App answers GET /api/app with 200 and JSON', async () => {
    const base = appUrlFromBuild({ app_url: buildAppUrl }, a['app-url']);
    if (!base) return { rag: 'AMBER', detail: 'the build result carries no App URL and --app-url was not passed' };
    const r = await ctx.page.request.get(`${base}/api/app`, { headers: { accept: 'application/json' } }); const body = await r.text(); const head = body.slice(0, 200);
    let isObject = false; try { const j = JSON.parse(body); isObject = !!j && typeof j === 'object' && !Array.isArray(j); } catch { isObject = false; }
    return toRow(appInfoVerdict({ status: r.status(), isObject, head }));
  });
  saveMeta();
}

// --phase build --session <id> [--uc "title"]: Build MVP of one use case through the wizard defaults, then read the generated App's URL from the build result.
if (phase === 'build') {
  if (!session) throw new Error('--session required');
  const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
  ctx.bodies = []; ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  ctx.page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && /implement/i.test(u.pathname) && (r.headers()['content-type'] || '').includes('json')) { const b = await r.text(); writeFileSync(`${out}/api_${u.pathname.replace(/\W+/g, '_').slice(0, 60)}_${Date.now()}.json`, b.slice(0, 200000)); } } catch (e) { /* body gone */ } });
  await row(ctx, 'B01_build_mvp', 'Build MVP: wizard defaults to the build start', async () => {
    await openReview(ctx);
    const uc = a.uc || (await ucTitles(ctx.page))[0];
    meta.uc = uc;
    await rowOf(ctx.page, uc).getByRole('button', { name: /Build MVP/ }).first().click(); await visible(dlg(ctx.page), 30000);
    const fin = await stepThrough(ctx.page, /All Good, Build it Now/, { tick: false });
    await fin.waitFor({ state: 'visible', timeout: 120000 }); for (let w = 0; w < 40 && (await fin.isDisabled().catch(() => false)); w++) await ctx.page.waitForTimeout(3000);
    { const why = startBlockedReason({ disabled: await fin.isDisabled().catch(() => false), alerts: await ctx.page.locator('[role=dialog]:visible [role=alert]').allInnerTexts().catch(() => []) }); if (why) throw new Error(`the App refused to start the build: ${why}`); }
    await fin.click({ timeout: 120000 }); await ctx.page.waitForTimeout(8000);
    meta.afterBuild = (await text(ctx.page)).replace(/\n+/g, ' / ').slice(0, 600);
  }, { settle: 3000 });
  saveMeta();
}

if (phase === 'review') {
  if (!session) throw new Error('--session required');
  const ctx0 = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
  watchValue(ctx0);
  ctx0.bodies = []; ctx0.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx0.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  ctx0.page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && /use.?case|results|session/i.test(u.pathname) && (r.headers()['content-type'] || '').includes('json')) { const b = await r.text(); (meta.api ||= []).push(u.pathname); if (u.pathname.endsWith('/api/inspire/session')) { try { meta.lastSession = JSON.parse(b).session || meta.lastSession; } catch (e) { /* not JSON */ } } writeFileSync(`${out}/api_${u.pathname.replace(/\W+/g, '_').slice(0, 60)}.json`, b.slice(0, 400000)); } } catch (e) { /* body gone */ } });
  {
    if (a.wait) await waitFinished(ctx0);
    await openReview(ctx0);
    const uc = await pickUc(ctx0);
    meta.uc = uc; note(`picked use case: ${uc}`);
    await reviewScreens(ctx0, uc, !a['read-only']); // --read-only: value dialog opened, never Recalculate/Accept
    saveMeta();
  }
}

if (phase === 'start') {
  await cellLoop(async (ctx) => {
    await home(ctx);
    await wizard(ctx, !a.matrix && !a['no-launch']); // --no-launch: stop at Review, Cancel, no Discover run
    if (!a.matrix && meta.session) {
      // watch the Monitor a few minutes: dump what it shows so the wait loop of the review phase is grounded
      const { page } = ctx;
      if (a.req648) await row(ctx, 'R648_runs', 'REQ-648 Runs page: Active and Deferred tabs, Next best run line', async () => {
        await page.goto(APP + '/#/runs', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
        const tabs = await page.locator('[data-runs-tab]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-runs-tab')}:${e.textContent.trim()}`));
        const nextBest = await page.locator('[data-next-best-run]').count() ? (await page.locator('[data-next-best-run]').first().innerText()).trim().slice(0, 200) : null;
        await page.locator('[data-runs-tab=deferred]').click(); await settle(page, 1500);
        const deferredRows = await page.locator('[data-run-row]').count(); await page.screenshot({ path: `${out}/shots/R648_runs_deferred_${ctx.viewport}.png` }).catch(() => {});
        await page.locator('[data-runs-tab=active]').click(); await settle(page, 1500); const activeRows = await page.locator('[data-run-row]').count();
        const r648 = { tabs, nextBest, deferredRows, activeRows, expectDeferred: (meta.req648 || {}).waits }; meta.runsPage648 = r648; note(`REQ-648 runs ${JSON.stringify(r648)}`);
        const good = tabs.length === 2 && /^active:Active/.test(tabs[0]) && /^deferred:Deferred/.test(tabs[1]) && deferredRows === r648.expectDeferred && activeRows >= 1;
        return { runsPage648: r648, rag: good ? 'PASS' : 'FAIL', error: good ? undefined : `REQ-648 runs page checks failed: ${JSON.stringify(r648)}` };
      });
      if (PATH === 'match') await waitFinished(ctx);
      await row(ctx, 'M01_monitor', 'Monitor of the launched run', async () => {
        await page.waitForTimeout(a.req648 ? 5000 : 120000);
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
