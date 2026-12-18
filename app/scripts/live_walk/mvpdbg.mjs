import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'mvpdbg' });
const browser = await launch();
const { page, log, context } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const r = { id: 'DBG' };
try {
  await page.goto(`${APP}/#/ai015uc001/work`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const t0 = Date.now();
  r.rowsAppeared = await page.locator('[data-choice-row], [data-row-key], tbody tr').first().waitFor({ timeout: 90000 }).then(() => Date.now() - t0).catch(() => 'never');
  r.tabInfo = await page.getByRole('tab').evaluateAll((els) => els.map((e) => ({ t: e.innerText, dis: e.disabled, vis: e.getBoundingClientRect().height, sel: e.getAttribute('aria-selected') })));
  r.counts = { choiceRows: await page.locator('[data-choice-row]').count(), tr: await page.locator('tbody tr').count(), cb: await page.locator('input[type=checkbox]').count(), unmerge: await page.locator('[data-unmerge]').count() };
  r.bodyTail = (await page.locator('body').innerText()).slice(-1500);
  r.clickErr = await page.getByRole('tab', { name: 'Merge', exact: true }).first().click({ timeout: 8000 }).then(() => null).catch((e) => String(e.message).slice(0, 600));
  await page.screenshot({ path: `${a.out}/shots/DBG_full.png`, fullPage: true });
} catch (e) { r.error = String(e.message).split('\n')[0]; }
Object.assign(r, log); res.rows.push(r); await context.close(); await browser.close(); res.save();
