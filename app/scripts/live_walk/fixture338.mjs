// REQ-338 fixture for walk338, run as the walk identity through the walk job (the walk SP owns the catalog, so no one else can build or drop it).
// Usage: --mode setup|drop --catalog C --warehouse W [--app-sp CLIENT_ID]   (setup: schema fx, six tables, USE CATALOG for the App SP only; drop: DROP CATALOG CASCADE, D-33)
// The App SP gets no catalog-level SELECT here, so walk338's table and schema REVOKE can take its access away (see tablesGuard.inheritedGrantProblem).
import { args, results } from './walklib.mjs';
const a = args(); const out = a.out; const CAT = a.catalog; const SP = a['app-sp'];
const res = results(out, { walk: 'fixture338', mode: a.mode, catalog: CAT });
async function sql(statement) {
  const host = (process.env.WALK_HOST || '').replace(/\/$/, '');
  const r = await fetch(`${host}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ warehouse_id: a.warehouse, statement, wait_timeout: '50s' }) });
  const j = await r.json().catch(() => ({}));
  return { state: j.status?.state || `http ${r.status}`, error: (j.status?.error?.message || j.message || '').slice(0, 300) };
}
const steps = a.mode === 'drop' ? [`DROP CATALOG IF EXISTS ${CAT} CASCADE`] : [
  `CREATE SCHEMA IF NOT EXISTS ${CAT}.fx`,
  ...[1, 2, 3, 4, 5, 6].map((n) => `CREATE TABLE IF NOT EXISTS ${CAT}.fx.table_with_a_long_descriptive_name_number_${n} AS SELECT ${n} AS id`),
  ...(SP ? [`GRANT USE CATALOG ON CATALOG ${CAT} TO \`${SP}\``] : []),
];
let red = 0;
for (const st of steps) { const r = await sql(st); const ok = r.state === 'SUCCEEDED'; if (!ok) red++; res.rows.push({ id: st.slice(0, 80), rag: ok ? 'PASS' : 'FAIL', error: r.error }); console.log(ok ? 'PASS' : 'FAIL', st.slice(0, 90), r.error); }
res.save(); process.exit(red ? 1 : 0);
