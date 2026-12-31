// hz01 build proof: the installed App's home at 1440x900 and 1280x800, served asset names against the built ones.
// Usage: walkhz01.mjs hz01 -- --built index-AAA.js,index-BBB.css
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const built = String(a.built || '').split(',').filter(Boolean);
const res = results(out, { walk: 'hz01' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: `HZ01_HOME_${viewport}`, viewport };
  try {
    const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 4000);
    row.served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.getAttribute('src') || e.getAttribute('href')).split('/').pop()));
    row.size = await page.evaluate(() => `${innerWidth}x${innerHeight}`);
    row.hashMatch = built.length > 0 && built.every((b) => row.served.includes(b));
    row.text = (await page.locator('body').innerText()).slice(0, 300);
    row.shot = `shots/HZ01_HOME_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` });
  } catch (e) { row.error = String(e.message).slice(0, 400); }
  Object.assign(row, log);
  row.rag = !row.error && row.status === 200 && row.hashMatch && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${row.id} status=${row.status} size=${row.size} hashMatch=${row.hashMatch} served=${(row.served || []).join(',')} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
