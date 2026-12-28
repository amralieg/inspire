// hz27: scan the finished runs of the App and report, per run, how many use-case rows offer "Edit value" (a value exists), "Calculate value" (enabled), and how many "$" values the list shows; a row walk needs one with values.
import { launch, openContext, settle, results, args } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'hz27_pick' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const base = process.env.WALK_APP.replace(/\/$/, '');
const max = Number(a.max || 40);
// hz27r7: root cause of the five failed picks: re-loading #/runs per candidate shows a partly loaded Finished list (finN 140 then 1), so the click scan ended after one row. One load of #/runs now captures the runs list and the value totals the page itself reads, candidates come from those two replies, and each is opened by its route.
const seen = { runs: null, totals: null };
page.on('response', async (r) => {
  const u = r.url();
  try {
    if (/\/api\/inspire\/value\/totals/.test(u)) seen.totals = await r.json();
    else if (/\/api\/inspire\/runs/.test(u) && !/value/.test(u)) seen.runs = await r.json();
  } catch { /* not json */ }
});
await page.goto(`${base}/#/runs`, { waitUntil: 'domcontentloaded' });
await settle(page, 12000);
const runs = seen.runs?.runs || [];
const vals = [...(seen.totals?.runs || []), ...(seen.totals?.more_runs || [])];
console.log('API', JSON.stringify({ runs: runs.length, valued: vals.length, runKeys: Object.keys(runs[0] || {}).slice(0, 12), valKeys: Object.keys(vals[0] || {}).slice(0, 12), runValueKeys: Object.keys(vals[0]?.run_value || {}).slice(0, 12) }));
const done = new Set(runs.filter((r) => ['done', 'finished', 'completed'].includes(String(r.status))).map((r) => String(r.session_id)));
const cand = vals.filter((v) => (!done.size || done.has(String(v.session_id))) && v.run_value).sort((x, y) => Number(y.run_value.total_usd ?? y.run_value.value_usd ?? 0) - Number(x.run_value.total_usd ?? x.run_value.value_usd ?? 0)).map((v) => String(v.session_id));
console.log('CANDIDATES', JSON.stringify({ done: done.size, cand: cand.length, first: cand.slice(0, 5) }));
const sessions = [];
for (const sid of cand.slice(0, max)) {
  await page.goto(`${base}/#/review/${sid}`, { waitUntil: 'domcontentloaded' });
  await settle(page, 6000);
  sessions.push(sid);
  const info = await page.evaluate(() => {
    const t = document.body.innerText;
    const btn = (re) => [...document.querySelectorAll('button')].filter((b) => re.test(b.innerText.trim())).map((b) => !b.disabled).length;
    return { edit: btn(/^Edit value/), calc: btn(/^\+?\s*Calculate value/), money: (t.match(/\$\d[\d,.]*\s*[KMB]?/g) || []).length, title: t.slice(0, 0) };
  });
  console.log('PICK', `${sid} ${JSON.stringify(info)}`); res.rows.push({ id: `PICK_${sessions.length}`, sid, ...info }); res.save();
  if (info.calc > 0 && info.money >= 3) { console.log('PICKED', sid); break; }
}
if (!sessions.length) console.log('PICKEND', JSON.stringify({ runs: runs.length, valued: vals.length }));
await browser.close();
