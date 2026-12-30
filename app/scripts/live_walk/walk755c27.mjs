// REQ-755-c27: one live run, agent and App together. The discover agent wrote __inspire_candidates for this session; the Monitor shows
// its use case cards (provisional while eligible, final once selected) and the step list from that same run (skipped steps neutral).
// Usage: --session <run id> --candidates <N rows of this session in __inspire_candidates, counted by SQL> [--finals <N use cases the run reports>].
import { checks, main } from './rowwalk.mjs';
export function verdict({ candidates, finals, provisional, all, live, body, pending }) {
  const c = checks();
  const sql = Number(candidates);
  c.ok(Number.isFinite(sql) && sql > 0, `SQL reports ${candidates} candidate rows for the session: the agent wrote none`);
  const f = Number(finals);
  c.ok(provisional > 0 || (Number.isFinite(f) && f > 0), `no provisional card and no final use case from the run (candidates in SQL: ${sql}, cards: ${all})`);
  if (Number.isFinite(f)) c.ok(live.includes(String(f)), `use case count on page "${live}" differs from the run's ${f}`);
  c.ok(/skipped/i.test(body), 'no skipped step is shown for the run (the agent skips steps the data does not need)');
  c.ok(pending > 0, 'no pending artifact is shown for the run (Review lists what Implement will still produce)');
  return c.failures;
}
export const spec = {
  id: 'REQ-755-c27', title: 'Agent candidates and App cards come from the same live run', needs: ['session', 'candidates'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(6000); },
  async expect(page, a) {
    const provisional = await page.locator('[data-candidate-card][data-provisional="true"]').count();
    const all = await page.locator('[data-candidate-card]').count();
    const live = await page.getByTestId('live-use-case-count').first().innerText().catch(() => '');
    const body = await page.locator('body').innerText();
    await page.goto(page.url().replace(/#\/monitor\/.*/, `#/review/${a.session}`), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(8000);
    const pending = await page.locator('[data-pending-artifact]').count();
    return verdict({ candidates: a.candidates, finals: a.finals, provisional, all, live, body, pending });
  },
};
main(spec, import.meta.url);
