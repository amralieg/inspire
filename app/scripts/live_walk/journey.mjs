// Real user journey on the App as the walk SP. Phases: --phase start (home..launch) | review --session <id> [--wait] (Review list, detail, Calculate value). Docs, Build MVP and the 6-cell matrix live in other files.
// Each row: one screenshot shots/<ROWID>_<viewport>_<theme>.png, the row's own console/page errors and 4xx/5xx (mark/since), one RAG. Nothing is filtered out.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const phase = a.phase || 'start';
const session = a.session || '';
const res = results(out, { walk: `journey-${phase}${a.matrix ? '-matrix' : ''}`, phase, session });
const browser = await launch();
// --tables catalog.schema.t1,catalog.schema.t2,...  (required for the start phase; the tables the wizard ticks)
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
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
  const next = async () => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000); // domains grouping can take minutes
    await b.click(); await settle(page, 2500);
  };
  await row(ctx, 'W01_start', 'Start New Discovery wizard: Start step', async () => {
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    await visible(page.locator('[data-wiz-step=start]'));
  });
  await row(ctx, 'W02_path', 'Wizard: Path step (Discover use cases from data)', async () => {
    await next(); await page.locator('[data-wiz-path=discover]').click(); await visible(page.locator('[data-wiz-step=path]'));
  });
  await row(ctx, 'W03_data', 'Wizard: Data step, Let me choose, pick 4 tables', async () => {
    await next(); await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
    for (const t of TABLES) await page.getByRole('checkbox', { name: new RegExp(`(^|[ .])${t.split('.').pop()}$`) }).first().check();
    await settle(page, 3000);
    if (!(await text(page)).includes('3')) throw new Error('selection bar missing');
  });
  await row(ctx, 'W04_classify', 'Wizard: Classify step', async () => { await next(); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000); });
  await row(ctx, 'W05_links', 'Wizard: Links step', async () => { await next(); await visible(page.locator('[data-wiz-step=links]')); });
  await row(ctx, 'W06_filters', 'Wizard: Filters step', async () => {
    await next(); await visible(page.locator('[data-wiz-step=filters]'));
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
    if (a.filters) { const t = await text(page); const ok = /Row filters/.test(t) && /Use-case label/.test(t) && (!a.label || t.includes(String(a.label))) && /is not/.test(t); meta.reviewShowsFilters = ok; if (!ok) return { runsInPlan: n, rag: 'FAIL', error: 'Review does not show the row filter and use-case label' }; }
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
    if (a.ttfuc) { // REQ-590: seconds from pressing Start until the first use case card shows on the Monitoring board
      const t0 = Date.now(); const cards = () => page.locator('[data-use-case-row]').count();
      let first = null; const snaps = [];
      for (let k = 0; k < 400 && first === null; k++) { // up to ~20 min, 3 s steps
        const n = await cards().catch(() => 0); const t = await text(page);
        if (n > 0) first = (Date.now() - t0) / 1000;
        if (k % 20 === 0) snaps.push(`${Math.round((Date.now() - t0) / 1000)}s cards=${n} :: ${t.replace(/\n+/g, ' / ').slice(0, 300)}`);
        if (first === null) await page.waitForTimeout(3000);
      }
      writeFileSync(`${out}/ttfuc_snaps.txt`, snaps.join('\n')); writeFileSync(`${out}/ttfuc_board.txt`, await text(page));
      meta.ttfucSeconds = first;
      return { ttfucSeconds: first, rag: first === null ? 'FAIL' : 'PASS' };
    }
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

if (phase === 'start') {
  await cellLoop(async (ctx) => {
    await home(ctx);
    await wizard(ctx, !a.matrix && !a['no-launch']); // --no-launch: stop at Review, Cancel, no Discover run
    if (!a.matrix && meta.session) {
      // watch the Monitor a few minutes: dump what it shows so the wait loop of the review phase is grounded
      const { page } = ctx;
      await row(ctx, 'M01_monitor', 'Monitor of the launched run', async () => {
        await page.waitForTimeout(120000);
        writeFileSync(`${out}/monitor_text.txt`, await text(page));
        writeFileSync(`${out}/monitor_controls.txt`, (await page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80)}`))).join('\n'));
      });
    }
  });
}

if (phase === 'walkr') {
  // C72-DISCOVER-ZEROUC, REQ-189, REQ-102, REQ-017 on one finished session, at both viewports. The MVP build starts at desktop only.
  for (const [viewport, theme] of [['desktop', 'light'], ['laptop', 'light']]) {
    const ctx = await openContext(browser, { viewport, theme });
    ctx.bodies = [];
    ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
    const { page } = ctx;
    await row(ctx, 'C72-DISCOVER-ZEROUC', 'Monitor of the finished run shows its use cases, not "No use cases produced"', async () => {
      await page.goto(`${APP}/#/monitor/${session}${a.run ? '/' + a.run : ''}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
      const t = await text(page); writeFileSync(`${out}/monitor_${viewport}.txt`, t);
      if (/No use cases produced/i.test(t)) throw new Error('Monitor shows "No use cases produced"');
      return { found: (/(\d+)\s+use cases?/i.exec(t) || [])[0] || null };
    });
    await row(ctx, 'REQ-189', 'Run all path: wizard launched the run (earlier walk), Review lists the use cases of the finished run', async () => {
      await openReview(ctx); const t = (await ucTitles(page)).filter((x) => x !== 'all'); meta.ucTitles = t;
      if (!t.length) throw new Error('Review lists no use case');
      return { count: t.length };
    });
    const uc = meta.ucTitles[0];
    await row(ctx, 'REQ-102', 'Calculate value dialog reaches the Measure step; its options are read, nothing saved', async () => {
      const tried = [];
      for (const cand of meta.ucTitles.slice(0, 5)) {
        await openReview(ctx);
        await rowOf(page, cand).getByRole('button', { name: /Calculate value|Edit value/ }).first().click(); await visible(dlg(page));
        const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
        if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
        let seen = ''; const steps = [];
        for (let k = 0; k < 14; k++) {
          await page.waitForFunction(() => { const d = document.querySelector('[role=dialog]'); return d && !/Reading your data to plan the value/.test(d.innerText); }, null, { timeout: 120000 }).catch(() => {});
          const t = await dlg(page).innerText(); steps.push(t.replace(/\n+/g, ' / ').slice(0, 1200) + ' ## BUTTONS ' + (await dlg(page).getByRole('button').evaluateAll((l) => l.map((b) => (b.disabled ? '[dis]' : '') + b.innerText.trim()))).join(' | '));
          if (/measur/i.test(t) && /(equation|fixed cost|vibe|cost of losing)/i.test(t)) { seen = t; break; }
          const n = dlg(page).getByRole('button', { name: /^Next/ });
          if (!(await n.count()) || await n.first().isDisabled().catch(() => true)) break;
          await n.first().click({ timeout: 5000 }); await page.waitForTimeout(2500);
        }
        writeFileSync(`${out}/measure_steps_${viewport}_${tried.length}.txt`, steps.join('\n---\n'));
        if (seen) { writeFileSync(`${out}/measure_${viewport}.txt`, seen); return { useCase: cand, tried, measureText: seen.replace(/\n+/g, ' / ').slice(0, 500) }; }
        tried.push(cand + ': ' + (steps.at(-1) || '').replace(/ ## BUTTONS.*/, '').slice(-200));
        await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(1000);
      }
      throw new Error('Measure step not reached on 5 use cases: ' + tried.join(' || ').slice(0, 280));
    });
    await page.keyboard.press('Escape').catch(() => {});
    if (viewport === 'desktop') {
      await row(ctx, 'REQ-017', 'Build MVP started from Review (dialog steps recorded)', async () => {
        await openReview(ctx);
        const r = rowOf(page, uc);
        await r.getByRole('button', { name: /Build MVP/ }).first().click(); await visible(dlg(page));
        const log = [];
        await page.waitForFunction(() => { const d = document.querySelector('[role=dialog]'); return d && !/Loading the (steps|use case)/.test(d.innerText); }, null, { timeout: 90000 }).catch(() => {});
        log.push('BUTTONS ' + (await dlg(page).getByRole('button').evaluateAll((l) => l.map((b) => (b.disabled ? '[dis]' : '') + b.innerText.trim()))).join(' | '));
        for (let k = 0; k < 12; k++) {
          const t = (await dlg(page).innerText()).replace(/\n+/g, ' / ').slice(-700); log.push(t + ' ## BUTTONS ' + (await dlg(page).getByRole('button').evaluateAll((l) => l.map((b) => (b.disabled ? '[dis]' : '') + b.innerText.trim()))).join(' | '));
          if (/Step 4 of 4/.test(t) || /Step 4 of 4/.test(await dlg(page).innerText())) {
            let label = '';
            for (let w = 0; w < 60; w++) { const bs = await dlg(page).getByRole('button').evaluateAll((l) => l.map((b) => ({ d: b.disabled, t: b.innerText.trim() }))); const last = bs.filter((b) => b.t && !/^(Back|Change|Details|Calculate value)/.test(b.t) && !/Calculate value/.test(b.t)).at(-1); label = last ? (last.d ? '[dis]' : '') + last.t : ''; if (last && !last.d && !/Checking/.test(last.t)) break; await page.waitForTimeout(3000); }
            log.push('FINAL BUTTON ' + label);
            const fb = dlg(page).getByRole('button', { name: label.replace('[dis]', ''), exact: true }).last();
            if (!label.startsWith('[dis]') && !/Checking/.test(label)) { await fb.click(); await page.waitForTimeout(8000); log.push('CLICKED ' + label); }
            break;
          }
          const go = dlg(page).getByRole('button', { name: /^(Start build|Build|Start|Build MVP|Create|Generate)/ }).first();
          if (await go.count() && !(await go.isDisabled().catch(() => true))) { await go.click(); await page.waitForTimeout(6000); log.push('CLICKED ' + (await go.innerText().catch(() => 'go'))); break; }
          const n = dlg(page).getByRole('button', { name: /^Next/ });
          if (!(await n.count())) break;
          for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
          await n.first().click(); await page.waitForTimeout(2500);
        }
        writeFileSync(`${out}/mvp_dialog.txt`, log.join('\n---\n') + '\nPAGE: ' + (await text(page)).replace(/\n+/g, ' / ').slice(0, 1500));
        return { steps: log.length };
      });
    }
    await ctx.context.close();
  }
}
saveMeta();
console.log(`JOURNEY_SESSION=${meta.session}`);
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
