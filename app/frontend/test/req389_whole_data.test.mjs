import test from 'node:test';
import assert from 'node:assert/strict';
import { chosenTableScopes, wholeTableScopes, chosenScopeParam } from '../src/lib/tableScope.js';

const CARRIED = { 'main.s.orders': { columns: ['order_id', 'paymentMethod'], rows: [{ column: 'paymentMethod', op: '=', values: ['visa'] }] } };
const oldChosen = (_dataSpec, carried) => carried || {};

test('REQ-389 must-fail (old behaviour): a build that always reads the carried Discover filter cannot choose Whole data', () => {
  const choice = { table_scope: wholeTableScopes(CARRIED) };
  assert.notDeepEqual(oldChosen(choice, CARRIED), choice.table_scope);
  assert.equal(oldChosen(choice, CARRIED)['main.s.orders'].rows.length, 1);
});

test('REQ-389 fixed: Whole data keeps the columns and drops every row filter, and the build reads that choice', () => {
  const choice = { table_scope: wholeTableScopes(CARRIED) };
  const read = chosenTableScopes(choice, CARRIED);
  assert.deepEqual(read['main.s.orders'].rows, []);
  assert.deepEqual(read['main.s.orders'].columns, ['order_id', 'paymentMethod']);
  assert.equal(JSON.parse(chosenScopeParam(choice))['main.s.orders'].rows.length, 0);
});

test('REQ-389 must-keep: with no choice on the Data step the carried Discover filter is read unchanged', () => {
  assert.deepEqual(chosenTableScopes({}, CARRIED), CARRIED);
  assert.equal(chosenScopeParam({}), '');
});
