// REQ-C47-004 walkchip3, step 1: Build MVP on the first use case of a finished run (Recommended, App with Genie, Create a new App, Build it now).
// Args: --session ID --out DIR. Row B01 PASS when the wizard reaches Build and the page then shows the MVP building; the MVP itself finishes later (the coordinator watches the run).
import { args, APP, launch, openContext, settle, results } from './walklib.mjs';
const a = args();
if (!a.session) throw new Error('--session required');
const res = results(a.out, { walk: 'chip3-build', session: a.session });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: a.vp || 'desktop' });
const dlg = () => page.locator('[role=dialog]').first();
const shot = (n) => page.screenshot({ path: `${a.out}/shots/${n}.png` }).catch(() => {});
const next = async () => { const b = dlg().getByRole('button', { name: /^Next/ }).first(); for (let w = 0; w < 40 && await b.isDisabled().catch(() => false); w++) await page.waitForTimeout(3000); await b.click(); await page.waitForTimeout(3000); };
const row = { id: 'B01_build_mvp', title: 'Build MVP on one use case', clicked: [], failures: [] };
try {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  row.useCase = await page.getByRole('checkbox', { name: /^Select / }).nth(1).getAttribute('aria-label').catch(() => '');
  await page.getByRole('button', { name: /Build MVP/ }).first().click(); row.clicked.push('Build MVP'); await settle(page, 4000);
  for (let w = 0; w < 40 && /Loading the/.test(await page.locator('body').innerText().catch(() => '')); w++) await page.waitForTimeout(3000);
  for (const [label, shotName] of [['Recommended', 'B01_a'], ['App with Genie', 'B01_b'], ['Create a new App', 'B01_c']]) {
    await dlg().getByText(label, { exact: true }).first().click(); row.clicked.push(label); await shot(shotName);
    if (label !== 'Create a new App') await next();
  }
  row.appNameField = await dlg().locator('input').evaluateAll((l) => l.map((i) => i.value)).catch(() => []);
  await next(); await shot('B01_d');
  await dlg().getByRole('button', { name: /Build it Now/ }).last().click(); row.clicked.push('All Good, Build it Now');
  await page.waitForTimeout(15000); await shot('B01_after');
  row.after = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 1500); row.url = page.url();
  if (!/Building|building|in progress|MVP/i.test(row.after)) row.failures.push('page shows no MVP state after Build');
} catch (e) { row.failures.push(String(e.message).split('\n')[0].slice(0, 300)); await shot('B01_err'); }
Object.assign(row, log);
row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
console.log(`${row.rag} ${row.id} failures=${row.failures.join(' | ')} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')}`);
res.rows.push(row); res.save();
await context.close(); await browser.close();
process.exit(row.rag === 'PASS' ? 0 : 1);
