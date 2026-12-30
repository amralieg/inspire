// REQ-316: the Use case label reaches the run with no row filter. Planted must-fail: a stub serialiser that sends the label only with a
// row filter (the original defect) is caught; the real serialiser keeps it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { serializeTableScopes } from '../src/lib/tableScope.js';

const T = 'main.s.orders';
const FILTER = { column: 'brand_name', op: '=', values: ['Northwind'] };
const stub = (scopes, tables, label) => (Object.values(scopes).some((s) => s.rows?.length) && label ? JSON.stringify({ use_case_label: label }) : '');
const labelOf = (text) => (text ? JSON.parse(text).use_case_label : undefined);

test('REQ-316 must-fail: a label dropped when no row filter is set is caught', () => {
  assert.equal(labelOf(stub({}, [T], 'Acme')), undefined, 'the stub loses the label');
  assert.notEqual(labelOf(stub({}, [T], 'Acme')), 'Acme');
});

test('REQ-316 must-keep: the real serialiser sends the label with no filter and with a filter', () => {
  assert.equal(labelOf(serializeTableScopes({}, [T], 'Acme')), 'Acme');
  assert.equal(labelOf(serializeTableScopes({ [T]: { columns: ['brand_name'], rows: [FILTER] } }, [T], 'Acme')), 'Acme');
});
