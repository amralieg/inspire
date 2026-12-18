import test from 'node:test';
import assert from 'node:assert/strict';
import { slug, rowId, isHoursSaved, HOURS_BAD, actionLine } from '../walkvalueinputs.mjs';
test('row ids are stable slugs and unique', () => {
  const seen = new Set();
  assert.equal(rowId('Hours saved each time', seen), 'VI_hours_saved_each_time');
  assert.equal(rowId('Hours saved each time', seen), 'VI_hours_saved_each_time_2');
  assert.equal(slug('Cost of one hour (USD)'), 'cost_of_one_hour_usd');
});
test('hours_saved and the forbidden wording are told apart', () => {
  assert.ok(isHoursSaved('Hours saved each time'));
  assert.ok(!isHoursSaved('Cost of one hour of work'));
  assert.ok(HOURS_BAD.test('Hours before') && HOURS_BAD.test('the starting figure') && !HOURS_BAD.test('Hours saved each time'));
});
test('the actionability line names visibility, editability and the covering element', () => {
  const l = actionLine({ visible: true, enabled: true, editable: false, readOnly: true, box: { width: 80, height: 30, x: 10, y: 20 }, coveredBy: 'div.overlay' });
  assert.match(l, /visible=true/); assert.match(l, /editable=false/); assert.match(l, /box=80x30@10,20/); assert.match(l, /covered_by=div\.overlay/);
  assert.match(actionLine({ visible: false, box: null }), /box=none covered_by=nothing/);
});
