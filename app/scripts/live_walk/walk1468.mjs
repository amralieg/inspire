// REQ-1468 live row: with the install catalog also picked as a data catalog (schema mode), /api/run/check is clear and a discovery run starts and ends.
// Usage (submit_walk.py): walk1468.mjs q1468vr2 -- --database cat.schema --warehouse ID --tables c.s.t1,c.s.t2 [--max-min 4]
import { mkdirSync, writeFileSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
import { recordFromLaunch } from './assetLedger.mjs';

const a = args();
const TOKEN = process.env.WALK_TOKEN || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(method, path, body) {
  const r = await fetch(APP + path, { method, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text: text.slice(0, 400) };
}
const tables = String(a.tables || '').split(',').filter(Boolean);
const params = { '00_business_name': 'REQ-1468 revoke check', inspire_database: a.database, warehouse_id: a.warehouse, operation_mode: 'Discover Use Cases', catalogs: tables[0].split('.')[0], tables: tables.join(',') };
const rows = [];
const row = (id, ok, detail) => { rows.push({ id, verdict: ok ? 'PASS' : 'FAIL', detail }); console.log(id, ok ? 'PASS' : 'FAIL', detail); };
const h = await api('GET', '/api/health'); row('health', h.status === 200, `status ${h.status}`);
const c = await api('POST', '/api/run/check', { params }); row('run-check', c.status === 200 && (c.json.permissions || []).length === 0 && !c.json.check_pending, `status ${c.status} ${JSON.stringify(c.json).slice(0, 300)}`);
const l = await api('POST', '/api/run', { params }); recordFromLaunch(l.json); row('run-launch', l.status < 300 && !!l.json.run_id, `status ${l.status} run ${l.json.run_id || ''} ${l.text.slice(0, 200)}`);
if (l.json.run_id) {
  const t0 = Date.now(); let s = {};
  while (Date.now() - t0 < (Number(a['max-min']) || 4) * 60000) { s = (await api('GET', `/api/run/${l.json.run_id}`)).json; if (['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED'].includes(s.life_cycle_state)) break; await sleep(15000); }
  row('run-end', s.result_state === 'SUCCESS', `run ${l.json.run_id} ${s.life_cycle_state}/${s.result_state || ''} ${s.state_message || ''}`);
}
mkdirSync(a.out, { recursive: true }); writeFileSync(`${a.out}/results.json`, JSON.stringify({ walk: 'walk1468', app: APP, rows }, null, 1));
