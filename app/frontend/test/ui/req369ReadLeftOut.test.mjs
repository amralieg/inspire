import test from 'node:test';
import assert from 'node:assert/strict';
import { launchTableScopeText, mergeScopeUpdates, readUpdateIn, scopesFromObject } from '../../src/lib/tableScope.js';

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

// The Read tick path itself: the same functions the Data filter Read checkbox calls (DataFilters readColumn).
const NAMES = ['id', 'brand', 'amount'];
const untick = (current, name) => mergeScopeUpdates(current, [readUpdateIn(current, T, name, false, NAMES)], { [T]: NAMES });

test('REQ-369: unticking Read on a column writes the scope without it, sends it, and a reload keeps it left out', () => {
  const scopes = untick({}, 'amount');
  assert.deepEqual(scopes[T].columns, ['id', 'brand'], 'amount is left out of the saved scope');
  const sent = JSON.parse(launchTableScopeText(scopes, picks));
  assert.deepEqual(sent[T].columns, ['id', 'brand'], 'the run scope leaves amount out');
  assert.deepEqual(scopesFromObject(sent).scopes[T].columns, ['id', 'brand'], 'survives a reload');
  const again = mergeScopeUpdates(scopes, [readUpdateIn(scopes, T, 'amount', true, NAMES)], { [T]: NAMES });
  assert.equal(launchTableScopeText(again, picks), '', 'ticking it back reads the table whole again');
});

test('REQ-369 (must-keep): a row filter on a column that is still read stays, one on the left-out column is dropped', () => {
  const rows = [{ column: 'brand', op: '=', values: ['a'] }, { column: 'amount', op: '>=', values: ['1'] }];
  const update = readUpdateIn({ [T]: { columns: NAMES, rows } }, T, 'amount', false, NAMES);
  assert.deepEqual(update.dropped, ['amount']);
  assert.deepEqual(update.rows.map((r) => r.column), ['brand']);
});
