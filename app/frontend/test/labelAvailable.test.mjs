// REQ-612 G9' / REQ-613: the use case label is independent of any filter. The serialiser writes use_case_label whenever the label is
// not empty (with or without a row filter or a Row Group); filterValuesOf prefills it from the "is" and "is one of" values only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterValuesOf, labelAvailable, serializeTableScopes } from '../src/lib/tableScope.js';

const T = 'main.s.orders';
const OTHER = 'main.s.other';
const FILTER = { column: 'brand_name', op: '=', values: ['Northwind'] };
const RANGE = { column: 'total_sales', op: '>=', values: ['100'] };
const GROUP = { column: 'brand_name', op: 'in', values: ['Costa'], group: true };
const scopesOf = (table, ...rows) => ({ [table]: { columns: ['brand_name'], rows } });

test('the serialiser writes the label with no scope, a row filter or a Row Group, and drops an empty label', () => {
  assert.deepEqual(JSON.parse(serializeTableScopes({}, [T], 'Acme')), { use_case_label: 'Acme' }, 'no scope at all');
  assert.equal(JSON.parse(serializeTableScopes(scopesOf(T, FILTER), [T], 'Acme')).use_case_label, 'Acme', 'a row filter');
  assert.equal(JSON.parse(serializeTableScopes(scopesOf(T, GROUP), [T], 'Acme')).use_case_label, 'Acme', 'a Row Group');
  assert.equal(serializeTableScopes({}, [T], '  '), '', 'an empty label with no scope sends nothing');
  assert.equal('use_case_label' in JSON.parse(serializeTableScopes(scopesOf(T, FILTER), [T], '')), false, 'an empty label is not sent');
});

test('the label prefills from the Row Groups of picked tables only, never from a typed row filter, a range or an unpicked table', () => {
  assert.deepEqual(filterValuesOf(scopesOf(T, FILTER, GROUP), [T]), ['Costa']);
  assert.deepEqual(filterValuesOf(scopesOf(T, FILTER), [T]), []);
  assert.deepEqual(filterValuesOf(scopesOf(T, GROUP), [T]), ['Costa']);
  assert.deepEqual(filterValuesOf(scopesOf(T, RANGE), [T]), []);
  assert.deepEqual(filterValuesOf(scopesOf(OTHER, FILTER), [T]), []);
});

// REQ-316: the Use case label box is usable with no row filter; the label is sent whenever it is not empty, not only with a row filter.
test('REQ-316 a label typed with no row filter on any picked table is still sent', () => {
  const none = JSON.parse(serializeTableScopes(scopesOf(T), [T], 'Acme'));
  assert.equal(none.use_case_label, 'Acme', 'no row filter on the picked table');
  assert.equal(JSON.parse(serializeTableScopes({}, [T, OTHER], 'Acme')).use_case_label, 'Acme', 'no scope on several picked tables');
});

test('REQ-316 the label box is off and sends no label until a picked table has a row filter', () => {
  assert.equal(labelAvailable({}, [T]), false);
  assert.equal(labelAvailable(scopesOf(T, FILTER), [T]), false);
  assert.equal(labelAvailable(scopesOf(T, GROUP), [T]), true);
  assert.equal(labelAvailable(scopesOf(OTHER, GROUP), [T]), false);
  assert.match(readFileSync(new URL('../src/components/UseCaseLabel.jsx', import.meta.url), 'utf8'), /!labelAvailable\(scopes, tables\) \? ''/);
});
