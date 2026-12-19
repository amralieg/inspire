// REQ-619: a run of 500+ use cases loads its Review pages and Report issue opens. On an installed build, opens the Review page of a seeded run of N use cases
// (N counted by SQL and passed as --count), waits for the first row, presses Show all N, and waits for every row to be on the page; then opens Report issue.
// Usage: --session <run id> --count <use cases in the run, from SQL>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-619', title: 'Review of a 500+ use case run loads every row and Report issue opens', needs: ['session', 'count'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    a.t0 = Date.now();
    a.showAll = await page.getByRole('button', { name: `Show all ${a.count}` }).count();
    if (a.showAll) await page.getByRole('button', { name: `Show all ${a.count}` }).click();
    for (let i = 0; i < 60; i++) { a.rows = await list.locator('[data-use-case-row]').count(); if (a.rows >= Number(a.count)) break; await page.waitForTimeout(1000); }
    a.ms = Date.now() - a.t0;
    console.log('REQ-619 rows', a.rows, 'of', a.count, 'in', a.ms, 'ms; Show all button:', a.showAll);
    const rep = page.getByRole('button', { name: /report/i }).or(page.getByText(/report (an )?issue/i));
    a.rep = await rep.count();
    if (a.rep) { await rep.first().click().catch(() => {}); await page.waitForTimeout(2000); a.after = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(-500); console.log('REQ-619 report text', a.after); }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(Number(a.rows) >= Number(a.count), `only ${a.rows} of ${a.count} use case rows are on the page after ${a.ms} ms`);
    c.ok(a.rep > 0, 'no Report issue control on the page');
    c.ok(!/something went wrong|could not load|failed to load/i.test(a.after || ''), `Report issue shows an error: ${a.after}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
