// C67-START-SYNC-ROUTES: plan start, match start, match accept and demo-data start each answer at once (202 starting with a launch id when the work outlasts the answer window, else their own answer) and the page can follow them.
// Usage: none. Posts each route from the page with a minimal body, records status and time, follows a 202 on GET /api/run/launch/:id for up to 90 s. A route that answers 4xx/5xx or runs past 55 s is FAIL; accept needs a finished match and is reported as asked.
import { checks, main } from './rowwalk.mjs';
import { defaultsAndSessions } from './walkdev_probe.mjs';
let seen = {};
export const spec = {
  id: 'C67-START-SYNC-ROUTES', title: 'Start routes answer at once: plan, match, accept, demo data', needs: [],
  route: () => '/#/home',
  async steps(page) {
    const d = await defaultsAndSessions(page);
    seen = await page.evaluate(async (d) => {
      const out = [];
      const post = async (name, path, body) => {
        const t0 = Date.now(); const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        let j = null; try { j = await r.json(); } catch { /* not json */ }
        const row = { name, status: r.status, ms: Date.now() - t0, state: j?.state || null, launch_id: j?.launch_id || null, error: String(j?.error || '').slice(0, 140) };
        if (r.status === 202 && j?.launch_id) {
          const p0 = Date.now(); let last = 202; let lj = null;
          while (Date.now() - p0 < 90000) { await new Promise((x) => setTimeout(x, 3000)); const g = await fetch(`/api/run/launch/${j.launch_id}`); last = g.status; try { lj = await g.json(); } catch { lj = null; } if (g.status !== 202) break; }
          row.followed = last; row.body = lj; row.followMs = Date.now() - p0; row.followError = String(lj?.error || '').slice(0, 140);
        }
        out.push(row); return { row, j };
      };
      const base = { inspire_database: d.db, warehouse_id: d.wh };
      let table = 'samples.nyctaxi.trips';
      for (const id of d.ids) { const u = await (await fetch(`/api/inspire/usecases?${d.q}&session_id=${id}`)).json().catch(() => null); const ucs = Array.isArray(u) ? u : u?.use_cases || u?.usecases || []; const t = ucs.find((x) => x.primary_table && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(x.primary_table)); if (t) { table = t.primary_table; break; } }
      await post('plan-start', '/api/inspire/plan/start', { ...base, business_name: 'Walk Start Co', plan: { runs: [{ run_no: 1, name: 'Run 1', tables: [table] }] }, params: {} });
      const m = await post('match-start', '/api/inspire/match/start', { ...base, business_name: 'Walk Start Co', use_cases: [{ name: 'Reduce late deliveries', description: 'Predict late deliveries' }], params: {} });
      const sid = m.j?.session_id || m.row.body?.session_id || m.row.body?.body?.session_id || '';
      await post('match-accept', '/api/inspire/match/accept', { ...base, session_id: sid, business_name: 'Walk Start Co' });
      await post('demo-data-start', '/api/demo-data/start', { business_name: 'Walk Start Co', description: 'A small retail business with orders and customers', inspire_database: d.db });
      return { table: table.split('.').length === 3 ? 'a readable table' : table, rows: out };
    }, d);
    console.log('probe', JSON.stringify(seen).slice(0, 1500));
    await page.evaluate((rows) => { const e = document.createElement('pre'); e.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#fff;color:#000;padding:8px;max-width:95vw;white-space:pre-wrap;font-size:12px'; e.textContent = rows.map((r) => `${r.name}: ${r.status} ${r.ms}ms${r.state ? ' ' + r.state : ''}${r.followed ? ' -> ' + r.followed + ' after ' + r.followMs + 'ms' : ''}${r.error ? ' ' + r.error : ''}`).join('\n'); document.body.appendChild(e); }, seen.rows);
  },
  async expect() {
    const c = checks();
    for (const name of ['plan-start', 'match-start', 'match-accept', 'demo-data-start']) {
      const r = (seen.rows || []).find((x) => x.name === name);
      if (!r) { c.ok(false, `${name}: not asked`); continue; }
      c.ok(r.status === 200 || r.status === 202, `${name} answered ${r.status} ${r.error}`);
      c.ok(r.ms < 55000, `${name} took ${r.ms} ms`);
      if (r.status === 202) c.ok(r.state === 'starting' && !!r.launch_id && r.followed === 200, `${name} 202 then follow ${r.followed} (${r.followError})`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
