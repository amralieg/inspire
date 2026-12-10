// Setup helper: wait until our Discover session has use case rows on the Review page, then dump the rows (title, subtitle, Build button label).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'cujc_setup_wait', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const { page } = ctx;
const deadline = Date.now() + (Number(a.minutes || 110) * 60000);
let n = 0, last = '';
while (Date.now() < deadline) {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await settle(page, 5000);
  n = await page.locator('[data-use-case-row]').count();
  last = (await page.locator('body').innerText()).slice(0, 300).replace(/\s+/g, ' ');
  console.log(`[${new Date().toISOString().slice(11, 19)}] rows=${n} url=${page.url().replace(APP, '')} :: ${last.slice(0, 160)}`);
  if (n > 0) break;
  await page.waitForTimeout(120000);
}
await page.waitForTimeout(5000);
const rows = await page.locator('[data-use-case-row]').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 600)));
writeFileSync(`${out}/rows.json`, JSON.stringify(rows, null, 1));
writeFileSync(`${out}/review_text.txt`, await page.locator('body').innerText());
await page.screenshot({ path: `${out}/shots/review.png` });
res.rows.push({ id: 'S10_review_rows', rag: n > 0 ? 'PASS' : 'FAIL', n, last: last.slice(0, 200), ...ctx.log }); res.save();
await browser.close(); process.exit(n > 0 ? 0 : 1);
