// REQ-346 (wk15r2): served asset hash and the Build page at 1440x900 and 1280x800; shots named REQ-346_<viewport>.png.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'wk15r2' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: `REQ-346_${viewport}`, viewport };
  try {
    const resp = await page.goto(`${APP}/#/build`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 15000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => e.getAttribute('src') || e.getAttribute('href')));
    row.url = page.url().replace(APP, '');
    row.text = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 500);
    await page.screenshot({ path: `${a.out}/shots/REQ-346_${viewport}.png` });
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log);
  row.rag = !row.error && row.status === 200 && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  console.log(`${row.rag} ${row.id} assets=${(row.assets || []).join(',')} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
  res.rows.push(row);
  await context.close();
}
res.save(); await browser.close();
