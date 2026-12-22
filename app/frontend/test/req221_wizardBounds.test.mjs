import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/wizardBounds.js';

test('221 wizardBounds', () => {
  const { wizardBodyHeight } = m;
  assert.equal(wizardBodyHeight(1103, 800, 200), 600);
  assert.equal(wizardBodyHeight(300, 800, 200), 300);
});
