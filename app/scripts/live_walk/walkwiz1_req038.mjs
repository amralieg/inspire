// REQ-038 live row: pick samples.bakehouse.sales_transactions in the Start wizard Data step; one plain copy sentence, no grant button. Never launches.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'walkwiz1_req038' });
const browser = await launch();
let red = 0;
for (const VP of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
  const row = { id: `REQ-038_${VP}`, viewport: VP, failures: [] };
  try {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()));
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.click(); await settle(page, 2500); };
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await page.getByRole('button', { name: 'Expand samples', exact: true }).click({ timeout: 60000 }); await settle(page, 3000);
    await page.getByRole('button', { name: 'Expand samples.bakehouse', exact: true }).click({ timeout: 30000 }); await settle(page, 3000);
    const cb = page.getByRole('checkbox', { name: 'samples.bakehouse.sales_transactions', exact: true });
    await cb.scrollIntoViewIfNeeded().catch(() => {});
    await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); });
    await settle(page, 3000);
    const text = await page.evaluate(() => document.body.innerText);
    row.text = text.slice(0, 3000);
    const copy = /copy the tables with CREATE TABLE \.\.\. AS SELECT/.test(text);
    const grant = await page.getByRole('button', { name: /grant/i }).count();
    row.copySentence = copy; row.grantButtons = grant;
    if (!copy) row.failures.push('no plain copy sentence at pick time');
    if (grant) row.failures.push('grant button shown on a samples table');
  } catch (e) { row.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  row.shot = `shots/REQ-038_${VP}.png`;
  await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
  Object.assign(row, log);
  row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(row.rag, row.id, row.failures.join(' | '));
  res.rows.push(row); res.save();
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
