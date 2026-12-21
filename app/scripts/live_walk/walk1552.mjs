// REQ-1552: on a first value-all run, the count next to the progress bar equals the count in the top box at every tick.
// Usage: --session <discovery run with no value yet>. Starts Select all, Calculate value; samples bar and top box until the run ends.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1552', title: 'First value-all run: progress count equals the top box count at every tick', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
    await page.getByRole('button', { name: /^Calculate value for \d+/ }).click();
    const dlg = page.locator('[role=dialog]');
    if (await dlg.count()) { await dlg.getByText(/^All \d+, from the defaults/).click(); await dlg.getByRole('button', { name: /^Calculate \d+/ }).click(); }
    a.samples = [];
    const label = page.locator('[data-value-run-progress] [data-value-run-label]');
    await label.waitFor({ state: 'visible', timeout: 60000 });
    for (let i = 0; i < 600 && await label.count(); i += 1) {
      const bar = /(\d+) of (\d+) calculated/.exec(await label.innerText().catch(() => '') || '');
      const box = /(\d+) of (\d+)/.exec(await page.locator('[data-run-stat]').filter({ hasText: 'Value calculated' }).innerText().catch(() => '') || '');
      if (bar && box) a.samples.push({ bar: [bar[1], bar[2]], box: [box[1], box[2]] });
      await page.waitForTimeout(500);
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok((a.samples || []).length >= 2, `fewer than 2 progress ticks sampled (${(a.samples || []).length})`);
    for (const s of a.samples || []) c.ok(s.bar.join('/') === s.box.join('/'), `bar ${s.bar.join(' of ')} but top box ${s.box.join(' of ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
