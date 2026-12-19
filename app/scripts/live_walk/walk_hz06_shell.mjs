// REQ-506/531/532 live read of a generated App (read only). Args: --genapp URL --page ID --out dir [--vp v]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'hz06-shell' });
const base = String(a.genapp).replace(/[#?].*$/, '').replace(/\/$/, '');
const browser = await launch();
for (const vp of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log, viewport } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log); const row = { id: `shell_${viewport}`, viewport, secs: {} };
  const txt = async () => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  try {
    for (const sec of ['dashboard', 'work', 'performance']) {
      await page.goto(`${base}/?onboard=0&tour=off#/${a.page}/${sec}${sec === 'work' ? '?tab=all' : ''}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
      const t = await txt(); row.secs[sec] = { text: t.slice(0, 1500), money: (t.match(/(Could save|Gain|Loss \(at risk\)|Could gain)[^.]{0,40}/g) || []) };
      await page.screenshot({ path: `${out}/shots/shell_${sec}_${viewport}.png` });
    }
    await page.goto(`${base}/?onboard=0&tour=off#/${a.page}/work?tab=all`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
    row.scripts = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()));
    row.workDatas = await page.evaluate(() => [...new Set([...document.querySelectorAll('*')].flatMap((e) => e.getAttributeNames().filter((n) => n.startsWith('data-'))))].slice(0, 120));
    await page.waitForTimeout(5000);
    const rows = page.locator('[data-record-key],[data-rec],[data-key],table tbody tr,[role=row],[data-record-row]');
    row.rowCount = await rows.count();
    if (row.rowCount) { await rows.nth(row.rowCount > 1 ? 1 : 0).click({ timeout: 8000 }).catch((e) => { row.clickErr = String(e.message).slice(0, 150); }); await settle(page, 3000); }
    const t = await txt(); row.drawer = t.slice(0, 2500);
    row.compared = await page.locator('[data-compared]').allInnerTexts();
    row.moneyWords = t.match(/(Could save|Gain|Loss \(at risk\)|Could gain)[^.]{0,40}/g) || [];
    await page.screenshot({ path: `${out}/shots/shell_record_${viewport}.png` });
  } catch (e) { row.err = String(e.message).slice(0, 300); }
  Object.assign(row, since(log, m)); res.rows.push(row); await page.context().close();
}
await browser.close(); res.save(); console.log('done');
