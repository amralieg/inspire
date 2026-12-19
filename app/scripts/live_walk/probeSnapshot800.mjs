// REQ-800 probe: repeats, as the walk identity, each call the App's metadata snapshot makes (metadataSnapshot.js) and records the answer of each, so a 502 on launch names its failing call.
// Usage (through submit_walk.py): probeSnapshot800.mjs probe -- --warehouse ID --tables c.s.t1
import { writeFileSync } from 'node:fs';
import { args } from './walklib.mjs';

const a = args();
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, '');
const TOKEN = process.env.WALK_TOKEN || '';
const call = async (name, path, method = 'GET', body) => {
  const r = await fetch(HOST + path, { method, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  return { name, status: r.status, body: text.slice(0, 300) };
};
const wsPath = String(a.out).replace(/^\/Workspace/, '');
const [cat, sch] = String(a.tables || 'samples.bakehouse.x').split('.');
const rows = [];
rows.push(await call('whoami', '/api/2.0/preview/scim/v2/Me'));
rows.push(await call('sql information_schema', '/api/2.0/sql/statements', 'POST', { warehouse_id: a.warehouse, statement: `SELECT table_name FROM \`${cat}\`.\`information_schema\`.\`tables\` WHERE lower(table_schema) = '${sch}' LIMIT 2`, wait_timeout: '30s' }));
rows.push(await call('mkdirs snapshot folder', '/api/2.0/workspace/mkdirs', 'POST', { path: `${wsPath}/.inspire_snapshots` }));
rows.push(await call('import snapshot file', '/api/2.0/workspace/import', 'POST', { path: `${wsPath}/.inspire_snapshots/probe.jsonl.gz`, format: 'AUTO', overwrite: true, content: Buffer.from('{"view":"tables"}\n').toString('base64') }));
rows.push(await call('folder permissions', `/api/2.0/workspace/get-status?path=${encodeURIComponent(wsPath)}`));
for (const r of rows) console.log(`PROBE ${r.name} ${r.status} ${r.body.replace(/\s+/g, ' ')}`);
writeFileSync(`${a.out}/probe_snapshot.json`, JSON.stringify(rows, null, 1));
