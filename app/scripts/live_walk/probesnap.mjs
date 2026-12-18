// REQ-1151 probe: repeats, as the walk SP, the two kinds of calls the App's launch snapshot makes with the person token (metadataSnapshot.js):
// the information_schema reads on the warehouse, then the workspace import into <out>/.inspire_snapshots. Prints each status and answer line, never a token.
// Args: --out dir --catalog C --warehouse ID
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { args } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, '');
const H = { Authorization: `Bearer ${process.env.WALK_TOKEN}`, 'Content-Type': 'application/json' };
const call = async (path, method, body) => { const r = await fetch(HOST + path, { method, headers: H, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, text: (await r.text()).slice(0, 400) }; };
const rows = [];
const log = (k, v) => { rows.push(`${k} ${v}`); console.log(k, v); };
for (const view of ['schemata', 'tables', 'columns', 'table_constraints', 'key_column_usage', 'referential_constraints', 'table_tags', 'column_tags']) {
  const r = await call('/api/2.0/sql/statements', 'POST', { warehouse_id: a.warehouse, wait_timeout: '30s', statement: `SELECT * FROM \`${a.catalog}\`.\`information_schema\`.\`${view}\` LIMIT 1` });
  let j = {}; try { j = JSON.parse(r.text); } catch { /* truncated */ }
  log(`sql ${view}`, `${r.status} ${(j.status || {}).state || ''} ${((j.status || {}).error || {}).message || (j.status ? '' : r.text)}`.slice(0, 300));
}
const dir = `${a.out.replace(/^\/Workspace/, '')}/.inspire_snapshots`;
const put = () => call('/api/2.0/workspace/import', 'POST', { path: `${dir}/probe.jsonl.gz`, format: 'AUTO', overwrite: true, content: gzipSync('{}\n').toString('base64') });
let r = await put(); log('import 1', `${r.status} ${r.text}`);
if (r.status === 404) { const m = await call('/api/2.0/workspace/mkdirs', 'POST', { path: dir }); log('mkdirs', `${m.status} ${m.text}`); r = await put(); log('import 2', `${r.status} ${r.text}`); }
writeFileSync(`${a.out}/probesnap.txt`, rows.join('\n') + '\n');
