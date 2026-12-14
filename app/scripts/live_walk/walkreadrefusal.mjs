// C70-READREFUSAL-WORDING: when the person cannot SELECT a source table the launch refusal names the person ("You can't read N source tables"), not the App.
// Usage: --unreadable catalog.schema.table (the App can read it, the walk person cannot). Posts /api/run/check and /api/run (refused before any job exists) and reads the 403 text.
import { checks, main } from './rowwalk.mjs';
import { defaultsAndSessions } from './walkdev_probe.mjs';
let seen = {};
export const spec = {
  id: 'C70-READREFUSAL-WORDING', title: 'Launch refusal names the person: "You can\'t read N source tables"', needs: ['unreadable'],
  route: () => '/#/home',
  async steps(page, a) {
    const d = await defaultsAndSessions(page);
    seen = await page.evaluate(async ({ d, table }) => {
      const post = async (p, body) => { const r = await fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); let j = null; try { j = await r.json(); } catch { /* not json */ } return { status: r.status, text: String(j?.error || j?.message || ''), unreadable: j?.unreadable || null }; };
      const params = { '01_uc_metadata': table, '14_session_id': '1' };
      const check = await post('/api/run/check', { params });
      const launch = await post('/api/run', { params, inspire_database: d.db, warehouse_id: d.wh });
      return { check, launch };
    }, { d, table: a.unreadable });
    console.log('probe', JSON.stringify(seen).slice(0, 700));
    await page.evaluate((t) => { document.body.setAttribute('data-walk-probe', t); const e = document.createElement('pre'); e.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#fff;color:#000;padding:8px;max-width:90vw;white-space:pre-wrap'; e.textContent = t; document.body.appendChild(e); }, `check ${seen.check.status}: ${seen.check.text}\nlaunch ${seen.launch.status}: ${seen.launch.text}`);
  },
  async expect() {
    const c = checks(); const re = /^You can't read \d+ source tables?; ask the owner for SELECT/;
    for (const k of ['check', 'launch']) {
      c.ok(seen[k]?.status === 403, `${k} status ${seen[k]?.status}, expected 403 (${String(seen[k]?.text).slice(0, 120)})`);
      c.ok(re.test(seen[k]?.text || ''), `${k} wording not the person's: "${String(seen[k]?.text).slice(0, 140)}"`);
      c.ok(!/The App can't read/.test(seen[k]?.text || ''), `${k} names the App`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
