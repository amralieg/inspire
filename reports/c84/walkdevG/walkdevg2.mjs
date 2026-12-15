// C84 walkdevG pass 2: value wizard on a valued use case (Edit value -> Recalculate, never Accept). Usage: --session <run id>
import * as lib from './walklib.mjs';
const a = lib.args(); const out = a.out; const session = a.session;
const res = lib.results(out, { walk: 'walkdevG2' });
const browser = await lib.launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const dlg = page.locator('[role=dialog]');
  const dt = async () => ((await dlg.count()) ? (await dlg.first().innerText()).replace(/\s+/g, ' ') : '');
  const r = { id: `VALWIZ_${viewport}`, notes: [], failures: [] };
  try {
    await page.goto(`${lib.APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' }); await lib.settle(page, 4000);
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    r.notes.push('review footer/disclaimer elems ' + await page.locator('[data-value-disclaimer]').count());
    await page.getByRole('button', { name: /^Edit value$/ }).first().click(); await dlg.first().waitFor(); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/shots/VAL01_edit_${viewport}.png` });
    r.notes.push('edit dialog disclaimers ' + await page.locator('[data-value-disclaimer]').count());
    await dlg.getByRole('button', { name: /^Recalculate$/ }).click();
    const t0 = Date.now(); let reading = false, spin = false;
    for (let i = 0; i < 12; i++) { await page.waitForTimeout(500); const t = await dt(); if (/Reading your data to plan the value/.test(t)) { reading = true; spin = (await dlg.locator('svg.animate-spin').count()) > 0; await page.screenshot({ path: `${out}/shots/REQ-482_reading_${viewport}.png` }); break; } }
    r.notes.push(`reading text seen=${reading} spinner=${spin} after ${Date.now() - t0}ms`);
    const seen = [];
    for (let k = 0; k < 10; k++) {
      const n = dlg.getByRole('button', { name: /^Next/ }).first();
      for (let w = 0; w < 40 && (await n.isDisabled().catch(() => true)); w++) await page.waitForTimeout(2000);
      const t = await dt(); seen.push(t.slice(0, 700));
      await page.screenshot({ path: `${out}/shots/VAL_step${k}_${viewport}.png` });
      r.notes.push(`step${k} formula-line=${await dlg.locator('[data-formula-line]').count()} amount-box=${await dlg.locator('[data-kind-amount]').count()} disclaimer=${await dlg.locator('[data-value-disclaimer]').count()}`);
      if (!(await n.count()) || (await n.isDisabled().catch(() => true))) break;
      await n.click(); await page.waitForTimeout(2500);
    }
    r.notes.push('steps text: ' + JSON.stringify(seen));
    r.notes.push('formula lines: ' + JSON.stringify(await dlg.locator('[data-formula-line]').allInnerTexts()));
    r.notes.push('disclaimer texts: ' + JSON.stringify(await page.locator('[data-value-disclaimer]').allInnerTexts()));
  } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 200)); }
  Object.assign(r, log); r.rag = r.failures.length ? 'FAIL' : 'PASS';
  console.log(r.rag, r.id, r.failures.join('|'), JSON.stringify(r.notes).slice(0, 5000), 'bad=' + log.badResponses.join(','), 'con=' + log.consoleErrors.length);
  res.rows.push(r); res.save(); await context.close();
}
await browser.close(); res.save();
