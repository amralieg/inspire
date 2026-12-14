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
  const next = async () => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000); // domains grouping can take minutes
    await b.click(); await settle(page, 2500);
  };
  await row(ctx, 'W01_start', 'Start New Discovery wizard: Start step', async () => {
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    await visible(page.locator('[data-wiz-step=start]'));
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click(); // older build: path buttons live on the Start step
  });
  await row(ctx, 'W02_path', 'Wizard: Path step (Discover use cases from data)', async () => {
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); } // newer build: Path is its own step
    await visible(page.locator('[data-wiz-step=data]'));
  });
  await row(ctx, 'W03_data', 'Wizard: Data step, Let me choose, pick 4 tables', async () => {
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {}); // walkT2: catalog tree loads slowly on my-aws (24 s+ and still loading at the 20 s click timeout)
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
    // walk800b/opus800: the sticky selection banner can cover a row, so Playwright's check() times out on actionability; fall back to a DOM click and verify the tick
    for (const t of TABLES) {
      let cb = page.getByRole('checkbox', { name: t, exact: true });
      if (!(await cb.count())) cb = page.getByRole('checkbox', { name: t.split('.').pop(), exact: true });
      if (!(await cb.count())) cb = page.getByRole('checkbox', { name: `${CAT}.${SCH}`, exact: true }); // c75: tables not listed under their own name, tick the schema
      const names = await page.getByRole('checkbox').evaluateAll((l) => l.slice(0, 60).map((x) => x.getAttribute('aria-label') || x.name || '')).catch(() => []); console.log('CHECKBOXES', JSON.stringify(names).slice(0, 1500));
      await cb.scrollIntoViewIfNeeded().catch(() => {});
      await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); await page.waitForTimeout(500); });
      if (!(await cb.isChecked())) throw new Error(`table not ticked: ${t}`);
    }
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

// every call to /api/inspire/value/* with method and status: W09 (GET value/answers 200 for the launcher) and REQ-608 R03 (PUT 200 on an own session) read these
const watchValue = (ctx) => { ctx.valueCalls = []; ctx.page.on('response', (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && /\/api\/inspire\/value\//.test(u.pathname)) { ctx.valueCalls.push(`${r.request().method()} ${u.pathname} ${r.status()}`); (meta.valueCalls ||= []).push(`${r.request().method()} ${u.pathname} ${r.status()}`); } } catch (e) { /* ignore */ } }); };
const cellLoop = async (fn) => {
  for (const [viewport, theme] of CELLS) {
    const ctx = await openContext(browser, { viewport, theme });
    watchValue(ctx);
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
  const t = (await ucTitles(ctx.page)).filter((x) => !/^all$/i.test(String(x).trim()));
  meta.ucTitles = t;
  const calc = ctx.page.getByRole('button', { name: /Calculate value/ });
  meta.rowsOfferingCalculate = await calc.count();
  if (!meta.rowsOfferingCalculate) return t[0];
  const label = await calc.first().evaluate((b) => { let e = b; while (e && !e.querySelector('input[type=checkbox][aria-label^="Select "]')) e = e.parentElement; if (!e) return ''; const own = [...e.querySelectorAll('input[type=checkbox][aria-label^="Select "]')].map((x) => x.getAttribute('aria-label').replace(/^Select /, '')).filter((x) => !/^all$/i.test(x)); return own[0] || ''; });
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
    const ucEl = page.getByText(uc, { exact: true }).first(); await ucEl.scrollIntoViewIfNeeded().catch(() => {}); await ucEl.click(); await settle(page, 3000);
  });
  await page.keyboard.press('Escape').catch(() => {});
  await row(ctx, 'R03_value', writes ? 'Value: Calculate value on the use case, accept and save' : 'Value: dialog first page (read only)', async () => {
    await openReview(ctx);
    const r = rowOf(page, uc);
    const calc = r.getByRole('button', { name: /Calculate value|Edit value/ }).first();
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

// REQ-812 R04_valuemap: the value map on Review/Overview (region, a tag on every use case, leader lines, bubble area grows with value, hover tip, no overflow)
async function valueMapRow(ctx) {
  const { page } = ctx;
  await row(ctx, 'R04_valuemap', 'Review/Overview: value map', async () => {
    await openReview(ctx);
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 3000);
    const reg = page.getByRole('region', { name: 'Value map' }); await visible(reg, 60000);
    await reg.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const sec = document.querySelector('[data-value-map]'); const svg = sec.querySelector('svg'); const sb = svg.getBoundingClientRect();
      const pts = [...sec.querySelectorAll('[data-map-point]')].map((e) => e.getAttribute('data-use-case-no'));
      const bubbles = [...sec.querySelectorAll('[data-map-bubble]')].map((e) => { const no = e.getAttribute('data-map-bubble'); const hit = sec.querySelector(`[data-map-point][data-use-case-no="${no}"]`); const lab = hit.getAttribute('aria-label'); const mm = /, ([\d.,]+)\s*([kKMBT]?) a year/.exec(lab) || /, [^\d]*([\d.,]+)\s*([kKMBT]?)[^,]* a year/.exec(lab); const mult = { '': 1, k: 1e3, K: 1e3, M: 1e6, B: 1e9, T: 1e12 }; const v = mm ? parseFloat(mm[1].replace(/,/g, '')) * mult[mm[2]] : null; return { no, r: parseFloat(e.getAttribute('r')), v, valued: hit.getAttribute('data-valued') === 'true', label: lab }; });
      const tags = [...sec.querySelectorAll('[data-map-label]')].map((e) => e.getAttribute('data-map-label'));
      const leaders = sec.querySelectorAll('[data-map-leader]').length;
      const out = []; for (const e of sec.querySelectorAll('[data-map-bubble], [data-map-label]')) { const b = e.getBoundingClientRect(); if (b.left < sb.left - 1 || b.right > sb.right + 1 || b.top < sb.top - 1 || b.bottom > sb.bottom + 1) out.push(e.getAttribute('data-map-bubble') || e.getAttribute('data-map-label')); }
      return { pts, bubbles, tags, leaders, out, docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
    });
    const valued = m.bubbles.filter((b) => b.valued && b.v);
    const R_MAX = 26; const mx = Math.max(0, ...valued.map((b) => b.v));
    const radiusBad = valued.filter((b) => Math.abs(b.r - R_MAX * Math.sqrt(b.v / mx)) > 0.06 * R_MAX).map((b) => `${b.no} r=${b.r} want ${(R_MAX * Math.sqrt(b.v / mx)).toFixed(1)}`);
    const sorted = [...valued].sort((a, b) => a.v - b.v); let mono = true; for (let i = 1; i < sorted.length; i++) if (sorted[i].r < sorted[i - 1].r - 0.01) mono = false;
    const untagged = m.pts.filter((n) => !m.tags.includes(n));
    // hover tip: a tooltip rect + text appears on the first point, gone after leaving
    const first = page.locator('[data-value-map] [data-map-point]').first(); await first.hover({ force: true }); await page.waitForTimeout(500);
    const tipText = await page.evaluate(() => { const t = [...document.querySelectorAll('[data-value-map] svg text')].filter((e) => /a year|No value yet/.test(e.textContent)); return t.map((e) => e.textContent).join('|').slice(0, 200); });
    const tipOk = /a year|No value yet/.test(tipText);
    const fails = [];
    if (!m.pts.length) fails.push('no points'); if (untagged.length) fails.push(`untagged ${untagged.join(',')}`);
    if (radiusBad.length) fails.push(`radius ${radiusBad.join(';')}`); if (!mono) fails.push('area not monotonic in value');
    if (valued.length < 2) fails.push(`only ${valued.length} valued bubble(s): growth not testable`);
    if (!tipOk) fails.push('no hover tip'); if (m.out.length) fails.push(`overflow ${m.out.join(',')}`); if (m.docOverflow) fails.push('page horizontal overflow');
    const info = { points: m.pts.length, tags: m.tags.length, leaders: m.leaders, valued: valued.length, maxValue: mx, radii: valued.map((b) => `${b.no}:${b.r.toFixed(1)}`).join(' ').slice(0, 300), tip: tipText };
    if (fails.length) return { ...info, rag: 'FAIL', cause: `product: ${fails.join('; ')}` };
    return info;
  }, { settle: 500 });
}

if (phase === 'review') {
  if (!session) throw new Error('--session required');
  const ctx0 = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
  watchValue(ctx0);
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
    await valueMapRow(ctx0);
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
saveMeta();
console.log(`JOURNEY_SESSION=${meta.session}`);
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
