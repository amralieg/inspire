// REQ-1431 row walk: Build > Generate (generate-genie) on ONE use case starts one job; a repeat press joins the same launch (same launch_id, never 409),
// the launch settles 200, and 75 s later the launch still names the same job (no second submit, the old loop ran ~55-60 s after the first submit).
// Usage: --session <finished Discover session id> [--uc N: index of the use case, default 0 (use a different one per viewport)] [--wait 75]
import { checks, main } from './rowwalk.mjs';
export function judge(first, again, settled, later) {
  const c = checks();
  c.ok(first && (first.status === 202 || first.status === 200), `first press answered ${first && first.status} ${first && first.text}`);
  c.ok(again && again.status !== 409, `repeat press answered ${again && again.status} ${again && again.text}, a 409 is the old bug`);
  c.ok(again && first && again.launch_id === first.launch_id, `repeat press did not join: launch ${again && again.launch_id} vs ${first && first.launch_id}`);
  c.ok(settled && settled.status === 200, `launch settled ${settled && settled.status} ${settled && settled.text}`);
  c.ok(later && settled && later.job === settled.job, `a second job was submitted after the launch settled: ${settled && settled.job} then ${later && later.job}`);
  return c;
}
const jobOf = (t) => { try { const j = JSON.parse(t); return JSON.stringify([j.job_id, j.run_id, j.spec_version, j.version, j.result && (j.result.job_id || j.result.run_id)]); } catch { return null; } };
export const spec = {
  id: 'REQ1431_GENERATE_ONE_JOB', title: 'Generate on one use case: one job, repeat press joins, no 409, no second submit', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const d = await page.evaluate(async () => (await (await fetch('/api/defaults')).json().catch(() => ({}))));
    const ids = await page.evaluate(async ({ db, wh, sid }) => {
      const r = await fetch(`/api/inspire/usecases?${new URLSearchParams({ inspire_database: db, warehouse_id: wh, session_id: String(sid) })}`);
      const j = await r.json().catch(() => ({}));
      return (j.usecases || []).map((u) => String(u.id ?? u.use_case_id ?? u.usecase_id ?? u.No ?? u.no ?? '')).filter(Boolean);
    }, { db: d.inspireDatabase, wh: d.warehouseId, sid: a.session });
    a.uc = ids[Number(a.uc) || 0];
    console.log('UC', a.uc, 'of', ids.length);
    const post = (body) => page.evaluate(async (b) => {
      const t0 = Date.now(); const r = await fetch('/api/inspire/generate-genie', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
      const text = (await r.text()).slice(0, 600); let j = {}; try { j = JSON.parse(text); } catch {}
      return { status: r.status, text, launch_id: j.launch_id || null, ms: Date.now() - t0 };
    }, body);
    const body = { inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: a.session, use_case_ids: [a.uc] };
    a.first = await post(body); console.log('FIRST', a.first.status, a.first.text);
    a.again = await post(body); console.log('AGAIN', a.again.status, a.again.text);
    const poll = () => page.evaluate(async (x) => { const r = await fetch(`/api/run/launch/${x}`); return { status: r.status, text: (await r.text()).slice(0, 600) }; }, a.first.launch_id);
    let s = null;
    for (let k = 0; k < 40 && a.first.launch_id; k++) { s = await poll(); console.log('FOLLOW', s.status, s.text.slice(0, 160)); if (s.status !== 202) break; await page.waitForTimeout(5000); }
    a.settled = s && { ...s, job: jobOf(s.text) };
    await page.waitForTimeout(Number(a.wait || 75) * 1000);
    const l = a.first.launch_id ? await poll() : null;
    a.later = l && { ...l, job: jobOf(l.text) }; console.log('LATER', l && l.status, a.later && a.later.job);
  },
  async expect(page, a) {
    const c = judge(a.first, a.again, a.settled, a.later);
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
