import test from 'node:test';
import assert from 'node:assert/strict';
import { excelColumnsOf, DEFAULT_EXCEL_COLUMNS, orderedColumns } from '../src/lib/docgen/docOptions.js';

test('REQ-503 an Excel with no valid column ticked gets the default columns, a ticked set stays as chosen', () => {
  assert.deepEqual(excelColumnsOf({ columns: [] }), orderedColumns(DEFAULT_EXCEL_COLUMNS));
  assert.deepEqual(excelColumnsOf({ columns: ['nope'] }), orderedColumns(DEFAULT_EXCEL_COLUMNS));
  assert.deepEqual(excelColumnsOf({}), orderedColumns(DEFAULT_EXCEL_COLUMNS));
  assert.deepEqual(excelColumnsOf({ columns: ['value', 'name'] }), ['name', 'value']);
});
