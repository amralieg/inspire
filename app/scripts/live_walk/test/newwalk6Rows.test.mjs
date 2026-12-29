import test from 'node:test'; import assert from 'node:assert/strict';
const ROWS = 'REQ-1581 REQ-1595 REQ-1609 REQ-1611 REQ-1627 REQ-1628 REQ-165 REQ-166 REQ-168 REQ-173 REQ-180 REQ-182 REQ-188 REQ-194 REQ-195 REQ-196 REQ-203 REQ-207 REQ-209 REQ-211 REQ-212 REQ-218 REQ-227 REQ-234 REQ-236 REQ-237 REQ-239 REQ-243 REQ-258 REQ-266 REQ-272 REQ-278 REQ-283 REQ-289 REQ-291 REQ-296 REQ-297 REQ-310 REQ-315 REQ-316 REQ-318 REQ-322 REQ-323 REQ-324 REQ-325 REQ-341 REQ-342 REQ-343 REQ-344 REQ-345 REQ-349 REQ-355 REQ-356 REQ-371 REQ-375'.split(' ');
test('walknewwalk6 enumerates one step per row id', async () => {
  const { STEPS } = await import('../walknewwalk6.mjs');
  const ids = STEPS.map((s) => s.req);
  assert.deepEqual([...ids].sort(), [...ROWS].sort());
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(STEPS.every((s) => typeof s.fn === 'function'));
});
