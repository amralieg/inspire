import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/focusWizard.js';

test('REQ-542 focusWizard', () => {
  const { finishSummary, focusSteps } = m;
  assert.deepEqual(focusSteps(['a'], false).map((s) => s.type), ['item', 'decision', 'summary']);
  assert.equal(focusSteps(['a'], true)[0].type, 'compare');
  assert.deepEqual(finishSummary([{ keep: true }, { keep: false }, { keep: true }]), { kept: 2, dropped: 1 });
});
