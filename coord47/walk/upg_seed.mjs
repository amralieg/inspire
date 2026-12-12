// Seed the scratch App through its API as the walk SP. Phases: --phase discover | plan --name N (a launched run plan) | cancel --plan ID | get --path /api/... | post --path ... --body '{json}'
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
import { SAMPLE_TABLES, discoverParams, launchPlan } from './runs_helpers.mjs';   // symlink to runs/runs_helpers.mjs, so submit_walk.py copies it
const a = args(); const out = a.out;
const H = { Authorization: `Bearer ${process.env.WALK_TOKEN}`, 'Content-Type': 'application/json' };
async function call(method, path, body) {
  const r = await fetch(APP + path, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t.slice(0, 2000); }
  return { status: r.status, body: j };
}
let res;
if (a.phase === 'discover') {
  const d = (await call('GET', '/api/defaults')).body;
  const T = a.tables ? a.tables.split(',') : SAMPLE_TABLES;
  const session = String(Date.now()) + String(Math.floor(Math.random() * 1e6));
  const params = discoverParams(d.inspireDatabase, T, 'C47 Upgrade Bakery', session);
  res = await call('POST', '/api/run', { notebook_path: a.notebook || d.notebookPath, params, warehouse_id: d.warehouseId, samples_choice: a.choice || 'descriptions' });
  res.session = session;
} else if (a.phase === 'plan' || a.phase === 'cancel') {   // gaterc: plans the runs walk sees are the walk SP's own, so the seed launches them as the walk SP
  const d = (await call('GET', '/api/defaults')).body; const q = { inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId };
  const req = { post: async (u, o) => { const r = await call('POST', u.slice(APP.length), o.data); return { status: () => r.status, json: async () => r.body }; } };
  res = a.phase === 'plan' ? await launchPlan(req, APP, q, { name: a.name, notebook: a.notebook || d.notebookPath }) : await call('POST', '/api/inspire/runplans/cancel', { ...q, planId: a.plan });
} else if (a.phase === 'inventory') {  // D-C63-9: the session's use cases, so the gate seed can build one App (as the run4 seed did)
  const d = (await call('GET', '/api/defaults')).body; const q = `inspire_database=${encodeURIComponent(d.inspireDatabase)}&warehouse_id=${encodeURIComponent(d.warehouseId)}`;
  res = { usecases: (await call('GET', `/api/inspire/usecases?session_id=${a.session}&${q}`)).body };
} else if (a.phase === 'get') res = await call('GET', a.path);
else if (a.phase === 'post') res = await call('POST', a.path, JSON.parse(a.body || '{}'));
else if (a.phase === 'put') res = await call('PUT', a.path, JSON.parse(a.body || '{}'));
writeFileSync(`${out}/seed_${a.phase}.json`, JSON.stringify(res, null, 1));
console.log('RESULT ' + JSON.stringify(res).slice(0, 3500));
