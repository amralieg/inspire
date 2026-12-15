// REQ-593 R03: a run reads as the person. The person lost SELECT on a ticked table after the pick; the finished run's Monitor page shows the RequestAccessBar naming that table.
// Usage: --session <run id> --unreadable <catalog.schema.table the person can no longer read> [--readable <table still readable>] [--asset index-XXXX.js] [--viewport desktop|laptop] --out DIR
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'R03', title: 'Run reads as the person: RequestAccessBar names the revoked table', needs: ['session', 'unreadable'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(5000); },
  async expect(page, a) {
    const c = checks();
    if (a.asset) c.ok((await page.evaluate(() => [...document.scripts].map((s) => s.src).join(' '))).includes(a.asset), `served script is not ${a.asset}`);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const body = await page.locator('body').innerText();
    const bar = page.locator('[data-access-request], [data-request-access], [data-request-links]');
    if (a.out) writeFileSync(`${a.out}/dom_R03_${a.viewport || 'run'}_${Date.now()}.txt`, `BAR elements: ${await bar.count()}\n---BODY---\n${body}\n`);
    c.ok(body.includes(a.unreadable) || body.includes(String(a.unreadable).split('.').pop()), `unreadable table ${a.unreadable} is not named on the Monitor page`);
    c.ok(await page.getByRole('button', { name: /^Request access$/i }).count() > 0, 'no Request access button (RequestAccessBar) on the Monitor page');
    c.ok(/completed with a warning/i.test(body), 'the run did not finish "Completed with a warning"');
    if (a.readable) c.ok(!(await page.getByRole('button', { name: /^Request access$/i }).evaluateAll((l) => l.map((e) => e.closest('div')?.innerText || '').join('\n'))).includes(String(a.readable).split('.').pop()), `readable table ${a.readable} is offered for Request Access`);
    return c.failures;
  },
};
main(spec, import.meta.url);
