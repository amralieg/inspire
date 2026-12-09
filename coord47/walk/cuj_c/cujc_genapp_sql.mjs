// Read-only SQL compare for REQ-461 (C07 money / KPI): runs SELECT/DESCRIBE only, as the walk SP (WALK_TOKEN from env, never printed).
// args: --out DIR --table <fq table> [--host <workspace host>] [--warehouse <id>]
import { writeFileSync, mkdirSync } from 'node:fs';
import { args } from './walklib.mjs';
const a = args(); const out = a.out; mkdirSync(out, { recursive: true });
const host = a.host || 'adb-3642885996758754.14.azuredatabricks.net';
const wh = a.warehouse || '0ece1cdc84e98661';
const tok = process.env.WALK_TOKEN;
if (!tok) { console.log('no WALK_TOKEN'); process.exit(2); }
const res = { table: a.table, steps: [] };
async function sql(statement) {
  if (!/^\s*(select|describe|show)\b/i.test(statement)) throw new Error('read-only: only SELECT/DESCRIBE/SHOW');
  const r = await fetch(`https://${host}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ warehouse_id: wh, statement, wait_timeout: '50s' }) });
  const j = await r.json().catch(() => ({}));
  const step = { statement, http: r.status, state: j.status?.state, error: j.status?.error?.message?.slice(0, 400), rows: j.result?.data_array?.slice(0, 50), cols: j.manifest?.schema?.columns?.map((c) => `${c.name}:${c.type_text}`) };
  res.steps.push(step); console.log(JSON.stringify({ ...step, rows: step.rows?.length }));
  return step;
}
if (a.sqls) { for (const q of String(a.sqls).split(';;')) await sql(q.trim()); writeFileSync(`${out}/sql.json`, JSON.stringify(res, null, 1)); process.exit(0); }
const d = await sql(`DESCRIBE TABLE ${a.table}`);
await sql(`SELECT count(*) AS n FROM ${a.table}`);
const num = (d.rows || []).filter((r) => /^(int|bigint|double|float|decimal|smallint|tinyint)/i.test(r[1]) && !/^_/.test(r[0])).map((r) => r[0]).slice(0, 12);
if (num.length) await sql(`SELECT ${num.map((c) => `sum(\`${c}\`) AS \`sum_${c}\``).join(', ')} FROM ${a.table}`);
writeFileSync(`${out}/sql.json`, JSON.stringify(res, null, 1));
