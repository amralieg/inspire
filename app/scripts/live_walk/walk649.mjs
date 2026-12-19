// REQ-649: both table-choice paths end in the same Classify, Links, Domains and Review steps. Walks the wizard twice (Let me choose with --tables, Let Inspire find with --catalog),
// records each later step's DOM signature (sameSteps.mjs), and the row is PASS only when no step differs between the paths.
// Usage: --tables cat.schema.t1,cat.schema.t2,...  --catalog <catalog for the find path>. One screenshot per path and step: shots/REQ-649_<path>_<step>.png.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { expandSchemaName, tickTables, waitNextEnabled } from './walkpick.mjs';
import { signatureOf, diffSignatures, chromeLabels } from './sameSteps.mjs';

const a = args(); const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean);
if (!TABLES.length || !a.catalog) throw new Error('--tables and --catalog required');
const [CAT, SCH] = TABLES[0].split('.');
const STEPS = ['tree', 'links', 'domains', 'review'];
const res = results(out, { walk: 'REQ-649', title: 'Both table-choice paths share Classify, Links, Domains, Review' });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

async function capture(page, step) {
  return page.evaluate((s) => {
    const root = document.querySelector(`[data-wiz-step=${s}]`);
    if (!root) return null;
    const els = [root, ...root.querySelectorAll('*')].map((e) => ({ tag: e.tagName.toLowerCase(), role: e.getAttribute('role') || '', data: e.getAttributeNames().filter((n) => n.startsWith('data-') && n !== 'data-domain-name') }));
    const labels = [...root.querySelectorAll('button,h1,h2,h3,label,legend')].map((e) => e.getAttribute('aria-label') || e.innerText);
    return { els, labels };
  }, step);
}

async function path(browser, name) {
  const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
  const { page, log } = ctx; const m = mark(log); const steps = {};
  try { return await pathSteps(browser, name, ctx, page, log, m, steps); }
  catch (e) { await page.screenshot({ path: `${out}/shots/REQ-649_${name}_FAILED.png` }).catch(() => {}); e.message = `${e.message}\n[url ${page.url()}; steps ${Object.keys(steps).join(',') || 'none'}; wizard step ${await page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => '?')}]`; await ctx.context.close().catch(() => {}); throw e; }
}
async function pathSteps(browser, name, ctx, page, log, m, steps) {
  const next = async (why) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, why); await b.click(); await settle(page, 2500); };
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill('REQ-649 walk');
  await next('start'); if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
  if (name === 'choose') {
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: expandSchemaName(SCH) }).click(); await settle(page, 3000);
    await tickTables(page, TABLES); await settle(page, 2000);
    await next('data');
  } else {
    // The find path is the default kind (clicking its card again un-selects it); its scope is the whole catalog or "Choose catalogs" (ScopeStep): tick the one catalog, then Next.
    const kind = page.locator('[data-wiz-kind=find]'); if ((await kind.getAttribute('aria-pressed')) !== 'true') await kind.click(); await settle(page, 3000);
    await page.getByText('Choose catalogs', { exact: true }).first().click(); await settle(page, 3000);
    const row = page.locator(`[data-wiz-scope-catalog="${a.catalog}"]`); await row.waitFor({ state: 'visible', timeout: 300000 });
    await page.getByRole('button', { name: 'Clear all' }).click(); await row.locator('input[type=checkbox]').check();
    await next('data');
  }
  for (const s of STEPS) {
    await page.locator(`[data-wiz-step=${s}]`).first().waitFor({ state: 'visible', timeout: 300000 });
    if (s === 'domains') await waitNextEnabled(page, page.getByRole('button', { name: 'Next', exact: true }), 'domains grouping');
    await settle(page, 2000);
    steps[s] = await capture(page, s);
    await page.screenshot({ path: `${out}/shots/REQ-649_${name}_${s}.png` }).catch(() => {});
    note(`${name} ${s} elements=${steps[s]?.els.length}`);
    if (s !== 'review') { if (s === 'tree' || s === 'links') await settle(page, 3000); await next(s); if (s === 'links' && await page.locator('[data-wiz-step=filters]').count()) await next('filters'); }
  }
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  const seen = since(log, m); await ctx.context.close();
  return { steps, seen };
}

const browser = await launch(); const paths = {};
for (const n of ['choose', 'find']) { try { paths[n] = await path(browser, n); } catch (e) { paths[n] = { error: String(e.message).split('\n').filter((l) => /locator|waiting for|url |Error/.test(l)).slice(0, 4).join(' / ').slice(0, 700) }; note(`${n} FAILED ${paths[n].error}`); } }
await browser.close();
const diffs = {}; const failures = [];
for (const n of ['choose', 'find']) if (paths[n].error) failures.push(`${n} path: ${paths[n].error}`);
if (!failures.length) for (const s of STEPS) {
  const A = paths.choose.steps[s], B = paths.find.steps[s];
  if (!A || !B) { failures.push(`${s}: missing on ${!A ? 'choose' : 'find'}`); continue; }
  diffs[s] = [...diffSignatures(signatureOf(A.els), signatureOf(B.els)), ...diffSignatures(chromeLabels(A.labels), chromeLabels(B.labels)).map((d) => `label ${d}`)];
  if (diffs[s].length) failures.push(`${s}: ${diffs[s].length} differences: ${diffs[s].slice(0, 5).join('; ')}`);
}
const errs = ['choose', 'find'].flatMap((n) => paths[n].seen ? [...paths[n].seen.consoleErrors, ...paths[n].seen.pageErrors, ...paths[n].seen.badResponses] : []);
writeFileSync(`${out}/req649_diffs.json`, JSON.stringify({ diffs, failures, errs }, null, 1));
res.rows.push({ id: 'REQ-649', title: 'same steps on both paths', failures, diffs, errs, rag: !failures.length && !errs.length ? 'PASS' : 'FAIL' });
res.save(); note(`${failures.length || errs.length ? 'FAIL' : 'PASS'} ${failures.join(' | ')}`);
process.exit(failures.length || errs.length ? 1 : 0);
