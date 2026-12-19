// REQ-616 R04: reproduce the Archive 409 on #/runs. Clicks Archive on the first archivable row (each click), records the request/response body and what the UI shows.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'laptop';
const res = results(out, { walk: 'walk616_archive', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const cap = []; page.on('response', async (r) => { const u = new URL(r.url()); if (/archive/i.test(u.pathname)) cap.push({ status: r.status(), method: r.request().method(), path: u.pathname, req: (r.request().postData() || '').replace(/[0-9a-f-]{8,}/gi, '<id>').slice(0, 300), body: (await r.text().catch(() => '')).slice(0, 600) }); });
for (let pass = 1; pass <= 3; pass++) {
  const m = mark(log); cap.length = 0;
  await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  const btns = page.getByRole('button', { name: /^archive$/i }).filter({ visible: true });
  const n = await btns.count();
  const rows = await page.locator('tr, [role=row], li').filter({ has: btns.first() }).first().innerText().catch(() => '');
  if (!n) { res.rows.push({ id: `${VP}_A${pass}`, verdict: 'NO-ARCHIVE-BUTTON', text: (await page.innerText('body')).slice(0, 300) }); break; }
  const before = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 900));
  await btns.first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 2500);
  const confirm = page.getByRole('button', { name: /^(confirm|archive|yes|ok)/i }).filter({ visible: true });
  const dlg = await page.locator('[role=dialog],[role=alertdialog]').count();
  await page.screenshot({ path: `${out}/shots/${VP}_A${pass}_after_click.png` }).catch(() => {});
  const after = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 900));
  const alert = await page.locator('[role=alert],[role=status],[class*=toast],[class*=banner],[class*=error]').allInnerTexts().catch(() => []);
  const d = since(log, m);
  res.rows.push({ id: `${VP}_A${pass}`, buttons: n, dialogs: dlg, rowText: rows.slice(0, 200), requests: cap.slice(), uiMessages: alert.slice(0, 5), textChanged: before !== after, afterText: after.slice(0, 500), ...d }); res.save();
  console.log('A', pass, JSON.stringify(cap), alert.slice(0, 3));
  if (dlg) { await page.keyboard.press('Escape').catch(() => {}); }
}
res.save(); await browser.close();
