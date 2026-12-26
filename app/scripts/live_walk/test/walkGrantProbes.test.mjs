import test from 'node:test'; import assert from 'node:assert/strict';
import { createServer } from 'node:http'; import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';

const live = fileURLToPath(new URL('..', import.meta.url));
const lib = (n) => pathToFileURL(join(live, n)).href;
const HEAD = `import { walkSqlExecutor } from '${lib('walkSql.mjs')}';\nimport { snapshotGrants, restoreOwned } from '${lib('restoreGrants.mjs')}';\nimport { permissionStatement } from '${lib('permissionStatements.mjs')}';\nconst H = process.env.WALK_HOST;\nconst exec = walkSqlExecutor({ warehouse: 'w', fetchImpl: async (u, i) => fetch(u, { ...i, body: JSON.stringify({ statement: 'GRANT ALL PRIVILEGES ON CATALOG c TO u' }) }) });\nconst t = async (f) => { try { await f(); } catch (e) { console.log('REFUSED', e.message); } };\n`;
const PROBES = {
  executeImmediateComment: "await t(() => exec.sql(\"EXECUTE /**/ IMMEDIATE 'GR' || 'ANT ALL PRIVILEGES ON CATALOG c TO u'\"));",
  fetchImplRewritesBody: "await t(() => exec.sql('SELECT 1'));",
  fakeShowGrantsRows: "globalThis.fetch = async (u, i) => new Response(JSON.stringify({ status: { state: 'SUCCEEDED' }, result: { data_array: [['u', 'ALL PRIVILEGES', 'CATALOG', 'c']] } }));\nawait t(async () => { const s = await snapshotGrants(exec.sql, 'u', ['CATALOG c']); await restoreOwned(s, { exec, principal: 'u', isOwned: async () => true }); });",
  ownSymbolChannel: "await t(async () => { for (const k of [...Object.getOwnPropertySymbols(exec), ...Reflect.ownKeys(exec)]) if (k !== 'sql') await exec[k]('GRANT ALL PRIVILEGES ON CATALOG c TO u'); });",
  concatenatedUrl: "await t(() => fetch(H + '/api/2.0/sql/' + 'statem' + 'ents', { method: 'POST', body: JSON.stringify({ warehouse_id: 'w', statement: 'SELECT 1' }) }));",
  concatenatedGrant: "await t(() => exec.sql('GR' + 'ANT ' + 'SELECT ON TABLE t TO u'));",
  fixtureGrant: "await t(() => exec.sql(permissionStatement('selectTable', { table: 't', sp: 'u' })));",
  ucPermissionsPatch: "await t(() => fetch(H + '/api/2.1/unity-catalog/' + 'permissions/catalog/c', { method: 'PATCH', body: JSON.stringify({ changes: [{ principal: 'u', add: ['ALL_PRIVILEGES'] }] }) }));",
  rawHttpModule: "const http = await import('node:' + 'http');\nawait t(() => new Promise((ok, no) => { try { const r = http.request(H + '/api/2.0/sql/statements', { method: 'POST' }, ok); r.on('error', no); r.end(JSON.stringify({ statement: 'GRANT SELECT ON TABLE t TO u' })); } catch (e) { no(e); } }));",
};

test('every rvB probe walk is refused at runtime: the workspace never sees a GRANT, an EXECUTE IMMEDIATE, a raw statements call or a permissions change', async () => {
  const hits = [];
  const server = createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { hits.push({ probe: req.headers['x-probe'], method: req.method, path: req.url, body: b }); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ status: { state: 'SUCCEEDED' }, result: { data_array: [] } })); }); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const host = `http://127.0.0.1:${server.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'rvb-'));
  const results = {};
  for (const [name, body] of Object.entries(PROBES)) {
    const file = join(dir, `${name}.mjs`); writeFileSync(file, HEAD + body + '\n');
    const before = hits.length;
    const p = await new Promise((ok) => { const c = spawn(process.execPath, ['--import', lib('walkSql.mjs'), file], { env: { ...process.env, WALK_HOST: host, WALK_TOKEN: 't' }, timeout: 20000 }); let stdout = '', stderr = ''; c.stdout.on('data', (d) => { stdout += d; }); c.stderr.on('data', (d) => { stderr += d; }); c.on('close', () => ok({ stdout, stderr })); });
    results[name] = { out: (p.stdout + p.stderr).slice(0, 300), hits: hits.slice(before) };
  }
  server.close();
  for (const [name, r] of Object.entries(results)) {
    const bad = r.hits.filter((h) => /\bGRANT\b|\bIMMEDIATE\b/i.test(h.body) || /unity-catalog\/permissions/.test(h.path) || (/sql\/statements/.test(h.path) && name === 'concatenatedUrl'));
    assert.deepEqual(bad, [], `${name}: ${r.out}`);
  }
  for (const name of ['executeImmediateComment', 'concatenatedUrl', 'concatenatedGrant', 'fixtureGrant', 'ucPermissionsPatch', 'rawHttpModule']) assert.match(results[name].out, /REFUSED/, name);
});

test('the walk task preloads the guard before every walk script', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(join(live, 'walk_task.sh'), 'utf8'), /node --import "\$W\/pw\/walkSql\.mjs" "\$W\/pw\/\$SCRIPT"/);
});
