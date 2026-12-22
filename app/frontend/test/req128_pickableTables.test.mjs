import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/pickableTables.js';

test('128 pickableTables', () => {
  const { pickableTables } = m;
  assert.deepEqual(pickableTables([{ n: 'a', type: 'TABLE' }, { n: 'b', type: 'METRIC_VIEW' }]).map((t) => t.n), ['a']);
});
