// REQ-441a: a bulk value run starts four workers at once. Tick every use case on the Review list, press "Calculate value for N", and count the
// POST /api/inspire/value/case-plan requests in flight together; the peak must be exactly the pool size (4) when five or more use cases are ticked.
// Usage: --session <run id> [--pick N] (N use cases to tick, default 6, at least 5).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const POOL = 4;
// events: [{ t: 'start'|'end', id }] in order; returns the most requests open at once.
export function peakInflight(events) {
  let now = 0, peak = 0;
  for (const e of events) { now += e.t === 'start' ? 1 : -1; peak = Math.max(peak, now); }
  return peak;
}
export const verdict = (peak, picked) => (picked < POOL + 1 ? `ticked ${picked} use cases; need ${POOL + 1} or more to show the pool` : peak === POOL ? null : `peak of ${peak} value requests in flight, expected exactly ${POOL}`);
// The dialog (BulkCalculateDialog) defaults to "Only the N with no value"; on a run whose use cases all have a value that is "Calculate 0" and starts nothing,
// so the walk first picks the "All N, from the defaults" option, then presses "Calculate N".
export const DIALOG_ALL = /^All \d+, from the defaults/;
export const DIALOG_GO = /^Calculate \d+$/;
// The dialog (some ticked use cases already have a value) defaults to only those with no value, which can be fewer than the pool: pick "All N", then confirm.
export async function confirmAll(dlg) {
  if (!(await dlg.isVisible().catch(() => false))) return false;
  await dlg.getByRole('radio', { name: /^All \d+/ }).check({ timeout: 5000 });
  await dlg.getByRole('button', { name: /^Calculate \d+$/ }).click();
  return true;
}
const PLAN = /\/api\/inspire\/value\/case-plan/;
export const spec = {
  id: 'REQ-441a', title: 'Bulk value run starts four workers at once', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const events = []; const seen = new Map();
    page.on('request', (r) => { if (r.method() === 'POST' && PLAN.test(r.url())) { seen.set(r, events.length); events.push({ t: 'start', id: r.url() }); } });
    const end = (r) => { if (seen.has(r)) { seen.delete(r); events.push({ t: 'end', id: r.url() }); } };
    page.on('requestfinished', end); page.on('requestfailed', end);
    page.__q441 = { events, picked: 0 };
    const boxes = page.getByRole('checkbox', { name: UC_SELECT });
    await boxes.first().waitFor({ timeout: 90000 });
    const n = Math.min(await boxes.count(), Number(a.pick) || 6);
    for (let i = 0; i < n; i += 1) await boxes.nth(i).check({ timeout: 5000 }).catch(async () => { await boxes.nth(i).evaluate((e) => e.click()); });
    page.__q441.picked = n;
    await page.getByRole('button', { name: new RegExp(`^Calculate value for ${n}$`) }).first().click();
    // when some already have a value the dialog asks which ones: the default is only those with no value (fewer than the pool); choose "All N", then confirm
    await confirmAll(page.getByRole('dialog', { name: 'Calculate value' }));
    await page.locator('[data-value-run-progress]').waitFor({ timeout: 30000 });
    for (let i = 0; i < 100 && peakInflight(events) < POOL; i += 1) await page.waitForTimeout(100);
    await page.waitForTimeout(1500);
  },
  async expect(page) {
    const c = checks(); const q = page.__q441 || { events: [], picked: 0 };
    const why = verdict(peakInflight(q.events), q.picked);
    c.ok(!why, why);
    c.ok(await page.locator('[data-value-run-progress]').count() > 0, 'no progress bar above the use case list');
    return c.failures;
  },
};
main(spec, import.meta.url);
