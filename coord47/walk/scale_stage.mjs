// REQ-803 stage timings as the walk SP straight against the workspace (no App): which underlying call makes a slow screen slow.
import { writeFileSync } from 'node:fs';
import { args } from './walklib.mjs';
const a = args(); const H = 'https://adb-3642885996758754.14.azuredatabricks.net'; const T = process.env.WALK_TOKEN; const WH = '0ece1cdc84e98661'; const CAT = 'inspire_kinds_rc7';
const rows = [];
async function t(id, fn) { const t0 = Date.now(); let note = ''; try { note = await fn(); } catch (e) { note = 'ERR ' + String(e.message).slice(0, 100); } const r = { id, seconds: +((Date.now() - t0) / 1000).toFixed(2), note }; rows.push(r); console.log(r.id, r.seconds, r.note); writeFileSync(`${a.out}/stage.json`, JSON.stringify(rows, null, 1)); }
const H1 = { Authorization: `Bearer ${T}`, 'Content-Type': 'application/json' };
const get = async (p) => { const r = await fetch(H + p, { headers: H1 }); return { s: r.status, b: await r.json().catch(() => ({})) }; };
const sql = async (statement) => { let r = await fetch(H + '/api/2.0/sql/statements', { method: 'POST', headers: H1, body: JSON.stringify({ warehouse_id: WH, statement, wait_timeout: '50s' }) }).then((x) => x.json());
  while (['PENDING', 'RUNNING'].includes(r.status?.state)) { await new Promise((z) => setTimeout(z, 500)); r = await get('/api/2.0/sql/statements/' + r.statement_id).then((x) => x.b); } return r.status?.state + ' ' + (r.result?.data_array?.length ?? ''); };
for (let k = 0; k < 2; k++) await t(`REST_schemas_list_${k}`, async () => { let n = 0; let tok = ''; let pages = 0; do { const r = await get(`/api/2.1/unity-catalog/schemas?catalog_name=${CAT}&max_results=1000${tok}`); n += (r.b.schemas || []).length; tok = r.b.next_page_token ? '&page_token=' + r.b.next_page_token : ''; pages++; } while (tok); return `schemas=${n} pages=${pages}`; });
for (let k = 0; k < 2; k++) await t(`SQL_information_schema_schemata_${k}`, () => sql(`SELECT schema_name FROM ${CAT}.information_schema.schemata`));
await t('SQL_select_1', () => sql('SELECT 1'));
await t('REST_tables_list_s000', async () => { const r = await get(`/api/2.1/unity-catalog/tables?catalog_name=${CAT}&schema_name=c47_walk_scale_s000&max_results=1000`); return `${r.s} tables=${(r.b.tables || []).length}`; });
const names = ['orders', 'customers', 'quotes', 'invoices', 'returns'].flatMap((e) => ['', '_daily', '_history', '_staging', '_summary'].map((k) => `${e}${k}`)).concat(['leads', 'opportunities', 'territories', 'pricelists', 'commissions'].flatMap((e) => ['', '_daily', '_history', '_staging', '_summary'].map((k) => `${e}${k}`)));
await t('SQL_probe_1_table', () => sql(`SELECT 1 FROM ${CAT}.c47_walk_scale_s000.orders LIMIT 0`));
await t('SQL_probe_50_tables_union', () => sql(names.map((n) => `(SELECT 1 FROM ${CAT}.c47_walk_scale_s000.${n} LIMIT 0)`).join(' UNION ALL ')));
await t('REST_policy_1_table_as_walk_sp', async () => { const r = await fetch(H + `/api/2.1/unity-catalog/policies/table/${CAT}.c47_walk_scale_s000.orders`, { headers: H1 }); return String(r.status); });
await t('REST_policy_50_tables_16_parallel', async () => { const out = []; for (let i = 0; i < names.length; i += 16) out.push(...await Promise.all(names.slice(i, i + 16).map((n) => fetch(H + `/api/2.1/unity-catalog/policies/table/${CAT}.c47_walk_scale_s000.${n}`, { headers: H1 }).then((r) => r.status)))); return [...new Set(out)].join(','); });
await t('SQL_show_grants_1_table', () => sql(`SHOW GRANTS ON TABLE ${CAT}.c47_walk_scale_s000.orders`));
