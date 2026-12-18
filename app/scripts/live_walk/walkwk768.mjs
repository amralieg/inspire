// wk768 (REQ-768): on a finished run's Use cases page, Calculate value on one use case (Recalculate when the run already valued it),
// then Edit value: every formula input either names a record count / column read from the data, or is labelled assumed; no flat 1,000,000.
// Usage: --session <run id> [--noalc] (--noalc skips the recalculation and only opens Edit value). One screenshot per viewport: shots/WK768_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const FLAT = /(^|[^\d,.])(1,000,000|1000000|1\.0M|\$1M)([^\d]|$)/;
const dlg = (page) => page.locator('[role=dialog]');
// the lines of "How did I calculate it": one per part, "<part>: <input> × <input> = <amount>"
export function inputsOf(panelText) {
  const after = (panelText.split(/How did I calculate it/i)[1] || '').split(/\n/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const line of after) {
    if (/^(Keep this number|Let me add manually|History|Recalculate|Save|Close)$/.test(line)) break;
    const m = /^[^:]+:\s*(.*?)\s*=\s*\S+.*$/.exec(line);
    if (m) for (const i of m[1].split(' × ')) out.push(i.trim());
  }
  return out;
}
export const isAssumed = (t) => /assumed/i.test(t);
export const isData = (t) => !isAssumed(t) && /\b(records?|rows?|columns?|read from)\b/i.test(t);
async function stepThrough(page, finalName) {
  for (let k = 0; k < 14; k++) {
    const fin = dlg(page).getByRole('button', { name: finalName });
    if (await fin.count()) {
      for (const c of await dlg(page).getByRole('checkbox').all()) if (!(await c.isChecked().catch(() => true))) await c.check().catch(() => {});
      await page.waitForTimeout(1500);
      return fin.first();
    }
    const n = dlg(page).getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    await n.first().click(); await page.waitForTimeout(2500);
  }
  throw new Error(`never reached ${finalName}`);
}
export const spec = {
  id: 'WK768', title: 'Edit value: formula inputs name the data read or are marked assumed', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const notes = (globalThis.__wk768 = {});
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    const calc = page.getByRole('button', { name: /^Calculate value/ });
    const edit = page.locator('[data-value-edit]');
    if (!a.noalc) {
      // Calculate value on the first row that offers it; else open Edit value and Recalculate
      if (await calc.count()) await calc.first().click(); else await edit.first().click();
      await dlg(page).first().waitFor({ timeout: 20000 });
      const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
      if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
      const acc = await stepThrough(page, /^Accept and save$/);
      await acc.click();
      await dlg(page).getByRole('button', { name: /^Close$/ }).waitFor({ timeout: 120000 });
      notes.calculated = true;
      await page.waitForTimeout(1500);
      await dlg(page).getByRole('button', { name: /^Close$/ }).click();
      await page.waitForTimeout(2000);
    }
    await edit.first().waitFor({ timeout: 30000 });
    notes.editCount = await edit.count();
    await edit.first().click();
    await page.locator('[data-value-edit-panel]').first().waitFor({ timeout: 20000 });
    notes.panel = (await page.locator('[data-value-edit-panel]').first().innerText()).replace(/\r/g, '');
    notes.inputs = inputsOf(notes.panel);
  },
  async expect(page, a) {
    const c = checks(); const n = globalThis.__wk768 || {};
    const inputs = n.inputs || [];
    c.ok(!a.noalc ? n.calculated === true : true, 'the calculation did not finish (no Accept and save)');
    c.ok(inputs.length > 0, 'no formula inputs found in Edit value: ' + (n.panel || '').replace(/\s+/g, ' ').slice(0, 300));
    c.ok(inputs.some(isData), 'no input names a record count or column read from the data: ' + JSON.stringify(inputs));
    const bad = inputs.filter((t) => !isData(t) && !isAssumed(t));
    c.ok(!bad.length, 'inputs neither read from data nor labelled assumed: ' + JSON.stringify(bad));
    c.ok(!FLAT.test(n.panel || ''), 'Edit value shows a flat 1,000,000');
    console.log('WK768 INPUTS ' + JSON.stringify(inputs));
    console.log('WK768 PANEL ' + (n.panel || '').replace(/\s+/g, ' ').slice(0, 1500));
    return c.failures;
  },
};
main(spec, import.meta.url);
