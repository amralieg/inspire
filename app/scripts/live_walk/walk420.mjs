// REQ-420 walk: the Start page opens at 1440x900 and 1280x800 and the catalogs it offers come from the App's own grants (/api/catalogs).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'walk420' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `REQ-420_${viewport}`;
  const row = { id, viewport };
  try {
    const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 4000);
    row.text = (await page.locator('body').innerText()).slice(0, 500);
    const cats = await page.evaluate(async () => {
      const r = await fetch('/api/catalogs?include_unreadable=1');
      const j = await r.json().catch(() => null);
      return { status: r.status, names: (Array.isArray(j) ? j : j?.catalogs || []).map((c) => (typeof c === 'string' ? c : c.name)) };
    });
    row.catalogsStatus = cats.status; row.catalogs = cats.names;
    row.shot = `shots/${id}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}` });
  } catch (e) { row.error = String(e.message).slice(0, 400); }
  Object.assign(row, log);
  row.rag = !row.error && row.status === 200 && row.catalogsStatus === 200 && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${id} status=${row.status} catalogs=${JSON.stringify(row.catalogs)} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
  res.rows.push(row);
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
