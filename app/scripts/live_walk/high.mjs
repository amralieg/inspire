// walkhigh rows on a finished Discover session. --session ID. H2 Monitor shows the use cases; H1 Calculate value posts case-plan (not 400).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session; const vp = a.vp || 'desktop';
const res = results(out, { walk: 'high', session });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: vp });
const calls = [];
page.on('response', (r) => { const u = new URL(r.url()); if (/\/api\/inspire\/value\/case-plan|\/api\/workspace\/(list|export)/.test(u.pathname)) calls.push(`${r.request().method()} ${u.pathname} ${r.status()}`); });
const dlg = page.locator('[role=dialog]');
async function row(id, fn) {
  const m = mark(log); const r = { id, viewport: vp };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${vp}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); console.log(r.rag, id, vp, r.error || '', r.badResponses.join(','), 'con=' + r.consoleErrors.length, r.detail || '');
}
await row('C71-MONITOR-NOUC', async () => {
  await page.goto(`${APP}/#/monitor/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  const t = await page.locator('body').innerText(); writeFileSync(`${out}/monitor_${vp}.txt`, t);
  const empty = /No use cases produced/i.test(t); const cards = await page.locator('[data-use-case-row]').count();
  const n = Number((/(\d+) use cases?/i.exec(t) || [])[1] || 0);
  return { detail: `empty=${empty} rows=${cards} count=${n}`, rag: !empty && (cards > 0 || n > 0) ? 'PASS' : 'FAIL' };
});
await row('C70-CASEPLAN-400', async () => {
  const before = calls.length;
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  const btn = page.getByRole('button', { name: /^(Calculate value|Edit value|Edit)\b/ }).first(); await btn.scrollIntoViewIfNeeded(); await btn.click(); await dlg.first().waitFor({ timeout: 60000 });
  const rc = dlg.getByRole('button', { name: /^Recalculate$/ }); if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
  for (let k = 0; k < 14 && !calls.slice(before).some((c) => /case-plan/.test(c)); k++) {
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await n.count())) break; await n.first().click(); await page.waitForTimeout(3000);
  }
  const mine = calls.slice(before).filter((c) => /case-plan/.test(c));
  return { detail: mine.join(' ; '), calls: mine, rag: mine.length && mine.every((c) => !/ 400$/.test(c)) ? 'PASS' : 'FAIL' };
});
res.calls = calls; res.save(); await browser.close();
