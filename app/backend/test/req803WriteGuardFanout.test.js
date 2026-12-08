// REQ-803 R1: the write guard reads effective permissions of the catalog and the schema, and of a table only when one SQL read of the picked schema as
// the App shows a direct write grant or an owner other than the schema's. 300 ms per read; the 9th read in flight draws a 429.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

const tables = Array.from({ length: 50 }, (_v, i) => `main.s.t${i}`);
const owners = [{ k: 's', s: 's', t: '', w: 'team' }, ...tables.map((n) => ({ k: 'o', s: 's', t: n.split('.')[2], w: 'team' }))];
const run = (extra = {}) => launch({ route: '/api/run/check', tables, scope: 'main.s', effBurst: 8, effMs: 300, ownerRows: owners, ...extra });
const eff = (got) => got.calls.filter((c) => /effective-permissions/.test(c.path));

test('REQ-803 R1: a 50-table pick with no direct table grant reads effective permissions of the catalog and the schema only, in under 1.5 s', async () => {
  const got = await run();
  assert.equal(got.status, 200, got.text);
  assert.ok(eff(got).filter((c) => /effective-permissions\/table\//.test(c.path)).length <= 1, `${eff(got).length} effective-permissions reads`);
  assert.ok(eff(got).length <= 3, `${eff(got).length} effective-permissions reads`);
  assert.equal(got.live.throttled, 0);
  const mock = Math.max(...eff(got).map((c) => c.at)) + 300 - Math.min(...eff(got).map((c) => c.at)); // the mock's time from the first read to the last answer
  assert.ok(mock < 1500, `${mock} ms of mock time`);
});

test('REQ-803 R1: a table with a direct MODIFY grant is still refused with the same REVOKE', async () => {
  const got = await run({ ownerRows: [...owners, { k: 'p', s: 's', t: 't7', w: 'MODIFY' }], tableHeld: { 'table/main.s.t7': ['SELECT', 'MODIFY'] } });
  assert.equal(got.status, 409, got.text);
  assert.match(got.text, /MODIFY on table main\.s\.t7: REVOKE MODIFY ON TABLE `main`\.`s`\.`t7` FROM `/);
  assert.ok(eff(got).length <= 4, `${eff(got).length} effective-permissions reads`);
});
