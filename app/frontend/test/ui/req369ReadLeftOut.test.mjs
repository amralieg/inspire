import test from 'node:test';
import assert from 'node:assert/strict';
import { launchTableScopeText, scopesFromObject } from '../../src/lib/tableScope.js';

// REQ-369: unticking Read on a column leaves it out of the run scope and survives a reload (the saved text parses back to the same columns).
const T = 'c.s.orders';
const picks = { tables: [T] };

test('REQ-369: a table saved with a column left out sends only the read columns, and the text parses back to the same columns', () => {
  const sent = launchTableScopeText({ [T]: { columns: ['id', 'brand'], rows: [] } }, picks);
  const sentScope = JSON.parse(sent);
  assert.deepEqual(sentScope[T].columns, ['id', 'brand'], 'amount was unticked, so it is not in the run scope');
  assert.ok(!sentScope[T].columns.includes('amount'));
  const reloaded = scopesFromObject(sentScope);
  assert.deepEqual(reloaded.problems, []);
  assert.deepEqual(reloaded.scopes[T].columns, ['id', 'brand'], 'survives a reload');
});

test('REQ-369 (must-keep): a table with no saved scope is read whole, nothing is sent for it', () => {
  assert.equal(launchTableScopeText({}, picks), '');
});
