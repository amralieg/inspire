import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { unpassedSteps, results } from '../walklib.mjs';

test('REQ-1113: a step not passed in both viewports, or not walked in one, is listed', () => {
  const rows = [
    { id: 'W01_desktop', viewport: 'desktop', rag: 'PASS' }, { id: 'W01_laptop', viewport: 'laptop', rag: 'PASS' },
    { id: 'W02_desktop', viewport: 'desktop', rag: 'PASS' },
    { id: 'W03_desktop', viewport: 'desktop', rag: 'FAIL' }, { id: 'W03_laptop', viewport: 'laptop', rag: 'PASS' },
  ];
  assert.deepEqual(unpassedSteps(rows), [{ step: 'W02', viewport: 'laptop', rag: 'NOT-RUN' }, { step: 'W03', viewport: 'desktop', rag: 'FAIL' }]);
  assert.deepEqual(unpassedSteps(rows.filter((r) => r.id.startsWith('W01'))), []);
});

test('REQ-1113: results.json carries the unpassed list', () => {
  const out = mkdtempSync(join(tmpdir(), 'w1113'));
  const r = results(out, {}); r.rows.push({ id: 'A_desktop', viewport: 'desktop', rag: 'PASS' }); r.save();
  assert.deepEqual(JSON.parse(readFileSync(`${out}/results.json`, 'utf8')).unpassed, [{ step: 'A', viewport: 'laptop', rag: 'NOT-RUN' }]);
});

test('REQ-1113: a planned step with no rows at all is listed in both viewports', () => {
  const rows = [{ id: 'W01_desktop', viewport: 'desktop', rag: 'PASS' }, { id: 'W01_laptop', viewport: 'laptop', rag: 'PASS' }];
  assert.deepEqual(unpassedSteps(rows, ['W01', 'W06']), [{ step: 'W06', viewport: 'desktop', rag: 'NOT-RUN' }, { step: 'W06', viewport: 'laptop', rag: 'NOT-RUN' }]);
  const out = mkdtempSync(join(tmpdir(), 'w1113b'));
  const r = results(out, { steps: ['W06'] }); r.save();
  assert.equal(JSON.parse(readFileSync(`${out}/results.json`, 'utf8')).unpassed.length, 2);
});
