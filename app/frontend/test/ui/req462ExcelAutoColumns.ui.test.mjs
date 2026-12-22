import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as options from '../../src/lib/docgen/docOptions.js';

test('REQ-462: the Excel columns step tells which columns the sheet adds on its own', () => {
  assert.match(options.EXCEL_AUTO_COLUMNS || '', /Strategy level[\s\S]*Filter/);
  const page = readFileSync(new URL('../../src/components/GenerateDocsPages.jsx', import.meta.url), 'utf8');
  assert.match(page, /data-doc-auto-columns[^>]*>\{EXCEL_AUTO_COLUMNS\}/);
});

test('REQ-462 control: every listed column still has one group and a label', () => {
  assert.equal(options.EXCEL_COLUMNS.length, new Set(options.EXCEL_COLUMNS.map((c) => c.id)).size);
  assert.ok(options.EXCEL_COLUMNS.every((c) => c.label && c.group));
});
