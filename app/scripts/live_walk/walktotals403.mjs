// C75-VALUETOTALS-403: a person who can open a session sees the value totals with no 403 on /api/inspire/value/totals, /value/estimates and /run-figures.
// Usage: none. Opens the Review page of the first session the person can open, with the page's own calls watched, then asks the three routes for that session.
import { checks, main } from './rowwalk.mjs';
import { defaultsAndSessions } from './walkdev_probe.mjs';
let seen = {}; let calls = [];
export const spec = {
  id: 'C75-VALUETOTALS-403', title: 'Value totals for an openable session: no 403', needs: [],
  route: () => '/#/home',
  async steps(page) {
    const d = await defaultsAndSessions(page);
    seen = { d: { sessions: d.ids.length, sessionsStatus: d.sessionsStatus } };
    page.on('response', (r) => { const u = new URL(r.url()); if (/\/api\/inspire\/(value\/totals|value\/estimates|run-figures)/.test(u.pathname)) calls.push(`${r.request().method()} ${u.pathname} ${r.status()}`); });
    for (const id of d.ids) {
      const open = await page.evaluate(async ({ d, id }) => { const r = await fetch(`/api/inspire/usecases?${d.q}&session_id=${id}`); return r.status; }, { d, id });
      if (open !== 200) continue;
      seen.session = id; seen.direct = await page.evaluate(async ({ d, id }) => {
        const out = {};
        for (const p of ['value/totals', 'value/estimates', 'run-figures']) { const r = await fetch(`/api/inspire/${p}?${d.q}&session_id=${id}`); out[p] = r.status; }
        const all = await fetch(`/api/inspire/value/totals?${d.q}`); out['value/totals(all runs)'] = all.status; return out;
      }, { d, id });
      await page.goto(`${page.url().split('#')[0]}#/review/${id}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(15000);
      break;
    }
    seen.calls = calls; console.log('probe', JSON.stringify(seen).slice(0, 900));
  },
  async expect(page) {
    const c = checks();
    c.ok(seen.session, `no session the person can open (sessions ${seen.d?.sessions}, status ${seen.d?.sessionsStatus})`);
    for (const [k, v] of Object.entries(seen.direct || {})) c.ok(v === 200, `${k} answered ${v}`);
    c.ok(!calls.some((x) => / 40[0-9]$/.test(x)), `page calls refused: ${calls.filter((x) => / 40[0-9]$/.test(x)).join(', ')}`);
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown on the Review page');
    return c.failures;
  },
};
main(spec, import.meta.url);
