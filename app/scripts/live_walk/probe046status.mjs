// REQ-046: print the full build status (error fields) of the latest implement build, no secrets.
import { args, results, APP } from './walklib.mjs';
const a = args();
const TOKEN = process.env.WALK_TOKEN || '';
const q = new URLSearchParams({ session_id: a.session, inspire_database: a.database, warehouse_id: a.warehouse, use_case_id: a.uc }).toString();
const r = await fetch(`${APP}/api/inspire/implement/status?${q}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
const j = await r.json().catch(() => ({}));
const l = j.latest || {};
const { spec_json, ...rest } = l;
console.log('HTTP', r.status, 'top-keys', Object.keys(j).join(','));
console.log('LATEST', JSON.stringify(rest).slice(0, 3500));
console.log('TOP', JSON.stringify({ ...j, latest: undefined }).slice(0, 1500));
console.log('HIST', JSON.stringify((j.history||[]).map(h=>({v:h.spec_version,st:h.status,msg:String(h.status_message||'').slice(0,600),run:h.last_preview_run_id,err:h.error||h.failure||undefined}))));
console.log('STEPS', JSON.stringify(j.steps||[]).slice(0,1500));
console.log('RUNS', JSON.stringify(j.runs||[]).slice(0,1500));
const res = results(a.out, { walk: 'probe046status' }); res.save();
