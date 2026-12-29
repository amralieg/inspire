// walkdevD: Permission Required dialog rows REQ-406/407/408 as a non-installer identity. Derived from journey.mjs (same wizard rows).
// Real user journey on the App as the walk SP. Phases: --phase start (home..launch) | review --session <id> [--wait] (Review list, detail, Calculate value). Docs, Build MVP and the 6-cell matrix live in other files.
// Each row: one screenshot shots/<ROWID>_<viewport>_<theme>.png, the row's own console/page errors and 4xx/5xx (mark/since), one RAG. Nothing is filtered out.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';
import { pickTablesTitle } from './tablesGuard.mjs';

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
  await row(ctx, 'W03_data', pickTablesTitle(TABLES), async () => {
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {}); // walkT2: catalog tree loads slowly on a slow workspace (24 s+ and still loading at the 20 s click timeout)
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: `Expand ${CAT}.${SCH}`, exact: true }).click(); await settle(page, 3000);
    // walk800b/opus800: the sticky selection banner can cover a row, so Playwright's check() times out on actionability; fall back to a DOM click and verify the tick
    for (const t of TABLES) {
      const cb = page.getByRole('checkbox', { name: t, exact: true });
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
  await row(ctx, 'P00_start', 'Start with tables the person cannot read opens Permission Required', async () => {
    await page.locator('[data-wiz-start]').click();
    await page.locator('[data-permission-dialog=""]').waitFor({ timeout: 90000 });
    const d = page.locator('[data-permission-dialog=""]');
    writeFileSync(`${out}/dialog_text.txt`, await d.innerText());
    writeFileSync(`${out}/dialog_html.txt`, (await d.evaluate((e) => e.outerHTML)).slice(0, 20000));
  }, { settle: 2000 });
  const dialog = page.locator('[data-permission-dialog=""]');
  await row(ctx, 'REQ-406', 'Permission Required has a Request access button', async () => {
    const b = dialog.getByRole('button', { name: 'Request access' });
    await b.waitFor({ timeout: 20000 });
    const before = ctx.context.pages().length;
    const popup = ctx.context.waitForEvent('page', { timeout: 20000 }).catch(() => null);
    await b.click();
    await page.waitForTimeout(6000);
    const res = dialog.locator('[data-access-request-result=""]');
    const txt = (await res.count()) ? (await res.first().innerText()) : '';
    const p = await popup; const popUrl = p ? p.url().replace(/[?#].*/, '').replace(/https?:\/\/[^/]+/, '<host>') : '';
    writeFileSync(`${out}/req406_after_click.txt`, `result=${txt}\npopup=${popUrl}\npagesBefore=${before} after=${ctx.context.pages().length}\n${(await dialog.innerText())}`);
    meta.req406 = { result: txt, popup: popUrl };
    if (!txt && !p) throw new Error('Request access click gave no result line and no form tab');
  }, { settle: 1500 });
  await row(ctx, 'REQ-407', 'Copy of the GRANT SQL stays in the dialog', async () => {
    await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => { el.open = true; });
    await page.waitForTimeout(500);
    const copy = await dialog.getByRole('button', { name: 'Copy' }).count();
    const t = await dialog.innerText();
    writeFileSync(`${out}/req407_text.txt`, t);
    meta.req407 = { copyButtons: copy, hasGrantSql: /GRANT /.test(t) };
    if (copy < 1) throw new Error('no Copy button in the dialog');
    if (!/GRANT /.test(t)) throw new Error('no GRANT SQL in the dialog');
  });
  await row(ctx, 'REQ-408', 'The dialog asks at schema level, not one line per table', async () => {
    const t = await dialog.innerText();
    const grants = t.split('\n').filter((l) => /GRANT /.test(l));
    const tableLines = grants.filter((l) => /ON TABLE/i.test(l));
    const schemaLines = grants.filter((l) => /ON SCHEMA/i.test(l));
    writeFileSync(`${out}/req408_grants.txt`, grants.join('\n'));
    meta.req408 = { grants: grants.length, tableLines: tableLines.length, schemaLines: schemaLines.length };
    if (tableLines.length > 1 || !schemaLines.length) throw new Error(`tableLines=${tableLines.length} schemaLines=${schemaLines.length}`);
  });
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

const phase0 = 'start';
await cellLoop(async (ctx) => { await home(ctx); await wizard(ctx, true); });
saveMeta();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
