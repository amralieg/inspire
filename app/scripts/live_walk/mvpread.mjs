// Read-only: dump the Review page text and any per-use-case build status/error for an already built session (REQ-330 diagnosis). Usage: --session <id> --vp desktop
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'mvpread', session: a.session });
const browser = await launch();
const { page, log, context } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const r = { id: 'READ' };
try {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  r.body = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 2500);
  r.buttons = await page.getByRole('button').allInnerTexts();
  r.links = await page.locator('a').evaluateAll((els) => els.map((e) => `${e.innerText.trim().slice(0, 40)} -> ${e.getAttribute('href')}`).slice(0, 40));
  await page.screenshot({ path: `${a.out}/shots/READ_review.png`, fullPage: true });
  const st = page.getByText(/failed|error/i).first();
  if (await st.count()) { await st.click({ timeout: 4000 }).catch(() => {}); await settle(page, 2000); r.afterClick = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 2500); r.url = page.url(); await page.screenshot({ path: `${a.out}/shots/READ_after.png` }); }
} catch (e) { r.error = String(e.message).split('\n')[0]; }
Object.assign(r, log); res.rows.push(r); await context.close(); await browser.close(); res.save();
