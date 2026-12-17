// wk766 (REQ-768, REQ-769, REQ-770) on a finished run's Use cases page. One screenshot per REQ per viewport: shots/REQ-<n>_<viewport>.png.
// Usage: --session <run id>. REQ-766 (One by one Match mode) is reported by the writer of the result file.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const FLAT = /(^|[^\d,.])(1,000,000|1000000|1\.0M|\$1M)([^\d]|$)/;
export const spec = {
  id: 'WK766', title: 'Use cases page: value formula from data, bulk calculate progress, Edit control size', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const vp = `${page.viewportSize().width}x${page.viewportSize().height}`;
    const shot = (req) => page.screenshot({ path: `${a.out}/shots/${req}_${vp}.png` }).catch(() => {});
    const notes = (globalThis.__wk = {});
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    // REQ-769: select every use case, calculate all, watch the progress bar and the growing total box.
    const all = page.getByRole('checkbox', { name: /^Select all/ }).first();
    if (await all.count()) await all.check().catch(() => {}); else await page.getByRole('checkbox', { name: UC_SELECT }).first().check().catch(() => {});
    await page.getByRole('button', { name: /^Calculate value for/ }).first().click();
    const dlg = page.getByRole('button', { name: /^(Calculate (all|\d+)|Start|Calculate)/ });
    await page.waitForTimeout(1500);
    const start = page.locator('[role=dialog] button').filter({ hasText: /Calculate|Start/ }).first();
    if (await start.count()) await start.click().catch(() => {});
    const totals = [];
    for (let i = 0; i < 24; i++) {
      await page.waitForTimeout(5000);
      const bar = await page.locator('[role=progressbar]').count();
      const txt = await page.locator('[data-value-totals], [data-bulk-total], [data-run-value]').first().innerText().catch(() => '');
      totals.push({ t: i * 5, bar, txt: txt.replace(/\s+/g, ' ').slice(0, 80) });
      if (i === 2) await shot('REQ-769');
      if (!bar && i > 2) break;
    }
    notes.totals = totals;
    // REQ-768 and REQ-770: open a calculated value.
    await shot('REQ-769b');
    const edit = page.locator('[data-value-edit]').first();
    notes.hasEdit = await edit.count();
    if (notes.hasEdit) {
      const nameEdit = page.getByRole('button', { name: /^Edit (name|use case)/ }).first();
      const box = async (l) => l.count().then(async (n) => n ? l.evaluate((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { w: Math.round(r.width), h: Math.round(r.height), color: s.color, pad: s.padding, radius: s.borderRadius, bg: s.backgroundColor }; }) : null);
      notes.valueEdit = await box(edit); notes.nameEdit = await box(nameEdit);
      await shot('REQ-770');
      await edit.click();
      await page.locator('[role=dialog]').first().waitFor({ timeout: 20000 });
      notes.dialog = (await page.locator('[role=dialog]').first().innerText()).replace(/\s+/g, ' ').slice(0, 1500);
      await shot('REQ-768');
    }
  },
  async expect(page, a) {
    const c = checks(); const n = globalThis.__wk || {};
    const t = n.totals || [];
    c.ok(t.some((x) => x.bar > 0), 'REQ-769: no progress bar while calculating all');
    const nums = t.map((x) => Number((x.txt.match(/[\d,.]+/) || ['0'])[0].replace(/,/g, ''))).filter((v) => !Number.isNaN(v));
    c.ok(nums.length > 1 && nums[nums.length - 1] > nums[0], 'REQ-769: the total box does not grow (' + JSON.stringify(t.slice(0, 4)) + ')');
    c.ok(n.hasEdit > 0, 'REQ-770/768: no calculated value with an Edit control after calculate-all');
    if (n.valueEdit && n.nameEdit) c.ok(n.valueEdit.w === n.nameEdit.w && n.valueEdit.h === n.nameEdit.h && n.valueEdit.color === n.nameEdit.color && n.valueEdit.radius === n.nameEdit.radius, 'REQ-770: Edit differs ' + JSON.stringify([n.valueEdit, n.nameEdit]));
    else c.ok(false, 'REQ-770: could not measure both Edit controls ' + JSON.stringify([n.valueEdit, n.nameEdit]));
    c.ok(!!n.dialog && !FLAT.test(n.dialog), 'REQ-768: dialog missing or shows a flat 1,000,000: ' + (n.dialog || '').slice(0, 300));
    c.ok(/record|row/i.test(n.dialog || ''), 'REQ-768: formula inputs name no record counts: ' + (n.dialog || '').slice(0, 300));
    console.log('WK766 NOTES ' + JSON.stringify(n).slice(0, 3000));
    return c.failures;
  },
};
main(spec, import.meta.url);
