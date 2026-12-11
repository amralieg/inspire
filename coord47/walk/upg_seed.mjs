// Seed the scratch App through its API as the walk SP. Phases: --phase discover | get --path /api/... | post --path ... --body '{json}'
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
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
  const T = (a.tables || 'samples.bakehouse.sales_transactions,samples.bakehouse.sales_franchises,samples.bakehouse.sales_customers').split(',');
  const session = String(Date.now()) + String(Math.floor(Math.random() * 1e6));
  const params = { '15_operation': 'Discover Use Cases', '00_business_name': 'C47 Upgrade Bakery', '01_uc_metadata': T.join(','),
    '02_inspire_database': d.inspireDatabase, '03_discovery_type': 'AI Enhanced Discovery', '04_table_election': 'All Tables', '05_use_cases_quality': 'Good',
    '06_business_domains': '', '07_business_priorities': 'Increase Revenue', '08_generation_instructions': '', '09_generation_options': 'PDF Catalog,Excel',
    '10_strategic_context': '', '11_generation_path': '', '12_documents_languages': 'English', '13_generate_genie_code_for': '0', '14_session_id': session, '16_best_of_best_count': '' };
  res = await call('POST', '/api/run', { notebook_path: a.notebook || d.notebookPath, params, warehouse_id: d.warehouseId, samples_choice: a.choice || 'descriptions' });
  res.session = session;
} else if (a.phase === 'get') res = await call('GET', a.path);
else if (a.phase === 'post') res = await call('POST', a.path, JSON.parse(a.body || '{}'));
else if (a.phase === 'put') res = await call('PUT', a.path, JSON.parse(a.body || '{}'));
writeFileSync(`${out}/seed_${a.phase}.json`, JSON.stringify(res, null, 1));
console.log('RESULT ' + JSON.stringify(res).slice(0, 3500));
