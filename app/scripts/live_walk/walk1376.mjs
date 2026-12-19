// REQ-1376 walk: the build that refuses foreign-owned page tables is the one served. Home at 1440x900 and 1280x800,
// served asset hash equals the built hash (--built index-XXXX.js), no console errors, no 4xx/5xx; one screenshot each.
import { args, launch, openContext, settle, results, VIEWPORTS } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'walk1376' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `REQ-1376_${viewport}`;
  const row = { id, viewport, size: `${VIEWPORTS[viewport].width}x${VIEWPORTS[viewport].height}` };
  try {
    const resp = await page.goto(process.env.WALK_APP.replace(/\/$/, '') + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 4000);
    row.served = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')).find((s) => /assets\/index-[^/]*\.js$/.test(s)) || '');
    row.shot = `shots/${id}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}`, fullPage: false });
  } catch (e) {
    row.error = String(e.message).slice(0, 400);
  }
  Object.assign(row, log);
  row.hashMatch = !!a.built && row.served.endsWith(String(a.built));
  row.rag = !row.error && row.status === 200 && row.hashMatch && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${id} status=${row.status} served=${row.served} built=${a.built} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
