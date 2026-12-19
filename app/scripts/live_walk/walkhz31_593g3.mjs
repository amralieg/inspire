// hz31: REQ-593g-3 on an App with existing runs: open the first finished run from Home, then the Overview > Documents catalog PDF, save every drawn page.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'hz31_593g3' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: `REQ-593g-3_${viewport}`, viewport, notes: [] };
  const shot = (n) => page.screenshot({ path: `${a.out}/shots/${n}.png` }).catch(() => {});
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()));
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }).catch(() => {});
    await page.getByText(/^Loading your runs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {}); await settle(page, 3000);
    row.home = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 600);
    row.cards = await page.evaluate(() => [...document.querySelectorAll('button,a,[role=button]')].filter((e) => /use cases/i.test(e.innerText)).slice(0, 6).map((e) => e.outerHTML.slice(0, 200)));
    const card = page.locator('button,a,[role=button]').filter({ hasText: /\d+ use cases/i }).first();
    await card.click({ timeout: 20000 }); await settle(page, 5000);
    row.url = page.url().replace(APP, '');
    await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 60000 }); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click({ timeout: 30000 }); await settle(page, 3000);
    row.files = await page.locator('[data-doc-file] button').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label')).slice(0, 20));
    const b = page.locator('[data-doc-file] button[aria-label$="_catalog_en.pdf"]').first();
    await b.waitFor({ state: 'visible', timeout: 20000 });
    await b.click(); await page.locator('[data-pdf-page="2"]').waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 4000);
    const pages = page.locator('[data-pdf-page]'); row.pages = await pages.count();
    for (let i = 0; i < row.pages; i++) await pages.nth(i).screenshot({ path: `${a.out}/shots/REQ-593g-3_${viewport}_p${i + 1}.png` }).catch(() => {});
    await shot(`REQ-593g-3_${viewport}`);
  } catch (e) { row.error = String(e.message).split('\n')[0].slice(0, 300); await shot(`FAIL_593g3_${viewport}`); }
  Object.assign(row, log);
  row.rag = !row.error && row.pages >= 2 && !log.consoleErrors.length && !log.badResponses.length ? 'PASS?' : 'FAIL';
  if (row.rag === 'FAIL') red++;
  console.log(`W593 ${JSON.stringify(row).slice(0, 2500)}`);
  res.rows.push(row); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
