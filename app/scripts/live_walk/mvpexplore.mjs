// Explore a built MVP App (REQ-285/288/290 walk prep): dump title, tabs, buttons and the first 3000 chars of text per viewport; no writes.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'mvp-explore' });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const r = { id: `EXPLORE_${vp}`, viewport: vp };
  try {
    await page.goto(APP, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    r.url = page.url(); r.title = await page.title();
    r.text = (await page.locator('body').innerText()).slice(0, 3000);
    r.tabs = await page.getByRole('tab').allInnerTexts();
    r.buttons = (await page.getByRole('button').allInnerTexts()).slice(0, 60);
  } catch (e) { r.error = String(e.message).split('\n')[0]; }
  r.shot = `shots/EXPLORE_${vp}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, log); r.rag = r.error ? 'FAIL' : 'PASS'; res.rows.push(r); await context.close();
}
await browser.close(); res.save();
