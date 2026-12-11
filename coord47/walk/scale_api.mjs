// REQ-803 isolated API timings as the walk SP (one request at a time unless stated), on the 5,000-table estate.
// Separates "the server is slow" from "the wizard fires a storm of requests". Every request has a 120 s cap.
import { args, launch, openContext, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const CAT = a.catalog || 'inspire_kinds_rc7'; const WH = '0ece1cdc84e98661';
const fq = (i) => `c47_walk_scale_s${String(i).padStart(3, '0')}`;
const res = results(out, { walk: 'scale_api' });
const browser = await launch(); const { context } = await openContext(browser, {});
const R = context.request;
async function t(id, budget, fn) {
  const t0 = Date.now(); let status = '', note = '';
  try { const r = await fn(); status = r.status(); note = (await r.text()).slice(0, 160).replace(/\s+/g, ' '); } catch (e) { status = 'ERR'; note = String(e.message).slice(0, 120); }
  const seconds = +((Date.now() - t0) / 1000).toFixed(2);
  const row = { id, budget, seconds, status, note, rag: status === 200 && seconds <= budget ? 'PASS' : 'FAIL' };
  console.log(`${row.rag} ${id} ${status} ${seconds}s/${budget}s ${status === 200 ? '' : note}`); res.rows.push(row); res.save(); return row;
}
const get = (p) => () => R.get(APP + p, { timeout: 120000 });
const post = (p, data) => () => R.post(APP + p, { data, timeout: 120000 });
const params = (scope, n = 1) => ({ '00_business_name': 'Scale Walk Co', '02_inspire_database': `${CAT}._inspire`, '14_session_id': String(990000 + n), '15_operation': 'Discover Use Cases', '01_uc_metadata': scope });
for (let k = 0; k < 3; k++) await t(`A_schemas_list_${k}`, 15, get(`/api/catalogs/${CAT}/schemas?warehouse_id=${WH}`));
await t('A_catalogs_list', 15, get(`/api/catalogs?warehouse_id=${WH}`));
await t('A_sessions', 20, get('/api/inspire/sessions'));
for (const i of [0, 1, 19, 20, 99]) await t(`B_tables_${fq(i)}`, 15, get(`/api/tables/${CAT}/${fq(i)}?warehouse_id=${WH}`));
for (const n of [1, 2, 5, 20]) await t(`C_run_check_${n}_schemas`, 15, post('/api/run/check', { params: params(Array.from({ length: n }, (_, i) => `${CAT}.${fq(i)}`).join(',')), warehouse_id: WH }));
await t('C_run_check_whole_catalog', 15, post('/api/run/check', { params: params(CAT), warehouse_id: WH }));
await t('D_classify_1_schema', 20, post('/api/inspire/scope/classify', { warehouse_id: WH, progress_id: 'w1', catalogs: [CAT], picks: [`${CAT}.${fq(0)}`], chosen: true }));
await t('D_classify_20_schemas', 20, post('/api/inspire/scope/classify', { warehouse_id: WH, progress_id: 'w2', catalogs: [CAT], picks: Array.from({ length: 20 }, (_, i) => `${CAT}.${fq(i)}`), chosen: true }));
// E: the 20 domain schemas one after the other: run check (what Start asks first) per domain
for (let i = 0; i < 20; i++) await t(`E_run_check_domain_${String(i).padStart(2, '0')}`, 15, post('/api/run/check', { params: params(`${CAT}.${fq(i)}`, i), warehouse_id: WH }));
// F: the wizard's storm: 20 run checks fired at once with growing scope (what ticking 20 boxes does)
{ const t0 = Date.now(); const rs = await Promise.all(Array.from({ length: 20 }, (_, n) => R.post(APP + '/api/run/check', { data: { params: params(Array.from({ length: n + 1 }, (_, i) => `${CAT}.${fq(i)}`).join(','), n), warehouse_id: WH }, timeout: 120000 }).then((r) => `${r.status()}`, (e) => 'ERR')));
  const row = { id: 'F_storm_20_parallel_run_checks', budget: 15, seconds: +((Date.now() - t0) / 1000).toFixed(2), statuses: rs.join(','), rag: rs.every((s) => s === '200') && (Date.now() - t0) / 1000 <= 15 ? 'PASS' : 'FAIL' }; console.log(row.rag, row.id, row.seconds, row.statuses); res.rows.push(row); res.save(); }
await browser.close();
