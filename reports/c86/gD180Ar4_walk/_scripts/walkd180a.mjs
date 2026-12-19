// D-180A: the Data step lists plain tables and hides metric views. Usage: --tables cat.schema.plain1,cat.schema.plain2 --metric cat.schema.metric_view [--business NAME]
// Walks the Start wizard to the Data step, expands the schema, reads the grid rows, and cancels; it never starts a run.
import { writeFileSync } from 'node:fs';
import { gridRows } from './tablesGuard.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { expandSchemaName } from './walkpick.mjs';
import { metricProblem } from './walkd180aVerdict.mjs';

async function walkOne(browser, a, viewport, res, out) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  const TABLES = String(a.tables || '').split(',').filter(Boolean);
  const [CAT, SCH] = (TABLES[0] || '..').split('.');
  const m = mark(log); const r = { id: `D-180A_${viewport}`, title: 'Data step lists plain tables, hides metric views', viewport, clicks: [] };
  const click = async (what, loc) => { await loc.click(); r.clicks.push(what); };
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    await click('Get Started', page.getByRole('button', { name: 'Get Started' }).first()); await settle(page, 3000);
    await click('Start New Discovery', page.getByRole('button', { name: 'Start New Discovery' }).first()); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    const nb = page.getByRole('button', { name: 'Next', exact: true });
    await nb.click(); r.clicks.push('Next'); await settle(page, 2500);
    if (await page.locator('[data-wiz-path=discover]').count()) { await click('Discover use cases from data', page.locator('[data-wiz-path=discover]')); await nb.click(); r.clicks.push('Next'); await settle(page, 2500); }
    await click('Let me choose', page.locator('[data-wiz-kind=choose]')); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await click(`Expand ${CAT}`, page.getByRole('button', { name: `Expand ${CAT}`, exact: true })); await settle(page, 3000);
    await click(`Expand ${SCH}`, page.getByRole('button', { name: expandSchemaName(SCH) })); await settle(page, 5000);
    const rows = await gridRows(page);
    const names = rows.map((x) => x.name);
    r.rows = rows.filter((x) => x.name && x.name.startsWith(`${CAT}.${SCH}`)).map((x) => `${x.name}: ${x.text.replace(/\s+/g, ' ').slice(0, 80)}`);
    r.failures = metricProblem(names, TABLES, a.metric);
    r.shot = `shots/D-180A_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` });
    await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  } catch (e) {
    r.error = String(e.message).split('\n')[0].slice(0, 300);
    r.shot = `shots/D-180A_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    writeFileSync(`${out}/fail_D-180A_${viewport}.txt`, `${r.error}\n${(await page.locator('body').innerText().catch(() => '')).slice(0, 3000)}`);
  }
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = !r.error && !(r.failures || []).length && !dirty ? 'PASS' : 'FAIL';
  res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} failures=${JSON.stringify(r.failures)} err=${r.error || ''} rows=${JSON.stringify(r.rows)} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  await ctx.context.close();
}

if (process.argv[1] && process.argv[1].endsWith('walkd180a.mjs')) {
  const a = args(); const out = a.out;
  const res = results(out, { walk: 'walkd180a', title: 'D-180A' });
  const browser = await launch();
  for (const vp of ['desktop', 'laptop']) await walkOne(browser, a, vp, res, out);
  await browser.close(); res.save();
  process.exit(res.rows.every((r) => r.rag === 'PASS') ? 0 : 1);
}
