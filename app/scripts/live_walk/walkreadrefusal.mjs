// C70-READREFUSAL-WORDING: a launch refused for a table the person (not the App) cannot read says "You can't read N source table(s); ask the owner for SELECT".
// Usage: --table <catalog.schema.table the person cannot read>. Steps: open Start, ask the run check as the signed-in person, read the refusal text.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'C70-READREFUSAL-WORDING', title: 'Read refusal names the person\'s missing access', needs: ['table'],
  route: () => '/#/start',
  async steps(page, a) {
    await page.waitForTimeout(3000);
    a.got = await page.evaluate(async (t) => {
      const r = await fetch('/api/run/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ params: { '01_uc_metadata': t, '14_session_id': 'walkrefusal' } }) });
      for (let i = 0; i < 10; i++) {
        const x = i === 0 ? r : await fetch('/api/run/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ params: { '01_uc_metadata': t, '14_session_id': 'walkrefusal' } }) });
        const text = await x.text(); let j = {}; try { j = JSON.parse(text); } catch { /* not json */ }
        if (!j.check_pending) return { status: x.status, body: text.slice(0, 1800) };
        await new Promise((s) => setTimeout(s, 3000));
      }
      return { status: 0, body: 'still pending' };
    }, a.table);
  },
  async expect(page, a) {
    const c = checks();
    const g = a.got || {};
    c.ok(g.status >= 400 && g.status < 500, `run check did not refuse: ${g.status} ${g.body}`);
    c.ok(/You can't read \d+ source tables?; ask the owner for SELECT/.test(g.body || ''), `refusal does not name the person's missing SELECT: ${g.body}`);
    c.ok(!/The App can't read/.test(g.body || ''), `refusal still blames the App: ${g.body}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
