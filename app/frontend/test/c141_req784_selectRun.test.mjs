import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runPickIds } from '../src/lib/bulkPick.js';

test('REQ-784: every use case of a run can be ticked for Calculate value, even those a filter hides', () => {
  const ucs = [{ id: 'a' }, { id: 'b' }, { id: '' }, { id: 'c' }];
  assert.deepEqual(runPickIds(ucs, (u) => u.id), ['a', 'b', 'c']);
  const bar = readFileSync(new URL('../src/components/ValueBulkBar.jsx', import.meta.url), 'utf8');
  assert.match(bar, /runTotal > shown && <button[^>]*data-bulk-select-run onClick=\{onSelectRun\}/);
  const page = readFileSync(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /onSelectRun=\{\(\) => setBulkPicked\(new Set\(runPickIds\(builtUseCases, trackingIdOf\)\)\)\}/);
});
