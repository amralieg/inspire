import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, PARTS, problemsOf } from '../walk435.mjs';
// REQ-435: the walk reads the Kinds page of the wizard (the old "Value that is not in your data" section is gone), so a state with all five Kinds passes.
const good = { kinds: [...PARTS, 'Brand perception'], editVisible: true, panelButtons: ['Keep', 'Let me add manually', 'Recalculate'], boxAfterCalc: '$5,000', boxAfterEdit: '$123,456', editVisibleAfter: true };
dryRunSuite(test, assert, spec, '<p>box</p>', [
  ['a value part is missing from the Kinds', '<p/>', { state: { ...good, kinds: PARTS.slice(1) } }],
  ['no Kinds were listed', '<p/>', { state: { ...good, kinds: [] } }],
  ['no Edit value button', '<p/>', { state: { ...good, editVisible: false } }],
  ['the manual number is not shown', '<p/>', { state: { ...good, boxAfterEdit: '$5,000' } }],
  ['the box is not re-editable after the edit', '<p/>', { state: { ...good, editVisibleAfter: false } }],
], { session: '1', uc: 'x', state: good });
test('REQ-435: problemsOf is empty for a good state', () => assert.deepEqual(problemsOf(good), []));
