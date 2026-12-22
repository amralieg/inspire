import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/roiTune.js';

test('REQ-552 roiTune', () => {
  const { DEFAULT_SETTINGS, roiBox, tuneValue } = m;
  assert.equal(DEFAULT_SETTINGS.tuneFromData, true);
  assert.equal(tuneValue({}, 10, 14), 14);
  assert.equal(tuneValue({ tuneFromData: false }, 10, 14), 10);
  assert.equal(roiBox(300, 100).roi, 2);
  assert.equal(roiBox(300, 0), null);
});
