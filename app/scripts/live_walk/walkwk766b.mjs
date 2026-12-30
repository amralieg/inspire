// wk766b (REQ-769, REQ-770) on a finished run's Use cases page. One screenshot per REQ per viewport: shots/REQ-<n>_<viewport>.png.
// Usage: --session <run id>. Selectors come from the frontend code: header checkbox aria-label "Select all" (ResultsPage), bulk bar button
// "Calculate value for N" (ValueBulkBar), the dialog role=dialog aria-label "Calculate value" with radios and the confirm "Calculate N"
// (BulkCalculateDialog), the run box [data-value-run-progress] with [data-value-run-total] and [data-value-bg] [role=progressbar] (valueBulkRun.jsx),
// the name Edit button title "Rename this use case" and the value Edit button [data-value-edit] (both className EDIT_BTN, UseCaseNameEditor.jsx).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';

const money = (t) => {
  const m = String(t || '').match(/([\d,.]+)\s*([KMB])?/i);
  if (!m) return null;
  return Number(m[1].replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1);
};
const box = (loc) => loc.count().then((n) => (n ? loc.evaluate((e) => {
  const r = e.getBoundingClientRect(), s = getComputedStyle(e);
  return { w: Math.round(r.width), h: Math.round(r.height), pad: s.padding, radius: s.borderRadius, color: s.color, cls: e.className.includes('p-[5px]') };
}) : null));

export const spec = {
  id: 'WK766B', title: 'Use cases page: bulk value calculate progress and Edit control match', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const vp = `${page.viewportSize().width}x${page.viewportSize().height}`;
    const shot = (req) => page.screenshot({ path: `${a.out}/shots/${req}_${vp}.png` }).catch(() => {});
    const n = (globalThis.__wk = { vp });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 1500000 });
    // REQ-769: tick every use case with the header checkbox, then Calculate value for N.
    await page.getByRole('checkbox', { name: 'Select all', exact: true }).first().check();
    const open = page.getByRole('button', { name: /^Calculate value for \d+/ }).first();
    await open.waitFor({ timeout: 240000 }); // the button reads "A value run is going" while the automatic run works
    n.openLabel = (await open.innerText()).trim();
    await open.click();
    // Some already have a value: the dialog asks which ones. Pick "All N" so every row is calculated again, then press its confirm button "Calculate N".
    const dlg = page.getByRole('dialog', { name: 'Calculate value' });
    n.dialog = await dlg.waitFor({ timeout: 5000 }).then(() => true, () => false);
    if (n.dialog) {
      await dlg.getByRole('radio').nth(1).check();
      n.confirm = (await dlg.getByRole('button', { name: /^Calculate \d+$/ }).innerText()).trim();
      await dlg.getByRole('button', { name: /^Calculate \d+$/ }).click();
    }
    const run = page.locator('[data-value-run-progress]');
    n.runBox = await run.first().waitFor({ timeout: 30000 }).then(() => true, () => false);
    const series = (n.series = []);
    for (let i = 0; i < 80; i++) {
      const total = money(await page.locator('[data-value-run-total]').first().innerText().catch(() => ''));
      const bar = page.locator('[data-value-bg] [role=progressbar]').first();
      const now = Number(await bar.getAttribute('aria-valuenow').catch(() => null));
      const max = Number(await bar.getAttribute('aria-valuemax').catch(() => null));
      const label = (await page.locator('[data-value-run-label]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 80);
      series.push({ t: i * 3, total, now, max, label });
      if (i === 1) await shot('REQ-769');
      if (!n.runBox) break;
      if (await page.getByRole('button', { name: 'Dismiss' }).first().isVisible().catch(() => false)) break;
      await page.waitForTimeout(3000);
    }
    await shot('REQ-769_end');
    // REQ-770: the use case name Edit button next to a calculated value Edit button.
    const nameEdit = page.locator('button[title="Rename this use case"]').first();
    const valEdit = page.locator('[data-value-edit]').first();
    n.nameBox = await box(nameEdit); n.valueBox = await box(valEdit);
    await valEdit.scrollIntoViewIfNeeded().catch(() => {});
    await shot('REQ-770');
  },
  async expect() {
    const c = checks(); const n = globalThis.__wk || {};
    const s = n.series || [];
    const totals = s.map((x) => x.total).filter((v) => v != null);
    c.ok(n.runBox, 'REQ-769: the run box [data-value-run-progress] never appeared after the dialog confirm (' + JSON.stringify([n.openLabel, n.dialog, n.confirm]) + ')');
    c.ok(s.some((x) => x.max > 0), 'REQ-769: no progress bar with a maximum');
    c.ok(totals.length > 1 && totals[totals.length - 1] > totals[0], 'REQ-769: the total box does not grow ' + JSON.stringify(s.slice(0, 5)));
    const a = n.nameBox, b = n.valueBox;
    if (a && b) c.ok(a.w === b.w && a.h === b.h && a.pad === b.pad && a.radius === b.radius, 'REQ-770: Edit controls differ ' + JSON.stringify([a, b]));
    else c.ok(false, 'REQ-770: could not measure both Edit controls ' + JSON.stringify([a, b]));
    console.log('WK766B NOTES ' + JSON.stringify({ vp: n.vp, open: n.openLabel, confirm: n.confirm, dialog: n.dialog, nameBox: a, valueBox: b, series: s.filter((_, i) => i % 3 === 0).slice(0, 30) }).slice(0, 3500));
    return c.failures;
  },
};
main(spec, import.meta.url);
