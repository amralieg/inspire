// wkx2: REQ-103 (currency) and REQ-119 (Data Filters) in the Start New Discovery wizard, read-only (Cancel at the end, no run).
// Args: --tables cat.schema.t1,cat.schema.t2 --out dir. One screenshot per row and viewport, one RAG per row, texts kept as evidence.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { tickTables, waitNextEnabled } from './walkpick.mjs';
const a = args(); const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean); const [CAT, SCH] = TABLES[0].split('.');
const res = results(out, { walk: 'wkx2' }); const browser = await launch();
const d = await fetch(APP + '/api/defaults', { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } });
const dj = await d.json().catch(() => ({})); writeFileSync(`${out}/defaults.json`, JSON.stringify({ status: d.status, agentVersion: dj.agentVersion, envSkipsSetupWizard: dj.envSkipsSetupWizard, autoSetup: dj.autoSetup }));
console.log('DEFAULTS', d.status, dj.agentVersion, 'envSkipsSetupWizard=', dj.envSkipsSetupWizard);
const body = (p) => p.locator('body').innerText();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const texts = {}; const rows = {};
  const snap = async (id, title, fn) => {
    const m = mark(log); const r = { id, title, viewport, failures: [] };
    try { await fn(r); } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
    await settle(page, 800); r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m)); r.text = (await body(page)).slice(0, 6000); writeFileSync(`${out}/${id}_${viewport}.txt`, r.text);
    r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
    console.log(r.rag, id, viewport, r.failures.join(' | '), 'con', r.consoleErrors.length, 'bad', r.badResponses.join(','));
    delete r.text; res.rows.push(r); res.save(); return r;
  };
  const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, 'wkx2'); await b.click(); await settle(page, 2500); };
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2500);
  await page.getByLabel('Business Name', { exact: true }).fill('Walk fixture'); 
  await snap('REQ-103a', 'Start step: pick AED in Currency for all value figures', async (r) => {
    const cur = page.locator('#run-currency'); await cur.waitFor({ state: 'visible', timeout: 20000 });
    await cur.click(); await cur.fill('AED'); await settle(page, 800);
    const opt = page.getByRole('option').filter({ hasText: /AED/ }).first(); await opt.click(); await settle(page, 800);
    const v = await cur.inputValue(); r.currencyShown = v; if (!/AED/.test(v)) r.failures.push(`currency box shows "${v}" after picking AED`);
  });
  try {
    await next(); if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: `Expand ${CAT}.${SCH}`, exact: true }).click(); await settle(page, 3000);
    await tickTables(page, TABLES, ''); await settle(page, 3000);
    await next(); await page.locator('[data-wiz-step=tree]').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(4000);
    await next(); await page.locator('[data-wiz-step=links]').first().waitFor({ timeout: 60000 });
    await next(); await page.locator('[data-wiz-step=filters]').first().waitFor({ timeout: 60000 }); await settle(page, 2000);
  } catch (e) { console.log('WIZARD-STOP', String(e.message).split('\n')[0].slice(0, 300)); res.rows.push({ id: 'wizard', viewport, rag: 'FAIL', failures: [String(e.message).split('\n')[0].slice(0, 300)], consoleErrors: [], pageErrors: [], badResponses: [] }); }
  await snap('REQ-119a', 'Filters step: Data Filters section per table, column and row filters, labeling box', async (r) => {
    const t = await body(page); const need = [/Focus on part of your data/, /Name the use cases for/];
    for (const n of need) if (!n.test(t)) r.failures.push(`text missing: ${n}`);
    for (const n of [/Focus on part of your data/, /Name the use cases for/]) { const b = page.getByRole('button', { name: n }).first(); if (await b.count() && await b.getAttribute('aria-expanded') === 'false') { r.collapsedByDefault = true; await b.click(); await page.waitForTimeout(800); } }
    await page.getByRole('radio', { name: /^Set filters by hand/ }).click().catch(() => {});
    await settle(page, 1500);
    const t2 = await body(page); r.hasColumnFilters = /Column filter/i.test(t2); r.hasRowFilters = /Row filter/i.test(t2);
    r.tablesListed = TABLES.map((x) => x.split('.').pop()).filter((n) => t2.includes(n));
    r.labelBox = await page.locator('[data-use-case-label-text]').count(); r.labelTick = await page.getByRole('checkbox', { name: /label/i }).count();
    if (!r.hasColumnFilters) r.failures.push('no Column filters text'); if (!r.hasRowFilters) r.failures.push('no Row filters text');
    if (r.tablesListed.length < TABLES.length) r.failures.push(`tables listed ${r.tablesListed.length} of ${TABLES.length}`);
    if (!r.labelBox && !r.labelTick) r.failures.push('no use-case label tick box or text');
  });
  await snap('REQ-119b', 'Filters step: search brand, row filter brand is Premium, label filled from the filter', async (r) => {
    await page.getByLabel('Search column names', { exact: true }).fill('brand'); await settle(page, 4000);
    const t = await body(page); r.searchShows = { rowFilterButton: /Row filter on brand/i.test(t), columnFilter: /Column filter|Hide column|Leave out|\bRead\b/i.test(t) };
    await page.getByRole('button', { name: /^Row filter on brand/ }).first().click();
    await page.getByLabel(/^Operator for /).first().selectOption({ label: 'is' });
    await page.getByLabel(/^Value for /).first().fill('Premium');
    await page.getByRole('button', { name: 'Add value', exact: true }).click();
    await page.getByRole('button', { name: 'Add filter', exact: true }).click(); await settle(page, 2500);
    const t2 = await body(page); r.chips = Number((t2.match(/Your filters \((\d+)\)/) || [])[1] || 0);
    r.label = await page.locator('[data-use-case-label-text]').inputValue().catch(() => '');
    if (r.chips < 1) r.failures.push('no filter chip after Add filter'); if (!r.label) r.failures.push('use-case label not filled from the filter');
    if (!r.searchShows.columnFilter) r.failures.push('search result shows no column filter control');
  });
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  await context.close();
}
await browser.close(); res.save();
