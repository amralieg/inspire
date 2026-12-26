import test, { after } from 'node:test'; import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const ROWS = [['sp1', 'USE SCHEMA', 'SCHEMA', 'c.s'], ['sp1', 'SELECT', 'SCHEMA', 'c.s'], ['sp1', 'SELECT', 'CATALOG', 'c'], ['sp1', 'SELECT', 'TABLE', 'c.s.t1'], ['sp1', 'SELECT', 'TABLE', 'c.s.t1']];
const SERVER = `const ROWS = ${JSON.stringify(ROWS)}; const W = new Map(); const of = (w) => { if (!W.has(w)) W.set(w, { seen: [], lookups: [], dropped: [] }); return W.get(w); };
require('node:http').createServer((q, r) => { let b = ''; q.on('data', (c) => { b += c; }); q.on('end', () => {
  const [, kind, w] = q.url.split('/'); r.setHeader('content-type', 'application/json');
  if (kind === 'seen') return r.end(JSON.stringify(of(w)));
  if (kind === 'reset') { W.delete(w); return r.end('{}'); }
  if (kind === 'drop') { of(w).dropped.push(b); return r.end('{}'); }
  const { warehouse_id, statement: st } = JSON.parse(b); const m = st.match(/^SHOW GRANTS \\x60[^\\x60]*\\x60 ON (\\w+) (.+)$/);
  const lookup = /^(SELECT current_user\\(\\)|DESCRIBE )/.test(st); (lookup ? of(warehouse_id).lookups : of(warehouse_id).seen).push(st);
  const rows = m ? ROWS.filter((x) => x[2] === m[1] && x[3] === m[2].replace(/\\x60/g, '') && !of(warehouse_id).dropped.includes(JSON.stringify(x))) : /current_user/.test(st) ? [['sp1']] : /^DESCRIBE /.test(st) ? [['Owner', 'sp1']] : [];
  r.end(JSON.stringify({ status: { state: 'SUCCEEDED' }, result: { data_array: rows } })); }); }).listen(0, '::1', function () { process.stdout.write(this.address().port + ' '); });`;
const srv = spawn(process.execPath, ['-e', SERVER], { stdio: ['ignore', 'pipe', 'inherit'] });
after(() => srv.kill());
process.env.WALK_HOST = `http://[::1]:${await new Promise((ok) => srv.stdout.once('data', (d) => ok(String(d).trim())))}`;
const { walkSqlExecutor } = await import('../walkSql.mjs');
const { restoreGrants, restoreOwned, snapshotGrants } = await import('../restoreGrants.mjs');

let hosts = 0;
const fake = () => {
  const host = `h${++hosts}.test`;
  const state = async () => (await fetch(`${process.env.WALK_HOST}/seen/${host}`)).json();
  const seen = async () => (await state()).seen;
  const lookups = async () => (await state()).lookups;
  const exec = walkSqlExecutor({ warehouse: host, token: 't' });
  const snap = async (securables = ['SCHEMA c.s']) => { const s = await snapshotGrants(exec.sql, 'sp1', securables); await fetch(`${process.env.WALK_HOST}/reset/${host}`, { method: 'POST' }); return s; };
  const drop = (row) => fetch(`${process.env.WALK_HOST}/drop/${host}`, { method: 'POST', body: JSON.stringify(row) });
  return { seen, lookups, exec, snap, drop };
};
const owned = async () => true;

test('the walk SQL executor refuses GRANT at runtime, any case, after comments, and after a semicolon', async () => {
  const { seen, exec } = fake();
  for (const st of ['GRANT SELECT ON TABLE t TO x', 'grant select on table t to x', '  -- note\n Grant select on table t to x', '/* a */ gRaNt select on table t to x', 'SELECT 1; grant select on table t to x']) {
    await assert.rejects(() => exec.sql(st), /refuses GRANT/, st);
  }
  assert.deepEqual(await seen(), []);
  await exec.sql('REVOKE SELECT ON TABLE t FROM x'); await exec.sql('SHOW GRANTS ON TABLE t');
  assert.equal((await seen()).length, 2);
});

test('restoreGrants re-issues exactly the snapshotted privileges to that principal on an owned securable', async () => {
  const { seen, lookups, exec, snap } = fake();
  const SNAP = await snap();
  const done = await restoreGrants(SNAP, [SNAP[0]], { exec, principal: 'sp1', isOwned: owned });
  assert.deepEqual(await seen(), ['GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `sp1`']);
  assert.deepEqual(await lookups(), ['SELECT current_user()', 'DESCRIBE SCHEMA EXTENDED `c`.`s`']);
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
  assert.deepEqual(await seen(), []);
});

test('restoreOwned skips what the walk identity does not own and restores the rest', async () => {
  const { seen, exec, snap: take } = fake();
  const snap = await take(['SCHEMA c.s', 'CATALOG c']);
  const done = await restoreOwned(snap, { exec, principal: 'sp1', isOwned: async (s) => s.startsWith('SCHEMA') });
  assert.equal((await seen()).length, 2);
  assert.ok(done.some((d) => /skipped SELECT CATALOG c: not owned/.test(d)));
});

test('snapshotGrants keeps only the rows of the revoked principal', async () => {
  const sql = async () => ({ state: 'SUCCEEDED', rows: [['sp1', 'SELECT', 'SCHEMA', 'c.s'], ['other', 'SELECT', 'SCHEMA', 'c.s']], error: '' });
  assert.deepEqual(await snapshotGrants(sql, 'sp1', ['SCHEMA c.s']), [{ principal: 'sp1', privilege: 'SELECT', securable: 'SCHEMA c.s' }]);
});

test('the executor holds the raw SQL channel in its closure, not on the object', () => {
  const { exec } = fake();
  assert.deepEqual(Object.getOwnPropertySymbols(exec), []);
  assert.deepEqual(Reflect.ownKeys(exec), ['sql']);
  assert.ok(Object.isFrozen(exec));
});

test('the walk SQL executor refuses GRANT anywhere in the statement and every EXECUTE IMMEDIATE, and still runs SHOW GRANTS', async () => {
  const { permissionStatement } = await import('../permissionStatements.mjs');
  const fixture = permissionStatement('selectTable', { table: 't', sp: 'u' });
  const { seen, exec } = fake();
  for (const st of ["EXECUTE IMMEDIATE 'GRANT SELECT ON TABLE t TO u'", `EXECUTE IMMEDIATE '${fixture.replace(/'/g, "''")}'`, "execute  immediate 'SELECT 1'", 'SELECT 1 FROM t WHERE true GRANT SELECT ON TABLE t TO u', `WITH x AS (SELECT 1) ${fixture}`]) {
    await assert.rejects(() => exec.sql(st), /refuses (GRANT|EXECUTE IMMEDIATE)/, st);
  }
  assert.deepEqual(await seen(), []);
  await exec.sql('SHOW GRANTS `u` ON TABLE t'); await exec.sql('SHOW GRANTS ON SCHEMA c.s');
  assert.equal((await seen()).length, 2);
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
  assert.deepEqual(await seen(), []);
});

test('snapshotGrants keeps table-level grants so a REVOKE ALL PRIVILEGES ON TABLE is restored', async () => {
  const { seen, exec, snap: take } = fake();
  const snap = await take(['TABLE c.s.t1']);
  assert.deepEqual(snap, [{ principal: 'sp1', privilege: 'SELECT', securable: 'TABLE c.s.t1' }]);
  await restoreOwned(snap, { exec, principal: 'sp1', isOwned: owned });
  assert.deepEqual(await seen(), ['GRANT SELECT ON TABLE `c`.`s`.`t1` TO `sp1`']);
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

test('restoreOwned with missingOnly re-grants only the rows the walk revoked, never an inherited row that is still held, and asks ownership only for those', async () => {
  const { seen, lookups, exec, snap: take, drop } = fake();
  const snap = await take(['TABLE c.s.t1', 'SCHEMA c.s', 'CATALOG c']);
  await drop(['sp1', 'SELECT', 'TABLE', 'c.s.t1']);
  const done = await restoreOwned(snap, { exec, principal: 'sp1', isOwned: owned, missingOnly: true });
  assert.deepEqual((await seen()).filter((st) => /^GRANT/.test(st)), ['GRANT SELECT ON TABLE `c`.`s`.`t1` TO `sp1`']);
  assert.deepEqual(done.length, 1, done.join(' | '));
  assert.deepEqual((await lookups()).filter((st) => /^DESCRIBE/.test(st)), ['DESCRIBE TABLE EXTENDED `c`.`s`.`t1`']);
  const untouched = fake();
  const kept = await untouched.snap(['SCHEMA c.s', 'CATALOG c']);
  assert.deepEqual(await restoreOwned(kept, { exec: untouched.exec, principal: 'sp1', isOwned: owned, missingOnly: true }), []);
  assert.deepEqual((await untouched.seen()).filter((st) => /^GRANT/.test(st)), []);
});

test('every walk expands a schema by its exact catalog.schema name, never a pattern that matches other rows', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const loose = [];
  for (const w of readdirSync(new URL('..', import.meta.url)).filter((f) => /^walk.*\.mjs$/.test(f))) {
    const src = readFileSync(new URL(`../${w}`, import.meta.url), 'utf8');
    if (/name: new RegExp\(`Expand /.test(src) || /name: \/Expand /.test(src)) loose.push(w);
  }
  assert.deepEqual(loose, []);
  assert.match(readFileSync(new URL('../walk230.mjs', import.meta.url), 'utf8'), /missingOnly: true/);
});
