// hz17: the asset hash the installed App serves, read from the page at both viewports (served = built check).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'HASH', title: 'Served asset hash' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: `HASH_${viewport}`, viewport, failures: [] };
  try {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    if (!row.assets.some((x) => /^index-.*\.js$/.test(x))) row.failures.push('no index-*.js served');
  } catch (e) { row.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
  await page.screenshot({ path: `${out}/shots/HASH_${viewport}.png` }).catch(() => {});
  Object.assign(row, log);
  row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(row.rag, row.id, JSON.stringify(row.assets), row.failures.join(' | '));
  res.rows.push(row); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
