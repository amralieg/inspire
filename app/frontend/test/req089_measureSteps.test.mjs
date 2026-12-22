import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/measureSteps.js';

test('089 measureSteps', () => {
  const { mergeMeasureSteps } = m;
  assert.deepEqual(mergeMeasureSteps(['Scope', 'Measure', 'Measure impact', 'Run']), ['Scope', 'Measure for value at stake', 'Run']);
});
