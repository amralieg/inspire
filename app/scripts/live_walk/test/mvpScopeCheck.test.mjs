import test from 'node:test';
import assert from 'node:assert/strict';
import { scopeViewProblems } from '../mvpScopeCheck.mjs';
import { scopeWalk } from '../walk_req1163_mvpScope.mjs';

const GOOD = "SELECT `sku`, `brand` FROM `main`.`s`.`sales` WHERE `brand` = 'alpha'";
const want = { columns: ['sku', 'brand'], rows: ["brand = 'alpha'"] };
const apiOf = (definition, names = ['main_s_sales__t1__implement_scope']) => async (path) => (path.includes('/tables?')
  ? { status: 200, j: { tables: names.map((name) => ({ name, full_name: `main.s.${name}` })) } }
  : { status: 200, j: { view_definition: definition } });

test('REQ-1163 the scope view of the build selects only the chosen columns and rows', () => {
  assert.deepEqual(scopeViewProblems('v', GOOD, want), []);
});

test('REQ-1163 must-fail: SELECT *, an extra column and a missing row filter are each caught', () => {
  assert.match(scopeViewProblems('v', "SELECT * FROM `main`.`s`.`sales` WHERE `brand` = 'alpha'", want)[0], /every column/);
  assert.ok(scopeViewProblems('v', "SELECT `sku`, `brand`, `ssn` FROM `main`.`s`.`sales` WHERE `brand` = 'alpha'", want).some((p) => /not selected: ssn/.test(p)));
  assert.ok(scopeViewProblems('v', 'SELECT `sku`, `brand` FROM `main`.`s`.`sales`', want).some((p) => /no row filter/.test(p)));
});

test('REQ-1163 the walk fails with no scope view, and passes or fails on what the workspace returns', async () => {
  const a = { schema: 'main.s', columns: 'sku,brand', rows: "brand = 'alpha'" };
  assert.deepEqual(await scopeWalk(a, apiOf(GOOD)), []);
  assert.ok((await scopeWalk(a, apiOf('SELECT * FROM t'))).length > 0);
  assert.match((await scopeWalk(a, apiOf(GOOD, ['other_table'])))[0], /no Table Scope view/);
});
