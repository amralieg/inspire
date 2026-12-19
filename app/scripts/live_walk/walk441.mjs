// REQ-441 (and REQ-441a): Results page, tick several use cases, one "Calculate value for N" computes value for all of them from the defaults,
// with live progress ("A value run is going: x of y") and an amount (or a failed row with Retry) per use case when it ends.
// Usage: --session <run id> [--count 3]. Needs a run whose use cases hold no value yet (or answer "Only the ones with no value" in the dialog).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const RUNNING = /A value run is going: \d+ of \d+/;
export const spec = {
  id: 'REQ-441', title: 'Bulk Calculate value for several ticked use cases, with live progress', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const n = Number(a.count || 3);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const boxes = page.getByRole('checkbox', { name: UC_SELECT });
    for (let i = 0; i < n; i++) await boxes.nth(i).check();
    const bar = page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
    await bar.getByRole('button', { name: new RegExp(`^Calculate value for ${n}$`) }).click();
    const dlg = page.locator('[role=dialog]');
    // REQ-784: when some already hold a value the default is "Only the N with no value" (button "Calculate 0" if all have one): pick "All N"
    if (await dlg.count()) { await dlg.getByRole('radio', { name: /^All \d+/ }).check(); await dlg.getByRole('button', { name: new RegExp(`^Calculate ${n}$`) }).click(); }
    a.sawRunning = await page.getByText(RUNNING).first().waitFor({ timeout: 30000 }).then(() => true, () => false);
    // the run ends when the bar offers Calculate again
    await bar.getByRole('button', { name: /^Calculate value for \d+$/ }).waitFor({ timeout: 600000 });
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.sawRunning, 'no live progress text "A value run is going: x of y" appeared after Calculate value');
    const n = Number(a.count || 3);
    const text = await page.locator('main, body').first().innerText();
    const amounts = (text.match(/\$\s?\d[\d,.]*\s?[KMB]?/g) || []).length;
    c.ok(amounts >= n || /Retry/.test(text), `expected a value amount (or a failed row with Retry) for each of ${n} use cases, saw ${amounts} amounts`);
    return c.failures;
  },
};
main(spec, import.meta.url);
