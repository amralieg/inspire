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
  const fin = page.getByText(/^Finished \(\d+\)/).first();
  // hz27r6: the list loads after the header; wait until the Finished count stops growing (max 30 s) so the Open buttons are all there
  let finN = 0, prev = -1;
  for (let k = 0; k < 15 && (finN !== prev || finN < 2); k++) { prev = finN; await page.waitForTimeout(2000); finN = Number(((await fin.innerText().catch(() => '')).match(/\d+/) || [0])[0]); }
  console.log('FINISHED', JSON.stringify({ i, finN, header: (await fin.innerText().catch(() => '')).slice(0, 40) })); // hz27r5: the Finished group is the last finN Open buttons; the first row of it is count - finN
  await fin.click().catch(() => {});
  await settle(page, 1500);
  const open = page.locator('button, a').filter({ hasText: /^Open$/ });
  const n = await open.count();
  const idx = n - finN + i; if (finN < 1 || idx < 0 || idx >= n) { console.log('PICKEND', JSON.stringify({ i, n, finN, idx })); break; }
  await open.nth(idx).click().catch((e) => console.log('CLICKFAIL', i, String(e).slice(0, 120)));
  await settle(page, 5000);
  const sid = (/#\/(?:review|run|runs|monitor)\/([^/?#]+)/.exec(page.url()) || [])[1] || '';
  if (!sid || sessions.includes(sid)) { console.log('SKIP', JSON.stringify({ i, n, finN, idx, url: page.url().replace(base, '') })); continue; }
  sessions.push(sid);
  const info = await page.evaluate(() => {
    const t = document.body.innerText;
    const btn = (re) => [...document.querySelectorAll('button')].filter((b) => re.test(b.innerText.trim())).map((b) => !b.disabled).length;
    return { edit: btn(/^Edit value/), calc: btn(/^\+?\s*Calculate value/), money: (t.match(/\$\d[\d,.]*\s*[KMB]?/g) || []).length, title: t.slice(0, 0) };
  });
  const line = `${i} ${sid} ${JSON.stringify(info)}`; console.log('PICK', line); res.rows.push({ id: `PICK_${i}`, sid, ...info }); res.save();
  if (info.calc > 0 && info.money >= 3) { console.log('PICKED', sid); break; } // hz27r4: first run with an enabled Calculate value and three or more $ values ends the scan
}
await browser.close();
