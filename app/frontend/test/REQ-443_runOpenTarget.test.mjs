import test from 'node:test';
import assert from 'node:assert/strict';
import { runOpenTarget } from '../src/lib/valueRunOpen.js';

test('REQ-443: Open targets the use case being calculated, else the first waiting or failed, else the first', () => {
  const rows = [{ id: 'a', state: 'done' }, { id: 'b', state: 'waiting' }, { id: 'c', state: 'working' }];
  assert.equal(runOpenTarget(rows).id, 'c');
  assert.equal(runOpenTarget(rows.filter((r) => r.id !== 'c')).id, 'b');
  assert.equal(runOpenTarget([{ id: 'a', state: 'done' }]).id, 'a');
  assert.equal(runOpenTarget([]), null);
});
