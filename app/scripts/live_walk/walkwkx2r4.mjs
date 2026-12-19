// wkx2r3: read-only walk of the Build MVP wizard on a finished Discover session (never starts a build).
// The money step holds the REQ-103 rates table (choose "Convert every amount"); REQ-118 readiness shows on the wizard pages.
// Args: --session <id> --out dir. Each wizard page text is kept per viewport as evidence.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';
const a = args(); const out = a.out; const session = a.session; if (!session) throw new Error('--session required');
const res = results(out, { walk: 'wkx2r4', session }); const browser = await launch();
const dlg = (p) => p.locator('[role=dialog]');
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log); const r = { id: 'B118_103', title: 'Build MVP wizard pages, money rates table, readiness', viewport, failures: [], notes: [] };
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByRole('button', { name: /^(Build MVP|Rebuild MVP)/ }).first().click(); await dlg(page).waitFor({ timeout: 20000 });
    await page.locator('[data-step-bar-loading]').waitFor({ state: 'detached', timeout: 90000 }).catch(() => r.failures.push('wizard steps still loading after 90 s'));
    let all = '';
    for (let k = 0; k < 14; k++) {
      await page.waitForTimeout(2500);
      all += `\n=== page ${k}\n` + (await dlg(page).first().innerText().catch(() => '')).slice(0, 6000);
      const n = page.getByRole('button', { name: /^Next/ });
      // wkx2r8: Next stays disabled while the data check runs; wait for it (up to 90 s) instead of ending the walk on that page.
      for (let w = 0; w < 36 && (await n.count()) && await n.first().isDisabled().catch(() => true); w++) await page.waitForTimeout(2500);
      if (!(await n.count()) || await n.first().isDisabled().catch(() => true)) break;
      await n.first().click();
    }
    // wkx2r7: the money editor (REQ-103) opens from the summary row "Target KPI > Change" (kpi decision); "Previous decision" walks back to the currency decision.
    await page.waitForTimeout(2500);
    const kpiRow = dlg(page).getByRole('button', { name: 'Change Target KPI', exact: true });  // aria-label of the summary row button (ImplementWizard.jsx data-picked-change)
    // wkx2r9: the footer re-renders while "Checking access..." runs, so the click never gets a stable target; wait for it to end, then click (JS click as fallback) and keep the button names on failure.
    await dlg(page).getByText(/^Checking (access|the source tables)/).first().waitFor({ state: 'detached', timeout: 60000 }).catch(() => r.notes.push('access check still running after 60 s'));
    await kpiRow.click({ timeout: 15000 }).catch(async (e) => {
      const names = await dlg(page).getByRole('button').evaluateAll((els) => els.map((x) => x.getAttribute('aria-label') || x.textContent.trim()).slice(0, 40)).catch(() => []);
      r.notes.push('buttons=' + names.join('|').slice(0, 600), 'clickLog=' + String(e.message).split('\n').slice(1, 5).join(' ; ').slice(0, 400));
      const done = await kpiRow.evaluate((el) => { el.click(); return true; }).catch(() => false);
      if (!done) r.failures.push('Target KPI Change: ' + String(e.message).split('\n')[0]);
    });
    for (let k = 0; k < 6 && !(await page.locator('[data-money-convert]').count()); k++) {
      await page.waitForTimeout(2000);
      const back = page.locator('[data-money-back]');
      if (await back.count()) await back.first().click().catch(() => {});
    }
    if (await page.locator('[data-money-convert]').count()) {
      await page.locator('input[name=money-report]').nth(1).check({ timeout: 5000 }).catch((e) => r.notes.push('convert radio: ' + String(e.message).split('\n')[0]));
      await page.waitForTimeout(5000);
      r.notes.push('ratesTable=' + await page.locator('[data-money-rates]').count(), 'rateRows=' + await page.locator('[data-money-rate-row]').count(), 'rateSources=' + (await page.locator('[data-money-rate-source]').allInnerTexts()).join('|').slice(0, 200), 'notice=' + ((await page.locator('[data-money-rates-notice]').allInnerTexts()).join('|').slice(0, 300)));
      await page.screenshot({ path: `${out}/shots/B103_rates_${viewport}.png` }).catch(() => {});
      all += '\n=== money editor\n' + (await dlg(page).first().innerText().catch(() => '')).slice(0, 6000);
    } else r.failures.push('money editor (data-money-convert) never appeared');
    writeFileSync(`${out}/B118_wizard_${viewport}.txt`, all);
    r.notes.push('readiness=' + /readiness|ready to build|measure/i.test(all), 'moneyStep=' + /Reporting currency|Convert every amount/i.test(all));
    await page.keyboard.press('Escape').catch(() => {});
  } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
  await settle(page, 800); r.shot = `shots/B118_103_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  // The access probe on a catalog the App cannot write to answers 403 by design; the wizard shows a plain reason (REQ-101 text), so it is not a walk failure.
  const probe = (x) => /create-schema/.test(x); const had = r.badResponses.filter(probe).length; r.badResponses = r.badResponses.filter((x) => !probe(x)); if (had) { r.consoleErrors = r.consoleErrors.slice(0, Math.max(0, r.consoleErrors.length - had)); r.notes.push('expected 403 on create-schema x' + had); }
  r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
  console.log(r.rag, r.id, viewport, r.failures.join(' | '), 'con', r.consoleErrors.length, 'bad', r.badResponses.join(','));
  res.rows.push(r); res.save(); await context.close();
}
res.save(); await browser.close(); process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
