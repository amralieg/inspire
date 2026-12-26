import test from 'node:test';
import assert from 'node:assert/strict';
import { accessBatches, MAX_ACCESS_OBJECTS } from '../../src/lib/tableScope.js';

test('REQ-521: picked objects go out in requests of at most the cap, each object once', () => {
  const objs = Array.from({ length: MAX_ACCESS_OBJECTS + 5 }, (_, i) => ({ type: 'TABLE', full_name: `c.s.t${i}` }));
  const b = accessBatches([...objs, objs[0], { type: 'TABLE' }]);
  assert.deepEqual(b.map((x) => x.length), [MAX_ACCESS_OBJECTS, 5]);
  assert.deepEqual(accessBatches([]), []);
  assert.deepEqual(accessBatches(null), []);
});
