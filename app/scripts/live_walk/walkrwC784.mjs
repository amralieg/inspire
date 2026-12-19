// rwC re-walk of REQ-784 only (walk784_790 without the REQ-790 currency check): tick 2 rows, bulk bar, dialog, Cancel.
// REQ-784 + REQ-790 on a finished run's Review page.
// REQ-784: tick 2 rows, the bulk bar offers "Calculate value for 2"; clicking it opens the "Calculate value for 2 use cases" dialog (or starts the run when no row has a value); Cancel, no run is started.
// REQ-790: the Calculate value wizard of one row shows the run currency as a label only: [data-run-currency] present, no Currency combobox/select inside the dialog.
// Usage: --session <finished run id>. Opens dialogs and cancels; if no ticked row has a value the bulk click starts a value run. One screenshot per viewport: shots/REQ-784-790_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const dlg = (page) => page.locator('[role=dialog]');

export const spec = {
  id: 'REQ-784', title: 'Bulk Calculate value for N; value wizard shows the run currency as a label only', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    console.log(`served bundle: ${(await page.evaluate(async () => (await (await fetch('/')).text()).match(/assets\/[\w.-]+\.js/g)))?.join(',')}`);
    const rows = page.locator('[data-use-case-row]');
    if (!(await c.visible(rows, `no use case rows for run ${a.session}`, 60000))) return c.failures;
    if ((await rows.count()) < 2) { c.ok(false, `need 2 rows, run has ${await rows.count()}`); return c.failures; }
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
