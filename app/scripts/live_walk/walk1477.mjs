// REQ-1477 live row: the installed build serves the built asset, and the App home loads at 1440x900 and 1280x800 with no console error and no 4xx/5xx.
// Usage (submit_walk.py): walk1477.mjs f1477r2 -- --hash index-XXXX.js
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'walk1477' });
const browser = await launch();
for (const [viewport, id] of [['desktop', 'REQ-1477_1440x900'], ['laptop', 'REQ-1477_1280x800']]) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id, viewport };
  try {
    const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 4000);
    row.served = [...new Set((await page.content()).match(/index-[\w-]+\.js/g) || [])];
    row.shot = `shots/${id}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}` });
    row.hashOk = !!a.hash && row.served.includes(a.hash);
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log);
  row.rag = !row.error && row.status === 200 && row.hashOk && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  res.rows.push(row); res.save();
  console.log(row.rag, id, `served=${row.served} want=${a.hash} con=${log.consoleErrors.length} bad=${log.badResponses.length}`);
}
await browser.close();
