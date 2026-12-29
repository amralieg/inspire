// REQ-648 live walk, Review & start step: one run per domain ranked by business fit, all selected by default, Select all / Deselect all,
// at least one run required, "Select recommended". Starts no run. Usage: --tables cat.sch.t1,cat.sch.t2,... [--hash <built index asset hash>]
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { tickTables, expansions } from './walkpick.mjs';

const a = args(); const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean);
if (!TABLES.length) throw new Error('--tables required');
const res = results(out, { walk: 'walk648wiz', tables: TABLES });
const browser = await launch();
let red = 0;
const stepOf = (page) => page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
// the last step's start button ("Run all N selected"); the walk reads its state and never clicks it
const go = (page) => page.getByRole('button', { name: /^Run all \d+ selected$/ });
const next = (page) => page.getByRole('button', { name: 'Next', exact: true });

for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log);
  const r = { id: `REQ-648-wizard_${viewport}`, viewport, title: 'Review & start: ranked runs, select all / deselect all, at least one', failures: [], clicks: [] };
  const fail = (w) => r.failures.push(w);
  const click = (w) => r.clicks.push(w);
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    r.served = await page.evaluate(() => { const el = [...document.scripts].find((x) => /\/assets\/index-[^/]+\.js/.test(x.src)); return el ? el.src.split('/').pop() : ''; });
    if (a.hash && !r.served.includes(a.hash)) fail(`served asset ${r.served} != built hash ${a.hash}`);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    await next(page).click(); await settle(page, 2000);
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(page).click(); await settle(page, 2000); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000); click('Start New Discovery > Let me choose');
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    const { cats, schemas } = expansions(TABLES);
    for (const c of cats) { await page.getByRole('button', { name: `Expand ${c}`, exact: true }).click(); await settle(page, 3000); }
    for (const s of schemas) { await page.getByRole('button', { name: new RegExp(`^Expand (?:.*\\.)?${s.split('.')[1]}$`) }).click(); await settle(page, 3000); }
    await tickTables(page, TABLES, ''); click(`ticked ${TABLES.length} tables`);
    for (let k = 0; k < 14 && (await stepOf(page)) !== 'runsPlan'; k++) {
      const t0 = Date.now();
      while (await next(page).isDisabled()) { if (Date.now() - t0 > 300000) throw new Error(`Next stayed disabled on ${await stepOf(page)}`); await page.waitForTimeout(500); }
      if ((await stepOf(page)) === 'runs' && await page.locator('[data-wiz-step=runsPlan]').count()) break;
      await next(page).click(); await settle(page, 2000);
      if (await page.locator('[data-wiz-step=runsPlan]').count()) break;
    }
    const plan = page.locator('[data-wiz-step=runsPlan]');
    await plan.waitFor({ state: 'visible', timeout: 120000 });
    const boxes = () => page.locator('[data-run-row] > input[type=checkbox]');
    const checked = () => boxes().evaluateAll((l) => l.filter((x) => x.checked).length);
    await settle(page, 2500);
    const n = await boxes().count();
    r.runs = n;
    if (n < 1) fail('no run rows on Review & start');
    const titles = await page.locator('[data-run-row] [data-run-info] b').allInnerTexts();
    r.titles = titles;
    if (!titles.every((t, i) => t.startsWith(`${i + 1}. `))) fail(`runs are not numbered in rank order: ${titles.join(' | ')}`);
    if (await checked() !== n) fail(`not all runs selected by default (${await checked()} of ${n})`);
    r.signal = await page.locator('[data-run-info]').evaluateAll((l) => l.filter((e) => /Signal:/.test(e.innerText)).length);
    await page.getByRole('button', { name: 'Deselect all', exact: true }).click(); click('Deselect all'); await settle(page, 800);
    if (await checked() !== 0) fail(`Deselect all left ${await checked()} ticked`);
    if (await go(page).isEnabled()) fail('the Run button is enabled with no run selected (at least one is required)');
    await page.screenshot({ path: `${out}/shots/REQ-648-deselect_${viewport}.png` }).catch(() => {});
    await page.getByRole('button', { name: 'Select all', exact: true }).click(); click('Select all'); await settle(page, 800);
    if (await checked() !== n) fail(`Select all ticked ${await checked()} of ${n}`);
    if (!(await go(page).isEnabled())) fail('the Run button is disabled with every run selected');
    await page.getByRole('button', { name: 'Select recommended', exact: true }).click(); click('Select recommended'); await settle(page, 800);
    r.recommended = await checked();
    if (r.recommended !== Math.min(3, n)) fail(`Select recommended ticked ${r.recommended}, expected ${Math.min(3, n)}`);
    await page.getByRole('button', { name: 'Select all', exact: true }).click(); await settle(page, 800);
  } catch (e) { fail(`step: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  r.shot = `shots/REQ-648_wizard_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
  if (r.rag !== 'PASS') red++;
  res.rows.push(r); res.save();
  console.log(`${r.rag} ${r.id} runs=${r.runs} signal=${r.signal} recommended=${r.recommended} served=${r.served} failures=${r.failures.join(' | ')} console=${r.consoleErrors.length} page=${r.pageErrors.length} bad=${r.badResponses.join(',')} clicks=${r.clicks.join(' > ')}`);
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
