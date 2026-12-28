// wb50: one wizard pass that proves six Medium/Low feature rows on an installed build: REQ-644 (catalog list read once), REQ-636 (catalog > schema > table tree),
// REQ-637 (Included and Excluded side by side, move both ways), REQ-638 (every excluded item shows a reason, one move touches one item), REQ-640 (domains
// arrive per chunk with n of N and a merge line), REQ-633 (Runs page: Running, Deferred, Cancelled chips and stats). A row is PASS only with its own checks green
// and an empty console / 4xx-5xx slice. Usage: --tables c.s.t1,c.s.t2,... --vp desktop|laptop [--business NAME] [--no-launch]
import { writeFileSync } from 'node:fs';
import * as fs from 'node:fs';
import { plural } from '../../backend/lib/plural.js';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { expandSchemaName, tickTables, failDump, waitNextEnabled } from './walkpick.mjs';

const a = args();
const out = a.out;
const vp = a.vp || 'desktop';
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const res = results(out, { walk: `wb50-${vp}`, tables: TABLES.length });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = {};
const save = () => { res.meta = meta; res.save(); };
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });

// REQ-644: every GET of the catalog list (pathname exactly /api/catalogs), counted for the whole wizard session.
const catalogCalls = [];
page.on('request', (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && /^\/api\/catalogs\/?$/.test(u.pathname) && r.method() === 'GET') catalogCalls.push(Date.now()); } catch { /* ignore */ } });
const bodies = [];
const tableCalls = []; // wb50r3: every /api/tables answer (status, ms, row count), written into the Data-step fail dump
page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.host === new URL(APP).host && u.pathname.startsWith('/api/tables/')) { const t = await r.text().catch(() => ''); let n = '?'; try { n = (JSON.parse(t).tables || []).length; } catch { /* not json */ } tableCalls.push(`${r.status()} ${u.pathname} rows=${n} len=${t.length} ${n === '?' ? t.slice(0, 200) : ''}`); } } catch { /* ignore */ } });
page.on('requestfailed', (r) => { try { if (new URL(r.url()).pathname.startsWith('/api/tables/')) tableCalls.push(`FAILED ${r.url()} ${r.failure()?.errorText}`); } catch { /* ignore */ } });
page.on('response', async (r) => { try { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); } catch { /* ignore */ } });

const text = () => page.locator('body').innerText();
const visible = (loc, ms = 30000) => loc.first().waitFor({ state: 'visible', timeout: ms });

// One row: run fn (returns { failures: [], evidence }), screenshot named by REQ id, own console/4xx slice.
async function row(id, title, fn, opts = {}) {
  const m = mark(log); const b0 = bodies.length; const t0 = Date.now();
  const r = { id: `${id}_${vp}`, req: id, title, viewport: vp, failures: [] };
  try { const o = (await fn()) || {}; r.failures.push(...(o.failures || [])); r.evidence = o.evidence; } catch (e) { r.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  await settle(page, opts.settle ?? 800);
  if (r.failures.length) await failDump(page, `${out}/fail_${id}_${vp}`, r.failures.join(' | '), fs);
  r.shot = `shots/${id}_${vp}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (bodies.length > b0) r.badBodies = bodies.slice(b0);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = !r.failures.length && !dirty ? 'PASS' : 'FAIL';
  r.seconds = Math.round((Date.now() - t0) / 1000);
  res.rows.push(r); save();
  note(`${r.rag} ${r.id} failures=${r.failures.join(' | ')} con=${r.consoleErrors.length} page=${r.pageErrors.length} bad=${r.badResponses.join(',')}`);
  return r;
}

const next = async (label) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, label); await b.click(); await settle(page, 2000); };
const back = async () => { await page.getByRole('button', { name: 'Back', exact: true }).click(); await settle(page, 2000); };

// Items of one Classify list: fqn, level, state text (table counts), reason text.
const listItems = (side) => page.locator(`[data-tree-list=${side}] [data-tree-item]`).evaluateAll((els) => els.map((e) => ({
  fqn: e.getAttribute('data-tree-item'), level: e.getAttribute('data-level'),
  state: (e.querySelector('[data-tree-state]')?.textContent || '').trim(), reason: (e.querySelector('[data-tree-reason]')?.textContent || '').trim(),
  group: e.closest('[data-tree-group]')?.getAttribute('data-tree-group') || '' })));
const groups = (side) => page.locator(`[data-tree-list=${side}] [data-tree-group]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-group')));

// ---------------- Home to Data ----------------
await row('J01_home', 'Home and served assets', async () => {
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await visible(page.getByRole('button', { name: 'Get Started' }));
  meta.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  writeFileSync(`${out}/served_assets.txt`, meta.assets.join('\n'));
  return { evidence: meta.assets };
});
await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'wb50 walk');
await visible(page.locator('[data-wiz-step=start]'));
await next('start');
if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
await visible(page.locator('[data-wiz-step=data]'));
await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
meta.catalogsShown = await page.getByRole('button', { name: /^Expand / }).count();
await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
await page.getByRole('button', { name: expandSchemaName(SCH) }).click(); await settle(page, 3000);
try { await tickTables(page, TABLES, a.unreadable); } catch (e) { await failDump(page, `${out}/fail_data_${vp}`, `${e.message}\n/api/tables calls: ${tableCalls.join(' || ') || 'none seen'}`, fs); res.save(); throw e; } // wb50r2: leave a dump (grid rows, page text) when the Data step lists no table
await settle(page, 3000);
meta.selectionBar = (await text()).match(/(\d+)\s+tables?\s+selected|Selected[^\n]*/i)?.[0] || '';
meta.catalogCallsAtData = catalogCalls.length;

// ---------------- Classify: REQ-636, 637, 638 ----------------
await next('data');
await visible(page.locator('[data-wiz-step=tree]'));
await page.locator('[data-tree-lists]').waitFor({ state: 'visible', timeout: 240000 });
await page.locator('[data-tree-resting]').waitFor({ state: 'detached', timeout: 240000 }).catch(() => {});
await settle(page, 1500);
const snap = async () => ({ totals: (await page.locator('[data-tree-totals]').innerText().catch(() => '')).trim(), inItems: await listItems('in'), outItems: await listItems('out'), inGroups: await groups('in'), outGroups: await groups('out') });
const s0 = await snap(); meta.classify0 = s0; save();

await row('REQ-636', 'Classify groups schemas and tables under their catalog on both lists', async () => {
  const failures = [];
  for (const b of await page.locator('[data-tree-list=in] [data-tree-expand][aria-expanded=false]').all()) await b.click().catch(() => {});
  await settle(page, 800);
  const inN = await listItems('in');
  if (!s0.inGroups.length) failures.push('Included list has no catalog group');
  if (!inN.some((i) => i.level === 'catalog')) failures.push('Included shows no catalog heading');
  if (!inN.some((i) => i.level === 'schema')) failures.push('Included shows no schema under a catalog');
  const grouped = inN.filter((i) => i.level !== 'catalog').every((i) => i.fqn.split('.')[0] === i.group);
  if (!grouped) failures.push('an Included schema/table sits under a different catalog than its fqn');
  if (!inN.some((i) => i.level === 'table')) failures.push('Included shows no table under an opened schema');
  return { failures, evidence: { totals: s0.totals, inGroups: s0.inGroups, outGroups: s0.outGroups, included: inN.slice(0, 40) } };
});

await row('REQ-637', 'Two side-by-side lists Included and Excluded, move both ways, select all / deselect all per list', async () => {
  const failures = [];
  const inBox = await page.locator('[data-tree-list=in]').boundingBox(); const outBox = await page.locator('[data-tree-list=out]').boundingBox();
  if (!inBox || !outBox) failures.push('a list has no box');
  else if (Math.abs(inBox.y - outBox.y) > 20 || outBox.x <= inBox.x) failures.push(`lists not side by side: in=${JSON.stringify(inBox)} out=${JSON.stringify(outBox)}`);
  for (const side of ['in', 'out']) for (const n of ['Select all', 'Deselect all']) if (!(await page.locator(`[data-tree-list=${side}]`).getByRole('button', { name: n, exact: true }).count())) failures.push(`${side} list lacks ${n}`);
  const inList = page.locator('[data-tree-list=in]');
  await inList.getByRole('button', { name: 'Select all', exact: true }).click();
  const ticked = await inList.locator('input[type=checkbox]:checked').count(); const boxes = await inList.locator('input[type=checkbox]').count();
  if (!ticked || ticked !== boxes) failures.push(`Select all ticked ${ticked} of ${boxes}`);
  await inList.getByRole('button', { name: 'Deselect all', exact: true }).click();
  if (await inList.locator('input[type=checkbox]:checked').count()) failures.push('Deselect all left ticks');
  const sch = `${CAT}.${SCH}`; const before = await snap();
  await inList.locator(`[data-tree-item="${sch}"]`).getByRole('checkbox').check();
  await inList.getByRole('button', { name: 'Exclude selected', exact: true }).click(); await settle(page, 1000);
  const mid = await snap();
  if (mid.inItems.some((i) => i.fqn === sch)) failures.push('Exclude selected did not remove the schema from Included');
  if (!mid.outItems.some((i) => i.fqn === sch)) failures.push('the excluded schema did not appear in Excluded');
  meta.afterExclude = { totals: mid.totals, out: mid.outItems.length, in: mid.inItems.length };
  await page.screenshot({ path: `${out}/shots/REQ-637_excluded_${vp}.png` }).catch(() => {});
  const outList = page.locator('[data-tree-list=out]');
  await outList.locator(`[data-tree-item="${sch}"]`).getByRole('checkbox').check();
  await outList.getByRole('button', { name: 'Include selected', exact: true }).click(); await settle(page, 1000);
  const after = await snap();
  if (!after.inItems.some((i) => i.fqn === sch)) failures.push('Include selected did not bring the schema back');
  if (after.totals !== before.totals) failures.push(`totals differ after the round trip: "${before.totals}" vs "${after.totals}"`);
  return { failures, evidence: { before: before.totals, afterExclude: mid.totals, afterBack: after.totals, inCount: before.inItems.length, outCount: before.outItems.length } };
});

await row('REQ-638', 'Every excluded item shows its reason; one left-out schema moves only itself; empty Excluded says why', async () => {
  const failures = [];
  const s = await snap();
  const sch = `${CAT}.${SCH}`;
  const noReason = s.outItems.filter((i) => !i.reason);
  if (noReason.length) failures.push(`excluded without a reason: ${noReason.map((i) => i.fqn).join(', ')}`);
  const inList = page.locator('[data-tree-list=in]'); const outList = page.locator('[data-tree-list=out]');
  const otherIn = s.inItems.filter((i) => i.level === 'schema' && i.fqn !== sch).map((i) => i.fqn);
  await inList.locator(`[data-tree-item="${sch}"]`).getByRole('checkbox').check();
  await inList.getByRole('button', { name: 'Exclude selected', exact: true }).click(); await settle(page, 1000);
  const m = await snap();
  const moved = m.outItems.find((i) => i.fqn === sch);
  if (!moved) failures.push('the schema is not in Excluded after Exclude selected');
  else if (!moved.reason) failures.push('the schema the person excluded shows no reason');
  const stillIn = m.inItems.filter((i) => i.level === 'schema').map((i) => i.fqn);
  if (otherIn.some((f) => !stillIn.includes(f))) failures.push(`other included schemas vanished: ${otherIn.filter((f) => !stillIn.includes(f)).join(', ')}`);
  const outSchemas = m.outItems.filter((i) => i.level === 'schema');
  let clicked = '';
  if (outSchemas.length >= 2) {
    clicked = outSchemas.find((i) => i.fqn !== sch).fqn;
    await outList.locator(`[data-tree-item="${clicked}"]`).getByRole('checkbox').check();
    await outList.getByRole('button', { name: 'Include selected', exact: true }).click(); await settle(page, 1000);
    const m2 = await snap();
    const expectOut = outSchemas.map((i) => i.fqn).filter((f) => f !== clicked).sort().join(',');
    const gotOut = m2.outItems.filter((i) => i.level === 'schema').map((i) => i.fqn).sort().join(',');
    if (expectOut !== gotOut) failures.push(`moving ${clicked} changed Excluded schemas: expected [${expectOut}] got [${gotOut}]`);
    if (!m2.inItems.some((i) => i.fqn === clicked)) failures.push(`${clicked} did not arrive in Included`);
    await inList.locator(`[data-tree-item="${clicked}"]`).getByRole('checkbox').check();
    await inList.getByRole('button', { name: 'Exclude selected', exact: true }).click(); await settle(page, 800);
  } else meta.noSecondLeftOutSchema = true;
  await outList.locator(`[data-tree-item="${sch}"]`).getByRole('checkbox').check();
  await outList.getByRole('button', { name: 'Include selected', exact: true }).click(); await settle(page, 800);
  const end = await snap();
  if (end.totals !== s.totals) failures.push(`totals after restore differ: "${s.totals}" vs "${end.totals}"`);
  const empty = await page.locator('[data-tree-out-empty]').count() ? (await page.locator('[data-tree-out-empty]').innerText()).trim() : '';
  return { failures, evidence: { reasons: s.outItems.slice(0, 30).map((i) => `${i.fqn}: ${i.reason}`), excludedCount: s.outItems.length, clickedLeftOut: clicked || 'none (fewer than two left-out schemas)', emptyMessage: empty, schemaExcludedReason: moved?.reason || '' } };
});

// REQ-644: back to Data and forward again must not read the catalog list again.
await row('REQ-644', 'Catalog list read once per wizard session (Back and Next never re-fetch it)', async () => {
  const failures = [];
  const c0 = catalogCalls.length;
  await back(); await visible(page.locator('[data-wiz-step=data]'));
  await next('data'); await visible(page.locator('[data-wiz-step=tree]'));
  await page.locator('[data-tree-lists]').waitFor({ state: 'visible', timeout: 240000 });
  await back(); await visible(page.locator('[data-wiz-step=data]')); await next('data'); await visible(page.locator('[data-wiz-step=tree]'));
  await page.locator('[data-tree-lists]').waitFor({ state: 'visible', timeout: 240000 });
  const total = catalogCalls.length;
  if (total !== 1) failures.push(`GET /api/catalogs was read ${total} times for the wizard session (expected 1)`);
  if (total !== c0) failures.push(`Back and Next added ${plural(total - c0, 'catalog read')}`);
  return { failures, evidence: { catalogReadsTotal: total, readsBeforeBackNext: c0, catalogsShownOnDataStep: meta.catalogsShown } };
});

// ---------------- Links, Filters, Domains: REQ-640 ----------------
await next('classify'); await visible(page.locator('[data-wiz-step=links]'));
await next('links'); await visible(page.locator('[data-wiz-step=filters]'));
await row('REQ-640', 'Domains arrive per chunk with n of N, then a visible dedupe line', async () => {
  const failures = []; const samples = [];
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await visible(page.locator('[data-wiz-step=domains]'));
  const t0 = Date.now(); let sawTilesWhileLoading = 0; let maxChunks = 0; const chunksSeen = new Set(); let merging = false;
  for (let k = 0; k < 900; k++) {
    const body = await text(); const tiles = await page.locator('[data-domain]').count();
    const c = /chunk (\d+) of (\d+)/.exec(body); if (c) { chunksSeen.add(c[1]); maxChunks = Math.max(maxChunks, Number(c[2])); }
    if (/Merging duplicate domains/.test(body)) merging = true;
    const loading = /Grouping tables|Merging duplicate/.test(body);
    if (loading && tiles > 0) sawTilesWhileLoading = Math.max(sawTilesWhileLoading, tiles);
    if (k % 4 === 0) samples.push(`${((Date.now() - t0) / 1000).toFixed(1)}s tiles=${tiles} ${loading ? 'loading' : 'idle'} ${c ? c[0] : ''}`);
    if (!loading && (await page.locator('[data-wiz-domains-summary]').count())) break;
    await page.waitForTimeout(500);
  }
  writeFileSync(`${out}/domains_samples_${vp}.txt`, samples.join('\n'));
  const summary = (await page.locator('[data-wiz-domains-summary]').innerText().catch(() => '')).trim();
  const dedupe = (await page.locator('[data-domains-dedupe]').innerText().catch(() => '')).trim();
  const skipped = (await page.locator('[data-domains-skipped]').innerText().catch(() => '')).trim();
  const counts = await page.locator('[data-domain-count]').allInnerTexts();
  const sumTables = counts.reduce((n, t) => n + Number((/\d+/.exec(t) || [0])[0]), 0);
  if (maxChunks < 2) failures.push(`only ${plural(maxChunks, 'chunk')}: n of N never shown with N>=2`);
  if (!sawTilesWhileLoading) failures.push('no domain tile appeared while chunks were still loading');
  if (skipped) failures.push(`chunks skipped: ${skipped}`);
  if (merging && !dedupe) failures.push('a merge pass ran but no "X found, merged to Y" line shows');
  if (!merging && !dedupe) meta.noDuplicatesToMerge = true;
  if (dedupe && !/\d+ found, merged to \d+/.test(dedupe)) failures.push(`dedupe line has the wrong shape: ${dedupe}`);
  meta.domains = { summary, dedupe, sumTables, tiles: counts.length, chunksSeen: [...chunksSeen], maxChunks, sawTilesWhileLoading, merging };
  return { failures, evidence: { summary, dedupe: dedupe || 'no duplicate domains found, so no merge line is shown', tableCountOnPage: sumTables, tilesWhileLoading: sawTilesWhileLoading, chunks: maxChunks, samples: samples.slice(0, 12) } };
}, { settle: 2000 });

// ---------------- Review, launch, Runs: REQ-633 ----------------
await next('domains'); await visible(page.locator('[data-wiz-step=review]'));
await page.waitForTimeout(5000);
meta.runRows = await page.locator('[data-run-row]').count();
await page.getByRole('button', { name: 'Deselect all', exact: true }).click().catch(() => {});
await page.getByRole('checkbox', { name: /^Run / }).first().check();
writeFileSync(`${out}/runsplan_text_${vp}.txt`, await page.locator('[data-wiz-step=runsPlan]').innerText().catch(() => ''));
if (a['no-launch']) { await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); await browser.close(); save(); process.exit(0); }
await page.locator('[data-wiz-start]').click();
for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
const mm = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url()); meta.session = mm?.[1] || null; meta.run = mm?.[2] || null; save();
note(`LAUNCHED session=${meta.session} run=${meta.run}`);
await row('REQ-633', 'Runs page rows show Running, Deferred and Cancelled chips and run stats', async () => {
  const failures = []; const ev = {};
  await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await visible(page.locator('[data-run-row]'), 60000);
  const rowsOf = () => page.locator('[data-run-row]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-run-row'), text: e.innerText.replace(/\s+/g, ' ').trim() })));
  let running = null;
  for (let k = 0; k < 60; k++) { running = (await rowsOf()).find((r) => /Running|Enqueued|Queued/.test(r.text)); if (running) break; await page.waitForTimeout(3000); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 2000); }
  ev.activeTab = await rowsOf();
  if (!running) failures.push('no run row shows Running (or Queued) after the launch');
  else if (!/\b\d+ of \d+\b|No progress yet/.test(running.text)) failures.push(`the running row shows no progress/stats text: ${running.text}`);
  await page.screenshot({ path: `${out}/shots/REQ-633_running_${vp}.png` }).catch(() => {});
  const defTab = page.getByRole('tab', { name: /Deferred/ }).or(page.getByRole('button', { name: /^Deferred/ })).first();
  if (await defTab.count()) { await defTab.click(); await settle(page, 1500); ev.deferredTab = await rowsOf(); if (!ev.deferredTab.some((r) => /Deferred/.test(r.text))) failures.push('Deferred tab has no row with the Deferred chip'); await page.screenshot({ path: `${out}/shots/REQ-633_deferred_${vp}.png` }).catch(() => {}); }
  else failures.push('no Deferred tab on the Runs page');
  const actTab = page.getByRole('tab', { name: /Active/ }).or(page.getByRole('button', { name: /^Active/ })).first(); if (await actTab.count()) { await actTab.click(); await settle(page, 1500); }
  const live = page.locator('[data-run-row]').filter({ hasText: /Running|Enqueued|Queued/ }).first();
  if (await live.count()) {
    const id = await live.getAttribute('data-run-row'); ev.cancelledPlan = id;
    const cancelBtn = live.getByRole('button', { name: 'Cancel', exact: true });
    if (await cancelBtn.count()) { await cancelBtn.click(); } else failures.push('the live row has no Cancel button');
    let got = null;
    for (let k = 0; k < 40; k++) { await page.waitForTimeout(3000); got = (await rowsOf()).find((r) => r.id === id && /Cancelled|Canceled/.test(r.text)); if (got) break; if (k % 5 === 4) { await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 2000); } }
    ev.afterCancel = await rowsOf();
    if (!got) failures.push('the cancelled run never shows the Cancelled chip');
    await page.screenshot({ path: `${out}/shots/REQ-633_cancelled_${vp}.png` }).catch(() => {});
  }
  meta.runsPage = ev; return { failures, evidence: ev };
}, { settle: 1500 });

await context.close(); await browser.close(); save();
