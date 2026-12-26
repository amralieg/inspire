// REQ-295: the Build header and the Delivered chip read one state; a published App is never called not published.
// Planted must-fail: a stub header that says "not published" for a published App is caught by the same check that passes the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { implementState } from '../src/lib/implementWizard.js';
import { buildSummary, buildSummaryLines } from '../src/lib/implementControl.js';

const latest = JSON.parse(readFileSync(fileURLToPath(new URL('./fixtures/implement_untrusted_published.json', import.meta.url)), 'utf8'));
const summary = buildSummary([{ state: implementState(latest, null), latest, notebook: null, uc: {} }]);
const agrees = (lines, s) => !s.delivered.some((d) => d.id === 'app') || !/not published/i.test(lines.join(' '));

test('REQ-295 must-fail: a stub header that calls a delivered App not published is caught', () => {
  const stub = () => ['1 not published, because a vibe was not met'];
  assert.ok(summary.delivered.some((d) => d.id === 'app'), 'fixture delivers an App');
  assert.equal(agrees(stub(summary), summary), false);
});

test('REQ-295 must-keep: the real header agrees with the chip for the published, untrusted App', () => {
  assert.equal(agrees(buildSummaryLines(summary), summary), true);
  assert.equal(buildSummaryLines(summary).join(' '), '1 published, with results not trusted yet. Open one to see why.');
});
