// REQ-379 (Amr 16 Nov): wildcard in the filter name: `segment*` finds names starting with segment, `*segment` names ending with it, `segment` or `*segment*` names containing it.
const test = require('node:test');
const assert = require('node:assert/strict');
const DM = require('../lib/dataManagement');

// Reads a pattern the way Databricks ILIKE does (backslash escapes, % any run, _ one character, case ignored).
function ilike(name, pattern) {
  let re = '^';
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === '\\' && i + 1 < pattern.length) { re += pattern[i + 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); i += 1; }
    else if (ch === '%') re += '.*';
    else if (ch === '_') re += '.';
    else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`${re}$`, 'is').test(name);
}
const NAMES = ['segment', 'Segment_code', 'customer_segment', 'my_segment_id', 'brand'];
const found = (text) => NAMES.filter((n) => ilike(n, DM.likePatternOf(text))).sort();

test('REQ-379: segment* starts with, *segment ends with, segment and *segment* contain', () => {
  assert.deepEqual(found('segment*'), ['Segment_code', 'segment']);
  assert.deepEqual(found('*segment'), ['customer_segment', 'segment']);
  assert.deepEqual(found('segment'), ['Segment_code', 'customer_segment', 'my_segment_id', 'segment']);
  assert.deepEqual(found('*segment*'), found('segment'));
  assert.equal(DM.likePatternOf('*'), null, 'a bare star names nothing');
});
