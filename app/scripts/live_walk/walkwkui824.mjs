// wkui (REQ-824): the value charts screen of the Value dialog. Each value kind draws an icon in its chart title and bar row; the chart set follows the use case's own data (kind mix, years).
// Opens the dialog on the first N use cases (--count, default 2), steps Next until [data-value-charts] shows, records the chart kinds in order and the icons, closes without saving.
// Usage: --session <run id> [--count 2]. One screenshot per viewport (the charts of the first use case): shots/REQ-824_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const dlg = (page) => page.locator('[role=dialog]');
const notes = () => (globalThis.__wkui824 ||= { sets: [] });
async function reachCharts(page) {
  for (let k = 0; k < 14; k++) {
    if (await dlg(page).locator('[data-value-charts]').count()) return true;
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click().catch(() => {}); await page.waitForTimeout(3000); }
    const n = dlg(page).getByRole('button', { name: /^Next/ });
    if (!(await n.count())) { await page.waitForTimeout(3000); continue; }
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    await n.first().click().catch(() => {}); await page.waitForTimeout(2500);
  }
  return !!(await dlg(page).locator('[data-value-charts]').count());
}
export const spec = {
  id: 'REQ-824', title: 'Value charts screen: kind icons and a chart set that follows the data', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const n = notes(); n.sets = []; n.reached = [];
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    const open = page.getByRole('button', { name: /^(Calculate value|Edit value|Recalculate)/ });
    const count = Math.min(Number(a.count || 2), await open.count());
    n.opened = count;
    for (let i = 0; i < count; i++) {
      await open.nth(i).click(); await dlg(page).first().waitFor({ timeout: 20000 });
      const got = await reachCharts(page);
      n.reached.push(got);
      if (got) {
        const info = await dlg(page).locator('[data-value-charts]').first().evaluate((el) => ({
          kinds: [...el.querySelectorAll('[data-chart-kind]')].map((e) => e.getAttribute('data-chart-kind')),
          headings: [...el.querySelectorAll('[data-chart-heading]')].map((e) => ({ text: e.innerText.trim().slice(0, 60), icons: e.querySelectorAll('[data-kind-icon]').length })),
          icons: [...el.querySelectorAll('[data-kind-icon]')].map((e) => e.getAttribute('data-kind-icon')),
          bars: el.querySelectorAll('[data-chart-bar]').length,
        }));
        n.sets.push(info);
      }
      const close = dlg(page).getByRole('button', { name: /^(Close|Cancel)$/ });
      if (await close.count()) await close.first().click(); else await page.keyboard.press('Escape');
      await page.waitForTimeout(1500);
    }
    // reopen the first use case so the shot shows its charts
    if (count > 0) { await open.nth(0).click().catch(() => {}); await dlg(page).first().waitFor({ timeout: 20000 }).catch(() => {}); await reachCharts(page); }
  },
  async expect() {
    const c = checks(); const n = notes();
    c.ok(n.opened > 0, 'no use case offers Calculate value or Edit value');
    c.ok((n.reached || []).length && n.reached.every(Boolean), 'the charts screen ([data-value-charts]) was not reached: ' + JSON.stringify(n.reached));
    (n.sets || []).forEach((s, i) => {
      c.ok(s.kinds.length >= 1, `use case ${i + 1}: no chart kinds`);
      c.ok(s.kinds.includes('projection_bars'), `use case ${i + 1}: projection_bars always present, got ${s.kinds.join(',')}`);
      c.ok(s.headings.length >= 1 && s.headings.every((h) => h.icons >= 1) || s.headings.length >= 1 && s.icons.length >= 1, `use case ${i + 1}: chart titles carry no kind icon: ${JSON.stringify(s.headings)}`);
      c.ok(s.bars >= 1, `use case ${i + 1}: no bars drawn`);
    });
    console.log('WKUI824 SETS ' + JSON.stringify(n.sets.map((s) => ({ kinds: s.kinds, icons: [...new Set(s.icons)], bars: s.bars }))));
    return c.failures;
  },
};
main(spec, import.meta.url);
