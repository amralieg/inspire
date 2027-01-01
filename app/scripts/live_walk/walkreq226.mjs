// REQ-226: the App-reads Check on a built App answers from the live App's own ACL. Its grantees (principals) never include the admins group or the App's service principal,
// and every Permission Required entry it returns names a person or group that opens the App, or the App identity itself, never admins.
// Usage: --session <session with a built App> --uc-id <its use case id> --database <inspire database>. Read only: the Check action never grants.
import { main } from './rowwalk.mjs';
import { probe } from './walknw.mjs';
export const spec = {
  id: 'REQ-226', title: 'App-reads Check: grantees are the App audience, never admins', needs: ['session', 'uc-id', 'database'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const q = `inspire_database=${encodeURIComponent(a.database)}&session_id=${encodeURIComponent(a.session)}&use_case_id=${encodeURIComponent(a['uc-id'])}`;
    const warehouse = await probe(page, 'GET', '/api/defaults');
    const wid = (warehouse.json && warehouse.json.warehouseId) || '';
    a.facts = await probe(page, 'POST', `/api/inspire/implement/app-reads?${q}&warehouse_id=${encodeURIComponent(wid)}`, { action: 'check' });
    console.log(JSON.stringify({ status: a.facts.status, body: (JSON.stringify(a.facts.json) || a.facts.text).slice(0, 1500) }));
  },
  async expect(_p, a) {
    const f = a.facts || { status: 0, json: null }; const out = []; const j = f.json || {};
    if (f.status !== 200) out.push(`app-reads answered ${f.status}`);
    if (!['readable', 'unreadable'].includes(j.state)) out.push(`no live App answer: state ${j.state || '(none)'}`);
    const principals = (j.principals || []).map((p) => String(p.name || p));
    for (const p of principals) if (/^admins$/i.test(p)) out.push(`the admins group is a grantee: ${p}`);
    for (const e of j.permissions || []) {
      const who = String(e.principal || e.grantee || '');
      if (/^admins$/i.test(who)) out.push(`a Permission Required entry grants to ${who}`);
      if (/\badmins\b[^.]{0,30}(group|open)/i.test(String(e.why || ''))) out.push(`the entry copy names the admins group: ${String(e.why).slice(0, 120)}`);
    }
    return out;
  },
};
main(spec, import.meta.url);
