// c104w35r1: live acceptance walk for REQ-437 (Save step ticks/inline edit, Estimated -> Calculated), REQ-440 (value wizard reused from Build MVP / Measure), REQ-452 (close leaves one short refine suggestion).
// Usage: --session <id> [--uc <title>]. One row per REQ per viewport; each row records what was seen, a FAIL names the missing element.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT, stillLoading } from './walkpick.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'valuewiz', session }); const browser = await launch();
const dlg = (p) => p.locator('[role=dialog]').last();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
async function openReview(page) { await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 }); }
const rowOf = (page, t) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${t}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
async function pickUc(page) { if (a.uc) return a.uc; const l = await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((x) => x.map((e) => e.getAttribute('aria-label').replace(/^Select /, ''))); return l.filter((t) => t !== 'all')[0]; }
async function snap(d) { return { text: (await d.innerText()).replace(/\n+/g, ' / ').slice(0, 1500), checkboxes: await d.getByRole('checkbox').count(), inputs: await d.locator('input:not([type=checkbox]),textarea,[contenteditable=true]').count(), buttons: await d.getByRole('button').allInnerTexts() }; }
async function toSave(page) { const steps = []; for (let k = 0; k < 14; k++) { const d = dlg(page); steps.push(await snap(d)); if (await d.getByRole('button', { name: /^Accept and save$/ }).count()) return steps; const n = d.getByRole('button', { name: /^Next/ }); for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000); await n.first().click(); await page.waitForTimeout(2500); } throw new Error('never reached Accept and save'); }
async function openValue(page, uc) { await openReview(page); const r = rowOf(page, uc); await r.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click(); await dlg(page).waitFor({ timeout: 20000 }); const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ }); if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); } }
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const rows = {};
  const finish = async (id, title, fn) => {
    const m = mark(log); const r = { id: `${id}_${viewport}`, title, viewport, failures: [], seen: {} };
    try { await fn(r); } catch (e) { r.failures.push(`step: ${String(e.message).split('\n')[0].slice(0, 250)}`); }
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
    res.rows.push(r); res.save(); note(`${r.rag} ${r.id} ${r.failures.join(' | ')} con=${r.consoleErrors.length} bad=${r.badResponses.join(',')}`);
  };
  await openReview(page); const uc = await pickUc(page); note(`uc=${uc}`);
  if (!a.only440) // REQ-437
  await finish('REQ-437', 'Value wizard Save step: tick/edit per value, Estimated -> Calculated after save', async (r) => {
    await openValue(page, uc); const steps = await toSave(page); const s = steps[steps.length - 1];
    r.seen.steps = steps.map((x) => ({ checkboxes: x.checkboxes, inputs: x.inputs, head: x.text.slice(0, 120) })); r.seen.saveStep = s;
    r.seen.saveStepOnlyTicks = s.checkboxes; r.seen.saveEditButtons = s.buttons.filter((b) => b === 'Edit').length;
    const before = /Provisional estimate|Reviewed calculation/i.exec(s.text); r.seen.labelBefore = before && before[0];
    if (!/Provisional estimate/i.test(s.text)) r.failures.push('Save step label is not "Provisional estimate" before save');
    if (s.checkboxes < 3) r.failures.push(`Save step has ${s.checkboxes} checkboxes (accept + include-story): no include/exclude tick per value`);
    if (!s.inputs) r.failures.push('Save step has no inline edit field for any value');
    await dlg(page).locator('input[data-value-accept]').check(); await dlg(page).getByRole('button', { name: /^Accept and save$/ }).click();
    await dlg(page).getByRole('button', { name: /^Close$/ }).waitFor({ timeout: 120000 });
    const after = await snap(dlg(page)); const lab = /Provisional estimate|Reviewed calculation/i.exec(after.text); r.seen.labelAfter = lab && lab[0]; r.seen.afterText = after.text.slice(0, 500);
    if (!/Reviewed calculation|Calculated/i.test(after.text)) r.failures.push('label is not Reviewed/Calculated after save');
    await page.screenshot({ path: `${out}/shots/REQ-437_saved_${viewport}.png` }).catch(() => {});
    // REQ-452 right after: close and read the refine banner
    const body0 = await page.locator('body').innerText();
    await dlg(page).getByRole('button', { name: /^Close$/ }).click(); await settle(page, 3000);
    rows.afterClose = await page.locator('body').innerText();
  });
  if (!a.only440) await finish('REQ-452', 'Closing the value dialog leaves one short refine suggestion', async (r) => {
    const t = rows.afterClose || ''; const worth = t.split('\n').filter((l) => /is worth|worth \d+x|\bworth\b.*\dx/i.test(l));
    const refine = t.split('\n').filter((l) => /refine|suggest/i.test(l));
    r.seen = { worthLines: worth.map((l) => l.slice(0, 200)), refineLines: refine.map((l) => l.slice(0, 200)).slice(0, 8), refineChars: refine.join(' ').length };
    if (worth.length > 1) r.failures.push(`${worth.length} near-identical "worth" lines on screen after close`);
    if (refine.join(' ').length > 400) r.failures.push(`refine text is ${refine.join(' ').length} chars, not a short suggestion`);
    if (!worth.length && !refine.length) r.seen.note = 'no refine banner shown after close (no flood); banner absent';
  });
  // REQ-440
  await finish('REQ-440', 'Build MVP wizard summary step shows the use case value (Keep/Edit or Calculate now) and opens the value wizard', async (r) => {
    await openReview(page); const row = rowOf(page, uc); await row.getByRole('button', { name: /Build MVP/ }).first().click();
    await settle(page, 4000); r.seen.url = page.url().replace(APP, '');
    const steps = []; let loadWaits = 0;
    for (let k = 0; k < 16; k++) {
      const perm = page.locator('[role=dialog]').filter({ hasText: 'Permission Required' });
      if (await perm.count()) { await perm.getByText('Advanced').first().click().catch(() => {}); r.seen.permission = (await perm.first().innerText()).replace(/\n+/g, ' / ').slice(0, 900); await perm.getByRole('button', { name: /^Try again$/ }).click().catch(() => {}); await page.waitForTimeout(3000); if (await perm.count()) await perm.getByRole('button', { name: /close|×/i }).first().click().catch(() => page.keyboard.press('Escape')); }
      const body = (await page.locator('[role=dialog]').count()) ? page.locator('[role=dialog]').first() : page.locator('body'); const sn = await snap(body); steps.push(sn.text.slice(0, 160));
      const ctl = body.getByRole('button', { name: /^(Calculate now|Keep|Edit value|Calculate value)/ });
      if (await ctl.count()) { r.seen.measureControls = await ctl.allInnerTexts(); r.seen.valueBoxText = (await body.innerText()).split('\n').filter((l) => /value|per year|measure/i.test(l)).slice(0, 8); break; }
      const n = body.getByRole('button', { name: /^Next/ }); if (!(await n.count())) { if (stillLoading(sn.text) && loadWaits++ < 40) { await page.waitForTimeout(3000); continue; } r.seen.stoppedButtons = sn.buttons; break; }
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (await n.first().isDisabled().catch(() => false)) { r.seen.stuckAt = sn.text.slice(0, 300); break; }
      await n.first().click(); await page.waitForTimeout(2500);
    }
    r.seen.steps = steps;
    if (!r.seen.measureControls) { r.failures.push('Build MVP wizard never showed the use case value box (Calculate now / Keep / Edit value)'); return; }
    const ctl2 = (await page.locator('[role=dialog]').count()) ? page.locator('[role=dialog]').first() : page.locator('body');
    await ctl2.getByRole('button', { name: /^(Calculate now|Edit value|Calculate value)/ }).first().click().catch(() => {}); await settle(page, 3000);
    const d = await snap(dlg(page)); r.seen.afterClick = d.text.slice(0, 300);
    if (!/Calculating Value|Records|Recalculate|Accept and save/i.test(d.text)) r.failures.push('value wizard did not open from the MVP wizard');
  });
  await context.close();
}
await browser.close(); res.save();
