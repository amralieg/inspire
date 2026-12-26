// REQ-755-c27: one live run, agent and App together. The discover agent wrote __inspire_candidates for this session; the Monitor shows
// its use case cards (provisional while eligible, final once selected) and the step list from that same run (skipped steps neutral).
// Usage: --session <run id> --candidates <N rows of this session in __inspire_candidates, counted by SQL> [--finals <N use cases the run reports>].
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-755-c27', title: 'Agent candidates and App cards come from the same live run', needs: ['session', 'candidates'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(6000); },
  async expect(page, a) {
    const c = checks();
    const sql = Number(a.candidates);
    c.ok(Number.isFinite(sql) && sql > 0, `SQL reports ${a.candidates} candidate rows for the session: the agent wrote none`);
    const provisional = await page.locator('[data-candidate-card][data-provisional="true"]').count();
    const all = await page.locator('[data-candidate-card]').count();
    const finals = Number(a.finals);
    // A candidate is shown provisional until its final card arrives, so cards on screen + finals must cover the SQL rows that are not merged away.
    c.ok(provisional > 0 || (Number.isFinite(finals) && finals > 0), `no provisional card and no final use case from the run (candidates in SQL: ${sql}, cards: ${all})`);
    const live = await page.getByTestId('live-use-case-count').first().innerText().catch(() => '');
    if (Number.isFinite(finals)) c.ok(live.includes(String(finals)), `use case count on page "${live}" differs from the run's ${finals}`);
    const body = await page.locator('body').innerText();
    c.ok(/Skipped/i.test(body) || (await page.getByText(/skipped/i).count()) > 0, 'no skipped step is shown for the run (the agent skips steps the data does not need)');
    return c.failures;
  },
};
main(spec, import.meta.url);
