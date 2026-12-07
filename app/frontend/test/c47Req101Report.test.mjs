import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { failureChoices } from '../src/lib/implementWizard.js';

// REQ-101: a failed build offers "Report this failure", which opens the existing Report issue dialog.
test('REQ-101: failure options include report, wired to the existing diagnostics dialog', () => {
  const report = failureChoices({ spec_json: {} }, {}).find((c) => c.id === 'report');
  assert.equal(report.label, 'Report this failure');
  assert.ok(!report.url && !report.seed && !report.changes);
  const page = readFileSync(new URL('../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /choice\.id === 'report'\) return diagnostics\?\.open\(\)/);
  assert.match(readFileSync(new URL('../src/components/useBuildDiagnostics.jsx', import.meta.url), 'utf8'), /return \{\n    open,/);
});
