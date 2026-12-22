import test from 'node:test';
import assert from 'node:assert/strict';
import { withAccessNeed } from '../../src/lib/tableScope.js';

test('REQ-522: each requested object carries who needs the grant, the person and the App account', () => {
  const out = withAccessNeed([
    { type: 'TABLE', full_name: 'c.s.a', readable: false, inspire_readable: false },
    { type: 'TABLE', full_name: 'c.s.b', inspire_readable: false },
    { type: 'TABLE', full_name: 'c.s.c', need: ['person'] },
  ]);
  assert.deepEqual(out.map((o) => o.need), [['person', 'inspire'], ['inspire'], ['person']]);
  assert.deepEqual(withAccessNeed(null), []);
});
