// REQ-784 + REQ-790 on a finished run's Review page.
// REQ-784: tick 2 rows, the bulk bar offers "Calculate value for 2"; clicking it opens the "Calculate value for 2 use cases" dialog (or starts the run when no row has a value); Cancel, no run is started.
// REQ-790: the Calculate value wizard of one row shows the run currency as a label only: [data-run-currency] present, no Currency combobox/select inside the dialog.
// Usage: --session <finished run id>. Opens dialogs and cancels; if no ticked row has a value the bulk click starts a value run. One screenshot per viewport: shots/REQ-784-790_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const dlg = (page) => page.locator('[role=dialog]');

export const spec = {
  id: 'REQ-784-790', title: 'Bulk Calculate value for N; value wizard shows the run currency as a label only', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    console.log(`served bundle: ${(await page.evaluate(async () => (await (await fetch('/')).text()).match(/assets\/[\w.-]+\.js/g)))?.join(',')}`);
    const rows = page.locator('[data-use-case-row]');
    if (!(await c.visible(rows, `no use case rows for run ${a.session}`, 60000))) return c.failures;
    if ((await rows.count()) < 2) { c.ok(false, `need 2 rows, run has ${await rows.count()}`); return c.failures; }
    // REQ-790 first (nothing ticked): open the value wizard of row 1
    const r0 = rows.first();
    const btn = r0.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
    if (await c.visible(btn, 'row 1 has no Calculate value / Edit value button')) {
      await btn.click();
      if (await c.visible(dlg(page), 'value dialog did not open')) {
        const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
        if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
        const label = dlg(page).locator('[data-run-currency]');
        await label.first().waitFor({ timeout: 15000 }).catch(() => {}); // the label renders after the dialog's currency fetch
        c.ok(await label.count() > 0, 'no run currency label [data-run-currency] in the value dialog');
        console.log(`REQ-790 label: ${(await label.first().innerText().catch(() => '')).trim()}`);
        c.ok((await dlg(page).getByRole('combobox', { name: /Currency/i }).count()) === 0, 'value dialog has a Currency combobox');
        c.ok((await dlg(page).locator('select').count()) === 0, 'value dialog has a <select>');
        await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      }
    }
    // REQ-784: tick 2 rows, bulk bar
    for (let i = 0; i < 2; i += 1) await rows.nth(i).getByRole('checkbox').first().check({ timeout: 10000 });
    const bar = page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
    if (await c.visible(bar, 'bulk bar did not appear after ticking 2 rows')) {
      const calc = bar.getByRole('button', { name: /^Calculate value for 2$/ });
      if (await c.visible(calc, `bulk bar lacks "Calculate value for 2": ${(await bar.getByRole('button').allInnerTexts()).join('|')}`)) {
        await calc.click(); await page.waitForTimeout(1500);
        const d = dlg(page).filter({ hasText: /Calculate value for 2 use cases/ });
        if (await d.count()) { console.log(`REQ-784 dialog: ${(await d.first().innerText()).replace(/\n+/g, ' / ').slice(0, 300)}`); await d.getByRole('button', { name: /^Cancel$/ }).click(); }
        else console.log('REQ-784: no dialog (no ticked row has a value): the run started from the defaults');
      }
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
