// b237 Find walk (copy of journey.mjs, one --cell per job, always launches). Real user journey on the App as the walk SP. Phases: --phase start (home..launch) | review --session <id> [--wait] (Review list, detail, Calculate value). Docs, Build MVP and the 6-cell matrix live in other files.
// Each row: one screenshot shots/<ROWID>_<viewport>_<theme>.png, the row's own console/page errors and 4xx/5xx (mark/since), one RAG. Nothing is filtered out.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { walkerGrants, DEFAULT_FIND_CATALOG } from './find_preflight.mjs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const phase = a.phase || 'start';
const session = a.session || '';
const res = results(out, { walk: `journey-${phase}${a.matrix ? '-matrix' : ''}`, phase, session });
const browser = await launch();
const TABLES = ['sales_transactions', 'sales_franchises', 'sales_customers'].map((t) => `inspire_kinds_rc7.c47_walk.${t}`);
const CELLS = a.cell ? [String(a.cell).split(':')] : [['desktop', 'light']]; // b237: --cell wide:dark = one cell per job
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
  if (r.error) writeFileSync(`${out}/fail_${id}_${viewport}_${theme}.txt`, `${r.error}\n${(await text(page).catch(() => '')).replace(/\n+/g, ' / ').slice(0, 1500)}\n` + (await page.evaluate(() => [...(document.querySelector('[role=dialog]') || document).querySelectorAll('button, a, [role=tab], input, select, textarea')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.type || ''}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 90)}`).slice(0, 150)).catch(() => []).then((l) => l.join('\n'))));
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
  await row(ctx, 'J01_home', 'Home page', async () => {
    await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
    await visible(ctx.page.getByRole('button', { name: 'Get Started' }));
  });
  await row(ctx, 'J02_getstarted', 'Get Started opens the Start page', async () => {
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
    await page.getByLabel('Business Name', { exact: true }).fill('C47 bakery walk');
    await visible(page.locator('[data-wiz-step=start]'));
  });
  await row(ctx, 'W02_path', 'Wizard: Path step (Discover use cases from data)', async () => {
    await next(); await page.locator('[data-wiz-path=discover]').click(); await visible(page.locator('[data-wiz-step=path]'));
  });
  if (a.kind === 'find') {
    // b241: the Find path over the whole Unity Catalog (what b226 walked), then include one Excluded catalog's schema
    await row(ctx, 'W03_data', 'Wizard: Data step, Find (the whole Unity Catalog)', async () => {
      await next(); await page.locator('[data-wiz-kind=find]').click(); await settle(page, 3000);
      const whole = page.getByText('The whole Unity Catalog', { exact: false }).first(); if (await whole.count()) await whole.click().catch(() => {});
      await settle(page, 3000);
    });
    await row(ctx, 'W04_classify', 'Wizard: Classify step (Find): include a schema, Next must enable', async () => {
      await next();
      const cat = FIND_CAT; const c = { cat }; const t0 = Date.now(); const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
      await page.getByText('Classify: what should', { exact: false }).first().waitFor({ state: 'visible', timeout: 180000 });
      const tree = page.locator('[data-wiz-step=tree]'); await tree.waitFor({ state: 'visible', timeout: 60000 });
      for (;;) {
        const busy = await tree.getByText('Classifying your catalogs').count(), rest = await tree.locator('[data-tree-resting]').count(), tot = await tree.locator('[data-tree-totals]').count(), err = await tree.getByRole('alert').count();
        if (err) { c.error = flat(await tree.getByRole('alert').first().innerText()); break; }
        if (!busy && !rest && tot) break;
        if (Date.now() - t0 > 900000) { c.timeout = true; break; }
        await page.waitForTimeout(5000);
      }
      c.classifySeconds = Math.round((Date.now() - t0) / 1000); c.totals = flat(await tree.locator('[data-tree-totals]').first().innerText().catch(() => ''));
      c.treeText = (await tree.innerText().catch(() => '')).slice(0, 3000);
      meta.find = c; saveMeta();
      const outL = page.locator('[data-tree-list=out]');
      let ce = outL.locator(`[data-tree-expand="${cat}"]`); if (!(await ce.count())) { ce = outL.locator('li[data-level=catalog] [data-tree-expand]').first(); c.cat = (await ce.getAttribute('data-tree-expand').catch(() => '')) || ''; c.fallback = true; }
      if ((await ce.getAttribute('aria-expanded')) !== 'true') await ce.click(); await page.waitForTimeout(1500);
      const schemas = outL.locator(`li[data-level=schema][data-tree-item^="${c.cat}."]`); c.schemas = await schemas.count();
      for (let i = 0; i < c.schemas && !c.schema; i++) {
        const se = schemas.nth(i).locator('[data-tree-expand]'); if (!(await se.count())) continue;
        const fq = await se.getAttribute('data-tree-expand'); if ((await se.getAttribute('aria-expanded')) !== 'true') await se.click(); await page.waitForTimeout(1500);
        const tabs = outL.locator(`li[data-level=table][data-tree-item^="${fq}."] input[type=checkbox]`); const n = await tabs.count();
        if (n >= 2) { c.schema = fq; for (let j = 0; j < 2; j++) await tabs.nth(j).check(); } else await se.click();
      }
      if (!c.schema) for (const nm of ['claims', 'policy', 'coverage']) {
        const cb = outL.getByRole('checkbox', { name: `Select ${c.cat}.${nm}`, exact: true });
        if (await cb.count()) { await cb.check(); c.schema = `${c.cat}.${nm}`; c.wholeSchema = true; break; }
      }
      if (!c.schema) throw new Error('nothing to include under ' + c.cat + ' ' + c.totals);
      await outL.getByRole('button', { name: 'Include selected' }).click(); await settle(page, 2500);
      c.totalsAfter = flat(await tree.locator('[data-tree-totals]').first().innerText().catch(() => ''));
      c.gate = await page.getByText('Switch at least two tables in to go on').count();
      c.nextDisabled = await page.getByRole('button', { name: 'Next', exact: true }).isDisabled();
      meta.find = c; saveMeta();
      if (c.nextDisabled) throw new Error('Next disabled after Include: ' + JSON.stringify({ totals: c.totals, totalsAfter: c.totalsAfter, gate: c.gate }));
    });
  } else {
  await row(ctx, 'W03_data', 'Wizard: Data step, Let me choose, pick the 3 scratch tables', async () => {
    await next(); await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: /Expand .*c47_walk$/ }).click(); await settle(page, 3000);
    for (const t of TABLES) await page.getByRole('checkbox', { name: t, exact: true }).check();
    await settle(page, 3000);
    if (!(await text(page)).includes('3')) throw new Error('selection bar missing');
  });
  await row(ctx, 'W04_classify', 'Wizard: Classify step', async () => { await next(); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000); });
  }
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

// ---------- review phase ----------
const dlg = (page) => page.locator('[role=dialog]');
const ucTitles = async (page) => (await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, ''))));
// the use case for value: the first row that still offers Calculate value (the run values some rows itself), else the first row
async function openReview(ctx) {
  await ctx.page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
  await visible(ctx.page.getByRole('checkbox', { name: /^Select / }), 60000);
}
async function pickUc(ctx) {
  const t = (await ucTitles(ctx.page)).filter((x) => x !== 'all');
  meta.ucTitles = t;
  const calc = ctx.page.getByRole('button', { name: /^Calculate value/ });
  meta.rowsOfferingCalculate = await calc.count();
  if (!meta.rowsOfferingCalculate) return t[0];
  const label = await calc.first().evaluate((b) => { let e = b; while (e && !e.querySelector('input[type=checkbox][aria-label^="Select "]')) e = e.parentElement; return e ? e.querySelector('input[type=checkbox][aria-label^="Select "]').getAttribute('aria-label').replace(/^Select /, '') : ''; });
  return label || t[0];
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
  });
  await page.keyboard.press('Escape').catch(() => {});
  await row(ctx, 'R03_value', writes ? 'Value: Calculate value on the use case, accept and save' : 'Value: dialog first page (read only)', async () => {
    await openReview(ctx);
    const r = rowOf(page, uc);
    const calc = r.getByRole('button', { name: meta.rowsOfferingCalculate ? /^Calculate value/ : /Edit value/ }).first();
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
}

if (phase === 'review') {
  if (!session) throw new Error('--session required');
  const ctx0 = await openContext(browser, { viewport: 'desktop', theme: 'light' });
  ctx0.bodies = []; ctx0.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx0.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  ctx0.page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && /use.?case|results|session/i.test(u.pathname) && (r.headers()['content-type'] || '').includes('json')) { const b = await r.text(); (meta.api ||= []).push(u.pathname); writeFileSync(`${out}/api_${u.pathname.replace(/\W+/g, '_').slice(0, 60)}.json`, b.slice(0, 400000)); } } catch (e) { /* body gone */ } });
  {
    if (a.wait) {
      // wait for the Discover run: poll the Monitor until the job line leaves Running/Queued/Pending
      const { page } = ctx0;
      await page.goto(`${APP}/#/monitor/${session}${a.run ? '/' + a.run : ''}`, { waitUntil: 'domcontentloaded' });
      const t0 = Date.now(); let last = '';
      while (Date.now() - t0 < 95 * 60000) {
        await page.waitForTimeout(60000);
        const t = await text(page);
        const jl = (/Databricks job: ([^\n]+)/.exec(t) || [])[1] || '?';
        if (jl !== last || (Date.now() - t0) % 600000 < 60000) note(`monitor ${Math.round((Date.now() - t0) / 60000)} min: job=${jl}`);
        last = jl;
        if (jl !== '?' && !/Running|Queued|Pending|Waiting|Starting/i.test(jl)) { meta.discoverEnd = jl; break; }
      }
      await row(ctx0, 'M02_monitor_done', `Monitor after the Discover run (job: ${meta.discoverEnd || 'still running'})`, async () => ({ rag: meta.discoverEnd && /Succe|Terminated/i.test(meta.discoverEnd) ? 'PASS' : 'FAIL', discoverEnd: meta.discoverEnd }));
    }
    await openReview(ctx0);
    const uc = await pickUc(ctx0);
    meta.uc = uc; note(`picked use case: ${uc}`);
    await reviewScreens(ctx0, uc, !a['read-only']); // --read-only: value dialog opened, never Recalculate/Accept
    saveMeta();
  }
}

const FIND_CAT = a.catalog || DEFAULT_FIND_CATALOG;
let fixtureError = '';
if (phase === 'start' && a.kind === 'find' && !a['skip-preflight']) { // b256: the walker must be able to read the catalog, else FIXTURE-ERROR (not a product FAIL)
  const g = await walkerGrants(process.env.WALK_HOST || '', process.env.WALK_TOKEN || '', FIND_CAT).catch((e) => ({ error: String(e.message) }));
  meta.preflight = g; note(`preflight ${FIND_CAT}: ${JSON.stringify(g)}`);
  if (g.error) fixtureError = `preflight could not read the walker's grants on ${FIND_CAT}: ${g.error}`;
  else if (!g.ok) fixtureError = `FIXTURE-ERROR: walker ${g.principal} lacks ${g.missing.join(' or ')} on catalog ${FIND_CAT} (has: ${g.have.join(', ') || 'nothing'})`;
}
if (fixtureError) { meta.verdict = 'FIXTURE-ERROR'; meta.fixtureError = fixtureError; res.rows.push({ id: 'W00_preflight', title: 'Preflight: walker can read the catalog', rag: 'FIXTURE-ERROR', detail: fixtureError }); note(fixtureError); }
else if (phase === 'start') {
  await cellLoop(async (ctx) => {
    await home(ctx);
    await wizard(ctx, true); // --no-launch: stop at Review, Cancel, no Discover run
    if (meta.session) {
      // watch the Monitor a few minutes: dump what it shows so the wait loop of the review phase is grounded
      const { page } = ctx;
      await row(ctx, 'M01_monitor', 'Monitor of the launched run', async () => {
        await page.waitForTimeout(15000);
        writeFileSync(`${out}/monitor_text.txt`, await text(page));
        writeFileSync(`${out}/monitor_controls.txt`, (await page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80)}`))).join('\n'));
      });
    }
  });
}
saveMeta();
console.log(`JOURNEY_SESSION=${meta.session}`);
await browser.close();
process.exit(fixtureError ? 3 : res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
