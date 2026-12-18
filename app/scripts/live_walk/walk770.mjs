// walk770 (REQ-770) on a finished run's Use cases page. One screenshot per REQ per viewport: shots/REQ-<n>_<viewport>.png.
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
  id: 'WK770', title: 'Use cases page: name Edit and value Edit share one face', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const vp = `${page.viewportSize().width}x${page.viewportSize().height}`;
    const shot = (req) => page.screenshot({ path: `${a.out}/shots/${req}_${vp}.png` }).catch(() => {});
    const n = (globalThis.__wk = { vp });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 1500000 });
    await page.locator('[data-value-edit]').first().waitFor({ timeout: 600000 });
    // REQ-770: the use case name Edit button next to a calculated value Edit button.
    const nameEdit = page.locator('button[title="Rename this use case"]').first();
    const valEdit = page.locator('[data-value-edit]').first();
    n.nameBox = await box(nameEdit); n.valueBox = await box(valEdit);
    await valEdit.scrollIntoViewIfNeeded().catch(() => {});
    await shot('REQ-770');
  },
  async expect() {
    const c = checks(); const n = globalThis.__wk || {};
    const a = n.nameBox, b = n.valueBox;
    if (a && b) c.ok(a.w === b.w && a.h === b.h && a.pad === b.pad && a.radius === b.radius, 'REQ-770: Edit controls differ ' + JSON.stringify([a, b]));
    else c.ok(false, 'REQ-770: could not measure both Edit controls ' + JSON.stringify([a, b]));
    console.log('WK770 NOTES ' + JSON.stringify({ vp: n.vp, nameBox: a, valueBox: b }).slice(0, 3500));
    return c.failures;
  },
};
main(spec, import.meta.url);
