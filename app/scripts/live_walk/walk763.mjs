// REQ-763 live walk of the Match path. --phase wizard --tables c.s.t1,c.s.t2 : Start, Path (Match), Your use cases (list: read, edit, remove, add), Data, Classify..Review, Start matching.
// --phase after --session ID : Monitor tiles (one per typed use case, status colours) and Results (Inspire match score 0-10). One screenshot per row and viewport.
import * as fs from 'node:fs';
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { tickTables, failDump, waitNextEnabled } from './walkpick.mjs';
import { includeExcluded } from './nextGate.mjs';

const a = args();
const out = a.out;
const phase = a.phase || 'wizard';
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const res = results(out, { walk: `walk763-${phase}`, phase, session: a.session || null });
const meta = {};
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const visible = (loc, ms = 20000) => loc.first().waitFor({ state: 'visible', timeout: ms });
const LIST = 'Forecast weekly demand: Predict units per store and week\nReduce customer churn: Spot customers who stop ordering\nFlag late deliveries: Find shipments past their date';

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport } = ctx;
  if (ctx.stop) { res.rows.push({ id, title, viewport, rag: 'BLOCKED', cause: `earlier row ${ctx.stop} failed`, consoleErrors: [], pageErrors: [], badResponses: [] }); res.meta = meta; res.save(); return; }
  const m = mark(log); const r = { id, title, viewport };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  if (r.error) await failDump(page, `${out}/fail_${id}_${viewport}`, r.error, fs);
  r.shot = `shots/${id}_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error) ctx.stop = id;
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}

async function wizard(ctx) {
  const { page } = ctx;
  const next = async (n) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, n); await b.click(); await settle(page, 2000); };
  const ta = page.getByLabel('Your use cases', { exact: true });
  const read = async () => (await page.getByText(/use cases? read$/).first().innerText().catch(() => '')).trim();
  await row(ctx, 'M01_start_path', 'Match wizard: Start, then Path Match', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Walk 763 match');
    await next('start'); await visible(page.locator('[data-wiz-step=path]'));
    await page.locator('[data-wiz-path=match]').click(); await settle(page, 800);
    await next('path'); await visible(page.locator('[data-wiz-step=usecases]'));
  });
  await row(ctx, 'M02_list_read', 'Use case list: typed text becomes a numbered list (3 use cases read)', async () => {
    await ta.fill(LIST); await settle(page, 800);
    const t = await read(); meta.listRead = t;
    if (!/^3 use cases read/.test(t)) throw new Error(`expected "3 use cases read", saw "${t}"`);
  });
  await row(ctx, 'M03_list_edit', 'Use case list: edit a line', async () => {
    await ta.fill(LIST.replace('Spot customers who stop ordering', 'Spot customers who stop ordering, edited')); await settle(page, 800);
    if (!(await ta.inputValue()).includes('edited') || !/^3 use cases read/.test(await read())) throw new Error('edit not kept');
  });
  await row(ctx, 'M04_list_remove', 'Use case list: remove a line', async () => {
    await ta.fill(LIST.split('\n').slice(0, 2).join('\n')); await settle(page, 800);
    const t = await read(); if (!/^2 use cases read/.test(t)) throw new Error(`expected 2 after remove, saw "${t}"`);
  });
  await row(ctx, 'M05_list_add', 'Use case list: add a line', async () => {
    await ta.fill(LIST.split('\n').slice(0, 2).join('\n') + '\nFlag late deliveries: Find shipments past their date'); await settle(page, 800);
    const t = await read(); if (!/^3 use cases read/.test(t)) throw new Error(`expected 3 after add, saw "${t}"`);
  });
  await row(ctx, 'M06_data', 'Wizard: Data step, pick tables', async () => {
    await next('usecases'); await visible(page.locator('[data-wiz-step=data]'));
    if (await page.locator('[data-wiz-kind=choose]').count()) { await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000); } // Match opens on the catalog tree
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: `Expand ${CAT}.${SCH}`, exact: true }).click(); await settle(page, 3000);
    await tickTables(page, TABLES); await settle(page, 2000);
  });
  await row(ctx, 'M07_classify', 'Wizard: Classify', async () => { await next('data'); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000); await includeExcluded(page, TABLES); });
  await row(ctx, 'M08_links', 'Wizard: Links', async () => { await next('tree'); await visible(page.locator('[data-wiz-step=links]')); });
  await row(ctx, 'M09_filters', 'Wizard: Filters', async () => { await next('links'); await visible(page.locator('[data-wiz-step=filters]')); });
  await row(ctx, 'M10_domains', 'Wizard: Domains', async () => { await next('filters'); await visible(page.locator('[data-wiz-step=domains]')); await waitNextEnabled(page, page.getByRole('button', { name: 'Next', exact: true }), 'domains'); }, { settle: 3000 });
  await row(ctx, 'M11_review', 'Wizard: Review shows the accepted use case list, Change use cases link', async () => {
    await next('domains');
    await visible(page.locator('[data-wiz-step=matchReview], [data-wiz-step=review], [data-wiz-step=runs], [data-wiz-step=runsPlan]'), 60000);
    await page.waitForTimeout(4000);
    const t = await page.locator('[role=dialog]').first().innerText(); writeFileSync(`${out}/review_text_${ctx.viewport}.txt`, t);
    if (!t.includes('Forecast weekly demand') || !/of 3 use cases placed/.test(t)) throw new Error('review does not show the typed use cases (Forecast weekly demand, of 3 use cases placed)');
  }, { settle: 2000 });
  await row(ctx, 'M12_accept_start', 'Accept: Start matching reaches the Monitor', async () => {
    await page.getByRole('button', { name: /Start matching/ }).click();
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const m = /#\/monitor\/(\d+)/.exec(page.url()); if (!m) throw new Error(`no monitor URL: ${page.url().replace(APP, '')} :: ${(await text(page)).slice(0, 200)}`);
    meta.session = m[1]; note(`LAUNCHED session=${meta.session}`);
  }, { settle: 5000 });
}

async function after(ctx) {
  const { page } = ctx;
  await row(ctx, 'M13_monitor_tiles', 'Monitor: one tile per typed use case with a status', async () => {
    await page.goto(`${APP}/#/monitor/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    await visible(page.locator('[data-match-boxes]'), 60000);
    const boxes = await page.locator('[data-match-box]').count();
    const st = await page.locator('[data-match-status]').evaluateAll((l) => l.map((e) => e.getAttribute('data-match-status')));
    meta.tiles = boxes; meta.statuses = st; writeFileSync(`${out}/monitor_text_${ctx.viewport}.txt`, await text(page));
    if (boxes !== 3) throw new Error(`expected 3 tiles, found ${boxes}`);
    return { tiles: boxes, statuses: st };
  });
  await row(ctx, 'M14_results_score', 'Results: the typed use cases with Inspire match score', async () => {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    const t = await text(page); writeFileSync(`${out}/results_text_${ctx.viewport}.txt`, t);
    const reports = await page.locator('[data-match-report]').count(); meta.reports = reports;
    if (!/Inspire match score/i.test(t)) throw new Error('"Inspire match score" not shown');
    if (reports !== 3) throw new Error(`expected 3 match reports, found ${reports}`);
  });
}

for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  if (phase === 'wizard' && viewport === 'laptop' && meta.session) meta.session1440 = meta.session;
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  try { await (phase === 'after' ? after : wizard)(ctx); } catch (e) { note(`crash ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.meta = meta; res.save(); await browser.close();
