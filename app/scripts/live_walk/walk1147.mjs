// REQ-1147: the rows that need a finished run (--rows REQ-a,REQ-b) are BLOCKED with the run and its state when the run is not finished, so a report never says PASS for one row and leaves the rest unnamed.
// Usage: --session <run id> --rows REQ-038,REQ-039.
import { checks, main } from './rowwalk.mjs';
import { blockOnRun } from './rowDeps.mjs';
export const spec = {
  id: 'REQ-1147', title: 'Rows that need a run are BLOCKED by name while it is not finished', needs: ['session', 'rows'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const el = page.locator('[data-run-state]').first();
    const state = (await el.getAttribute('data-run-state').catch(() => '')) || (await el.innerText().catch(() => ''));
    const blocked = blockOnRun(String(a.rows).split(','), { id: a.session, state });
    for (const b of blocked) c.ok(false, `${b.id} BLOCKED: ${b.cause}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
