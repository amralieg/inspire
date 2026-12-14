// REQ-608 walk: the in-repo ui-flow probe (frontend/test/ui/support/uiFlowProbe.js) on every page at 1440x900 and 1280x800. One row per page and viewport:
// probe counts, console/page errors, 4xx/5xx, one screenshot. A row is PASS when hiddenChoices is 0 and nothing else is broken; other probe counts are recorded.
// Args: --probe <path to uiFlowProbe.js> [--session ID] [--demo ID]
import { readFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const PROBE = readFileSync(a.probe, 'utf8');
const res = results(out, { walk: 'walk608' });
const browser = await launch();
const RULES = ['hiddenChoices', 'plainChoices', 'smallTargets', 'lowContrast', 'unnamed', 'longLists', 'hiddenUnderFooter', 'wrapped', 'duplicates'];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
let red = 0;

async function probe(page) { return JSON.parse(await page.evaluate(PROBE)); }

async function pageRow(ctx, id, title, fn) {
  const { page, log, viewport } = ctx;
  const m = mark(log);
  const rid = `${id}_${viewport}`;
  const r = { id: rid, screen: id, title, viewport };
  try { await fn(); await settle(page, 2000); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  try {
    const p = await probe(page);
    r.counts = Object.fromEntries(RULES.map((k) => [k, (p[k] || []).length]));
    r.primaries = p.primaries;
    r.detail = Object.fromEntries(RULES.filter((k) => (p[k] || []).length).map((k) => [k, p[k].slice(0, 5)]));
  } catch (e) { r.probeError = String(e.message).slice(0, 200); }
  r.shot = `shots/${rid}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.url = page.url().replace(APP, '');
  const why = [];
  if (r.error) why.push('step error');
  if (r.probeError) why.push('probe error');
  if (r.counts?.hiddenChoices) why.push(`hiddenChoices ${r.counts.hiddenChoices}`);
  if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) why.push('console/page error or 4xx/5xx');
  r.rag = why.length ? 'FAIL' : 'PASS';
  if (why.length) { r.why = why; red++; }
  res.rows.push(r); res.save();
  note(`${r.rag} ${rid} counts=${JSON.stringify(r.counts)} primaries=${r.primaries} ${why.join(' | ')}`);
}

const go = async (page, hash) => { await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); };

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  await pageRow(ctx, 'home', 'Home', () => go(page, '#/home'));
  await pageRow(ctx, 'start', 'Start (runs list)', () => go(page, '#/start'));
  await pageRow(ctx, 'wiz_start', 'Wizard step Start', async () => {
    await page.locator('[data-start-new]').first().click({ timeout: 20000 }).catch(async () => { await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); });
    await settle(page, 1500);
  });
  await pageRow(ctx, 'wiz_path', 'Wizard step Path', async () => {
    await page.getByLabel('Business Name', { exact: true }).fill('Example Co');
    await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 1500);
  });
  await pageRow(ctx, 'wiz_choose', 'Wizard step Choose data', async () => {
    await page.locator('[data-wiz-path=discover]').click();
    await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2500);
  });
  await page.keyboard.press('Escape').catch(() => {});
  await pageRow(ctx, 'launch', 'Launch', () => go(page, '#/launch'));
  await pageRow(ctx, 'generate', 'Generate data', () => go(page, '#/generate-data'));
  await pageRow(ctx, 'runs', 'Runs', () => go(page, '#/runs'));
  let demo = a.demo;
  if (!demo) {
    const sc = await page.evaluate(() => fetch('/api/showcase').then((r) => r.json()).catch(() => ({})));
    const list = Array.isArray(sc) ? sc : (sc.demos || sc.items || Object.values(sc).find(Array.isArray) || []);
    demo = list[0]?.id || list[0]?.demo || list[0]?.slug || '';
    note(`showcase demo: ${demo || 'none'}`);
  }
  if (demo) {
    for (const p of ['start', 'monitor', 'review', 'build', 'run']) await pageRow(ctx, `demo_${p}`, `Demo ${p}`, () => go(page, `#/demo/${demo}/${p}`));
  }
  if (a.session) {
    for (const p of ['monitor', 'review', 'build']) await pageRow(ctx, `${p}`, `${p} of run ${a.session}`, () => go(page, `#/${p}/${a.session}`));
  }
  await ctx.context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
