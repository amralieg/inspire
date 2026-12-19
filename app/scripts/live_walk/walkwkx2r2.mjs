// wkx2r2: read-only walk on a finished Discover session. V103 rates in the value dialog, D077 Overview > Documents, B118 Build MVP wizard first pages (never starts a build).
// Args: --session <id> --out dir. Texts are kept per row and viewport as evidence.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';
const a = args(); const out = a.out; const session = a.session; if (!session) throw new Error('--session required');
const res = results(out, { walk: 'wkx2r2', session }); const browser = await launch();
const dlg = (p) => p.locator('[role=dialog]'); const body = (p) => p.locator('body').innerText();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const snap = async (id, title, fn) => {
    const m = mark(log); const r = { id, title, viewport, failures: [], notes: [] };
    try { await fn(r); } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
    await settle(page, 800); r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m)); writeFileSync(`${out}/${id}_${viewport}.txt`, (await body(page)).slice(0, 8000));
    r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
    console.log(r.rag, id, viewport, r.failures.join(' | '), 'con', r.consoleErrors.length, 'bad', r.badResponses.join(','));
    res.rows.push(r); res.save(); return r;
  };
  const openReview = async () => { await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 }); };
  await snap('V103_rates', 'Value dialog pages: rates table and offline note', async (r) => {
    await openReview();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click(); await dlg(page).waitFor({ timeout: 20000 });
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ }); if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    let all = '';
    for (let k = 0; k < 8; k++) {
      all += `\n=== page ${k}\n` + (await dlg(page).innerText()); writeFileSync(`${out}/V103_dialog_${viewport}.txt`, all);
      const n = dlg(page).getByRole('button', { name: /^Next/ }); if (!(await n.count())) break;
      for (let w = 0; w < 20 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (await n.first().isDisabled().catch(() => false)) break; await n.first().click(); await page.waitForTimeout(2500);
    }
    r.notes.push('rates=' + /rate/i.test(all), 'AED=' + /AED/.test(all), 'offline=' + /offline|saved average/i.test(all));
    if (!/rate/i.test(all)) r.failures.push('no rates table text in the value dialog pages');
    await page.screenshot({ path: `${out}/shots/V103_last_${viewport}.png` }).catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
  });
  await snap('D077_docs', 'Overview > Documents panel buttons', async (r) => {
    await openReview(); await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
    const btns = await page.getByRole('button').allInnerTexts(); r.notes.push('buttons=' + btns.map((s) => s.trim()).filter(Boolean).join('|').slice(0, 800));
    r.notes.push('strategyBtn=' + (await page.getByRole('button', { name: /Create strategy document/i }).count()), 'catalogBtn=' + (await page.getByRole('button', { name: /Create use case catalog/i }).count()));
    r.notes.push('files=' + (await page.locator('[data-doc-file]').count()));
  });
  await snap('B118_build', 'Build MVP wizard first pages (not started)', async (r) => {
    await openReview(); await page.getByRole('button', { name: /^(Build MVP|Rebuild MVP)/ }).first().click(); await dlg(page).waitFor({ timeout: 20000 });
    let all = '';
    for (let k = 0; k < 8; k++) { all += `\n=== page ${k}\n` + (await dlg(page).innerText()); const n = dlg(page).getByRole('button', { name: /^Next/ }); if (!(await n.count()) || await n.first().isDisabled().catch(() => true)) break; await n.first().click(); await page.waitForTimeout(2500); }
    writeFileSync(`${out}/B118_dialog_${viewport}.txt`, all); r.notes.push('readiness=' + /readiness|measure/i.test(all));
    await page.keyboard.press('Escape').catch(() => {});
  });
  await context.close();
}
res.save(); await browser.close(); process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
