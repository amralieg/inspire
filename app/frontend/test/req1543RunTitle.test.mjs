import test from 'node:test';
import assert from 'node:assert/strict';
import { monitorHeading, runTitle } from '../src/lib/runTitle.js';

test('REQ-1543: the monitor heading and tab title are the trimmed run name, Monitor only when none', () => {
  assert.equal(monitorHeading({ run_name: '  Q3 claims  ' }), 'Q3 claims');
  assert.equal(runTitle({ run_name: '  Q3 claims  ' }), 'Q3 claims');
  assert.equal(monitorHeading({ run_name: '   ' }), 'Monitor');
  assert.equal(monitorHeading(null), 'Monitor');
  assert.equal(runTitle(undefined), '');
});
