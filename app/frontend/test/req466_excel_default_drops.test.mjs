import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';

test('REQ-466 the default Excel pick leaves out the dropped columns', () => {
  for (const id of ['quality', 'priority', 'best_of_best_reason', 'priority_alignment', 'strategic_alignment', 'foundations']) {
    assert.ok(!DEFAULT_EXCEL_COLUMNS.includes(id), id);
  }
});

test('REQ-466 the default Excel pick keeps the core columns', () => {
  for (const id of ['id', 'name', 'domain', 'inspire_score', 'value']) assert.ok(DEFAULT_EXCEL_COLUMNS.includes(id), id);
});
