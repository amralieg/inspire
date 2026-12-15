import test from 'node:test'; import assert from 'node:assert/strict';
import { noTickMessage } from '../noTick.mjs';
test('a row without a checkbox is named with its grid state, not a 20 s locator timeout', () => {
  assert.match(noTickMessage('c.s', 'app'), /App \(go\/inspire\) cannot read it yet.*data-grid-state=app/);
  assert.match(noTickMessage('c.s.t', 'person'), /person cannot read it/);
  assert.match(noTickMessage('c.s.t', null), /not in the grid/);
});
