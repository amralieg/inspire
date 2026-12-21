// REQ-1389 cold-load timing: Review list (R01) and Value dialog (R03) at 1440x900 and 1280x800, bar 3000 ms.
// Usage: --session <id> [--runs 3] [--bar 3000]. Each viewport is a fresh browser context (cold: no cache, no storage).
// R01 = navigation start to the first use case row rendered. R03 = click on the row's value button to the dialog showing text.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, results, mark, since, settle, APP } from './walklib.mjs';

const a = args();
const out = a.out, session = a.session, BAR = Number(a.bar || 3000), RUNS = Number(a.runs || 3);
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walk1389', session, bar_ms: BAR });
const browser = await launch();
const UC_SELECT = /^Select (?!all$)/;
const median = (v) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  const m0 = mark(log);
  const r01 = [], r03 = [], api = [];
  page.on('response', (r) => { const u = new URL(r.url()); if (u.host === new URL(APP).host && /\/api\//.test(u.pathname)) api.push(`${r.status()} ${r.request().method()} ${u.pathname}`); });
  let shot01 = false, t0 = 0; const tl = [];
  // REQ-1389 diagnosis: every request of the cold load with its start and end offset from navigation start, so the slow leg is named.
  page.on('requestfinished', (rq) => { const u = new URL(rq.url()); if (u.host === new URL(APP).host && t0) tl.push(`${Date.now() - t0 - Math.round((rq.timing().responseEnd > 0 ? rq.timing().responseEnd - rq.timing().startTime : 0))}..${Date.now() - t0} ms ${rq.method()} ${u.pathname.split('/').pop() ? u.pathname : u.pathname}`); });
  for (let i = 0; i < RUNS; i++) {
    // cold: drop HTTP cache and storage between runs by going through about:blank and a fresh CDP cache clear
    const cdp = await ctx.context.newCDPSession(page);
    await cdp.send('Network.clearBrowserCache').catch(() => {});
    await page.goto('about:blank');
    tl.length = 0; t0 = Date.now();
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    r01.push(Date.now() - t0);
    writeFileSync(`${out}/timeline_${viewport}_${i}.txt`, tl.join('\n'));
    await settle(page, 1500);
    if (!shot01) { await page.screenshot({ path: `${out}/shots/R01_list_${viewport}.png` }); shot01 = true; }
    const btn = page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
    await btn.waitFor({ timeout: 30000 });
    const t1 = Date.now();
    await btn.click();
    const dlg = page.locator('[role=dialog]');
    await dlg.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => (document.querySelector('[role=dialog]')?.innerText || '').trim().length > 40, null, { timeout: 30000 });
    r03.push(Date.now() - t1);
    if (i === 0) await page.screenshot({ path: `${out}/shots/R03_value_${viewport}.png` });
    await page.keyboard.press('Escape').catch(() => {});
  }
  const bad = since(log, m0);
  const clean = !bad.consoleErrors.length && !bad.pageErrors.length && !bad.badResponses.length && !bad.failedRequests.length;
  for (const [id, v] of [['R01_list', r01], ['R03_value', r03]]) {
    const med = median(v), max = Math.max(...v);
    const rag = clean && max <= BAR ? 'PASS' : 'FAIL';
    res.rows.push({ id, viewport, runs_ms: v, median_ms: med, max_ms: max, bar_ms: BAR, rag, shot: `shots/${id === 'R01_list' ? 'R01_list' : 'R03_value'}_${viewport}.png`, ...bad,
      cause: rag === 'FAIL' ? (clean ? `max ${max} ms over the ${BAR} ms bar` : 'console/4xx/5xx in this viewport') : undefined });
    console.log(`${rag} ${id} ${viewport} runs=${v.join(',')} median=${med} max=${max} bar=${BAR} clean=${clean}`);
  }
  writeFileSync(`${out}/api_${viewport}.txt`, [...new Set(api)].join('\n'));
  await ctx.context.close();
  res.save();
}
await browser.close();
res.save();
