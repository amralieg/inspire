// Explore the Screen view of a built MVP App (REQ-285/288/290 walk prep): click Screen, dump text, tabs, buttons, per-tab text; no writes.
import { args, launch, openContext, settle, results } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'mvp-explore2' });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const r = { id: `EXPLORE2_${vp}`, viewport: vp, tabsText: {} };
  try {
    await page.goto(APPURL(), { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    await page.getByText('Screen', { exact: true }).first().click(); await settle(page, 4000);
    r.url = page.url();
    r.text = (await page.locator('body').innerText()).slice(0, 4000);
    r.buttons = (await page.getByRole('button').allInnerTexts()).slice(0, 80);
    r.tabs = await page.getByRole('tab').allInnerTexts();
    for (const t of r.tabs) {
      await page.getByRole('tab', { name: t }).first().click().catch(() => {}); await settle(page, 2500);
      r.tabsText[t] = { text: (await page.locator('body').innerText()).slice(0, 2500), buttons: (await page.getByRole('button').allInnerTexts()).slice(0, 60) };
      await page.screenshot({ path: `${a.out}/shots/EXPLORE2_${vp}_${t.replace(/\W+/g, '_')}.png` }).catch(() => {});
    }
  } catch (e) { r.error = String(e.message).split('\n')[0]; }
  await page.screenshot({ path: `${a.out}/shots/EXPLORE2_${vp}.png` }).catch(() => {});
  Object.assign(r, log); r.rag = r.error ? 'FAIL' : 'PASS'; res.rows.push(r); await context.close();
}
await browser.close(); res.save();
function APPURL() { return process.env.WALK_APP; }
