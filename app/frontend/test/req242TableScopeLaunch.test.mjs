// REQ-242: the 17_table_scope a launch sends carries the Data Filters of a samples.* table the picks read (the copy path used to drop
// them), and a scope on a table the picks do not read is not sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { launchTableScopeText } from '../src/lib/tableScope.js';

const SAMPLES = 'samples.scope.sales_franchises';
const scopes = { [SAMPLES]: { columns: ['franchiseID'], rows: [{ column: 'franchiseID', op: '>=', values: ['3000001'] }] } };

test('a Data Filter on a samples table the picks read is sent in the launch scope (REQ-242)', () => {
  const text = launchTableScopeText(scopes, { tables: [SAMPLES] });
  assert.notEqual(text, '');
  assert.ok(text.includes('franchiseID') && text.includes('3000001'), text);
});

test('a samples table read through its whole schema is sent; one the picks do not read is not (REQ-242)', () => {
  assert.ok(launchTableScopeText(scopes, { schemas: ['samples.scope'] }).includes('3000001'));
  assert.equal(launchTableScopeText(scopes, { tables: ['samples.scope.other'] }), '');
});
