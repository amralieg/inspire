// REQ-472 walk (fix472): every auto-calculated value on /#/review carries the LLM review (badge REVIEWED), after the value step re-ran.
// Usage: --session ID --expect index-HASH.js [--wait-ms 240000]. Opening /#/review as a person who may edit queues the use cases whose review failed or whose data changed
// (valueBulk.needsAutoValue); the walk waits for that background run, reloads, and counts the badge of every row. One screenshot per viewport named REQ-472_<viewport>.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'fix472' });
const browser = await launch();
const BADGE = /✓ REVIEWED|REVIEWED|PROVISIONAL|DATA CHANGED|MEASURED/;
const rowsOf = (page) => page.evaluate(() => [...document.querySelectorAll('input[type=checkbox][aria-label^="Select "]')].map((c) => {
  let e = c; for (let i = 0; i < 6 && e && !/REVIEWED|PROVISIONAL|DATA CHANGED|Per year/.test(e.innerText || ''); i++) e = e.parentElement;
  return { t: c.getAttribute('aria-label').replace(/^Select /, ''), x: ((e && e.innerText) || '').replace(/\s+/g, ' ').slice(0, 400) };
}));
async function collect(page) {
  await page.getByText(/^Show all \d+/).first().click().catch(() => {}); await settle(page, 3000);
  const seen = new Map();
  for (let k = 0; k < 60; k++) {
    for (const g of await rowsOf(page)) if (!seen.has(g.t)) seen.set(g.t, g.x);
    await page.mouse.wheel(0, 700); await page.waitForTimeout(500);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  return [...seen].map(([t, x]) => ({ t, badge: (x.match(/PROVISIONAL|DATA CHANGED|REVIEWED|MEASURED|Not estimated|Calculate value/) || ['none'])[0] }));
}
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  const m = mark(ctx.log);
  const row = { id: 'REQ-472', viewport };
  try {
    const html = await (await ctx.context.request.get(APP + '/')).text();
    row.servedAssets = [...new Set(html.match(/assets\/[A-Za-z0-9_.-]+\.js/g) || [])];
    row.hashMatch = !!a.expect && row.servedAssets.some((s) => s.includes(String(a.expect)));
    const puts = [];
    page.on('request', (r) => { if (r.method() === 'PUT' && /value\/answers/.test(r.url())) puts.push(r.url().split('use_case_id=')[1]?.split('&')[0] || '?'); });
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 5000);
    row.before = await collect(page);
    // wait for the background value run (the bar) to finish, at most --wait-ms
    const limit = Date.now() + Number(a['wait-ms'] || 240000);
    let last = -1; let still = 0;
    while (Date.now() < limit) {
      await page.waitForTimeout(5000);
      still = await page.locator('[data-value-calculating], [data-background-run], [role=progressbar]').count();
      if (puts.length === last && !still && puts.length >= 0 && Date.now() > limit - Number(a['wait-ms'] || 240000) + 20000) break;
      last = puts.length;
    }
    row.savesSent = puts.length;
    await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000);
    row.after = await collect(page);
    const n = (list, b) => list.filter((r) => r.badge === b).length;
    row.counts = { before: { total: row.before.length, reviewed: n(row.before, 'REVIEWED'), provisional: n(row.before, 'PROVISIONAL'), changed: n(row.before, 'DATA CHANGED') },
      after: { total: row.after.length, reviewed: n(row.after, 'REVIEWED'), provisional: n(row.after, 'PROVISIONAL'), changed: n(row.after, 'DATA CHANGED') } };
    await page.screenshot({ path: `${a.out}/shots/REQ-472_${viewport}.png` });
  } catch (e) { row.error = String(e.message).split('\n')[0].slice(0, 300); }
  Object.assign(row, since(ctx.log, m));
  res.rows.push(row); res.save();
  await ctx.context.close();
}
await browser.close();
