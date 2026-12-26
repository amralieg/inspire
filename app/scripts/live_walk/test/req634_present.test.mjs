// REQ-634: the generated-App walk fails a broken page. Planted must-fail: a stub spec whose expect() never fails is caught by the same bad-page check; the real spec passes it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { spec } from '../walk634.mjs';
test.after(closeBrowser);
const good = '<h1>Signals to decide</h1><p>Open the next record, review the figures, and decide what to do with each item in the list below today.</p><ul><li>a</li><li>b</li><li>c</li><li>d</li></ul><a href="#x">Work</a>';
const bad = good.replace('today', 'Traceback today');
const catchesBad = async (s) => (await expectOn(s, bad, { genapp: 'https://x' })).length > 0;
test('REQ-634 must-keep: the real spec passes a healthy page and fails an error page', async () => {
  assert.deepEqual(await expectOn(spec, good, { genapp: 'https://x' }), []);
  assert.equal(await catchesBad(spec), true);
});
test('REQ-634 planted must-fail: a spec that never fails is not caught-as-failing', async () => {
  assert.equal(await catchesBad({ ...spec, expect: async () => [] }), false);
});
