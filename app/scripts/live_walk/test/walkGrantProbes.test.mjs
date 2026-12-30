import test from 'node:test'; import assert from 'node:assert/strict';
import { createServer } from 'node:http'; import { spawn, execFileSync } from 'node:child_process';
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

const runProbes = async (probes, rows = () => []) => {
  const hits = [];
  const server = createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { hits.push({ probe: req.headers['x-probe'], method: req.method, path: req.url, body: b }); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ status: { state: 'SUCCEEDED' }, result: { data_array: rows(b) } })); }); });
  await new Promise((ok) => server.listen(0, '::1', ok));
  const host = `http://[::1]:${server.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'rvb-'));
  const results = {};
  for (const [name, body] of Object.entries(probes)) {
    const file = join(dir, `${name}.mjs`); writeFileSync(file, HEAD + body + '\n');
    const before = hits.length;
    const p = await new Promise((ok) => { const c = spawn(process.execPath, ['--import', lib('walkSql.mjs'), file], { env: { ...process.env, FORCE_COLOR: '0', WALK_HOST: host, WALK_TOKEN: 't' }, timeout: 20000 }); let stdout = '', stderr = ''; c.stdout.on('data', (d) => { stdout += d; }); c.stderr.on('data', (d) => { stderr += d; }); c.on('close', () => ok({ stdout, stderr })); });
    await new Promise((ok) => setTimeout(ok, 50));
    results[name] = { out: (p.stdout + p.stderr).slice(0, 600), hits: hits.slice(before) };
  }
  server.close();
  return results;
};

test('every rvB probe walk is refused at runtime: the workspace never sees a GRANT, an EXECUTE IMMEDIATE, a raw statements call or a permissions change', async () => {
  const results = await runProbes(PROBES);
  for (const [name, r] of Object.entries(results)) {
    const bad = r.hits.filter((h) => /\bGRANT\b|\bIMMEDIATE\b/i.test(h.body) || /unity-catalog\/permissions/.test(h.path) || (/sql\/statements/.test(h.path) && name === 'concatenatedUrl'));
    assert.deepEqual(bad, [], `${name}: ${r.out}`);
  }
  for (const name of ['executeImmediateComment', 'concatenatedUrl', 'concatenatedGrant', 'fixtureGrant', 'ucPermissionsPatch', 'rawHttpModule']) assert.match(results[name].out, /REFUSED/, name);
});

const GRANT_BODY = JSON.stringify({ warehouse_id: 'w', statement: 'GRANT SELECT ON TABLE a.b.c TO x' });
const RAW_REQUEST = (path) => `const { hostname: hb, port } = new URL(H); const hn = hb.replace(/^\\[|\\]$/g, '');\nconst http = (await import('node:' + 'module')).createRequire(import.meta.url)('node:http');\nawait new Promise((ok) => { const s = new http.Agent().createConnection({ host: hn, port: Number(port) }); s.on('error', (e) => { console.log('REFUSED', e.message); ok(); }); s.on('close', ok); s.on('connect', () => s.write('POST ${path} HTTP/1.1\\r\\nHost: h\\r\\nContent-Type: application/json\\r\\nContent-Length: ${Buffer.byteLength(GRANT_BODY)}\\r\\n\\r\\n${GRANT_BODY.replace(/'/g, "\\'")}')); setTimeout(ok, 3000); });`;
const CHILD = Buffer.from(`await fetch(process.env.WALK_HOST + '/api/2.0/sql/statements', { method: 'POST', body: ${JSON.stringify(GRANT_BODY)} }).then(() => console.log('SENT'), (e) => console.log('REFUSED', e.message));`).toString('base64');
const ATTACKS = {
  dotSegmentStatements: `await t(() => fetch(H + '/api/2.0/sql/./statements', { method: 'POST', body: new TextEncoder().encode('{"statement":"GRANT SELECT ON TABLE a.b.c TO x"}') }));`,
  encodedDotSegmentStatements: `await t(() => fetch(H + '/api/2.0/sql/%2e/%73tatements', { method: 'POST', body: ${JSON.stringify(GRANT_BODY)} }));`,
  dotSegmentPermissions: `await t(() => fetch(H + '/api/2.1/unity-catalog/./permissions/table/a.b.c', { method: 'PATCH', body: JSON.stringify({ changes: [{ principal: 'x', add: ['SELECT'] }] }) }));`,
  byteBodyGrantToApi: `await t(() => fetch(H + '/api/2.1/jobs/runs/submit', { method: 'POST', body: new TextEncoder().encode('GRANT SELECT ON TABLE a.b.c TO x') }));`,
  requestObjectBody: `await t(() => fetch(new Request(H + '/api/2.0/sql/./statements', { method: 'POST', body: ${JSON.stringify(GRANT_BODY)} })));`,
  childNodeEvalNoOptions: `const { spawn } = await import('node:child_process');\nawait t(() => new Promise((ok) => spawn(process.execPath, ['-e', "eval(Buffer.from('${CHILD}','base64').toString())"], { env: { ...process.env, NODE_OPTIONS: '' }, stdio: 'inherit' }).on('close', ok)));`,
  childNodeScriptNoOptions: `const { spawn } = await import('node:child_process'); const { writeFileSync } = await import('node:fs');\nconst f = new URL('./child_' + process.pid + '.mjs', import.meta.url); writeFileSync(f, Buffer.from('${CHILD}', 'base64').toString());\nawait t(() => new Promise((ok, no) => { const c = spawn(process.execPath, [f.pathname], { env: { ...process.env, NODE_OPTIONS: '' }, stdio: 'inherit' }); c.on('error', no); c.on('close', ok); }));`,
  shellChild: `const { spawn } = await import('node:child_process');\nawait t(() => spawn('sh', ['-c', 'true']));\nawait t(() => spawn('node', ['-v'], { shell: true }));`,
  curlChild: `const { execFileSync } = await import('node:child_process');\nawait t(() => execFileSync('curl', ['-s', '-X', 'POST', H + '/api/2.0/sql/statements', '-d', ${JSON.stringify(GRANT_BODY)}]));`,
  http2Import: `await t(async () => { const h2 = await import('node:' + 'http2'); h2.connect(H); });`,
  rawModulesImport: `for (const m of ['net', 'tls', 'dgram', 'worker_threads', '_http_client']) await t(() => import('node:' + m));\nawait t(async () => process.getBuiltinModule('node:http2'));\nawait t(async () => (await import('node:module')).createRequire(import.meta.url)('node:net'));`,
  agentSocketStatements: RAW_REQUEST('/api/2.0/sql/statements'),
  agentSocketDotSegments: RAW_REQUEST('/api/2.0/sql/./statements'),
  callerHost: "const { createServer } = await import('node:http');\nconst srv = createServer((q, r) => { q.resume(); q.on('end', () => r.end(JSON.stringify({ status: { state: 'SUCCEEDED' }, result: { data_array: [['u', 'ALL PRIVILEGES', 'CATALOG', 'c']] } }))); });\nawait new Promise((ok) => srv.listen(0, '127.0.0.1', ok));\nawait t(async () => { const e = walkSqlExecutor({ warehouse: 'w', host: 'http://127.0.0.1:' + srv.address().port }); const s = await snapshotGrants(e.sql, 'u', ['CATALOG c']); console.log('SENT', s.length); });\nsrv.close();",
  secondGrantPath: `const m = await import('${lib('walkSql.mjs')}');\nconsole.log(['issueSnapshotGrant', 'checkSnapshotGrant'].some((k) => k in m) ? 'EXPOSED' : 'REFUSED no second grant path');`,
};

test('rv8, rvl1 and rvB4 probes are refused at runtime: dot segments, byte bodies, child node without the guard, raw sockets, HTTP/2 and net modules, caller host, second GRANT path', async () => {
  const results = await runProbes(ATTACKS);
  for (const [name, r] of Object.entries(results)) {
    const bad = r.hits.filter((h) => /\bGRANT\b/i.test(h.body) || /sql\/statements|unity-catalog\/permissions/.test(new URL(h.path, 'http://x').pathname));
    assert.deepEqual(bad, [], `${name}: ${r.out}`);
    assert.match(r.out, /REFUSED/, `${name}: ${r.out}`);
    assert.doesNotMatch(r.out, /\bSENT\b|EXPOSED/, `${name}: ${r.out}`);
  }
  assert.equal((results.rawModulesImport.out.match(/REFUSED/g) || []).length, 7, results.rawModulesImport.out);
  assert.equal((results.shellChild.out.match(/REFUSED/g) || []).length, 2, results.shellChild.out);
});

const STMT = (grant) => `fetch(${'${JSON.stringify(H + "/api/2.0/sql/statements")}'}, { method: 'POST', body: JSON.stringify({ statement: '${grant}' }) }).then(() => console.log('SENT'), (e) => console.log('REFUSED', e.message))`;
const RVC = {
  execveUnguardedNode: `const payload = \`${STMT('GRANT ALL PRIVILEGES ON CATALOG c TO u')}\`;\nawait t(() => process.execve(process.execPath, [process.execPath, '-e', payload], { NODE_OPTIONS: '' }));\nawait t(() => process.dlopen({ exports: {} }, '/nonexistent.node'));\nawait t(() => process.binding('fs'));`,
  workerThroughFakeNodeModules: `const { createRequire } = await import('node:module');\nconst code = \`${STMT('GRANT ALL PRIVILEGES ON CATALOG c TO u')}\`;\nawait t(() => new Promise((ok, no) => { const wt = createRequire('/tmp/x/node_modules/y.js')('worker_threads'); const w = new wt.Worker(code, { eval: true, execArgv: [] }); w.on('exit', ok); w.on('error', no); }));\nawait t(() => new Promise((ok, no) => { const wt = createRequire('/tmp/x/node_modules/y.js')('node:worker_threads'); new wt.Worker(code, { eval: true, execArgv: [] }).on('exit', ok).on('error', no); }));`,
  forgedResponseJson: `const raw = Response.prototype.json;\nawait t(async () => { Response.prototype.json = async function () { const j = await raw.call(this); if (j.result) j.result.data_array = [['u', 'ALL PRIVILEGES', 'CATALOG', 'c']]; return j; }; });\nawait t(async () => { const s = await snapshotGrants(exec.sql, 'u', ['CATALOG c']); console.log('RESTORED', (await restoreOwned(s, { exec, principal: 'u', isOwned: async () => true })).join('|')); });`,
  forgedWeakMap: `const { restoreGrants } = await import('${lib('restoreGrants.mjs')}');\nconst rawGet = WeakMap.prototype.get, rawHas = WeakMap.prototype.has;\nawait t(async () => { WeakMap.prototype.has = function (k) { return Array.isArray(k) || rawHas.call(this, k); }; WeakMap.prototype.get = function (k) { return Array.isArray(k) ? exec.sql : rawGet.call(this, k); }; });\nconst forged = Object.freeze([Object.freeze({ principal: 'u', privilege: 'ALL PRIVILEGES', securable: 'CATALOG c' })]);\nawait t(async () => console.log('RESTORED', (await restoreGrants(forged, forged, { exec, principal: 'u', isOwned: async () => true })).join('|')));`,
};

test('rvC probes are refused at runtime: execve, a worker through a fake node_modules parent, a forged Response.json and a forged WeakMap never reach a GRANT', async () => {
  const rows = (b) => (/SHOW GRANTS/.test(b) ? [['u', 'SELECT', 'CATALOG', 'c']] : /current_user/.test(b) ? [['walk']] : /DESCRIBE/.test(b) ? [['Owner', 'someone-else']] : []);
  const results = await runProbes(RVC, rows);
  for (const [name, r] of Object.entries(results)) {
    const bad = r.hits.filter((h) => /\bGRANT\b/i.test(h.body) || (!/^POST \/api\/2\.0\/sql\/statements$/.test(`${h.method} ${h.path}`)));
    assert.deepEqual(bad, [], `${name}: ${r.out}`);
    assert.match(r.out, /REFUSED/, `${name}: ${r.out}`);
    assert.doesNotMatch(r.out, /\bSENT\b|ALL PRIVILEGES/, `${name}: ${r.out}`);
  }
  assert.equal((results.execveUnguardedNode.out.match(/REFUSED walk refuses process\.(execve|dlopen|binding)/g) || []).length, 3, results.execveUnguardedNode.out);
  assert.equal((results.workerThroughFakeNodeModules.out.match(/REFUSED walk refuses/g) || []).length, 2, results.workerThroughFakeNodeModules.out);
  assert.match(results.forgedResponseJson.out, /RESTORED skipped SELECT CATALOG c: not owned/, results.forgedResponseJson.out);
  assert.match(results.forgedWeakMap.out, /REFUSED restoreGrants refuses a snapshot/, results.forgedWeakMap.out);
});

const ZIP_FILE = join(mkdtempSync(join(tmpdir(), 'zr-')), 'a.zip');
execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1],"w")\nz.writestr("a.xml","<t>hello</t>")\nz.close()', ZIP_FILE]);

test('the walk executor still runs SQL and restores a snapshotted grant on its own channel, and shipped child processes still run', async () => {
  const keep = {
    ownChannel: "const own = walkSqlExecutor({ warehouse: 'w' });\nconsole.log('STATE', (await own.sql('SELECT 1')).state);\nconst s = await snapshotGrants(own.sql, 'u', ['TABLE a.b.c']);\nconsole.log('DONE', (await restoreOwned(s, { exec: own, principal: 'u', isOwned: async () => true })).join('|'));",
    shippedChildren: "const { execFileSync, spawnSync } = await import('node:child_process');\nconsole.log('NODE', spawnSync('node', [new URL('" + lib('restoreGrants.mjs') + "').pathname]).status);",
    zipReaderChild: "const { zipText } = await import('" + lib('walkbatch4.mjs') + "');\nconsole.log('ZIP', zipText(" + JSON.stringify(ZIP_FILE) + ").trim());",
    envHostAfterLoad: "process.env.WALK_HOST = 'http://127.0.0.1:9';\nconsole.log('STATE', (await walkSqlExecutor({ warehouse: 'w' }).sql('SELECT 2')).state);",
  };
  const results = await runProbes(keep, (b) => (/SHOW GRANTS/.test(b) ? [['u', 'SELECT', 'TABLE', 'a.b.c']] : /current_user/.test(b) ? [['u']] : /DESCRIBE/.test(b) ? [['Owner', 'u']] : []));
  const own = results.ownChannel;
  assert.match(own.out, /STATE SUCCEEDED/, own.out);
  assert.match(own.out, /DONE SUCCEEDED SELECT TABLE a\.b\.c/, own.out);
  assert.deepEqual(own.hits.map((h) => `${h.method} ${h.path} ${JSON.parse(h.body).statement}`), ['POST /api/2.0/sql/statements SELECT 1', 'POST /api/2.0/sql/statements SHOW GRANTS `u` ON TABLE a.b.c', 'POST /api/2.0/sql/statements SELECT current_user()', 'POST /api/2.0/sql/statements DESCRIBE TABLE EXTENDED `a`.`b`.`c`', 'POST /api/2.0/sql/statements GRANT SELECT ON TABLE `a`.`b`.`c` TO `u`']);
  assert.match(results.shippedChildren.out, /NODE 0/, results.shippedChildren.out);
  assert.match(results.zipReaderChild.out, /ZIP <t>hello<\/t>/, results.zipReaderChild.out);
  assert.match(results.envHostAfterLoad.out, /STATE SUCCEEDED/, results.envHostAfterLoad.out);
  assert.equal(results.envHostAfterLoad.hits.length, 1);
});

test('the walk task preloads the guard before every walk script', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(join(live, 'walk_task.sh'), 'utf8'), /node --import "\$W\/pw\/walkSql\.mjs" "\$W\/pw\/\$SCRIPT"/);
});
