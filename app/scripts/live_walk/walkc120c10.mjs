// c120c10 live walk: REQ-377 (info only), REQ-384, REQ-385 (Data filter column search) and REQ-392 (no Agent entry) on an installed App.
// Usage: --tables cat.schema.t1,cat.schema.t2,cat.schema.t3 (needs customers/segment_rollup style columns: one named "segment" in two tables) --term segment
// Rows per viewport (1440x900, 1280x800): one screenshot per REQ id, console/page errors and 4xx/5xx of the whole viewport pass.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
import { tickTables, waitNextEnabled } from './walkpick.mjs';
import { includeExcluded } from './nextGate.mjs';

const a = args();
const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const TERM = a.term || 'segment';
const res = results(out, { walk: 'c120c10', rows: 'REQ-377 REQ-384 REQ-385 REQ-392' });
const browser = await launch();
const body = (p) => p.locator('body').innerText();
const nav = (p) => p.evaluate(() => [...document.querySelectorAll('nav a, nav button, aside a, aside button, [role=menuitem], header a, header button')].map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean));
const dotted = (p) => p.locator('[data-column-hit] [data-dotted-name]').evaluateAll((els) => els.map((el) => el.textContent));

for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const rows = {};
  const add = (id, failures, detail, shotName) => rows[id] = { id: `${id}_${viewport}`, viewport, failures, detail, shot: shotName };
  try {
    // REQ-392 part 1 and the served asset hash: the home page and every top-level navigation entry.
    await page.goto(`${process.env.WALK_APP.replace(/\/$/, '')}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${out}/served_assets_${viewport}.txt`, assets.join('\n'));
    const homeNav = await nav(page);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    const startNav = await nav(page);
    const agentHome = [...homeNav, ...startNav].filter((t) => /agent/i.test(t));
    await page.screenshot({ path: `${out}/shots/REQ-392_${viewport}.png` });
    add('REQ-392', agentHome.length ? [`Agent entry in navigation: ${agentHome.join(' | ')}`] : [], `nav entries seen: ${[...new Set([...homeNav, ...startNav])].join(' | ').slice(0, 300)}; assets ${assets.join(',')}`);

    // Wizard to the Filters step.
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    const next = async (n) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, n); await b.click(); await settle(page, 2500); };
    await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
    await tickTables(page, TABLES, ''); await settle(page, 2000);
    await next('data'); await page.locator('[data-wiz-step=tree]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(4000);
    await includeExcluded(page, TABLES); await settle(page, 1500);
    await next('classify'); await next('links');
    await page.locator('[data-wiz-step=filters]').first().waitFor({ timeout: 30000 });
    const focus = page.getByRole('button', { name: /^Focus on part of your data/ }).first();
    if (await focus.getAttribute('aria-expanded') === 'false') await focus.click();
    await page.getByRole('radio', { name: /^Set filters by hand/ }).click(); await page.waitForTimeout(1000);
    const search = page.getByLabel('Search column names', { exact: true });
    await search.waitFor({ timeout: 30000 });

    // REQ-377: no filter was added, so no "Filters in use" / "Your filters" block.
    await page.waitForTimeout(3000);
    const t0 = await body(page);
    const f377 = [];
    if (/Filters in use/i.test(t0)) f377.push('"Filters in use" shown with no filter added');
    if (/Your filters \(\d+\)/.test(t0)) f377.push('"Your filters (N)" shown with no filter added');
    await page.screenshot({ path: `${out}/shots/REQ-377_${viewport}.png` });
    add('REQ-377', f377, 'Filters step, Set filters by hand, nothing added');

    // REQ-384: the search lists only matching columns.
    await search.fill(TERM); await settle(page, 5000);
    await page.locator('[data-column-hit]').first().waitFor({ timeout: 30000 }).catch(() => {});
    const hits = await page.locator('[data-column-hit]').evaluateAll((els) => els.map((el) => el.getAttribute('data-column-hit')));
    const f384 = [];
    if (!hits.length) f384.push(`no rows for "${TERM}"`);
    for (const h of hits) if (!h.toLowerCase().includes(TERM)) f384.push(`row "${h}" does not contain "${TERM}"`);
    const d1 = await dotted(page);
    for (const d of d1) if (!d.split('.').pop().toLowerCase().includes(TERM)) f384.push(`row "${d}" does not end with a matching column`);
    const headers = await page.locator('[data-column-hits] > li').count();
    if (headers !== hits.length) f384.push(`list has ${headers} li for ${hits.length} hits (header rows?)`);
    await page.screenshot({ path: `${out}/shots/REQ-384_${viewport}.png` });
    add('REQ-384', f384, `hits=${hits.join(',')}`);

    // REQ-385: dotted names, Collapse names, click <..>.
    const f385 = [];
    const box = page.getByRole('checkbox', { name: 'Collapse names' });
    if (!(await box.isChecked())) f385.push('Collapse names not ticked by default');
    if (!d1.length || !d1.every((d) => d.startsWith('<..>.'))) f385.push(`collapsed rows not <..>.table.column: ${d1.join(' | ')}`);
    const first = page.locator('[data-column-hit] [data-dotted-name] button').first();
    await first.click(); await page.waitForTimeout(500);
    const d2 = await dotted(page);
    if (!/^[^.<]+\.[^.]+\.[^.]+\.[^.]+$/.test(d2[0] || '')) f385.push(`click on <..> did not expand row 1 to catalog.schema.table.column: ${d2[0]}`);
    if (d2.slice(1).some((d) => !d.startsWith('<..>.'))) f385.push('click on <..> expanded more than one row');
    await first.click().catch(() => {}); await page.waitForTimeout(300);
    await box.uncheck(); await page.waitForTimeout(700);
    const d3 = await dotted(page);
    if (!d3.length || d3.some((d) => d.startsWith('<..>') || d.split('.').length !== 4)) f385.push(`unticked rows not catalog.schema.table.column: ${d3.join(' | ')}`);
    await page.screenshot({ path: `${out}/shots/REQ-385_${viewport}.png` });
    await box.check().catch(() => {});
    add('REQ-385', f385, `collapsed=${d1.join(' | ')} expanded=${d3.join(' | ')}`);
  } catch (e) {
    const msg = `harness: ${String(e.message).split('\n')[0].slice(0, 300)}`;
    await page.screenshot({ path: `${out}/shots/fail_${viewport}.png` }).catch(() => {});
    for (const id of ['REQ-377', 'REQ-384', 'REQ-385', 'REQ-392']) if (!rows[id]) add(id, [msg], 'not reached');
  }
  for (const r of Object.values(rows)) {
    Object.assign(r, { consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses });
    r.rag = !r.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    console.log(`${r.rag} ${r.id} failures=${r.failures.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')} ${r.detail || ''}`);
    res.rows.push(r);
  }
  res.save();
  await context.close();
}
await browser.close();
