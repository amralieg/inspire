// b268 (REQ-649): list every catalog the walker sees with its effective grants (find_preflight.grantVerdict) and table count. Read-only; prints a JSON table to the log.
import { mkdirSync, writeFileSync } from 'node:fs';
import { grantVerdict } from './find_preflight.mjs';
const out = process.argv[process.argv.indexOf('--out') + 1];
const host = process.env.WALK_HOST, H = { Authorization: `Bearer ${process.env.WALK_TOKEN}` };
const get = async (p) => { const r = await fetch(host + p, { headers: H }); return r.ok ? r.json() : { _err: r.status }; };
const me = (await get('/api/2.0/preview/scim/v2/Me')).userName;
const cats = ((await get('/api/2.1/unity-catalog/catalogs')).catalogs || []).map((c) => c.name);
const rows = [];
for (const c of cats) {
  const eff = await get(`/api/2.1/unity-catalog/effective-permissions/catalog/${encodeURIComponent(c)}?principal=${encodeURIComponent(me)}`);
  const g = eff._err ? { ok: false, have: [`err ${eff._err}`] } : grantVerdict(eff);
  let tables = 0; const schemas = ((await get(`/api/2.1/unity-catalog/schemas?catalog_name=${encodeURIComponent(c)}`)).schemas || []).map((s) => s.name).filter((s) => s !== 'information_schema');
  for (const s of schemas) { let tok = ''; do { const r = await get(`/api/2.1/unity-catalog/tables?catalog_name=${encodeURIComponent(c)}&schema_name=${encodeURIComponent(s)}&max_results=500${tok ? `&page_token=${tok}` : ''}`); tables += (r.tables || []).length; tok = r.next_page_token || ''; } while (tok); }
  rows.push({ catalog: c, selectOk: g.ok, grants: g.have, schemas: schemas.length, tables });
}
console.log('SCAN ' + JSON.stringify(rows));
mkdirSync(out, { recursive: true }); writeFileSync(`${out}/scan.json`, JSON.stringify(rows, null, 1));
