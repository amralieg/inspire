// Read-only probe (REQ-288 walk prep): routes, tabs and buttons of a built entity-matching MVP App; no writes.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'c120e3-probe' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
const snap = async (tag) => ({ tag, url: page.url(), tabs: await page.getByRole('tab').allInnerTexts(), links: await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((x) => x.getAttribute('href') + ' :: ' + x.innerText.trim().slice(0, 40)).slice(0, 40)), btns: (await page.getByRole('button').allInnerTexts()).slice(0, 40), rows: await page.locator('tbody tr').count() });
const out = [await snap('landing')];
for (const name of [/awaiting a decision/i, /Work|Queue|Review pairs|Decisions/i]) {
  const l = page.getByRole('link', { name }).first();
  if (await l.count()) { await l.click().catch(() => {}); await settle(page, 5000); out.push(await snap(String(name))); }
}
console.log('C120PROBE', JSON.stringify(out)); res.rows.push({ id: 'PROBE', rag: 'PASS', out }); res.save();
await page.screenshot({ path: `${a.out}/shots/probe.png` }).catch(() => {});
await browser.close();
