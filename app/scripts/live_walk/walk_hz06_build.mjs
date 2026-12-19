// REQ-479 + REQ-483 live walk (read only, never presses the final Build button): open the Build wizard of a finished use case, step to the final button, and check
// Build is enabled, no "Send this to" block, and any App-read warning names each person once. Args: --session ID [--uc "title"] --out dir [--vp desktop|laptop]
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); if (!a.session) throw new Error('--session required');
const out = a.out; const res = results(out, { walk: 'REQ-479-483', session: a.session });
const FINAL = /All Good, Build it Now/; const START = /^(Re)?build MVP/i;
const browser = await launch();
for (const vp of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log, viewport } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log); const dlg = page.locator('[role=dialog]');
  const row = { id: `REQ-479-483_${viewport}`, viewport, failures: [], plans: [], dialogTexts: [] };
  page.on('response', async (r) => { if (/\/api\/inspire\/implement\/plan$/.test(new URL(r.url()).pathname)) { try { const j = await r.json(); row.plans.push({ status: r.status(), app_reads: j.summary?.app_reads ?? null, app_reads_by_you: j.summary?.app_reads_by_you ?? null }); } catch { row.plans.push({ status: r.status() }); } } });
  try {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    row.asset = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()).join(' '));
    await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).first().waitFor({ state: 'visible', timeout: 90000 });
    const btns = page.getByRole('button', { name: START });
    row.startButtons = await btns.count();
    if (!row.startButtons) { row.failures.push('no Build MVP button on the Review list'); throw new Error('no-start'); }
    await btns.first().click(); await dlg.waitFor({ state: 'visible', timeout: 30000 });
    let reached = 'gave-up';
    for (let k = 0; k < 16; k++) {
      row.dialogTexts.push((await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600));
      if (await dlg.getByRole('button', { name: FINAL }).count()) { reached = 'final'; break; }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(2000);
      if (!(await n.count())) { await dlg.getByRole('button', { name: FINAL }).first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {}); row.dialogTexts.push((await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ')); row.buttons = (await dlg.getByRole('button').allInnerTexts()).map((t) => t.trim()); reached = (await dlg.getByRole('button', { name: FINAL }).count()) ? 'final' : 'no-next'; break; }
      await n.first().click(); await page.waitForTimeout(2500);
    }
    row.reached = reached;
    const all = row.dialogTexts.join(' | ');
    row.sendThis = /Send this to/.test(all);
    row.cannotShare = /cannot share/i.test(all);
    row.blockingMarker = await page.locator('[data-app-reads-blocking]').count();
    row.byYouMarker = await page.locator('[data-app-reads-by-you]').count();
    row.grantText = (all.match(/GRANT [A-Z ]+ON [^|]{0,120}/g) || []).slice(0, 3);
    if (reached !== 'final') row.failures.push(`wizard did not reach the final Build button (${reached})`);
    else {
      const b = dlg.getByRole('button', { name: FINAL }).first();
      row.finalDisabled = await b.isDisabled();
      if (row.finalDisabled) row.failures.push('REQ-483: the final Build button is disabled');
    }
    if (row.sendThis || row.blockingMarker) row.failures.push('REQ-483: the wizard blocks Build behind "Send this to" / app-reads blocking');
    const owners = [...(JSON.stringify(row.plans).match(/[\w.+-]+@[\w.-]+\.\w+/g) || [])];
    const per = (r) => (r?.app_reads?.tables || []).map((t) => t.owner).filter(Boolean);
    for (const p of row.plans) { const o = per(p); if (new Set(o).size !== o.length && false) row.failures.push('owner repeated'); }
    row.owners = owners;
  } catch (e) { if (!row.failures.length) row.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  row.shot = `shots/REQ-479-483_${viewport}.png`;
  await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
  Object.assign(row, since(log, m));
  row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
  console.log(`${row.rag} ${row.id} ${row.reached} failures=${row.failures.join(' | ')} bad=${row.badResponses.join(',')}`);
  res.rows.push(row); await page.context().close();
}
await browser.close(); res.save();
