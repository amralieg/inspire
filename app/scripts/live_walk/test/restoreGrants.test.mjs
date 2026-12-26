import test from 'node:test'; import assert from 'node:assert/strict';
import { walkSqlExecutor, GRANT_CHANNEL } from '../walkSql.mjs';
import { restoreGrants, restoreOwned, snapshotGrants } from '../restoreGrants.mjs';

const fake = () => {
  const seen = [];
  const fetchImpl = async (_url, init) => { seen.push(JSON.parse(init.body).statement); return { status: 200, json: async () => ({ status: { state: 'SUCCEEDED' }, result: { data_array: [] } }) }; };
  return { seen, exec: walkSqlExecutor({ warehouse: 'w', host: 'https://h', token: 't', fetchImpl }) };
};
const SNAP = [{ principal: 'sp1', privilege: 'USE SCHEMA', securable: 'SCHEMA c.s' }, { principal: 'sp1', privilege: 'SELECT', securable: 'SCHEMA c.s' }];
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
  const { seen, exec } = fake();
  const done = await restoreGrants(SNAP, [SNAP[0]], { exec, principal: 'sp1', isOwned: owned });
  assert.deepEqual(seen, ['GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `sp1`']);
  assert.equal(done.length, 1);
});

test('restoreGrants refuses a privilege not in the snapshot, another principal, and a securable the walk identity does not own', async () => {
  const { seen, exec } = fake();
  const dep = { exec, principal: 'sp1', isOwned: owned };
  await assert.rejects(() => restoreGrants(SNAP, [{ principal: 'sp1', privilege: 'ALL PRIVILEGES', securable: 'SCHEMA c.s' }], dep), /not in the snapshot/);
  await assert.rejects(() => restoreGrants(SNAP, [{ principal: 'sp2', privilege: 'SELECT', securable: 'SCHEMA c.s' }], dep), /refuses principal/);
  await assert.rejects(() => restoreGrants(SNAP, [SNAP[0]], { ...dep, isOwned: async () => false }), /does not own/);
  await assert.rejects(() => restoreGrants([...SNAP, { principal: 'sp1', privilege: 'SELECT', securable: 'CATALOG c' }], [{ principal: 'sp1', privilege: 'SELECT', securable: 'CATALOG c' }], { ...dep, isOwned: async (s) => s !== 'CATALOG c' }), /does not own/);
  assert.deepEqual(seen, []);
});

test('restoreOwned skips what the walk identity does not own and restores the rest', async () => {
  const { seen, exec } = fake();
  const snap = [...SNAP, { principal: 'sp1', privilege: 'SELECT', securable: 'CATALOG c' }];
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
