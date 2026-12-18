// REQ-444-contract: Results > Change run lists every run as Start counts them: each /api/inspire/sessions read carries all=1 and the Runs (N) heading shows the run count.
// Usage: no extra args (opens the Review tab of the installed App).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-444-contract', title: 'Results Change run: every sessions read carries all=1; Runs (N) counts the runs', needs: [],
  route: () => '/#/review',
  async steps(page, a) {
    a.asked = []; a.rows = null;
    page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname === '/api/inspire/sessions') a.asked.push(u.searchParams.get('all')); });
    page.on('response', async (r) => {
      const u = new URL(r.url());
      if (u.pathname === '/api/inspire/sessions' && r.ok()) { try { const j = await r.json(); const l = Array.isArray(j) ? j : (j.sessions || j.items || []); a.rows = l.length; a.finished = a.finished || (l.find((x) => Number(x.completed_percent) >= 100) || {}).session_id; } catch { /* not json */ } }
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 60 && !a.finished; i++) await page.waitForTimeout(500);
    if (!a.finished) throw new Error('no finished run in the sessions list');
    await page.goto(`${new URL(page.url()).origin}/#/review/${a.finished}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-run-heading]').getByRole('button', { name: 'Change run' }).click({ timeout: 60000 });
    await page.getByRole('group', { name: 'Runs' }).getByText(/^Runs \(\d+\)$/).waitFor({ timeout: 30000 });
    a.heading = await page.getByRole('group', { name: 'Runs' }).getByText(/^Runs \(\d+\)$/).first().innerText();
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.asked.length >= 1, 'no /api/inspire/sessions read seen');
    c.ok(a.asked.every((v) => v === '1'), `every sessions read must carry all=1, got ${JSON.stringify(a.asked)}`);
    const n = Number((a.heading || '').match(/\d+/)?.[0]);
    c.ok(n >= 1, `Runs heading shows no runs: ${a.heading}`);
    if (a.rows != null) c.ok(a.rows === n, `Runs heading ${n} differs from the API list ${a.rows}`);
    console.log(`REQ-444-contract heading="${a.heading}" api_rows=${a.rows} asked=${JSON.stringify(a.asked)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
