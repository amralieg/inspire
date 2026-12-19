// Read-only DOM dump of the first Work row and its record panel on the built MVP (no writes), to find the row Merge control for mvpwalk288.mjs.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'mvpdom288' });
const browser = await launch();
const { page, context } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const r = { id: 'DOM288', rag: 'PASS' };
try {
  await page.goto(`${APP}/#/ai015uc001/work`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  await page.locator('tbody tr').first().waitFor({ timeout: 60000 });
  r.row = (await page.locator('tbody tr').first().evaluate((e) => e.outerHTML)).slice(0, 3500);
  r.rowButtons = await page.locator('tbody tr').first().getByRole('button').evaluateAll((b) => b.map((x) => `${x.innerText}|${x.getAttribute('aria-label')}|${[...x.attributes].map((t) => t.name).join(',')}`));
  await page.locator('tbody tr').first().locator('td').nth(1).click(); await settle(page, 3000);
  r.panelButtons = await page.getByRole('button').evaluateAll((b) => b.map((x) => `${x.innerText}|${x.getAttribute('aria-label')}|${[...x.attributes].map((t) => t.name).join(',')}`).slice(0, 80));
  r.menu = await page.locator('[data-act="more"]').count();
  await page.screenshot({ path: `${a.out}/shots/DOM288.png` });
} catch (e) { r.error = String(e.message).split('\n')[0]; r.rag = 'FAIL'; }
res.rows.push(r); res.save(); await browser.close();
