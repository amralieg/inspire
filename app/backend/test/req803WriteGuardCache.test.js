// REQ-803 R1 (option c): the write guard caches effective permissions 60 s per (host, principal, securable). 300 ms per read in the mock.
const test = require('node:test');
const assert = require('node:assert/strict');
const { heldWrites } = require('../lib/spCatalogs');

const tables = Array.from({ length: 50 }, (_v, i) => `main.s.t${i}`);
const workspace = (held = {}) => { // `held` is read at each answer
  const calls = [];
  const dbFetch = async (_host, _token, path) => {
    const m = path.match(/effective-permissions\/(catalog|schema|table)\/([^?]+)/);
    const key = `${m[1]}/${decodeURIComponent(m[2])}`;
    calls.push(key);
    await new Promise((r) => setTimeout(r, 300));
    const privileges = (held[key] || ['USE_CATALOG', 'SELECT']).map((privilege) => ({ privilege }));
    return { ok: true, text: async () => JSON.stringify({ privilege_assignments: [{ privileges }] }) };
  };
  return { calls, dbFetch };
};
const check = (w, host) => { const started = Date.now(); return heldWrites(w.dbFetch, host, "t", "sp-app-id", tables).then((found) => ({ found, ms: Date.now() - started })); };

test('REQ-803 R1: a second check of the same 50-table pick within 60 s makes no effective-permissions read and takes under 0.5 s', async () => {
  const w = workspace();
  await check(w, 'h-two');
  const before = w.calls.length;
  const second = await check(w, 'h-two');
  assert.equal(w.calls.length - before, 0, `${w.calls.length - before} effective-permissions reads on the second check`);
  assert.ok(second.ms < 500, `${second.ms} ms`);
});

test('REQ-803 R1: a direct MODIFY grant on a table is refused with the same fix, on the first check and on the cached one', async () => {
  const w = workspace({ 'table/main.s.t7': ['SELECT', 'MODIFY'] });
  for (const round of [1, 2]) {
    const { found } = await check(w, 'h-modify');
    assert.deepEqual(found.map((f) => [f.type, f.name, f.privilege, f.fix]),
      [['table', 'main.s.t7', 'MODIFY', 'REVOKE MODIFY ON TABLE `main`.`s`.`t7` FROM `sp-app-id`']], `round ${round}`);
  }
  assert.equal(w.calls.length, 52);
});

test('REQ-803 R1: within 60 s the cache answers, and after 60 s a privilege granted since is seen', async () => {
  const held = {};
  const w = workspace(held);
  const real = Date.now;
  let now = real();
  Date.now = () => now;
  try {
    assert.deepEqual((await check(w, 'h-clock')).found, []);
    held['schema/main.s'] = ['SELECT', 'MODIFY'];
    now += 59000;
    assert.deepEqual((await check(w, 'h-clock')).found, [], 'cached at 59 s');
    now += 2000;
    const later = await check(w, 'h-clock');
    assert.deepEqual(later.found.map((f) => `${f.privilege} ${f.name}`), ['MODIFY main.s'], 'read again at 61 s');
  } finally { Date.now = real; }
});

test('REQ-803 R1: a launch re-reads fresh: MODIFY granted after a cached "no writes" check refuses the launch within 60 s', async () => {
  const held = {};
  const w = workspace(held);
  assert.deepEqual((await check(w, 'h-launch')).found, []);
  held['table/main.s.t3'] = ['SELECT', 'MODIFY'];
  assert.deepEqual((await check(w, 'h-launch')).found, [], 'the run check may still answer from the cache');
  const launch = await heldWrites(w.dbFetch, 'h-launch', 't', 'sp-app-id', tables, () => false, true);
  assert.deepEqual(launch.map((f) => f.fix), ['REVOKE MODIFY ON TABLE `main`.`s`.`t3` FROM `sp-app-id`']);
  assert.equal((await check(w, 'h-launch')).found.length, 1, 'the fresh read refreshed the cache');
});
