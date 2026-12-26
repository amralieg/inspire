import test from 'node:test'; import assert from 'node:assert/strict';
import { walkSqlExecutor, GRANT_CHANNEL } from '../walkSql.mjs';
import { restoreGrants, restoreOwned, snapshotGrants } from '../restoreGrants.mjs';

const ROWS = [['sp1', 'USE SCHEMA', 'SCHEMA', 'c.s'], ['sp1', 'SELECT', 'SCHEMA', 'c.s'], ['sp1', 'SELECT', 'CATALOG', 'c']];
const fake = () => {
  const seen = [];
  const fetchImpl = async (_url, init) => {
    const st = JSON.parse(init.body).statement; seen.push(st);
    const m = st.match(/^SHOW GRANTS `[^`]*` ON (\w+) (.+)$/);
    return { status: 200, json: async () => ({ status: { state: 'SUCCEEDED' }, result: { data_array: m ? ROWS.filter((r) => r[2] === m[1] && r[3] === m[2]) : [] } }) };
  };
  const exec = walkSqlExecutor({ warehouse: 'w', host: 'https://h', token: 't', fetchImpl });
  const snap = async (securables = ['SCHEMA c.s']) => { const s = await snapshotGrants(exec.sql, 'sp1', securables); seen.length = 0; return s; };
  return { seen, exec, snap };
};
const owned = async () => true;

test('the walk SQL executor refuses GRANT at runtime, any case, after comments, and after a semicolon', async () => {
  const { seen, exec } = fake();
  for (const st of ['GRANT SELECT ON TABLE t TO x', 'grant select on table t to x', '  -- note\n Grant select on table t to x', '/* a */ gRaNt select on table t to x', 'SELECT 1; grant select on table t to x']) {
    await assert.rejects(() => exec.sql(st), /refuses GRANT/, st);
  }
  assert.deepEqual(seen, []);
  await exec.sql('REVOKE SELECT ON TABLE t FROM x'); await exec.sql('SHOW GRANTS ON TABLE t');
  assert.equal(seen.length, 2);
});

test('restoreGrants re-issues exactly the snapshotted privileges to that principal on an owned securable', async () => {
  const { seen, exec, snap } = fake();
  const SNAP = await snap();
  const done = await restoreGrants(SNAP, [SNAP[0]], { exec, principal: 'sp1', isOwned: owned });
  assert.deepEqual(seen, ['GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `sp1`']);
  assert.equal(done.length, 1);
});

test('restoreGrants refuses a privilege not in the snapshot, another principal, and a securable the walk identity does not own', async () => {
  const { seen, exec, snap } = fake();
  const SNAP = await snap();
  const WITH_CATALOG = await snap(['SCHEMA c.s', 'CATALOG c']);
  const dep = { exec, principal: 'sp1', isOwned: owned };
  await assert.rejects(() => restoreGrants(SNAP, [{ principal: 'sp1', privilege: 'ALL PRIVILEGES', securable: 'SCHEMA c.s' }], dep), /not in the snapshot/);
  await assert.rejects(() => restoreGrants(SNAP, [{ principal: 'sp2', privilege: 'SELECT', securable: 'SCHEMA c.s' }], dep), /refuses principal/);
  await assert.rejects(() => restoreGrants(SNAP, [SNAP[0]], { ...dep, isOwned: async () => false }), /does not own/);
  await assert.rejects(() => restoreGrants(WITH_CATALOG, [{ principal: 'sp1', privilege: 'SELECT', securable: 'CATALOG c' }], { ...dep, isOwned: async (s) => s !== 'CATALOG c' }), /does not own/);
  assert.deepEqual(seen, []);
});

test('restoreOwned skips what the walk identity does not own and restores the rest', async () => {
  const { seen, exec, snap: take } = fake();
  const snap = await take(['SCHEMA c.s', 'CATALOG c']);
  const done = await restoreOwned(snap, { exec, principal: 'sp1', isOwned: async (s) => s.startsWith('SCHEMA') });
  assert.equal(seen.length, 2);
  assert.ok(done.some((d) => /skipped SELECT CATALOG c: not owned/.test(d)));
});

test('snapshotGrants keeps only the rows of the revoked principal', async () => {
  const sql = async () => ({ state: 'SUCCEEDED', rows: [['sp1', 'SELECT', 'SCHEMA', 'c.s'], ['other', 'SELECT', 'SCHEMA', 'c.s']], error: '' });
  assert.deepEqual(await snapshotGrants(sql, 'sp1', ['SCHEMA c.s']), [{ principal: 'sp1', privilege: 'SELECT', securable: 'SCHEMA c.s' }]);
});

test('the grant channel exists only on the executor', () => {
  assert.equal(typeof fake().exec[GRANT_CHANNEL], 'function');
});

test('the walk SQL executor refuses GRANT anywhere in the statement and every EXECUTE IMMEDIATE, and still runs SHOW GRANTS', async () => {
  const { permissionStatement } = await import('../permissionStatements.mjs');
  const fixture = permissionStatement('selectTable', { table: 't', sp: 'u' });
  const { seen, exec } = fake();
  for (const st of ["EXECUTE IMMEDIATE 'GRANT SELECT ON TABLE t TO u'", `EXECUTE IMMEDIATE '${fixture.replace(/'/g, "''")}'`, "execute  immediate 'SELECT 1'", 'SELECT 1 FROM t WHERE true GRANT SELECT ON TABLE t TO u', `WITH x AS (SELECT 1) ${fixture}`]) {
    await assert.rejects(() => exec.sql(st), /refuses (GRANT|EXECUTE IMMEDIATE)/, st);
  }
  assert.deepEqual(seen, []);
  await exec.sql('SHOW GRANTS `u` ON TABLE t'); await exec.sql('SHOW GRANTS ON SCHEMA c.s');
  assert.equal(seen.length, 2);
});

test('restoreGrants refuses a fabricated snapshot, one taken through a plain function, and one taken through another executor', async () => {
  const { seen, exec } = fake();
  const dep = { exec, principal: 'sp1', isOwned: owned };
  const forged = [{ principal: 'sp1', privilege: 'ALL PRIVILEGES', securable: 'CATALOG c' }];
  await assert.rejects(() => restoreGrants(forged, forged, dep), /refuses a snapshot/);
  await assert.rejects(() => restoreOwned(forged, dep), /refuses a snapshot/);
  const plain = await snapshotGrants(async () => ({ state: 'SUCCEEDED', rows: [['sp1', 'ALL PRIVILEGES', 'CATALOG', 'c']], error: '' }), 'sp1', ['CATALOG c']);
  await assert.rejects(() => restoreGrants(plain, plain, dep), /refuses a snapshot/);
  const other = await fake().snap(['CATALOG c']);
  await assert.rejects(() => restoreGrants(other, other, dep), /refuses a snapshot/);
  const real = await fake().snap(['SCHEMA c.s']);
  assert.throws(() => real.push(forged[0]));
  assert.throws(() => { real[0].privilege = 'ALL PRIVILEGES'; });
  assert.deepEqual(seen, []);
});

test('snapshotGrants keeps table-level grants so a REVOKE ALL PRIVILEGES ON TABLE is restored', async () => {
  const seen = [];
  const fetchRows = [['sp1', 'SELECT', 'TABLE', 'c.s.t1'], ['sp1', 'SELECT', 'TABLE', 'c.s.t1']];
  const tableExec = walkSqlExecutor({ warehouse: 'w', host: 'https://h', token: 't', fetchImpl: async (_u, init) => { seen.push(JSON.parse(init.body).statement); return { status: 200, json: async () => ({ status: { state: 'SUCCEEDED' }, result: { data_array: /ON TABLE/.test(JSON.parse(init.body).statement) ? fetchRows : [] } }) }; } });
  const snap = await snapshotGrants(tableExec.sql, 'sp1', ['TABLE c.s.t1']);
  assert.deepEqual(snap, [{ principal: 'sp1', privilege: 'SELECT', securable: 'TABLE c.s.t1' }]);
  seen.length = 0;
  await restoreOwned(snap, { exec: tableExec, principal: 'sp1', isOwned: owned });
  assert.deepEqual(seen, ['GRANT SELECT ON TABLE `c`.`s`.`t1` TO `sp1`']);
  const { readFileSync } = await import('node:fs');
  for (const w of ['walk230.mjs', 'walk300_408.mjs', 'walk321.mjs']) {
    const src = readFileSync(new URL(`../${w}`, import.meta.url), 'utf8');
    assert.match(src, /snapshotGrants\(sql, REVOKE_SP, \[\.\.\.TABLES\.map\(\(t\) => `TABLE \$\{t\}`\)/, w);
  }
});

test('walk230, walk300_408 and walk321 restore the grants in a finally block around every revoke', async () => {
  const { readFileSync } = await import('node:fs');
  for (const w of ['walk230.mjs', 'walk300_408.mjs', 'walk321.mjs']) {
    const src = readFileSync(new URL(`../${w}`, import.meta.url), 'utf8');
    const m = src.match(/\ntry \{\n([\s\S]*)\n\} finally \{\n\s*if \(REVOKE_SP\) console\.log\('FINAL regrant', await regrant\(\)\);\n\}\n/);
    assert.ok(m, `${w}: no finally restore`);
    assert.equal(src.split('await revokeHook(facts)').length - 1, 1, w);
    assert.ok(m[1].includes('await revokeHook(facts)'), `${w}: revokeHook outside the try`);
  }
});
