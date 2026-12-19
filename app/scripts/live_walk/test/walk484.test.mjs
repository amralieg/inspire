import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, raiseMany } from '../walk484.mjs';
test('REQ-484 walk: needs both args and exports the in-page raise', () => {
  assert.deepEqual(spec.needs, ['app-sp', 'schema']);
  assert.equal(typeof raiseMany, 'function');
});
test('REQ-484 walk: no dialog, no scroll and no clipboard text are FAIL, never a silent PASS', async () => {
  const f = await spec.expect({}, { raised: 'raised', sqls: ['GRANT A'], box: { sh: 100, ch: 100, oy: 'visible' }, scrolled: 0, after: 0, clip: '' });
  assert.equal(f.length, 4);
});
test('REQ-484 walk: a scrolling box with every statement on the clipboard is PASS', async () => {
  const f = await spec.expect({}, { raised: 'raised', sqls: ['GRANT A', 'GRANT B'], box: { sh: 500, ch: 224, oy: 'auto' }, scrolled: 276, after: 1, clip: 'GRANT A;\nGRANT B;' });
  assert.deepEqual(f, []);
});
