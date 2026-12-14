// Install walk: /api/defaults (setup wizard skipped), served asset names, home page per viewport. One row per viewport.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'install' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport });
  const id = `INSTALL_${viewport}`;
  const row = { id, viewport };
  try {
    const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 4000);
    const html = await (await context.request.get(APP + '/')).text();
    row.assets = [...html.matchAll(/assets\/([A-Za-z0-9_.-]+\.(?:js|css))/g)].map((m) => m[1]);
    const d = await context.request.get(APP + '/api/defaults');
    row.defaultsStatus = d.status();
    row.defaults = await d.json().catch(() => ({}));
    row.text = (await page.locator('body').innerText()).slice(0, 300);
    row.shot = `shots/${id}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}` });
  } catch (e) { row.error = String(e.message).slice(0, 400); }
  Object.assign(row, log);
  row.rag = !row.error && row.status === 200 && row.defaultsStatus === 200 && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(row.rag, id, JSON.stringify({ s: row.status, d: row.defaultsStatus, assets: row.assets, defaults: row.defaults, bad: log.badResponses, con: log.consoleErrors }));
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
