// REQ-165: one wording for the quality-bar count. The check runs on a planted builder that words it two ways (caught) and on the real qualityBarCountText (kept).
import test from 'node:test';
import assert from 'node:assert/strict';
import { qualityBarCountText } from '../src/lib/qualityBarWording.js';

// Monitor and Review both build the count from the same data: the same input must read the same, and the default never names a mode.
function wordingViolations(build) {
  const found = [];
  if (build(4, 2, undefined, 'monitor') !== build(4, 2, undefined, 'review')) found.push('two wordings for one count');
  if (/Good bar/.test(build(4, 2))) found.push('mode named without being asked');
  return found;
}

test('REQ-165 must-fail: a builder that says "Good bar" on Monitor and "quality bar" on Review is caught', () => {
  const planted = (total, passed, mode, surface) => (surface === 'monitor' ? `${passed} of ${total} meet your Good bar` : `${passed} of ${total} meet your quality bar`);
  assert.deepEqual(wordingViolations(planted), ['two wordings for one count']);
});

test('REQ-165 must-keep: the real builder words one count one way and names a mode only when given', () => {
  assert.deepEqual(wordingViolations((total, passed, mode) => qualityBarCountText(total, passed, mode)), []);
  assert.equal(qualityBarCountText(4, 2, 'Good'), '2 of 4 use cases meet your Good bar');
});
