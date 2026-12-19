// hz27: scan the finished runs of the App and report, per run, how many use-case rows offer "Edit value" (a value exists), "Calculate value" (enabled), and how many "$" values the list shows; a row walk needs one with values.
import { launch, openContext, settle, results, args } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'hz27_pick' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const base = process.env.WALK_APP.replace(/\/$/, '');
const max = Number(a.max || 40);
const sessions = [];
for (let i = 0; i < max; i++) {
  await page.goto(`${base}/#/runs`, { waitUntil: 'domcontentloaded' });
  await settle(page, 5000);
  await page.getByText(/^Finished \(\d+\)/).first().click().catch(() => {});
  await settle(page, 1000);
  const open = page.locator('button, a').filter({ hasText: /^Open$/ });
  const n = await open.count();
  const idx = n - 1 - i; if (idx < 0) break;
  await open.nth(idx).click().catch(() => {});
  await settle(page, 5000);
  const sid = (/#\/(?:review|run|runs|monitor)\/([^/?#]+)/.exec(page.url()) || [])[1] || '';
  if (!sid || sessions.includes(sid)) continue; sessions.push(sid);
  const info = await page.evaluate(() => {
    const t = document.body.innerText;
    const btn = (re) => [...document.querySelectorAll('button')].filter((b) => re.test(b.innerText.trim())).map((b) => !b.disabled).length;
    return { edit: btn(/^Edit value/), calc: btn(/^\+?\s*Calculate value/), money: (t.match(/\$\d[\d,.]*\s*[KMB]?/g) || []).length, title: t.slice(0, 0) };
  });
  const line = `${i} ${sid} ${JSON.stringify(info)}`; console.log('PICK', line); res.rows.push({ id: `PICK_${i}`, sid, ...info }); res.save();
  if (info.calc > 0 && info.money >= 3) { console.log('PICKED', sid); break; } // hz27r4: first run with an enabled Calculate value and three or more $ values ends the scan
}
await browser.close();
